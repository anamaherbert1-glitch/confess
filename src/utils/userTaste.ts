import { CategoryId, LanguageCode, Story, StoryCategory } from '../types';
import { classifyConfession } from './classifier';

export type TasteLanguage = 'fr' | 'en' | 'es' | 'pt' | 'ar' | 'zh';
export type TasteIntention = 'pleurer' | 'rire' | 'vider' | 'lire' | 'ecouter';
export type TasteMood = 'triste' | 'detendu' | 'pensif' | 'secret' | 'curieux';

export type TasteCategory =
  | 'Amour'
  | 'Famille'
  | 'Drôle'
  | 'Triste'
  | 'Secret'
  | 'Argent'
  | 'Travail'
  | 'École'
  | 'Amitié'
  | 'Nuit';

export type TasteEmotion = 'tristesse' | 'joie' | 'honte' | 'colere';

export interface UserTaste {
  langue: TasteLanguage;
  intention: TasteIntention;
  humeur: TasteMood;
  scoresCategories: Record<TasteCategory, number>;
  scoresEmotions: Record<TasteEmotion, number>;
  prefereVocal: boolean;
  histoiresVues: string[];
  histoiresLikees: string[];
  // Persistence & lifecycle metadata
  onboardingCompleted: boolean;
  lastActiveAt: number;
  lastDecayAt: number;
  lastReturnPromptAt: number;
  returnPromptCount: number;
  dislikedIds: string[];
  likedTags: string[];
  vocalListenCount: number;
}

export type TasteAction =
  | 'like'
  | 'moiAussi'
  | 'comment'
  | 'share'
  | 'vocal80'
  | 'readFull'
  | 'fastScroll'
  | 'notInterested'
  | 'report'
  | 'rubriqueClick'
  | 'markSeen';

export interface FeedItemWithReason {
  key: string;
  story: Story;
  bucket: 'personalized' | 'discovery' | 'trending';
  score: number;
  reasonBadge?: string;
}

export const TASTE_STORAGE_KEY = 'confess_user_taste_v1';

export const TASTE_CATEGORIES: TasteCategory[] = [
  'Amour',
  'Famille',
  'Drôle',
  'Triste',
  'Secret',
  'Argent',
  'Travail',
  'École',
  'Amitié',
  'Nuit',
];

export const TASTE_EMOTIONS: TasteEmotion[] = ['tristesse', 'joie', 'honte', 'colere'];

export const MAX_SEEN_IDS = 180;
export const MAX_LIKED_IDS = 100;
export const MAX_DISLIKED_IDS = 80;
export const MAX_LIKED_TAGS = 40;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

export const ZERO_CATEGORY_SCORES: Record<TasteCategory, number> = {
  Amour: 0,
  Famille: 0,
  Drôle: 0,
  Triste: 0,
  Secret: 0,
  Argent: 0,
  Travail: 0,
  École: 0,
  Amitié: 0,
  Nuit: 0,
};

export const ZERO_EMOTION_SCORES: Record<TasteEmotion, number> = {
  tristesse: 0,
  joie: 0,
  honte: 0,
  colere: 0,
};

export const DEFAULT_USER_TASTE: UserTaste = {
  langue: 'fr',
  intention: 'lire',
  humeur: 'curieux',
  scoresCategories: { ...ZERO_CATEGORY_SCORES },
  scoresEmotions: { ...ZERO_EMOTION_SCORES },
  prefereVocal: false,
  histoiresVues: [],
  histoiresLikees: [],
  onboardingCompleted: false,
  lastActiveAt: Date.now(),
  lastDecayAt: Date.now(),
  lastReturnPromptAt: 0,
  returnPromptCount: 0,
  dislikedIds: [],
  likedTags: [],
  vocalListenCount: 0,
};

// Map app route/filter category IDs to taste category keys
export function mapStoryCategoryToTaste(cat: CategoryId | StoryCategory): TasteCategory | null {
  switch (cat) {
    case 'amour':
      return 'Amour';
    case 'famille':
      return 'Famille';
    case 'drole':
      return 'Drôle';
    case 'triste':
      return 'Triste';
    case 'secrets':
      return 'Secret';
    case 'argent':
      return 'Argent';
    case 'travail':
      return 'Travail';
    case 'nuit':
      return 'Nuit';
    default:
      return null;
  }
}

export function mapClassifiedToTasteCategory(raw: string | undefined, fallback: StoryCategory): TasteCategory | null {
  if (raw && (TASTE_CATEGORIES as string[]).includes(raw)) {
    return raw as TasteCategory;
  }
  return mapStoryCategoryToTaste(fallback);
}

