import { LanguageCode } from '../types';

export interface SupportLine {
  country: string;
  label: string;
  number: string;
  note?: string;
}

export interface SupportResources {
  heading: string;
  message: string;
  emergencyNote: string;
  directoryUrl: string;
  directoryLabel: string;
  lines: SupportLine[];
}

export interface ModerationResult {
  ok: boolean;
  reason?: string;
  isSelfHarm?: boolean;
  supportResources?: SupportResources;
}

// Block emails
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;

// Block links/URLs (http, https, www, common domains)
const URL_REGEX =
  /(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|fr|net|org|io|co|be|ch|es|pt|br|me|gg|ly|xyz)\b)/i;

// Candidate digit sequences that might be phone numbers (8+ digits across spaces/dots/dashes/parens)
const PHONE_CANDIDATE_REGEX = /(?<![a-zA-Z0-9])(\+?\d[\d\s.\-()]{6,}\d)(?![a-zA-Z0-9])/g;

// Currency keywords following an amount
const CURRENCY_SUFFIX_REGEX =
  /^\s*(fcfa|xof|xaf|cfa|eur|euro|euros|€|usd|dollar|dollars|\$|gbp|£|brl|r\$|cny|rmb|¥|mad|dhs|dzd|tnd|egp)\b/i;

// Plain date / date-range patterns (e.g. 12-05-2001, 12-05-2001 - 2010, 01/02/2020)
const DATE_RANGE_REGEX =
  /^\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}(?:\s*[\-–—]\s*\d{1,4}(?:[\/.\-]\d{1,2}[\/.\-]\d{2,4})?)?$/;
const ISO_DATE_RANGE_REGEX =
  /^\d{4}[\/.\-]\d{1,2}[\/.\-]\d{1,2}(?:\s*[\-–—]\s*\d{4}(?:[\/.\-]\d{1,2}[\/.\-]\d{1,2})?)?$/;

// Thousands-grouped large numbers (e.g. "2 000 000 000", "150 000 000", "1 500 000")
const THOUSANDS_AMOUNT_REGEX = /^\d{1,3}(?:[\s.]\d{3}){2,}$/;

// Self-harm / suicide signals by language (triggers compassionate help card, NOT generic block)
const SELF_HARM_REGEX =
  /(^|[^\p{L}\p{N}])(suicide[rs]?|suicidaire|me tuer|en finir avec la vie|envie de mourir|want to die|kill myself|suicidal|suicidio|matarme|quero morrer|me matar|انتحار|أنتحر|انهاء حياتي|自杀|想死)(?=[^\p{L}\p{N}]|$)/iu;

