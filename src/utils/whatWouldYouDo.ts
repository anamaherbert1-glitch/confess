import { LanguageCode, Story, StoryCategory } from '../types';
import { computeEngagementHookScore, dedupeStories } from './userTaste';

export const WWYD_DISMISSED_KEY = 'confess_wwyd_done_v1';
export const WWYD_VOTES_KEY = 'confess_wwyd_votes_v1';
export const WWYD_MIN_READS_FOR_POPUP = 3;
export const WWYD_MIN_VOTES_FOR_POPUP = 2;

export type PollChoice = 'A' | 'B';

export interface StoryPollPrompt {
  question: string;
  optionA: string;
  optionB: string;
  phraseA: string;
  phraseB: string;
}

const FR_POLL_PROMPTS: Record<StoryCategory, StoryPollPrompt> = {
  amour: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu pardonnes',
    optionB: 'Tu pars',
    phraseA: 'de pardonner',
    phraseB: 'de partir',
  },
  famille: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu dis la vérité',
    optionB: 'Tu protèges ta famille',
    phraseA: 'de dire la vérité',
    phraseB: 'de protéger leur famille',
  },
  argent: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu prêtes encore',
    optionB: 'Plus jamais',
    phraseA: 'de prêter encore',
    phraseB: 'de ne plus jamais prêter',
  },
  triste: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu en parles',
    optionB: 'Tu gardes ça pour toi',
    phraseA: 'd’en parler',
    phraseB: 'de garder ça pour eux',
  },
  drole: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu assumes',
    optionB: 'Tu fais semblant de rien',
    phraseA: 'd’assumer',
    phraseB: 'de faire semblant de rien',
  },
  secrets: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu avoues tout',
    optionB: 'Tu gardes le secret',
    phraseA: 'de tout avouer',
    phraseB: 'de garder le secret',
  },
  nuit: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu réponds',
    optionB: 'Tu coupes ton téléphone',
    phraseA: 'de répondre',
    phraseB: 'de couper leur téléphone',
  },
  travail: {
    question: 'Tu aurais fait quoi ?',
    optionA: 'Tu confrontes',
    optionB: 'Tu laisses passer',
    phraseA: 'de confronter',
    phraseB: 'de laisser passer',
  },
};

const EN_POLL_PROMPTS: Record<StoryCategory, StoryPollPrompt> = {
  amour: {
    question: 'What would you have done?',
    optionA: 'You forgive',
    optionB: 'You leave',
    phraseA: 'to forgive',
    phraseB: 'to leave',
  },
  famille: {
    question: 'What would you have done?',
    optionA: 'Tell the truth',
    optionB: 'Protect your family',
    phraseA: 'to tell the truth',
    phraseB: 'to protect their family',
  },
  argent: {
    question: 'What would you have done?',
    optionA: 'Lend again',
    optionB: 'Never again',
    phraseA: 'to lend again',
    phraseB: 'never to lend again',
  },
  triste: {
    question: 'What would you have done?',
    optionA: 'Open up about it',
    optionB: 'Keep it inside',
    phraseA: 'to open up',
    phraseB: 'to keep it inside',
  },
  drole: {
    question: 'What would you have done?',
    optionA: 'Own it',
    optionB: 'Act like nothing happened',
    phraseA: 'to own it',
    phraseB: 'to act like nothing happened',
  },
  secrets: {
    question: 'What would you have done?',
    optionA: 'Confess everything',
    optionB: 'Keep the secret',
    phraseA: 'to confess everything',
    phraseB: 'to keep the secret',
  },
  nuit: {
    question: 'What would you have done?',
    optionA: 'Reply',
    optionB: 'Turn off your phone',
    phraseA: 'to reply',
    phraseB: 'to turn off their phone',
  },
  travail: {
    question: 'What would you have done?',
    optionA: 'Speak up',
    optionB: 'Let it go',
    phraseA: 'to speak up',
    phraseB: 'to let it go',
  },
};

export function getPollPromptForStory(story: Pick<Story, 'category'>, lang: LanguageCode): StoryPollPrompt {
  const dict = lang === 'EN' ? EN_POLL_PROMPTS : FR_POLL_PROMPTS;
  return dict[story.category] || dict.secrets;
}

export interface SplitStoryResult {
  opening: string;
  ending: string;
}

/**
 * Splits a confession cleanly into a compelling readable opening and a blurred ending
 * at a natural sentence or word boundary so the reader feels compelled to reveal the end.
 */