export function mapEmotionToTaste(raw: string | undefined): TasteEmotion | null {
  if (!raw) return null;
  const low = raw.toLowerCase();
  if (low === 'tristesse' || low === 'sad') return 'tristesse';
  if (low === 'joie' || low === 'joy') return 'joie';
  if (low === 'honte' || low === 'shame') return 'honte';
  if (low === 'colère' || low === 'colere' || low === 'anger') return 'colere';
  return null;
}

export function mapLangCodeToTaste(lang: LanguageCode): TasteLanguage {
  return lang.toLowerCase() as TasteLanguage;
}

export function mapTasteLangToCode(lang: TasteLanguage): LanguageCode {
  return lang.toUpperCase() as LanguageCode;
}

// Adjacent categories used for the 20% discovery bucket
const ADJACENT_CATEGORIES: Record<TasteCategory, TasteCategory[]> = {
  Amour: ['Amitié', 'Secret', 'Nuit'],
  Famille: ['Amour', 'Triste', 'Argent'],
  Drôle: ['Amitié', 'Travail', 'École'],
  Triste: ['Nuit', 'Famille', 'Amour'],
  Secret: ['Nuit', 'Amour', 'Amitié'],
  Argent: ['Travail', 'Famille', 'Secret'],
  Travail: ['Argent', 'Drôle', 'Nuit'],
  École: ['Amitié', 'Drôle', 'Famille'],
  Amitié: ['Amour', 'Secret', 'École'],
  Nuit: ['Triste', 'Secret', 'Amour'],
};

// Emotional tone bucket used for alternating heavy & light stories
const HEAVY_CATEGORIES: Set<TasteCategory> = new Set(['Triste', 'Famille', 'Argent']);
const LIGHT_CATEGORIES: Set<TasteCategory> = new Set(['Drôle', 'Amitié', 'École']);

function isHeavyStory(cat: TasteCategory | null, emo: TasteEmotion | null): boolean {
  if (emo === 'tristesse' || emo === 'colere') return true;
  if (emo === 'joie') return false;
  return cat ? HEAVY_CATEGORIES.has(cat) : false;
}

function isLightStory(cat: TasteCategory | null, emo: TasteEmotion | null): boolean {
  if (emo === 'joie') return true;
  return cat ? LIGHT_CATEGORIES.has(cat) : false;
}

function roundScore(n: number): number {
  const clamped = Math.max(0, Math.min(500, n));
  return Math.round(clamped * 100) / 100;
}

function pushUniqueCapped(list: string[], id: string, max: number): string[] {
  if (!id) return list.slice(-max);
  const clean = id.slice(0, 64);
  if (list.includes(clean)) {
    return list;
  }
  const next = [...list, clean];
  return next.length > max ? next.slice(next.length - max) : next;
}

// Cache offline classification results for legacy/sample stories without stored tags
const metaCache = new Map<
  string,
  { category: TasteCategory | null; emotion: TasteEmotion | null; tags: string[] }
>();

export function getStoryTasteMeta(story: Story): {
  category: TasteCategory | null;
  emotion: TasteEmotion | null;
  tags: string[];
} {
  const hasStored =
    Boolean(story.detectedCategory && story.detectedCategory !== 'Autre') ||
    Boolean(story.emotion && story.emotion !== 'neutre') ||
    Boolean(story.tags && story.tags.length > 0);

  if (hasStored) {
    return {
      category: mapClassifiedToTasteCategory(story.detectedCategory, story.category),
      emotion: mapEmotionToTaste(story.emotion),
      tags: (story.tags || []).map((t) => t.toLowerCase().trim()).filter(Boolean),
    };
  }

  const cached = metaCache.get(story.id);
  if (cached) return cached;

  const classified = classifyConfession(story.title, story.text);
  const computed = {
    category: mapClassifiedToTasteCategory(classified.category, story.category),
    emotion: mapEmotionToTaste(classified.emotion),
    tags: classified.tags.map((t) => t.toLowerCase().trim()).filter(Boolean),
  };
  metaCache.set(story.id, computed);
  return computed;
}

