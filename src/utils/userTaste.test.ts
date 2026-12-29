import { describe, expect, it } from 'vitest';
import type { Story } from '../types';
import {
  buildPersonalizedHomeFeed,
  computeTrendingScore,
  dedupeStories,
  DEFAULT_USER_TASTE,
  getStoryTasteMeta,
  mergeLiveStories,
  pickStrongestFirstStory,
  scoreStoryForUser,
  stabilizeFeedOrder,
  UserTaste,
} from './userTaste';

function makeStory(overrides: Partial<Story>): Story {
  return {
    id: overrides.id || 's-1',
    title: overrides.title || 'Titre test',
    text: overrides.text || 'Texte de confession de test suffisamment long.',
    author: overrides.author || 'Anonyme',
    isAnonymous: overrides.isAnonymous ?? true,
    avatarGradient: 'linear-gradient(135deg,#FF2E7A,#FF6B3D)',
    category: overrides.category || 'secrets',
    lang: overrides.lang || 'FR',
    createdAtLabel: 'maintenant',
    createdAtMinutesAgo: 10,
    createdAtMs: Date.now() - 10 * 60 * 1000,
    isAudio: false,
    views: 100,
    meTooCount: 5,
    readTimeMinutes: overrides.readTimeMinutes ?? 1,
    reactions: { love: 10, laugh: 0, sad: 0, hug: 2 },
    comments: [],
    ...overrides,
  };
}

