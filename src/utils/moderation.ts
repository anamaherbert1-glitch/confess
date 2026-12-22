export interface ModerationResult {
  ok: boolean;
  reason?: string;
}

// Block emails
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;

// Block links/URLs (http, https, www, common domains)
const URL_REGEX =
  /(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|fr|net|org|io|co|be|ch|es|pt|br|me|gg|ly|xyz)\b)/i;

// Block phone numbers (international or French/EU/US digit sequences of 8+ digits)
const PHONE_REGEX = /(\+?\d[\d\s.\-()]{7,}\d)/;

// Multilingual blocklist (hate speech, violence, scams, doxxing, extreme abuse)
export const DEFAULT_FORBIDDEN_WORDS = [
  'connard',
  'salope',
  'encule',
  'enculé',
  'fdp',
  'ntm',
  'hitler',
  'nazi',
  'terroriste',
  'suicide',
  'doxx',
  'whatsapp',
  'telegram',
  'snapchat',
  'onlyfans',
  'crypto scam',
  'nigger',
  'faggot',
  'retard',
  'puta',
  'caralho',
  'maricon',
  'maricón',
  'merde de chien',
];

function normalizeText(raw: string): string {
  return raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function checkContentModeration(
  title: string,
  text: string,
  dynamicConfig?: { forbiddenWords?: string[]; maxTextLength?: number }
): ModerationResult {
  const combined = `${title} ${text}`.trim();
  const maxLen =
    dynamicConfig?.maxTextLength && dynamicConfig.maxTextLength >= 200
      ? dynamicConfig.maxTextLength
      : 5000;
  const wordList =
    dynamicConfig?.forbiddenWords && dynamicConfig.forbiddenWords.length > 0
      ? dynamicConfig.forbiddenWords
      : DEFAULT_FORBIDDEN_WORDS;

  if (text.length > maxLen) {
    return {
      ok: false,
      reason: `Le texte doit faire moins de ${maxLen.toLocaleString('fr-FR')} caractères.`,
    };
  }

  if (EMAIL_REGEX.test(combined)) {
    return {
      ok: false,
      reason: "Pour protéger l'anonymat, les adresses e-mail sont interdites.",
    };
  }

  if (URL_REGEX.test(combined)) {
    return {
      ok: false,
      reason: 'Les liens et URL ne sont pas autorisés dans les confessions.',
    };
  }

  if (PHONE_REGEX.test(combined)) {
    return {
      ok: false,
      reason: 'Pour protéger ta vie privée, les numéros de téléphone sont bloqués.',
    };
  }

  const normalized = normalizeText(combined);
  for (const bad of wordList) {
    const cleanBad = normalizeText(bad).trim();
    if (!cleanBad) continue;
    const wordRegex = new RegExp(
      `(^|[^a-z0-9])${cleanBad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`,
      'i'
    );
    if (wordRegex.test(normalized)) {
      return {
        ok: false,
        reason: 'Ce message contient un mot ou terme interdit par nos règles de bienveillance.',
      };
    }
  }

  return { ok: true };
}
