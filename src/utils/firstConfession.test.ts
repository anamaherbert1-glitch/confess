import { describe, expect, it } from 'vitest';
import {
  canShowFirstConfessionPopup,
  FIRST_CONFESSION_COOLDOWN_MS,
  FIRST_CONFESSION_STORAGE_KEY,
  getFirstConfessionCopy,
  hasPublishedFirstConfession,
  markFirstConfessionDismissed,
  markFirstConfessionPublished,
  readFirstConfessionState,
} from './firstConfession';

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    dump: () => data,
  };
}

describe('firstConfession', () => {
  it('allows popup for brand new visitors with 0 stories', () => {
    const storage = createMemoryStorage();
    expect(hasPublishedFirstConfession(0, storage)).toBe(false);
    expect(canShowFirstConfessionPopup(0, 1000, storage)).toBe(true);
  });

  it('hides popup permanently once a user has published a story or marked published', () => {
    const storage = createMemoryStorage();
    expect(canShowFirstConfessionPopup(1, 1000, storage)).toBe(false);
    expect(hasPublishedFirstConfession(1, storage)).toBe(true);

    markFirstConfessionPublished(5000, storage);
    expect(readFirstConfessionState(storage)).toEqual({ status: 'published', publishedAt: 5000 });
    expect(hasPublishedFirstConfession(0, storage)).toBe(true);
    expect(canShowFirstConfessionPopup(0, 5000 + FIRST_CONFESSION_COOLDOWN_MS * 10, storage)).toBe(
      false
    );
  });

  it('respects the 3-day cooldown after dismissal', () => {
    const storage = createMemoryStorage();
    const t0 = 1_700_000_000_000;
    markFirstConfessionDismissed(t0, storage);
    expect(storage.dump().has(FIRST_CONFESSION_STORAGE_KEY)).toBe(true);
    expect(canShowFirstConfessionPopup(0, t0 + 1000, storage)).toBe(false);
    expect(canShowFirstConfessionPopup(0, t0 + FIRST_CONFESSION_COOLDOWN_MS - 1, storage)).toBe(
      false
    );
    expect(canShowFirstConfessionPopup(0, t0 + FIRST_CONFESSION_COOLDOWN_MS, storage)).toBe(true);
  });

  it('provides localized copy and 3 starter drafts for all 6 languages', () => {
    const langs = ['FR', 'EN', 'ES', 'PT', 'AR', 'ZH'] as const;
    for (const lang of langs) {
      const copy = getFirstConfessionCopy(lang);
      expect(copy.cardCta.length).toBeGreaterThan(3);
      expect(copy.starters).toHaveLength(3);
      for (const starter of copy.starters) {
        expect(starter.label.trim().length).toBeGreaterThan(0);
        expect(starter.draft.trim().length).toBeGreaterThan(5);
      }
    }
  });
});