describe('userTaste & feed recommendations', () => {
  it('14. prefers user-chosen story.category over guessed detectedCategory', () => {
    const story = makeStory({
      id: 'cat-override',
      category: 'amour',
      detectedCategory: 'Famille',
      emotion: 'joie',
      tags: ['coeur'],
    });
    const meta = getStoryTasteMeta(story);
    expect(meta.category).toBe('Amour');
  });

  it('6. factors user language into scoreStoryForUser and prioritizes it in buildPersonalizedHomeFeed', () => {
    const now = Date.now();
    const taste: UserTaste = {
      ...DEFAULT_USER_TASTE,
      langue: 'fr',
      onboardingCompleted: true,
    };
    const frStory = makeStory({ id: 'fr-1', lang: 'FR', views: 50, createdAtMs: now - 3600_000 });
    const enStory = makeStory({ id: 'en-1', lang: 'EN', views: 500, createdAtMs: now - 3600_000 });

    const frScore = scoreStoryForUser(frStory, taste, new Set(), [], now).score;
    const enScore = scoreStoryForUser(enStory, taste, new Set(), [], now).score;
    expect(frScore).toBeGreaterThan(enScore);

    // Feed shows user's language FIRST, backfilling with other languages only when insufficient
    const pool = [
      makeStory({ id: 'en-a', title: 'English story A', lang: 'EN', views: 5000, category: 'amour', createdAtMs: now - 600_000 }),
      makeStory({ id: 'en-b', title: 'English story B', lang: 'EN', views: 4000, category: 'drole', createdAtMs: now - 600_000 }),
      makeStory({ id: 'fr-a', title: 'Histoire française A', lang: 'FR', views: 20, category: 'triste', createdAtMs: now - 3600_000 }),
      makeStory({ id: 'fr-b', title: 'Histoire française B', lang: 'FR', views: 10, category: 'famille', createdAtMs: now - 3600_000 }),
    ];
    const feed = buildPersonalizedHomeFeed(pool, taste, { maxItems: 4 });
    expect(feed.slice(0, 2).map((item) => item.story.lang)).toEqual(['FR', 'FR']);
    expect(feed.length).toBe(4);

    // Strict mode never leaks stories from the other language (e.g. EN visitors only see EN posts)
    const enTaste: UserTaste = { ...DEFAULT_USER_TASTE, langue: 'en', onboardingCompleted: true };
    const strictPool = [
      makeStory({ id: 'fr-only', lang: 'FR', views: 9000 }),
      makeStory({ id: 'en-only', lang: 'EN', views: 10 }),
    ];
    const strictFeed = buildPersonalizedHomeFeed(strictPool, enTaste, {
      maxItems: 10,
      strictLanguage: true,
    });
    expect(strictFeed.map((item) => item.story.id)).toEqual(['en-only']);
    expect(strictFeed.every((item) => item.story.lang === 'EN')).toBe(true);
  });

  it('7. computeTrendingScore applies time decay so fresh engaging stories beat stale ones', () => {
    const now = Date.now();
    const fresh = makeStory({
      id: 'fresh',
      createdAtMs: now - 60 * 60 * 1000, // 1 hour ago
      views: 400,
      meTooCount: 20,
      reactions: { love: 25, laugh: 5, sad: 0, hug: 5 },
    });
    const stale = makeStory({
      id: 'stale',
      createdAtMs: now - 30 * 24 * 60 * 60 * 1000, // 30 days ago
      views: 600,
      meTooCount: 25,
      reactions: { love: 30, laugh: 5, sad: 0, hug: 5 },
    });
    expect(computeTrendingScore(fresh, now)).toBeGreaterThan(computeTrendingScore(stale, now));
  });

  it('8. mergeLiveStories removes stories deleted/hidden from the live window while keeping older paginated docs', () => {
    const prev = [
      makeStory({ id: 'live-1', title: 'Live 1' }),
      makeStory({ id: 'live-deleted', title: 'Deleted from Firestore' }),
      makeStory({ id: 'page2-old', title: 'Older page 2 doc' }),
    ];
    const prevLiveIds = new Set(['live-1', 'live-deleted']);
    const latestFromSnapshot = [
      makeStory({ id: 'live-new', title: 'Brand new' }),
      makeStory({ id: 'live-1', title: 'Live 1 updated' }),
    ];
    const { merged, nextLiveIds } = mergeLiveStories(prev, latestFromSnapshot, prevLiveIds);
    const ids = merged.map((s) => s.id);
    expect(ids).toEqual(['live-new', 'live-1', 'page2-old']);
    expect(ids).not.toContain('live-deleted');
    expect(nextLiveIds.has('live-new')).toBe(true);
    expect(nextLiveIds.has('live-1')).toBe(true);
    expect(nextLiveIds.has('page2-old')).toBe(false);
  });

  it('9. stabilizeFeedOrder keeps displayed card order when views update or new pages append', () => {
    const prevOrder = ['a', 'b', 'c'];
    // Simulate re-ranking pushing 'c' ahead of 'a', 'b' deleted, and 'd' loaded from pagination
    const nextItems = [
      { key: 'c', story: makeStory({ id: 'c', views: 999 }) },
      { key: 'a', story: makeStory({ id: 'a', views: 101 }) },
      { key: 'd', story: makeStory({ id: 'd', views: 50 }) },
    ];
    const { items, orderIds } = stabilizeFeedOrder(prevOrder, nextItems);
    expect(items.map((x) => x.key)).toEqual(['a', 'c', 'd']);
    expect(items[0].story.views).toBe(101);
    expect(items[1].story.views).toBe(999);
    expect(orderIds).toEqual(['a', 'c', 'd']);
  });

  it('15. deduplicates stories by ID/content and skips weak/empty posts for the opening slot', () => {
    const now = Date.now();
    const weak = makeStory({
      id: 'weak',
      title: 'Hi',
      text: 'Trop court',
      reactions: { love: 500, laugh: 0, sad: 0, hug: 0 },
      commentsCount: 50,
    });
    const dupLow = makeStory({
      id: 'dup-1',
      title: 'Mon plus gros secret',
      text: 'Je cache cette vérité depuis cinq ans à toute ma famille et je ne sais plus quoi faire.',
      reactions: { love: 4, laugh: 0, sad: 0, hug: 0 },
      commentsCount: 1,
    });
    const dupHigh = makeStory({
      id: 'dup-2',
      title: 'Mon plus gros secret',
      text: 'Je cache cette vérité depuis cinq ans à toute ma famille et je ne sais plus quoi faire.',
      reactions: { love: 80, laugh: 10, sad: 5, hug: 12 },
      commentsCount: 24,
      meTooCount: 30,
    });
    const freshLow = makeStory({
      id: 'fresh-low',
      title: 'Une histoire récente sans réactions',
      text: 'Je viens tout juste de publier cette histoire mais personne ne l a encore lue ou aimée.',
      createdAtMs: now - 60_000,
      reactions: { love: 0, laugh: 0, sad: 0, hug: 0 },
      commentsCount: 0,
      meTooCount: 0,
      views: 3,
    });

    const deduped = dedupeStories([weak, dupLow, dupHigh, freshLow]);
    expect(deduped.map((s) => s.id)).toEqual(['weak', 'dup-2', 'fresh-low']);

    const hook = pickStrongestFirstStory([weak, dupLow, dupHigh, freshLow]);
    expect(hook?.id).toBe('dup-2');

    const taste: UserTaste = { ...DEFAULT_USER_TASTE, langue: 'fr', onboardingCompleted: false };
    const feed = buildPersonalizedHomeFeed([weak, dupLow, dupHigh, freshLow], taste, {
      strictLanguage: true,
      excludeIds: ['fresh-low'],
    });
    expect(feed[0]?.story.id).toBe('dup-2');
    expect(feed.some((item) => item.story.id === 'dup-1')).toBe(false);
    expect(feed.some((item) => item.story.id === 'fresh-low')).toBe(false);
  });
});
