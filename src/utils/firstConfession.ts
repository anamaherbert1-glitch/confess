import { LanguageCode } from '../types';

export const FIRST_CONFESSION_STORAGE_KEY = 'confess_first_post_prompt_v1';
export const FIRST_CONFESSION_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000; // 3 jours
export const FIRST_CONFESSION_DELAY_MS = 35 * 1000; // 35 secondes

export type FirstConfessionState =
  | { status: 'published'; publishedAt: number }
  | { status: 'dismissed'; dismissedAt: number };

function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readFirstConfessionState(
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()
): FirstConfessionState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(FIRST_CONFESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirstConfessionState>;
    if (parsed.status === 'published') {
      return {
        status: 'published',
        publishedAt:
          typeof parsed.publishedAt === 'number' && Number.isFinite(parsed.publishedAt)
            ? parsed.publishedAt
            : 0,
      };
    }
    if (
      parsed.status === 'dismissed' &&
      typeof parsed.dismissedAt === 'number' &&
      Number.isFinite(parsed.dismissedAt)
    ) {
      return { status: 'dismissed', dismissedAt: parsed.dismissedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function hasPublishedFirstConfession(
  myStoryCount: number,
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()
): boolean {
  if (myStoryCount > 0) return true;
  return readFirstConfessionState(storage)?.status === 'published';
}

export function canShowFirstConfessionPopup(
  myStoryCount: number,
  now: number = Date.now(),
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()
): boolean {
  if (myStoryCount > 0) return false;
  const state = readFirstConfessionState(storage);
  if (!state) return true;
  if (state.status === 'published') return false;
  return now - state.dismissedAt >= FIRST_CONFESSION_COOLDOWN_MS;
}

export function markFirstConfessionDismissed(
  now: number = Date.now(),
  storage: Pick<Storage, 'setItem'> | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    const payload: FirstConfessionState = { status: 'dismissed', dismissedAt: now };
    storage.setItem(FIRST_CONFESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function markFirstConfessionPublished(
  now: number = Date.now(),
  storage: Pick<Storage, 'setItem'> | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    const payload: FirstConfessionState = { status: 'published', publishedAt: now };
    storage.setItem(FIRST_CONFESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export interface FirstConfessionCopy {
  barPlaceholder: string;
  barCta: string;
  cardEyebrow: string;
  cardTitle: string;
  cardSubtitle: string;
  cardCta: string;
  cardFootnote: string;
  popupTitle: string;
  popupBody: string;
  popupCta: string;
  popupLater: string;
  modalSubtitle: string;
  ideasLabel: string;
  starters: Array<{ label: string; draft: string }>;
  firstToastTitle: string;
  firstToastSubtext: string;
  onboardingWriteCta: string;
}

export const FIRST_CONFESSION_COPY: Record<LanguageCode, FirstConfessionCopy> = {
  FR: {
    barPlaceholder: 'Un secret sur le cœur ? Écris-le sans dire qui tu es…',
    barCta: 'Confesser',
    cardEyebrow: 'À ton tour',
    cardTitle: 'Et toi, qu’est-ce que tu n’as jamais osé dire ?',
    cardSubtitle:
      'Pas besoin d’écrire un roman. Deux phrases sincères suffisent pour te sentir plus léger·e — 100 % anonyme, aucun compte requis.',
    cardCta: 'Poster ma première confession',
    cardFootnote: 'Anonyme · Modéré · Sans inscription',
    popupTitle: 'Dépose ta première confession',
    popupBody:
      'Ici personne ne connaît ton nom. Choisis une idée pour commencer en 10 secondes ou écris librement.',
    popupCta: 'Écrire anonymement',
    popupLater: 'Plus tard',
    modalSubtitle: 'Ta première confession · 100 % anonyme, aucun compte requis.',
    ideasLabel: 'Besoin d’une idée pour commencer ?',
    starters: [
      {
        label: 'Un secret gardé longtemps',
        draft: 'Je n’ai jamais osé le dire à personne autour de moi, mais ',
      },
      {
        label: 'Une vérité que je cache',
        draft: 'Tout le monde pense que je vais bien, pourtant ',
      },
      {
        label: 'Un moment qui m’a marqué',
        draft: 'Il y a un moment que je n’arrive pas à oublier : ',
      },
    ],
    firstToastTitle: 'Première confession publiée !',
    firstToastSubtext: 'Merci d’avoir osé partager. Elle est en ligne.',
    onboardingWriteCta: 'Écrire ma première confession',
  },
  EN: {
    barPlaceholder: 'Something on your mind? Share it anonymously…',
    barCta: 'Confess',
    cardEyebrow: 'Your turn',
    cardTitle: 'What have you never dared to say out loud?',
    cardSubtitle:
      'You don’t need a long story. Two honest lines are enough to lighten your mind — 100% anonymous, no account needed.',
    cardCta: 'Post my first confession',
    cardFootnote: 'Anonymous · Moderated · No sign-up',
    popupTitle: 'Share your first confession',
    popupBody:
      'Nobody here knows who you are. Pick a quick prompt to start in seconds or write freely.',
    popupCta: 'Write anonymously',
    popupLater: 'Later',
    modalSubtitle: 'Your first confession · 100% anonymous, no account required.',
    ideasLabel: 'Need a starter idea?',
    starters: [
      {
        label: 'A secret I kept',
        draft: 'I have never told anyone around me this, but ',
      },
      {
        label: 'Something I hide',
        draft: 'Everyone thinks I am totally fine, yet ',
      },
      {
        label: 'A moment I replay',
        draft: 'There is one moment I still cannot forget: ',
      },
    ],
    firstToastTitle: 'First confession published!',
    firstToastSubtext: 'Thanks for opening up. It is live now.',
    onboardingWriteCta: 'Write my first confession',
  },
};

export function getFirstConfessionCopy(lang: LanguageCode): FirstConfessionCopy {
  return FIRST_CONFESSION_COPY[lang] || FIRST_CONFESSION_COPY.FR;
}