export function normalizeUserTaste(raw: Partial<UserTaste> | null | undefined): UserTaste {
  const now = Date.now();
  const baseScoresCat: Record<TasteCategory, number> = { ...ZERO_CATEGORY_SCORES };
  if (raw?.scoresCategories) {
    for (const cat of TASTE_CATEGORIES) {
      const val = Number(raw.scoresCategories[cat]);
      baseScoresCat[cat] = Number.isFinite(val) ? roundScore(val) : 0;
    }
  }
  const baseScoresEmo: Record<TasteEmotion, number> = { ...ZERO_EMOTION_SCORES };
  if (raw?.scoresEmotions) {
    for (const emo of TASTE_EMOTIONS) {
      const val = Number(raw.scoresEmotions[emo]);
      baseScoresEmo[emo] = Number.isFinite(val) ? roundScore(val) : 0;
    }
  }

  const cleanList = (arr: unknown, max: number): string[] => {
    if (!Array.isArray(arr)) return [];
    const out: string[] = [];
    for (const item of arr) {
      if (typeof item === 'string' && item.trim()) {
        const val = item.trim().slice(0, 64);
        if (!out.includes(val)) out.push(val);
      }
    }
    return out.length > max ? out.slice(out.length - max) : out;
  };

  const validLangs: TasteLanguage[] = ['fr', 'en', 'es', 'pt', 'ar', 'zh'];
  const validIntentions: TasteIntention[] = ['pleurer', 'rire', 'vider', 'lire', 'ecouter'];
  const validMoods: TasteMood[] = ['triste', 'detendu', 'pensif', 'secret', 'curieux'];

  return {
    langue: raw?.langue && validLangs.includes(raw.langue) ? raw.langue : 'fr',
    intention:
      raw?.intention && validIntentions.includes(raw.intention) ? raw.intention : 'lire',
    humeur: raw?.humeur && validMoods.includes(raw.humeur) ? raw.humeur : 'curieux',
    scoresCategories: baseScoresCat,
    scoresEmotions: baseScoresEmo,
    prefereVocal: Boolean(raw?.prefereVocal),
    histoiresVues: cleanList(raw?.histoiresVues, MAX_SEEN_IDS),
    histoiresLikees: cleanList(raw?.histoiresLikees, MAX_LIKED_IDS),
    onboardingCompleted: Boolean(raw?.onboardingCompleted),
    lastActiveAt: Number.isFinite(raw?.lastActiveAt) ? Number(raw?.lastActiveAt) : now,
    lastDecayAt: Number.isFinite(raw?.lastDecayAt) ? Number(raw?.lastDecayAt) : now,
    lastReturnPromptAt: Number.isFinite(raw?.lastReturnPromptAt)
      ? Number(raw?.lastReturnPromptAt)
      : 0,
    returnPromptCount: Number.isFinite(raw?.returnPromptCount)
      ? Math.max(0, Math.floor(Number(raw?.returnPromptCount)))
      : 0,
    dislikedIds: cleanList(raw?.dislikedIds, MAX_DISLIKED_IDS),
    likedTags: cleanList(raw?.likedTags, MAX_LIKED_TAGS),
    vocalListenCount: Number.isFinite(raw?.vocalListenCount)
      ? Math.max(0, Math.floor(Number(raw?.vocalListenCount)))
      : 0,
  };
}

/** Applies 1% daily decay to all category and emotion scores. */
export function applyDailyDecay(taste: UserTaste, now = Date.now()): UserTaste {
  const lastDecay = taste.lastDecayAt || now;
  const elapsedDays = Math.floor((now - lastDecay) / DAY_MS);
  if (elapsedDays <= 0) return taste;

  const factor = Math.pow(0.99, Math.min(elapsedDays, 365));
  const nextCategories = { ...taste.scoresCategories };
  for (const cat of TASTE_CATEGORIES) {
    nextCategories[cat] = roundScore(nextCategories[cat] * factor);
  }
  const nextEmotions = { ...taste.scoresEmotions };
  for (const emo of TASTE_EMOTIONS) {
    nextEmotions[emo] = roundScore(nextEmotions[emo] * factor);
  }

  return {
    ...taste,
    scoresCategories: nextCategories,
    scoresEmotions: nextEmotions,
    lastDecayAt: lastDecay + elapsedDays * DAY_MS,
  };
}

export function loadUserTasteLocal(): UserTaste {
  try {
    const raw = localStorage.getItem(TASTE_STORAGE_KEY);
    if (!raw) return normalizeUserTaste(DEFAULT_USER_TASTE);
    const parsed = JSON.parse(raw) as Partial<UserTaste>;
    return applyDailyDecay(normalizeUserTaste(parsed));
  } catch {
    return normalizeUserTaste(DEFAULT_USER_TASTE);
  }
}

export function saveUserTasteLocal(taste: UserTaste): void {
  try {
    localStorage.setItem(TASTE_STORAGE_KEY, JSON.stringify(taste));
  } catch {
    // Ignore localStorage quota failures
  }
}

export function sanitizeTasteForFirestore(taste: UserTaste): UserTaste {
  return normalizeUserTaste(taste);
}