export function splitStoryPreview(rawText: string): SplitStoryResult {
  const text = (rawText || '').trim();
  if (!text) return { opening: '', ending: '' };

  if (text.length <= 90) {
    const words = text.split(/\s+/);
    const cut = Math.max(1, Math.ceil(words.length * 0.55));
    return {
      opening: words.slice(0, cut).join(' '),
      ending: words.slice(cut).join(' '),
    };
  }

  const minCut = Math.floor(text.length * 0.38);
  const idealCut = Math.floor(text.length * 0.5);
  const maxCut = Math.floor(text.length * 0.65);

  // Prefer breaking after a sentence punctuation mark near the middle
  let bestSentenceBreak = -1;
  for (let i = minCut; i <= maxCut; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if ((ch === '.' || ch === '!' || ch === '?' || ch === '…') && (!next || /\s/.test(next))) {
      if (
        bestSentenceBreak === -1 ||
        Math.abs(i - idealCut) < Math.abs(bestSentenceBreak - idealCut)
      ) {
        bestSentenceBreak = i + 1;
      }
    }
  }

  if (bestSentenceBreak > 0 && bestSentenceBreak < text.length - 20) {
    return {
      opening: text.slice(0, bestSentenceBreak).trim(),
      ending: text.slice(bestSentenceBreak).trim(),
    };
  }

  // Otherwise break on the closest whitespace near idealCut
  const spaceAfter = text.indexOf(' ', idealCut);
  const spaceBefore = text.lastIndexOf(' ', idealCut);
  const cut =
    spaceAfter !== -1 && spaceAfter <= maxCut
      ? spaceAfter
      : spaceBefore >= minCut
        ? spaceBefore
        : idealCut;

  return {
    opening: text.slice(0, cut).trim(),
    ending: text.slice(cut).trim(),
  };
}

/**
 * Selects unique, strong, high-engagement stories ordered so the most reacted-to
 * confessions appear first in the full-screen "Tu aurais fait quoi ?" vertical feed.
 */
export function buildHookFeedStories(stories: Story[], lang: LanguageCode): Story[] {
  const target = lang.toUpperCase();
  const langFiltered = stories.filter((s) => {
    if (!s || s.isHidden) return false;
    const primary = (s.lang || '').toUpperCase();
    const secondary = (s.langue || '').toUpperCase();
    return primary === target || secondary === target;
  });

  const deduped = dedupeStories(langFiltered);
  const strong = deduped.filter(
    (s) => (s.title || '').trim().length >= 3 && (s.text || '').trim().length >= 60
  );
  const pool =
    strong.length > 0
      ? strong
      : deduped.filter((s) => (s.title || '').trim().length >= 3 && (s.text || '').trim().length >= 30);
  const finalPool = pool.length > 0 ? pool : deduped;

  return [...finalPool].sort(
    (a, b) => computeEngagementHookScore(b) - computeEngagementHookScore(a)
  );
}

export function computePollPercentages(
  countA: number,
  countB: number
): { pctA: number; pctB: number; total: number } {
  const safeA = Math.max(0, Math.round(countA || 0));
  const safeB = Math.max(0, Math.round(countB || 0));
  const total = safeA + safeB;
  if (total === 0) return { pctA: 0, pctB: 0, total: 0 };
  const pctA = Math.round((safeA / total) * 100);
  return { pctA, pctB: 100 - pctA, total };
}

export function formatPollSummarySentence(
  prompt: StoryPollPrompt,
  counts: { countA: number; countB: number },
  userChoice: PollChoice,
  lang: LanguageCode
): string {
  const { pctA, pctB } = computePollPercentages(counts.countA, counts.countB);
  const pickedPct = userChoice === 'A' ? pctA : pctB;
  const pickedPhrase = userChoice === 'A' ? prompt.phraseA : prompt.phraseB;
  if (lang === 'EN') {
    return `${pickedPct}% chose ${pickedPhrase}`;
  }
  return `${pickedPct} % ont choisi ${pickedPhrase}`;
}

export function readTotalStoryReactions(story: Story): number {
  const r = story.reactions || { love: 0, laugh: 0, sad: 0, hug: 0 };
  return (r.love || 0) + (r.laugh || 0) + (r.sad || 0) + (r.hug || 0);
}

export function readStoryCommentsCount(story: Story): number {
  if (typeof story.commentsCount === 'number' && Number.isFinite(story.commentsCount)) {
    return Math.max(0, story.commentsCount);
  }
  return story.comments?.length || 0;
}

export function readWwydDismissed(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(WWYD_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWwydDismissed(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WWYD_DISMISSED_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function readLocalPollVotes(): Record<string, PollChoice> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(WWYD_VOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, PollChoice> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value === 'A' || value === 'B') clean[key] = value;
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveLocalPollVote(storyId: string, choice: PollChoice): Record<string, PollChoice> {
  const current = readLocalPollVotes();
  if (current[storyId]) return current;
  const next = { ...current, [storyId]: choice };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WWYD_VOTES_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
  return next;
}