// Verified official crisis helplines ONLY (do not invent numbers)
export const VERIFIED_SUPPORT_RESOURCES: Record<LanguageCode, SupportResources> = {
  FR: {
    heading: "Tu n'es pas seul·e — de l'aide existe tout de suite",
    message:
      "Ton message exprime une grande souffrance. Il n'est pas publié pour protéger ta sécurité, et des personnes formées sont disponibles gratuitement et en toute confidentialité pour t'écouter maintenant.",
    emergencyNote: 'En cas de danger immédiat : appelle le 112 (Europe) ou le 117 / 118 (Togo).',
    directoryUrl: 'https://findahelpline.com/',
    directoryLabel: 'Trouver une ligne d’écoute dans ton pays (findahelpline.com)',
    lines: [
      { country: 'France', label: 'Prévention suicide', number: '3114', note: 'Gratuit · 24h/24' },
      { country: 'Belgique', label: 'Centre de Prévention du Suicide', number: '0800 32 123', note: 'Gratuit · 24h/24' },
      { country: 'Suisse', label: 'La Main Tendue', number: '143', note: '24h/24' },
      { country: 'Togo', label: 'VisionTogo (VTG)', number: '+228 90 92 22 22', note: 'Écoute & soutien' },
      { country: 'Togo', label: 'La Croix Bleue du Togo', number: '80 00 95 95', note: '24h/24' },
      { country: 'Canada', label: 'Ligne d’aide en cas de crise', number: '988', note: 'Gratuit · 24h/24' },
    ],
  },
  EN: {
    heading: 'You are not alone — free, confidential help is available',
    message:
      'Your message mentions deep distress. It has been kept private for your safety. Trained listeners are available right now to support you without judgment.',
    emergencyNote: 'If you are in immediate danger, call 911 (US/CA), 999 (UK), or 112 (Europe).',
    directoryUrl: 'https://findahelpline.com/',
    directoryLabel: 'Find a verified helpline in your country (findahelpline.com)',
    lines: [
      { country: 'USA & Canada', label: 'Suicide & Crisis Lifeline', number: '988', note: 'Free · 24/7' },
      { country: 'UK', label: 'Samaritans', number: '116 123', note: 'Free · 24/7' },
      { country: 'UK', label: 'NHS Mental Health', number: '111', note: '24/7' },
    ],
  },
  ES: {
    heading: 'No estás solo/a — hay ayuda gratuita y confidencial',
    message:
      'Tu mensaje expresa mucho dolor y se ha mantenido en privado por tu seguridad. Hay personas preparadas para escucharte ahora mismo.',
    emergencyNote: 'En caso de peligro inmediato, llama al 112 (Europa) o al servicio de emergencias local.',
    directoryUrl: 'https://findahelpline.com/',
    directoryLabel: 'Buscar una línea de ayuda en tu país (findahelpline.com)',
    lines: [
      { country: 'España', label: 'Línea de atención a la conducta suicida', number: '024', note: 'Gratuita · 24/7' },
    ],
  },
  PT: {
    heading: 'Você não está sozinho(a) — existe ajuda gratuita e sigilosa',
    message:
      'Sua mensagem expressa sofrimento intenso e foi mantida em privado para sua segurança. Há pessoas prontas para ouvir você agora.',
    emergencyNote: 'Em caso de perigo imediato, ligue para o serviço de emergência local (112 na Europa).',
    directoryUrl: 'https://findahelpline.com/',
    directoryLabel: 'Encontre ajuda no seu país (findahelpline.com)',
    lines: [
      { country: 'Brasil', label: 'CVV — Apoio Emocional', number: '188', note: 'Gratuito · 24h' },
      { country: 'Portugal', label: 'SNS 24', number: '808 24 24 24', note: '24h' },
    ],
  },
  AR: {
    heading: 'لست وحدك — تتوفر مساعدة مجانية وسرية الآن',
    message:
      'تُعبّر رسالتك عن ألم كبير، لذلك احتُفظ بها بشكل خاص حفاظاً على سلامتك. هناك مختصون مستعدون للاستماع إليك الآن.',
    emergencyNote: 'في حال الخطر الفوري، اتصل بخدمة الطوارئ المحلية (123 للإسعاف في مصر أو 112 في أوروبا).',
    directoryUrl: 'https://findahelpline.com/',
    directoryLabel: 'ابحث عن خط مساعدة موثوق في بلدك (findahelpline.com)',
    lines: [
      { country: 'مصر / Egypt', label: 'الخط الساخن للصحة النفسية', number: '16328', note: 'مجاني · 24/7' },
    ],
  },
  ZH: {
    heading: '你不是一个人——现在就能获得免费且保密的帮助',
    message:
      '你的文字表达了很大的痛苦，出于安全考虑该内容未被公开。专业倾听者随时愿意陪你聊聊。',
    emergencyNote: '如遇紧急危险，请立即联系当地急救服务。',
    directoryUrl: 'https://findahelpline.com/',
    directoryLabel: '查找你所在国家的求助热线 (findahelpline.com)',
    lines: [
      { country: '中国 / China', label: '全国统一心理援助热线', number: '12356', note: '公益 · 官方' },
    ],
  },
};

// Language-specific blocklists so "retard" (FR: late) is never blocked in French!
export const DEFAULT_FORBIDDEN_WORDS_BY_LANG: Record<LanguageCode | 'common', string[]> = {
  common: ['hitler', 'nazi', 'doxx', 'crypto scam'],
  FR: ['connard', 'salope', 'encule', 'fdp', 'ntm', 'terroriste', 'merde de chien'],
  EN: ['nigger', 'faggot', 'retard', 'terrorist'],
  ES: ['maricon', 'puta'],
  PT: ['caralho', 'puta'],
  AR: [],
  ZH: [],
};

// Kept exported for admin config defaults/compatibility (excludes suicide & bare app names)
export const DEFAULT_FORBIDDEN_WORDS = [
  'connard',
  'salope',
  'encule',
  'fdp',
  'ntm',
  'hitler',
  'nazi',
  'terroriste',
  'doxx',
  'crypto scam',
  'nigger',
  'faggot',
  'retard',
  'puta',
  'caralho',
  'maricon',
  'merde de chien',
];

// Messaging apps are ONLY blocked when paired with contact info or an invitation to reach out
const APP_NAMES_PATTERN = '(?:whatsapp|telegram|snapchat|onlyfans|insta(?:gram)?)';
const CONTACT_SOLICIT_REGEX = new RegExp(
  `(?:(?:ajoute|contacte|ecris|rejoins|suis|retrouve|add|dm|message|reach|follow|contact|find|escribeme|agregame|chama|me chama|mon|my|mi|meu)[\\s\\p{L}'’\\-]{0,28}\\b${APP_NAMES_PATTERN}\\b)|(?:\\b${APP_NAMES_PATTERN}\\b\\s*(?::|c'est|is|es|é|@|\\+?\\d[\\d\\s.\\-()]{5,}|[a-z0-9._\\-]*[0-9_][a-z0-9._\\-]*|@\\w{2,}|dispo\\b|available\\b))`,
  'iu'
);