/** Merge remote and local taste cleanly, keeping newest activity and union of seen/liked/disliked IDs. */
export function mergeUserTaste(local: UserTaste, remote: Partial<UserTaste>): UserTaste {
  const cleanRemote = normalizeUserTaste(remote);
  const newest = cleanRemote.lastActiveAt >= local.lastActiveAt ? cleanRemote : local;
  const older = cleanRemote.lastActiveAt >= local.lastActiveAt ? local : cleanRemote;

  const mergedSeen = Array.from(
    new Set([...older.histoiresVues, ...newest.histoiresVues])
  ).slice(-MAX_SEEN_IDS);
  const mergedLiked = Array.from(
    new Set([...older.histoiresLikees, ...newest.histoiresLikees])
  ).slice(-MAX_LIKED_IDS);
  const mergedDisliked = Array.from(
    new Set([...older.dislikedIds, ...newest.dislikedIds])
  ).slice(-MAX_DISLIKED_IDS);
  const mergedTags = Array.from(
    new Set([...older.likedTags, ...newest.likedTags])
  ).slice(-MAX_LIKED_TAGS);

  return applyDailyDecay({
    ...newest,
    onboardingCompleted: local.onboardingCompleted || cleanRemote.onboardingCompleted,
    histoiresVues: mergedSeen,
    histoiresLikees: mergedLiked,
    dislikedIds: mergedDisliked,
    likedTags: mergedTags,
    vocalListenCount: Math.max(local.vocalListenCount, cleanRemote.vocalListenCount),
    returnPromptCount: Math.max(local.returnPromptCount, cleanRemote.returnPromptCount),
    lastReturnPromptAt: Math.max(local.lastReturnPromptAt, cleanRemote.lastReturnPromptAt),
  });
}

/**
 * Initial questionnaire scoring per specification:
 * - Selected category = +10
 * - Intention: pleurer -> Triste +10 & tristesse +10; rire -> Drôle +10;
 *   vider -> Secret +10; ecouter -> prefereVocal true
 * - Mood adds a gentle boost matching current feeling
 */
export function buildInitialTasteFromOnboarding(params: {
  langue: TasteLanguage;
  intention: TasteIntention;
  humeur: TasteMood;
  categories: TasteCategory[];
  prefereVocal: boolean;
}): UserTaste {
  const now = Date.now();
  const scoresCategories: Record<TasteCategory, number> = { ...ZERO_CATEGORY_SCORES };
  const scoresEmotions: Record<TasteEmotion, number> = { ...ZERO_EMOTION_SCORES };

  for (const cat of params.categories) {
    scoresCategories[cat] = roundScore(scoresCategories[cat] + 10);
  }

  if (params.intention === 'pleurer') {
    scoresCategories.Triste = roundScore(scoresCategories.Triste + 10);
    scoresEmotions.tristesse = roundScore(scoresEmotions.tristesse + 10);
  } else if (params.intention === 'rire') {
    scoresCategories.Drôle = roundScore(scoresCategories.Drôle + 10);
    scoresEmotions.joie = roundScore(scoresEmotions.joie + 6);
  } else if (params.intention === 'vider') {
    scoresCategories.Secret = roundScore(scoresCategories.Secret + 10);
    scoresEmotions.honte = roundScore(scoresEmotions.honte + 4);
  }

  if (params.humeur === 'triste') {
    scoresCategories.Triste = roundScore(scoresCategories.Triste + 4);
    scoresEmotions.tristesse = roundScore(scoresEmotions.tristesse + 6);
  } else if (params.humeur === 'detendu') {
    scoresCategories.Drôle = roundScore(scoresCategories.Drôle + 4);
    scoresEmotions.joie = roundScore(scoresEmotions.joie + 6);
  } else if (params.humeur === 'pensif') {
    scoresCategories.Nuit = roundScore(scoresCategories.Nuit + 5);
    scoresCategories.Famille = roundScore(scoresCategories.Famille + 3);
  } else if (params.humeur === 'secret') {
    scoresCategories.Secret = roundScore(scoresCategories.Secret + 5);
    scoresEmotions.honte = roundScore(scoresEmotions.honte + 4);
  } else if (params.humeur === 'curieux') {
    scoresCategories.Amour = roundScore(scoresCategories.Amour + 3);
    scoresCategories.Secret = roundScore(scoresCategories.Secret + 3);
  }

  const prefereVocal = params.prefereVocal || params.intention === 'ecouter';

  return {
    langue: params.langue,
    intention: params.intention,
    humeur: params.humeur,
    scoresCategories,
    scoresEmotions,
    prefereVocal,
    histoiresVues: [],
    histoiresLikees: [],
    onboardingCompleted: true,
    lastActiveAt: now,
    lastDecayAt: now,
    lastReturnPromptAt: now,
    returnPromptCount: 0,
    dislikedIds: [],
    likedTags: [],
    vocalListenCount: 0,
  };
}

