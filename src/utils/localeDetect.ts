import { LanguageCode } from '../types';

export type LocaleSource = 'url' | 'country' | 'browser' | 'default';

export interface ResolvedLocale {
  lang: LanguageCode;
  source: LocaleSource;
  countryCode: string;
}

const SUPPORTED_LANGS: LanguageCode[] = ['FR', 'EN', 'ES', 'PT', 'AR', 'ZH'];

// Arab League countries & territories -> strict Arabic feed
const ARABIC_COUNTRIES = new Set([
  'SA', // Saudi Arabia
  'AE', // United Arab Emirates
  'EG', // Egypt
  'MA', // Morocco
  'DZ', // Algeria
  'TN', // Tunisia
  'LY', // Libya
  'SD', // Sudan
  'QA', // Qatar
  'KW', // Kuwait
  'BH', // Bahrain
  'OM', // Oman
  'JO', // Jordan
  'LB', // Lebanon
  'IQ', // Iraq
  'SY', // Syria
  'YE', // Yemen
  'PS', // Palestine
  'MR', // Mauritania
  'SO', // Somalia
  'DJ', // Djibouti
  'KM', // Comoros
]);

const SPANISH_COUNTRIES = new Set([
  'ES',
  'MX',
  'CO',
  'AR',
  'PE',
  'CL',
  'EC',
  'GT',
  'CU',
  'BO',
  'DO',
  'HN',
  'PY',
  'SV',
  'NI',
  'CR',
  'PA',
  'UY',
  'VE',
  'PR',
  'GQ',
]);

const PORTUGUESE_COUNTRIES = new Set(['BR', 'PT', 'AO', 'MZ', 'CV', 'GW', 'ST', 'TL']);

const CHINESE_COUNTRIES = new Set(['CN', 'TW', 'HK', 'MO']);

const FRENCH_COUNTRIES = new Set([
  'FR',
  'MC',
  'CI',
  'SN',
  'CM',
  'CD',
  'CG',
  'GA',
  'BJ',
  'TG',
  'BF',
  'ML',
  'NE',
  'GN',
  'MG',
  'HT',
  'RW',
  'BI',
  'CF',
  'TD',
  'RE',
  'GP',
  'MQ',
  'GF',
  'YT',
  'PF',
  'NC',
  'WF',
  'PM',
  'BL',
  'MF',
]);

const ENGLISH_COUNTRIES = new Set([
  'US',
  'GB',
  'IE',
  'AU',
  'NZ',
  'NG',
  'GH',
  'KE',
  'ZA',
  'UG',
  'TZ',
  'ZM',
  'ZW',
  'BW',
  'NA',
  'MW',
  'SL',
  'LR',
  'GM',
  'PH',
  'IN',
  'PK',
  'JM',
  'TT',
  'BB',
  'BZ',
  'GY',
  'BS',
  'AG',
  'DM',
  'GD',
  'KN',
  'LC',
  'VC',
]);

// Bilingual/multilingual regions where browser preference selects among local supported languages
const BILINGUAL_COUNTRIES: Record<string, { allowed: LanguageCode[]; fallback: LanguageCode }> = {
  CA: { allowed: ['FR', 'EN'], fallback: 'EN' },
  SG: { allowed: ['ZH', 'EN'], fallback: 'EN' },
  BE: { allowed: ['FR', 'EN'], fallback: 'FR' },
  CH: { allowed: ['FR', 'EN'], fallback: 'FR' },
  LU: { allowed: ['FR', 'EN'], fallback: 'FR' },
};