// Detect explicit introductions of a real full person name (First Last)
const FULL_NAME_INTRO_REGEX =
  /(?:s['’]appelle|appelle|nomm[ée]e?|c['’]est|with|named|called|se llama|chama-se|mon ex|ma ex|mon patron|mon coll[èe]gue|mon prof)\s+[A-ZÀ-ÖØ-Ý][a-zà-öø-ÿ]{2,}\s+[A-ZÀ-ÖØ-Ý][a-zà-öø-ÿ]{2,}/;

const ENGLISH_HINT_WORDS =
  /\b(i|you|your|my|the|and|is|are|was|were|have|has|this|that|with|tonight|retard|idiot|please|never|don't|didn't)\b/i;
const FRENCH_HINT_WORDS =
  /\b(je|j'|tu|il|elle|nous|vous|ils|les|des|une|est|dans|pour|avec|mais|mon|ma|mes|son|sa|ce|cette|pas|suis|loyer|retard|chez|hier)\b/i;
const SPANISH_HINT_WORDS =
  /\b(yo|tu|el|ella|nosotros|los|las|una|esta|con|pero|ayer|hoy|mi|muy|soy|tengo|que|como)\b/i;
const PORTUGUESE_HINT_WORDS =
  /\b(eu|voce|ele|ela|nos|os|as|uma|esta|com|mas|ontem|hoje|meu|minha|nao|sou|tenho|muito)\b/i;

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’]/g, "'");
}

function detectModerationLang(text: string, hint?: LanguageCode): LanguageCode {
  if (/[\u0600-\u06FF]/.test(text)) return 'AR';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'ZH';
  const norm = normalizeText(text);
  const scores: Record<'FR' | 'EN' | 'ES' | 'PT', number> = {
    FR: (norm.match(new RegExp(FRENCH_HINT_WORDS.source, 'gi')) || []).length,
    EN: (norm.match(new RegExp(ENGLISH_HINT_WORDS.source, 'gi')) || []).length,
    ES: (norm.match(new RegExp(SPANISH_HINT_WORDS.source, 'gi')) || []).length,
    PT: (norm.match(new RegExp(PORTUGUESE_HINT_WORDS.source, 'gi')) || []).length,
  };
  const top = (['FR', 'EN', 'ES', 'PT'] as Array<'FR' | 'EN' | 'ES' | 'PT'>).sort(
    (a, b) => scores[b] - scores[a]
  )[0];
  if (scores[top] > 0) {
    if (hint && hint in scores && scores[hint as 'FR' | 'EN' | 'ES' | 'PT'] === scores[top]) {
      return hint;
    }
    return top;
  }
  return hint || 'FR';
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isLikelyPhoneNumber(matchText: string, trailingText: string): boolean {
  const trimmed = matchText.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return false;

  // Allow explicit currency amounts (e.g. "150 000 000 fcfa", "500 000 euros")
  if (CURRENCY_SUFFIX_REGEX.test(trailingText)) return false;

  // Allow dates and date ranges (e.g. "12-05-2001 - 2010")
  if (DATE_RANGE_REGEX.test(trimmed) || ISO_DATE_RANGE_REGEX.test(trimmed)) return false;

  // Allow plain thousands-grouped numbers (e.g. "2 000 000 000", "150 000 000") unless international prefix '+'
  if (!trimmed.startsWith('+') && THOUSANDS_AMOUNT_REGEX.test(trimmed)) return false;

  // International phone prefix +CC followed by 7+ digits
  if (trimmed.startsWith('+') && digits.length >= 8) return true;

  // Paired 2-digit phone blocks (e.g. "90 12 34 56", "06 12 34 56 78", "06.12.34.56.78")
  if (/^\d{2}(?:[\s.\-]\d{2}){3,4}$/.test(trimmed)) return true;

  // US/generic grouped phone formats (e.g. "(555) 123-4567", "555-123-4567")
  if (/^\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}$/.test(trimmed)) return true;

  // Unspaced local phone starting with 0 (e.g. "0612345678")
  if (/^0\d{7,10}$/.test(trimmed)) return true;

  return false;
}

function containsPhoneNumber(text: string): boolean {
  PHONE_CANDIDATE_REGEX.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = PHONE_CANDIDATE_REGEX.exec(text)) !== null) {
    const raw = m[1];
    const trailing = text.slice(m.index + m[0].length);
    if (isLikelyPhoneNumber(raw, trailing)) return true;
  }
  return false;
}