export function applyReturnQuestionAnswer(
  taste: UserTaste,
  update: {
    humeur?: TasteMood;
    intention?: TasteIntention;
    categoryBoost?: TasteCategory;
    prefereVocal?: boolean;
  }
): UserTaste {
  const now = Date.now();
  const next = applyDailyDecay(taste, now);
  const scoresCategories = { ...next.scoresCategories };
  const scoresEmotions = { ...next.scoresEmotions };

  if (update.categoryBoost) {
    scoresCategories[update.categoryBoost] = roundScore(
      scoresCategories[update.categoryBoost] + 6
    );
  }

  if (update.humeur === 'triste') {
    scoresCategories.Triste = roundScore(scoresCategories.Triste + 5);
    scoresEmotions.tristesse = roundScore(scoresEmotions.tristesse + 5);
  } else if (update.humeur === 'detendu') {
    scoresCategories.Drôle = roundScore(scoresCategories.Drôle + 5);
    scoresEmotions.joie = roundScore(scoresEmotions.joie + 5);
  } else if (update.humeur === 'pensif') {
    scoresCategories.Nuit = roundScore(scoresCategories.Nuit + 5);
  } else if (update.humeur === 'secret') {
    scoresCategories.Secret = roundScore(scoresCategories.Secret + 5);
    scoresEmotions.honte = roundScore(scoresEmotions.honte + 4);
  }

  if (update.intention === 'pleurer') {
    scoresCategories.Triste = roundScore(scoresCategories.Triste + 6);
    scoresEmotions.tristesse = roundScore(scoresEmotions.tristesse + 6);
  } else if (update.intention === 'rire') {
    scoresCategories.Drôle = roundScore(scoresCategories.Drôle + 6);
    scoresEmotions.joie = roundScore(scoresEmotions.joie + 6);
  } else if (update.intention === 'vider') {
    scoresCategories.Secret = roundScore(scoresCategories.Secret + 6);
  }

  return {
    ...next,
    humeur: update.humeur || next.humeur,
    intention: update.intention || next.intention,
    prefereVocal:
      typeof update.prefereVocal === 'boolean' ? update.prefereVocal : next.prefereVocal,
    scoresCategories,
    scoresEmotions,
    lastActiveAt: now,
    lastReturnPromptAt: now,
    returnPromptCount: next.returnPromptCount + 1,
  };
}

export function shouldShowReturnPrompt(taste: UserTaste, now = Date.now()): boolean {
  if (!taste.onboardingCompleted) return false;
  const inactiveLongEnough = now - taste.lastActiveAt > DAY_MS;
  const notPromptedRecently = now - taste.lastReturnPromptAt > DAY_MS;
  return inactiveLongEnough && notPromptedRecently;
}

/** Update userTaste after any user interaction, applying 1% daily decay first. */
export function recordTasteAction(
  current: UserTaste,
  action: TasteAction,
  story?: Story,
  categoryOverride?: TasteCategory
): UserTaste {
  const now = Date.now();
  const base = applyDailyDecay(current, now);
  const scoresCategories = { ...base.scoresCategories };
  const scoresEmotions = { ...base.scoresEmotions };
  let histoiresVues = base.histoiresVues;
  let histoiresLikees = base.histoiresLikees;
  let dislikedIds = base.dislikedIds;
  let likedTags = base.likedTags;
  let prefereVocal = base.prefereVocal;
  let vocalListenCount = base.vocalListenCount;

  const meta = story ? getStoryTasteMeta(story) : null;
  const targetCat = categoryOverride || meta?.category || null;
  const targetEmo = meta?.emotion || null;

  const addDelta = (delta: number) => {
    if (targetCat) {
      scoresCategories[targetCat] = roundScore(scoresCategories[targetCat] + delta);
    }
    if (targetEmo) {
      scoresEmotions[targetEmo] = roundScore(scoresEmotions[targetEmo] + delta);
    }
  };

  switch (action) {
    case 'like':
      addDelta(3);
      if (story) {
        histoiresLikees = pushUniqueCapped(histoiresLikees, story.id, MAX_LIKED_IDS);
        for (const tag of meta?.tags || []) {
          likedTags = pushUniqueCapped(likedTags, tag, MAX_LIKED_TAGS);
        }
      }
      break;
    case 'moiAussi':
      addDelta(5);
      if (story) {
        histoiresLikees = pushUniqueCapped(histoiresLikees, story.id, MAX_LIKED_IDS);
        for (const tag of meta?.tags || []) {
          likedTags = pushUniqueCapped(likedTags, tag, MAX_LIKED_TAGS);
        }
      }
      break;
    case 'comment':
      addDelta(4);
      break;
    case 'share':
      addDelta(5);
      break;
    case 'vocal80':
      addDelta(4);
      vocalListenCount += 1;
      prefereVocal = true;
      break;
    case 'readFull':
      addDelta(2);
      if (story) {
        histoiresVues = pushUniqueCapped(histoiresVues, story.id, MAX_SEEN_IDS);
      }
      break;
    case 'fastScroll':
      addDelta(-2);
      break;
    case 'notInterested':
    case 'report':
      addDelta(-10);
      if (story) {
        dislikedIds = pushUniqueCapped(dislikedIds, story.id, MAX_DISLIKED_IDS);
        histoiresVues = pushUniqueCapped(histoiresVues, story.id, MAX_SEEN_IDS);
      }
      break;
    case 'rubriqueClick':
      if (targetCat) {
        scoresCategories[targetCat] = roundScore(scoresCategories[targetCat] + 2);
      }
      break;
    case 'markSeen':
      if (story) {
        histoiresVues = pushUniqueCapped(histoiresVues, story.id, MAX_SEEN_IDS);
      }
      break;
  }

  return {
    ...base,
    scoresCategories,
    scoresEmotions,
    prefereVocal,
    histoiresVues,
    histoiresLikees,
    dislikedIds,
    likedTags,
    vocalListenCount,
    lastActiveAt: now,
  };
}

