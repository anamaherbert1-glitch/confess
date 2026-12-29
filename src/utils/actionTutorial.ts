import { LanguageCode } from '../types';

export const ACTION_TUTORIAL_DONE_KEY = 'confess_tutorial_done_v1';
export const FLAME_STREAK_KEY = 'confess_flame_streak_v1';

export type ActionTutorialStep = 1 | 2 | 3 | 4 | 'done';

export interface TutorialEligibilityInput {
  isTutorialDone: boolean;
  isWwydDismissed: boolean;
  hasPriorVisit: boolean;
  hasPriorVotes: boolean;
  hasPublishedStories: boolean;
}

export interface FlameStreakData {
  count: number;
  lastDayKey: string;
}

export interface ActionTutorialCopy {
  step1: string;
  step2: string;
  step3: string;
  step4: string;
  nextLabel: string;
  finishLabel: string;
  skipLabel: string;
}

export const ACTION_TUTORIAL_COPY: Record<LanguageCode, ActionTutorialCopy> = {
  FR: {
    step1: 'La fin est cachée. Touche pour la lire.',
    step2: 'À sa place, tu aurais fait quoi ? Vote, le verdict tombe après.',
    step3: "Ici, tu lâches ta confess. Anonyme, personne ne saura que c'est toi.",
    step4: 'Ta flamme vient de naître. Reviens chaque jour pour ne pas la perdre.',
    nextLabel: 'Suivant',
    finishLabel: "C'est parti",
    skipLabel: 'Passer',
  },
  EN: {
    step1: 'The ending is hidden. Tap to read it.',
    step2: 'What would you have done? Vote to reveal the verdict.',
    step3: 'Drop your secret here. Anonymous, nobody will know it is you.',
    step4: 'Your flame was just lit. Come back every day to keep it alive.',
    nextLabel: 'Next',
    finishLabel: "Let's go",
    skipLabel: 'Skip',
  },
};

export function formatUtcDayKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Shows the 4-step action tutorial ONLY for brand-new visitors — never for returning ones.
 * NOTE: Never pass profile.readStoryIds.length because DEFAULT_PROFILE seeds default IDs.
 */
export function shouldStartActionTutorial(input: TutorialEligibilityInput): boolean {
  return (
    !input.isTutorialDone &&
    !input.isWwydDismissed &&
    !input.hasPriorVisit &&
    !input.hasPriorVotes &&
    !input.hasPublishedStories
  );
}

export function readActionTutorialDone(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(ACTION_TUTORIAL_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markActionTutorialDone(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ACTION_TUTORIAL_DONE_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function readFlameStreak(): FlameStreakData | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(FLAME_STREAK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FlameStreakData>;
    if (
      typeof parsed?.count === 'number' &&
      Number.isFinite(parsed.count) &&
      parsed.count >= 1 &&
      typeof parsed.lastDayKey === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastDayKey)
    ) {
      return { count: Math.floor(parsed.count), lastDayKey: parsed.lastDayKey };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Initializes the visitor's daily flame streak on day 1 if it doesn't exist yet.
 */
export function recordFlameBirth(now: Date = new Date()): FlameStreakData {
  const existing = readFlameStreak();
  if (existing) return existing;
  const fresh: FlameStreakData = {
    count: 1,
    lastDayKey: formatUtcDayKey(now),
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(FLAME_STREAK_KEY, JSON.stringify(fresh));
    }
  } catch {
    // ignore storage errors
  }
  return fresh;
}
