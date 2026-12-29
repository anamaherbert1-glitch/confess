import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACTION_TUTORIAL_COPY,
  ACTION_TUTORIAL_DONE_KEY,
  FLAME_STREAK_KEY,
  markActionTutorialDone,
  readActionTutorialDone,
  readFlameStreak,
  recordFlameBirth,
  shouldStartActionTutorial,
} from './actionTutorial';

function installMockWindow() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
  (globalThis as Record<string, unknown>).window = { localStorage: mockLocalStorage };
  return store;
}

describe('actionTutorial', () => {
  beforeEach(() => {
    installMockWindow();
  });

  it('keeps exact French tutorial copy verbatim', () => {
    expect(ACTION_TUTORIAL_COPY.FR.step1).toBe(
      'La fin est cachée. Touche pour la lire.'
    );
    expect(ACTION_TUTORIAL_COPY.FR.step2).toBe(
      'À sa place, tu aurais fait quoi ? Vote, le verdict tombe après.'
    );
    expect(ACTION_TUTORIAL_COPY.FR.step3).toBe(
      "Ici, tu lâches ta confess. Anonyme, personne ne saura que c'est toi."
    );
    expect(ACTION_TUTORIAL_COPY.FR.step4).toBe(
      'Ta flamme vient de naître. Reviens chaque jour pour ne pas la perdre.'
    );
  });

  it('starts only for brand-new visitors', () => {
    expect(
      shouldStartActionTutorial({
        isTutorialDone: false,
        isWwydDismissed: false,
        hasPriorVisit: false,
        hasPriorVotes: false,
        hasPublishedStories: false,
      })
    ).toBe(true);
  });

  it('never starts for returning or existing visitors', () => {
    expect(
      shouldStartActionTutorial({
        isTutorialDone: true,
        isWwydDismissed: false,
        hasPriorVisit: false,
        hasPriorVotes: false,
        hasPublishedStories: false,
      })
    ).toBe(false);
    expect(
      shouldStartActionTutorial({
        isTutorialDone: false,
        isWwydDismissed: true,
        hasPriorVisit: false,
        hasPriorVotes: false,
        hasPublishedStories: false,
      })
    ).toBe(false);
    expect(
      shouldStartActionTutorial({
        isTutorialDone: false,
        isWwydDismissed: false,
        hasPriorVisit: true,
        hasPriorVotes: false,
        hasPublishedStories: false,
      })
    ).toBe(false);
    expect(
      shouldStartActionTutorial({
        isTutorialDone: false,
        isWwydDismissed: false,
        hasPriorVisit: false,
        hasPriorVotes: true,
        hasPublishedStories: false,
      })
    ).toBe(false);
    expect(
      shouldStartActionTutorial({
        isTutorialDone: false,
        isWwydDismissed: false,
        hasPriorVisit: false,
        hasPriorVotes: false,
        hasPublishedStories: true,
      })
    ).toBe(false);
  });

  it('persists tutorial completion flag in localStorage', () => {
    expect(readActionTutorialDone()).toBe(false);
    markActionTutorialDone();
    expect(readActionTutorialDone()).toBe(true);
    expect(window.localStorage.getItem(ACTION_TUTORIAL_DONE_KEY)).toBe('1');
  });

  it('initializes flame streak once on birth and does not overwrite it', () => {
    expect(readFlameStreak()).toBeNull();
    const first = recordFlameBirth(new Date('2026-12-29T10:00:00Z'));
    expect(first).toEqual({ count: 1, lastDayKey: '2026-12-29' });
    expect(window.localStorage.getItem(FLAME_STREAK_KEY)).toBeTruthy();

    const second = recordFlameBirth(new Date('2026-12-30T10:00:00Z'));
    expect(second).toEqual({ count: 1, lastDayKey: '2026-12-29' });
  });
});