function getStoryAgeMs(story: Story, now: number): number {
  if (story.createdAtMs && Number.isFinite(story.createdAtMs)) {
    return Math.max(0, now - story.createdAtMs);
  }
  return Math.max(0, (story.createdAtMinutesAgo || 0) * 60000);
}

function getTotalReactions(story: Story): number {
  return (
    story.reactions.love +
    story.reactions.laugh +
    story.reactions.sad +
    story.reactions.hug
  );
}

function getPopularityScore(story: Story): number {
  const weighted =
    Math.max(0, story.views) +
    getTotalReactions(story) * 5 +
    Math.max(0, story.meTooCount) * 10;
  return Math.log(Math.max(1, weighted));
}

function getFreshnessBonus(story: Story, now: number): number {
  const age = getStoryAgeMs(story, now);
  if (age < DAY_MS) return 20;
  if (age < WEEK_MS) return 10;
  return 0;
}

/**
 * Exact story scoring formula:
 *  scoresCategories[cat] * 3
 *  + scoresEmotions[emo] * 2
 *  + matchingTagsCount * 4
 *  + (prefereVocal && story.isAudio ? 15 : 0)
 *  + log(views + reactions*5 + moiAussi*10)
 *  + freshness (<24h: +20, <7d: +10)
 *  - (alreadySeen ? 100 : 0)
 *  - (sameAuthorAsLast3 ? 20 : 0)
 */
export function scoreStoryForUser(
  story: Story,
  taste: UserTaste,
  likedTagsSet: Set<string>,
  recentAuthors: string[],
  now = Date.now(),
  vocalBonusWeight = 15
): { score: number; sharedTags: number; category: TasteCategory | null; emotion: TasteEmotion | null } {
  const meta = getStoryTasteMeta(story);
  const catScore = meta.category ? (taste.scoresCategories[meta.category] || 0) * 3 : 0;
  const emoScore = meta.emotion ? (taste.scoresEmotions[meta.emotion] || 0) * 2 : 0;

  let sharedTags = 0;
  for (const tag of meta.tags) {
    if (likedTagsSet.has(tag)) sharedTags += 1;
  }
  const tagScore = sharedTags * 4;
  const vocalBonus = taste.prefereVocal && story.isAudio ? vocalBonusWeight : 0;
  const popularity = getPopularityScore(story);
  const freshness = getFreshnessBonus(story, now);
  const seenPenalty = taste.histoiresVues.includes(story.id) ? 100 : 0;
  const authorPenalty =
    story.author &&
    !story.isAnonymous &&
    recentAuthors.slice(-3).includes(story.author)
      ? 20
      : story.authorId && recentAuthors.slice(-3).includes(story.authorId)
        ? 20
        : 0;

  const score =
    catScore + emoScore + tagScore + vocalBonus + popularity + freshness - seenPenalty - authorPenalty;

  return { score, sharedTags, category: meta.category, emotion: meta.emotion };
}

function getTopPreferredCategories(taste: UserTaste): TasteCategory[] {
  return [...TASTE_CATEGORIES]
    .filter((c) => taste.scoresCategories[c] > 0)
    .sort((a, b) => taste.scoresCategories[b] - taste.scoresCategories[a]);
}

/**
 * Smart interleaving for the Home feed:
 * - Never 3 stories of the same category in a row
 * - Alternate text & vocal when available
 * - Alternate heavy/triste & light/positive when available
 * - Soft author diversity (penalize same author in last 3)
 */
