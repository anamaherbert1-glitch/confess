export const SECRET_CODE_STORAGE_KEY = 'confess_secret_code_v1';
export const RECOVERED_STORY_IDS_KEY = 'confess_recovered_story_ids_v1';
export const LAST_VISIT_AT_KEY = 'confess_last_visit_v1';
export const SECRET_CODE_REGEX = /^confess-[0-9]{4,6}$/;

/**
 * Generates a memorable, anonymous secret code like "confess-4821".
 */
export function generateSecretCode(digits = 4): string {
  const safeDigits = Math.max(4, Math.min(6, Math.floor(digits)));
  const min = Math.pow(10, safeDigits - 1);
  const max = Math.pow(10, safeDigits) - 1;
  const span = max - min + 1;
  let value: number;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    value = min + (arr[0] % span);
  } else {
    value = min + Math.floor(Math.random() * span);
  }
  return `confess-${value}`;
}

export function normalizeSecretCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
}

export function isValidSecretCode(raw: string): boolean {
  return SECRET_CODE_REGEX.test(normalizeSecretCode(raw));
}

export function readStoredSecretCode(): string | null {
  try {
    const raw = localStorage.getItem(SECRET_CODE_STORAGE_KEY);
    if (!raw) return null;
    const norm = normalizeSecretCode(raw);
    return isValidSecretCode(norm) ? norm : null;
  } catch {
    return null;
  }
}

export function saveStoredSecretCode(code: string): string {
  const norm = normalizeSecretCode(code);
  if (!isValidSecretCode(norm)) return norm;
  try {
    localStorage.setItem(SECRET_CODE_STORAGE_KEY, norm);
  } catch {
    // Ignore storage error
  }
  return norm;
}

export function readRecoveredStoryIds(): string[] {
  try {
    const raw = localStorage.getItem(RECOVERED_STORY_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (id): id is string =>
            typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)
        )
      )
    ).slice(0, 50);
  } catch {
    return [];
  }
}

export function saveRecoveredStoryIds(ids: string[]): string[] {
  const clean = Array.from(
    new Set(
      ids.filter((id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id))
    )
  ).slice(0, 50);
  try {
    localStorage.setItem(RECOVERED_STORY_IDS_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage error
  }
  return clean;
}

export function readAndBumpLastVisitAt(nowMs = Date.now()): number | null {
  try {
    const prevRaw = localStorage.getItem(LAST_VISIT_AT_KEY);
    const prev = prevRaw ? Number(prevRaw) : NaN;
    localStorage.setItem(LAST_VISIT_AT_KEY, String(nowMs));
    return Number.isFinite(prev) && prev > 0 ? prev : null;
  } catch {
    return null;
  }
}

export function formatReturnBannerText(
  unreadCount: number,
  lang: 'FR' | 'EN'
): { headline: string; cta: string } {
  const n = Math.max(1, Math.floor(unreadCount));
  if (lang === 'EN') {
    return {
      headline:
        n === 1
          ? 'Since your last visit: 1 new reaction on your stories.'
          : `Since your last visit: ${n} new reactions on your stories.`,
      cta: 'View',
    };
  }
  return {
    headline:
      n === 1
        ? 'Depuis ta dernière visite : 1 nouvelle réaction sur tes histoires.'
        : `Depuis ta dernière visite : ${n} nouvelles réactions sur tes histoires.`,
    cta: 'Voir',
  };
}

export function formatRepublishInviteText(
  totalReactions: number,
  lang: 'FR' | 'EN'
): string {
  const n = Math.max(1, Math.floor(totalReactions));
  if (lang === 'EN') {
    return n === 1
      ? 'Your story received 1 reaction. Do you have another one to share?'
      : `Your story received ${n} reactions. Do you have another one to share?`;
  }
  return n === 1
    ? 'Ton histoire a eu 1 réaction. Tu en as une autre à raconter ?'
    : `Ton histoire a eu ${n} réactions. Tu en as une autre à raconter ?`;
}
