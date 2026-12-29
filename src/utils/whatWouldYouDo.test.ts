import { describe, expect, it } from 'vitest';
import type { Story } from '../types';
import {
  buildHookFeedStories,
  computePollPercentages,
  formatPollSummarySentence,
  getPollPromptForStory,
  splitStoryPreview,
} from './whatWouldYouDo';

function makeStory(overrides: Partial<Story>): Story {
  return {
    id: overrides.id || 's-1',
    title: overrides.title || 'Un secret que je n’ai jamais dit',
    text:
      overrides.text ||
      'Pendant trois ans j’ai gardé le silence devant toute ma famille. Un soir, mon frère a découvert le message caché dans mon ancien téléphone et tout a basculé.',
    lang: overrides.lang || 'FR',
    category: overrides.category || 'amour',
    author: overrides.author || 'Anonyme',
    isAnonymous: true,
    avatarGradient: 'linear-gradient(135deg,#FF2E7A,#FF6B3D)',
    createdAtMinutesAgo: 15,
    createdAtLabel: 'il y a 15 min',
    readTimeMinutes: 1,
    views: 500,
    isAudio: false,
    reactions: overrides.reactions || { love: 10, laugh: 0, sad: 0, hug: 2 },
    meTooCount: overrides.meTooCount ?? 5,
    comments: [],
    commentsCount: overrides.commentsCount ?? 4,
    ...overrides,
  };
}

describe('whatWouldYouDo', () => {
  it('generates exact 2-choice dilemmas for amour, famille, argent in FR & EN', () => {
    const amourFr = getPollPromptForStory({ category: 'amour' }, 'FR');
    expect(amourFr.optionA).toBe('Tu pardonnes');
    expect(amourFr.optionB).toBe('Tu pars');

    const familleFr = getPollPromptForStory({ category: 'famille' }, 'FR');
    expect(familleFr.optionA).toBe('Tu dis la vérité');
    expect(familleFr.optionB).toBe('Tu protèges ta famille');

    const argentFr = getPollPromptForStory({ category: 'argent' }, 'FR');
    expect(argentFr.optionA).toBe('Tu prêtes encore');
    expect(argentFr.optionB).toBe('Plus jamais');

    const amourEn = getPollPromptForStory({ category: 'amour' }, 'EN');
    expect(amourEn.optionA).toBe('You forgive');
    expect(amourEn.optionB).toBe('You leave');
  });

  it('splits story text cleanly into readable opening and blurred ending', () => {
    const text =
      'Tout a commencé lors du mariage de ma sœur. Je pensais que personne ne remarquait rien. Puis mon ex s’est levé devant 120 invités et a lu ma lettre à voix haute.';
    const { opening, ending } = splitStoryPreview(text);
    expect(opening.length).toBeGreaterThan(20);
    expect(ending.length).toBeGreaterThan(20);
    expect(`${opening} ${ending}`.replace(/\s+/g, ' ').trim()).toBe(
      text.replace(/\s+/g, ' ').trim()
    );
  });

  it('ranks strong, deduplicated, highest-reaction stories first', () => {
    const weak = makeStory({
      id: 'weak',
      title: 'Hi',
      text: 'Trop court',
      reactions: { love: 999, laugh: 0, sad: 0, hug: 0 },
    });
    const dupLow = makeStory({
      id: 'dup-low',
      title: 'Même histoire',
      text: 'J’ai découvert un secret énorme dans le tiroir de mon père juste avant le dîner de famille.',
      reactions: { love: 5, laugh: 0, sad: 0, hug: 0 },
      commentsCount: 1,
      meTooCount: 0,
    });
    const dupHigh = makeStory({
      id: 'dup-high',
      title: 'Même histoire',
      text: 'J’ai découvert un secret énorme dans le tiroir de mon père juste avant le dîner de famille.',
      reactions: { love: 120, laugh: 15, sad: 10, hug: 20 },
      commentsCount: 35,
      meTooCount: 40,
    });
    const medium = makeStory({
      id: 'medium',
      title: 'Autre confession forte',
      text: 'Il m’a demandé de garder son argent mais je viens d’apprendre qu’il devait tout à notre ami.',
      reactions: { love: 25, laugh: 0, sad: 5, hug: 5 },
      commentsCount: 6,
      meTooCount: 8,
    });

    const ranked = buildHookFeedStories([weak, dupLow, dupHigh, medium], 'FR');
    expect(ranked.map((s) => s.id)).toEqual(['dup-high', 'medium']);
  });

  it('computes accurate poll percentages and summary sentence', () => {
    expect(computePollPercentages(0, 0)).toEqual({ pctA: 0, pctB: 0, total: 0 });
    expect(computePollPercentages(22, 78)).toEqual({ pctA: 22, pctB: 78, total: 100 });
    const prompt = getPollPromptForStory({ category: 'amour' }, 'FR');
    expect(formatPollSummarySentence(prompt, { countA: 22, countB: 78 }, 'B', 'FR')).toBe(
      '78 % ont choisi de partir'
    );
  });
});