function smartInterleave(candidates: FeedItemWithReason[], targetCount: number): FeedItemWithReason[] {
  const remaining = [...candidates];
  const result: FeedItemWithReason[] = [];

  while (result.length < targetCount && remaining.length > 0) {
    const last1 = result[result.length - 1];
    const last2 = result[result.length - 2];
    const lastCat1 = last1 ? getStoryTasteMeta(last1.story).category : null;
    const lastCat2 = last2 ? getStoryTasteMeta(last2.story).category : null;
    const lastWasAudio = last1?.story.isAudio ?? null;
    const last1Meta = last1 ? getStoryTasteMeta(last1.story) : null;
    const lastWasHeavy = last1Meta ? isHeavyStory(last1Meta.category, last1Meta.emotion) : false;
    const lastWasLight = last1Meta ? isLightStory(last1Meta.category, last1Meta.emotion) : false;
    const recentAuthors = result
      .slice(-3)
      .map((r) => r.story.authorId || (r.story.isAnonymous ? '' : r.story.author))
      .filter(Boolean);

    let bestIdx = 0;
    let bestAdjusted = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const item = remaining[i];
      const meta = getStoryTasteMeta(item.story);
      let adj = item.score;

      // Hard rule: strongly avoid 3 of the same category in a row
      if (meta.category && lastCat1 === meta.category && lastCat2 === meta.category) {
        adj -= 1000;
      }

      // Soft author penalty inside last 3
      const authorKey = item.story.authorId || (item.story.isAnonymous ? '' : item.story.author);
      if (authorKey && recentAuthors.includes(authorKey)) {
        adj -= 20;
      }

      // Alternate text and vocal
      if (lastWasAudio !== null && item.story.isAudio !== lastWasAudio) {
        adj += 8;
      }

      // Alternate triste/heavy and léger/positive
      if (lastWasHeavy && isLightStory(meta.category, meta.emotion)) {
        adj += 10;
      } else if (lastWasHeavy && isHeavyStory(meta.category, meta.emotion)) {
        adj -= 6;
      } else if (lastWasLight && isHeavyStory(meta.category, meta.emotion)) {
        adj += 5;
      }

      // Small preference to keep intended bucket order smoothly
      if (adj > bestAdjusted) {
        bestAdjusted = adj;
        bestIdx = i;
      }
    }

    result.push(remaining.splice(bestIdx, 1)[0]);
  }

  return result;
}

/**
 * Builds the personalized Home (Accueil) feed:
 * - Filters out hidden & disliked stories
 * - Never re-shows already seen stories when unseen stories exist
 * - Mix: 70% personalized (top scoreHistoire), 20% discovery, 10% trending in user's language (last 24h)
 * - Smart interleaving + subtle transparent reason badges on select cards
 */