export function normalizeCountryCode(raw: string | undefined | null): string {
  const code = (raw || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : '';
}

export function mapBrowserTagToLang(tag: string | undefined | null): LanguageCode | null {
  if (!tag) return null;
  const primary = tag.trim().toLowerCase().split(/[-_]/)[0];
  const upper = primary.toUpperCase() as LanguageCode;
  return SUPPORTED_LANGS.includes(upper) ? upper : null;
}

export function getBrowserLanguages(): string[] {
  if (typeof navigator === 'undefined') return [];
  const list: string[] = [];
  if (Array.isArray(navigator.languages)) {
    for (const entry of navigator.languages) {
      if (typeof entry === 'string' && entry.trim()) list.push(entry.trim());
    }
  }
  if (typeof navigator.language === 'string' && navigator.language.trim()) {
    list.push(navigator.language.trim());
  }
  return list;
}

export function detectLangFromBrowser(browserLanguages: string[]): LanguageCode | null {
  for (const tag of browserLanguages) {
    const mapped = mapBrowserTagToLang(tag);
    if (mapped) return mapped;
  }
  return null;
}

export function detectLangFromCountry(
  rawCountryCode: string | undefined | null,
  browserLanguages: string[] = []
): LanguageCode | null {
  const code = normalizeCountryCode(rawCountryCode);
  if (!code) return null;

  if (ARABIC_COUNTRIES.has(code)) return 'AR';
  if (SPANISH_COUNTRIES.has(code)) return 'ES';
  if (PORTUGUESE_COUNTRIES.has(code)) return 'PT';
  if (CHINESE_COUNTRIES.has(code)) return 'ZH';
  if (FRENCH_COUNTRIES.has(code)) return 'FR';
  if (ENGLISH_COUNTRIES.has(code)) return 'EN';

  const bilingual = BILINGUAL_COUNTRIES[code];
  if (bilingual) {
    for (const tag of browserLanguages) {
      const mapped = mapBrowserTagToLang(tag);
      if (mapped && bilingual.allowed.includes(mapped)) return mapped;
    }
    return bilingual.fallback;
  }

  return null;
}

/**
 * Resolves the visitor's active language automatically:
 * 1. Explicit URL route (/:lang or /:lang/:category) for SEO/shared links
 * 2. Visitor country from /api/geo CDN headers (Arab countries always -> AR, etc.)
 * 3. Device/browser language (navigator.languages / navigator.language)
 * 4. Default fallback ('FR')
 */
export function resolveVisitorLocale(params: {
  routeLang?: LanguageCode | null;
  countryCode?: string | null;
  browserLanguages?: string[];
  fallbackLang?: LanguageCode;
}): ResolvedLocale {
  const countryCode = normalizeCountryCode(params.countryCode);
  const browserLanguages = params.browserLanguages ?? getBrowserLanguages();
  const fallbackLang = params.fallbackLang ?? 'FR';

  if (params.routeLang && SUPPORTED_LANGS.includes(params.routeLang)) {
    return { lang: params.routeLang, source: 'url', countryCode };
  }

  const fromCountry = detectLangFromCountry(countryCode, browserLanguages);
  if (fromCountry) {
    return { lang: fromCountry, source: 'country', countryCode };
  }

  const fromBrowser = detectLangFromBrowser(browserLanguages);
  if (fromBrowser) {
    return { lang: fromBrowser, source: 'browser', countryCode };
  }

  return { lang: fallbackLang, source: 'default', countryCode };
}

export function formatCountryDisplayName(countryCode: string, displayLang: LanguageCode): string {
  const code = normalizeCountryCode(countryCode);
  if (!code) return '';
  try {
    const intlLocale =
      displayLang === 'AR'
        ? 'ar'
        : displayLang === 'ZH'
          ? 'zh'
          : displayLang === 'PT'
            ? 'pt'
            : displayLang === 'ES'
              ? 'es'
              : displayLang === 'EN'
                ? 'en'
                : 'fr';
    const names = new Intl.DisplayNames([intlLocale], { type: 'region' });
    return names.of(code) || '';
  } catch {
    return '';
  }
}

export function getAutoFeedHint(lang: LanguageCode): string {
  switch (lang) {
    case 'AR':
      return 'قصص بلغتك تلقائياً';
    case 'EN':
      return 'Stories in your language';
    case 'ES':
      return 'Historias en tu idioma';
    case 'PT':
      return 'Histórias no seu idioma';
    case 'ZH':
      return '自动显示你的语言故事';
    case 'FR':
    default:
      return 'Histoires dans ta langue';
  }
}

export function getOnboardingWelcomeCopy(lang: LanguageCode): {
  eyebrow: string;
  titlePrefix: string;
  titleAccent: string;
  subtitle: string;
  autoNote: string;
} {
  switch (lang) {
    case 'AR':
      return {
        eyebrow: 'مجهول 100% • بدون حكم',
        titlePrefix: 'قصص حقيقية.',
        titleAccent: 'بلغتك.',
        subtitle: 'تم اختيار اللغة العربية تلقائياً حسب بلدك أو جهازك لتقرأ فقط القصص المكتوبة بالعربية.',
        autoNote: 'تم اكتشاف لغتك تلقائياً',
      };
    case 'EN':
      return {
        eyebrow: '100% anonymous • no judgment',
        titlePrefix: 'Real stories.',
        titleAccent: 'Your language.',
        subtitle: 'We automatically detected your region and language so you only see stories written in English.',
        autoNote: 'Language detected automatically',
      };
    case 'ES':
      return {
        eyebrow: '100% anónimo • sin juicios',
        titlePrefix: 'Historias reales.',
        titleAccent: 'Tu idioma.',
        subtitle: 'Detectamos tu país e idioma automáticamente para mostrarte solo historias en español.',
        autoNote: 'Idioma detectado automáticamente',
      };
    case 'PT':
      return {
        eyebrow: '100% anônimo • sem julgamentos',
        titlePrefix: 'Histórias reais.',
        titleAccent: 'Seu idioma.',
        subtitle: 'Detectamos seu país e idioma automaticamente para mostrar apenas histórias em português.',
        autoNote: 'Idioma detectado automaticamente',
      };
    case 'ZH':
      return {
        eyebrow: '100% 匿名 • 无评判',
        titlePrefix: '真实故事。',
        titleAccent: '你的语言。',
        subtitle: '我们已根据你的地区和设备语言自动匹配，只展示中文故事。',
        autoNote: '已自动识别语言',
      };
    case 'FR':
    default:
      return {
        eyebrow: '100% anonyme • sans jugement',
        titlePrefix: 'Des histoires vraies.',
        titleAccent: 'Ta langue.',
        subtitle: 'Nous avons détecté ton pays et ta langue automatiquement pour ne t’afficher que des histoires en français.',
        autoNote: 'Langue détectée automatiquement',
      };
  }
}