function matchesForbiddenWord(normalizedText: string, rawBad: string): boolean {
  const cleanBad = normalizeText(rawBad).trim();
  if (!cleanBad) return false;

  // 1. Direct word + optional French/EN/ES/PT plural suffix ('s' or 'x' only for words >= 4 chars)
  const suffix = !cleanBad.includes(' ') && cleanBad.length >= 4 ? '(?:s|x)?' : '';
  const directRegex = new RegExp(
    `(^|[^a-z0-9])${escapeRegExp(cleanBad)}${suffix}([^a-z0-9]|$)`,
    'i'
  );
  if (directRegex.test(normalizedText)) return true;

  // 2. Spaced-out / obfuscated single letters (e.g. "c o n n a r d", "c.o.n.n.a.r.d")
  // Only apply to single words >= 5 letters to avoid false positives on short abbreviations
  if (!cleanBad.includes(' ') && cleanBad.length >= 5 && /^[a-z]+$/.test(cleanBad)) {
    const spacedPattern = cleanBad
      .split('')
      .map((ch) => escapeRegExp(ch))
      .join('[\\s.*\\-_]+');
    const spacedRegex = new RegExp(`(^|[^a-z0-9])${spacedPattern}(?:s|x)?([^a-z0-9]|$)`, 'i');
    if (spacedRegex.test(normalizedText)) return true;
  }

  return false;
}

export function checkContentModeration(
  title: string,
  text: string,
  dynamicConfig?: { forbiddenWords?: string[]; maxTextLength?: number; lang?: LanguageCode }
): ModerationResult {
  const combined = `${title} ${text}`.trim();
  const maxLen =
    dynamicConfig?.maxTextLength && dynamicConfig.maxTextLength >= 200
      ? dynamicConfig.maxTextLength
      : 5000;

  if (text.length > maxLen) {
    return {
      ok: false,
      reason: `Le texte doit faire moins de ${maxLen.toLocaleString('fr-FR')} caractères.`,
    };
  }

  const detectedLang = detectModerationLang(combined, dynamicConfig?.lang);

  // Check self-harm BEFORE generic blocklists so users always receive compassionate help
  if (SELF_HARM_REGEX.test(combined)) {
    const resources =
      VERIFIED_SUPPORT_RESOURCES[detectedLang] || VERIFIED_SUPPORT_RESOURCES.FR;
    return {
      ok: false,
      isSelfHarm: true,
      reason: resources.message,
      supportResources: resources,
    };
  }

  if (EMAIL_REGEX.test(combined)) {
    return {
      ok: false,
      reason: 'Retire les infos personnelles pour rester anonyme.',
    };
  }

  if (URL_REGEX.test(combined)) {
    return {
      ok: false,
      reason: 'Retire les infos personnelles pour rester anonyme.',
    };
  }

  if (containsPhoneNumber(combined)) {
    return {
      ok: false,
      reason: 'Retire les infos personnelles pour rester anonyme.',
    };
  }

  // Block messaging app names ONLY when paired with contact info or solicitation
  if (CONTACT_SOLICIT_REGEX.test(combined)) {
    return {
      ok: false,
      reason: 'Retire les infos personnelles pour rester anonyme.',
    };
  }

  // Soft heuristic for introduced full person names (e.g. "s'appelle Jean Dupont", "mon ex Marie Martin")
  if (FULL_NAME_INTRO_REGEX.test(combined)) {
    return {
      ok: false,
      reason: 'Retire les infos personnelles pour rester anonyme.',
    };
  }

  const normalized = normalizeText(combined);

  // Build language-scoped forbidden list (never apply EN "retard" inside FR text!)
  const langSpecificWords = [
    ...DEFAULT_FORBIDDEN_WORDS_BY_LANG.common,
    ...(DEFAULT_FORBIDDEN_WORDS_BY_LANG[detectedLang] || []),
  ];

  // If admin configured extra custom words (outside the legacy cross-lang defaults), keep them too
  const otherLangDefaults = new Set(
    Object.entries(DEFAULT_FORBIDDEN_WORDS_BY_LANG)
      .filter(([k]) => k !== 'common' && k !== detectedLang)
      .flatMap(([, list]) => list.map((w) => normalizeText(w)))
  );
  const legacyRemovedDefaults = new Set(['suicide', 'whatsapp', 'telegram', 'snapchat', 'onlyfans']);

  const extraAdminWords = (dynamicConfig?.forbiddenWords || []).filter((w) => {
    const nw = normalizeText(w).trim();
    if (!nw || legacyRemovedDefaults.has(nw)) return false;
    // Skip words that belong strictly to another language's default list
    if (otherLangDefaults.has(nw)) return false;
    return true;
  });

  const activeWordList = Array.from(new Set([...langSpecificWords, ...extraAdminWords]));

  for (const bad of activeWordList) {
    if (matchesForbiddenWord(normalized, bad)) {
      return {
        ok: false,
        reason: 'Ce message contient un mot ou terme interdit par nos règles de bienveillance.',
      };
    }
  }

  return { ok: true };
}