export function buildPersonalizedHomeFeed(
  allStories: Story[],
  taste: UserTaste,
  options?: {
    maxItems?: number;
    searchQuery?: string;
    algoWeights?: {
      personalizedPct?: number;
      discoveryPct?: number;
      trendingPct?: number;
      vocalBonus?: number;
    };
  }
): FeedItemWithReason[] {
  const now = Date.now();
  const q = (options?.searchQuery || '').trim().toLowerCase();
  const dislikedSet = new Set(taste.dislikedIds);
  const seenSet = new Set(taste.histoiresVues);
  const likedTagsSet = new Set(taste.likedTags.map((t) => t.toLowerCase()));
  const vocalBonusWeight = options?.algoWeights?.vocalBonus ?? 15;
  const pPct = options?.algoWeights?.personalizedPct ?? 70;
  const dPct = options?.algoWeights?.discoveryPct ?? 20;
  const tPct = options?.algoWeights?.trendingPct ?? 10;
  const totalPct = Math.max(1, pPct + dPct + tPct);

  // Base visible pool excluding hidden and disliked stories
  const visiblePool = allStories.filter((s) => {
    if (s.isHidden || dislikedSet.has(s.id)) return false;
    if (q) {
      const hay = `${s.title} ${s.text} ${s.author} ${s.category} ${s.lang}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (visiblePool.length === 0) return [];

  // Never repeat already-seen stories on Accueil (if all are seen, fall back gracefully with low score)
  const unseenPool = visiblePool.filter((s) => !seenSet.has(s.id));
  const workingPool = unseenPool.length > 0 ? unseenPool : visiblePool;

  const targetCount = Math.min(options?.maxItems ?? workingPool.length, workingPool.length);
  const userLangCode = mapTasteLangToCode(taste.langue);
  const topCats = getTopPreferredCategories(taste);
  const topCatSet = new Set(topCats.slice(0, 3));

  // Preferred emotions (score > 0)
  const topEmotions = new Set(
    TASTE_EMOTIONS.filter((e) => taste.scoresEmotions[e] > 0)
  );

  // Adjacent discovery categories from user's top categories
  const adjacentCatSet = new Set<TasteCategory>();
  for (const c of topCats.slice(0, 3)) {
    for (const adj of ADJACENT_CATEGORIES[c]) {
      if (!topCatSet.has(adj)) adjacentCatSet.add(adj);
    }
  }

  // Score every candidate
  const scored = workingPool.map((story) => {
    const details = scoreStoryForUser(story, taste, likedTagsSet, [], now, vocalBonusWeight);
    return { story, ...details };
  });

  const usedIds = new Set<string>();
  const picked: FeedItemWithReason[] = [];

  // Dynamic ratio split (default 70 / 20 / 10)
  const trendingTarget =
    targetCount >= 5 && tPct > 0 ? Math.max(1, Math.round(targetCount * (tPct / totalPct))) : 0;
  const discoveryTarget =
    targetCount >= 4 && dPct > 0 ? Math.max(1, Math.round(targetCount * (dPct / totalPct))) : 0;
  const personalizedTarget = Math.max(1, targetCount - trendingTarget - discoveryTarget);

  // 10% Trending in user's language (last 24h first, fallback to overall user-lang trending)
  const trendingCandidates = [...scored]
    .filter((item) => item.story.lang === userLangCode)
    .sort((a, b) => {
      const a24 = getStoryAgeMs(a.story, now) <= DAY_MS ? 1 : 0;
      const b24 = getStoryAgeMs(b.story, now) <= DAY_MS ? 1 : 0;
      if (a24 !== b24) return b24 - a24;
      return b.story.views - a.story.views;
    });

  const trendingFallback =
    trendingCandidates.length >= trendingTarget
      ? trendingCandidates
      : [...scored].sort((a, b) => b.story.views - a.story.views);

  for (const item of trendingFallback) {
    if (picked.filter((p) => p.bucket === 'trending').length >= trendingTarget) break;
    if (usedIds.has(item.story.id)) continue;
    usedIds.add(item.story.id);
    picked.push({
      key: item.story.id,
      story: item.story,
      bucket: 'trending',
      score: item.score,
      reasonBadge: `Tendance en ${item.story.lang}`,
    });
  }

  // 20% Discovery: adjacent category OR same emotion in a different category
  const discoveryCandidates = [...scored]
    .filter((item) => {
      if (usedIds.has(item.story.id)) return false;
      const isAdjacent = item.category ? adjacentCatSet.has(item.category) : false;
      const isDiffCatSameEmo =
        item.category &&
        !topCatSet.has(item.category) &&
        item.emotion &&
        topEmotions.has(item.emotion);
      return isAdjacent || isDiffCatSameEmo;
    })
    .sort((a, b) => b.score - a.score);

  for (const item of discoveryCandidates) {
    if (picked.filter((p) => p.bucket === 'discovery').length >= discoveryTarget) break;
    if (usedIds.has(item.story.id)) continue;
    usedIds.add(item.story.id);
    picked.push({
      key: item.story.id,
      story: item.story,
      bucket: 'discovery',
      score: item.score,
      reasonBadge:
        item.sharedTags > 0
          ? 'Similaire à une histoire que tu as likée'
          : undefined,
    });
  }

  // 70% Personalized top scoreHistoire
  const personalizedCandidates = [...scored]
    .filter((item) => !usedIds.has(item.story.id))
    .sort((a, b) => b.score - a.score);

  for (const item of personalizedCandidates) {
    if (picked.length >= targetCount) break;
    if (usedIds.has(item.story.id)) continue;
    usedIds.add(item.story.id);

    let reasonBadge: string | undefined;
    if (item.category && taste.scoresCategories[item.category] >= 6) {
      reasonBadge = `Parce que tu as aimé ${item.category}`;
    } else if (item.sharedTags > 0) {
      reasonBadge = 'Similaire à une histoire que tu as likée';
    } else if (item.story.views >= 3000 && item.story.lang === userLangCode) {
      reasonBadge = `Tendance en ${item.story.lang}`;
    }

    // Reserve personalized slots first; any remaining fill stays cleanly ordered
    picked.push({
      key: item.story.id,
      story: item.story,
      bucket:
        picked.filter((p) => p.bucket === 'personalized').length < personalizedTarget
          ? 'personalized'
          : 'discovery',
      score: item.score,
      reasonBadge,
    });
  }

  // Smart interleave & keep badges subtle (only on select cards: ~45-55% max)
  const interleaved = smartInterleave(picked, targetCount);
  let lastBadgedIdx = -2;
  return interleaved.map((item, idx) => {
    const allowBadge =
      Boolean(item.reasonBadge) &&
      (item.bucket === 'trending' || idx - lastBadgedIdx >= 2 || idx === 0);
    if (allowBadge) {
      lastBadgedIdx = idx;
      return item;
    }
    return { ...item, reasonBadge: undefined };
  });
}

/**
 * Free rubriques (Drôle, Amour, Famille, Vocal, Tendances, etc.):
 * Sorted purely by popularity + freshness without personalized filtering.
 */
export function sortFreeRubriqueStories(stories: Story[]): Story[] {
  const now = Date.now();
  return [...stories]
    .filter((s) => !s.isHidden)
    .sort((a, b) => {
      const scoreA = getPopularityScore(a) * 10 + getFreshnessBonus(a, now);
      const scoreB = getPopularityScore(b) * 10 + getFreshnessBonus(b, now);
      return scoreB - scoreA;
    });
}
