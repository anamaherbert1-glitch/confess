import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  classifyStoryWithGemini,
  transcribeAudioWithGeminiServer,
} from './api/_gemini';
import {
  handleHeroAudioDelete,
  handleHeroAudioUpload,
} from './api/_heroAudio';
import {
  getCachedSitemapResponse,
  handleSitemapRefresh,
} from './api/_sitemap';
import { handleActuImageUpload } from './api/_actusImage';
import { getCachedRssResponse } from './api/_rss';
import {
  buildActuPath,
  fetchPublishedActusWithStatus,
  fetchSingleActuForSeo,
  resolveAbsoluteMediaUrl,
} from './api/_shared';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Load Firebase project/database coordinates from firebase-applet-config.json (no secrets)
interface FirebaseConfigLite {
  projectId: string;
  firestoreDatabaseId: string;
}
let fbConfig: FirebaseConfigLite = { projectId: '', firestoreDatabaseId: '(default)' };
try {
  const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf-8');
  const parsed = JSON.parse(raw) as Partial<FirebaseConfigLite>;
  fbConfig = {
    projectId: parsed.projectId || '',
    firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
  };
} catch {
  // Keep defaults
}

type LangCode = 'FR' | 'EN' | 'ES' | 'PT' | 'AR' | 'ZH';
type StoryCat =
  | 'amour'
  | 'drole'
  | 'triste'
  | 'famille'
  | 'secrets'
  | 'nuit'
  | 'argent'
  | 'travail';

const LANG_SLUGS = ['fr', 'en', 'es', 'pt', 'ar', 'zh'] as const;

const CATEGORY_SLUGS_BY_LANG: Record<LangCode, Record<StoryCat, string>> = {
  FR: {
    amour: 'amour',
    drole: 'drole',
    triste: 'triste',
    famille: 'famille',
    secrets: 'secrets',
    nuit: 'nuit',
    argent: 'argent',
    travail: 'travail',
  },
  EN: {
    amour: 'love',
    drole: 'funny',
    triste: 'sad',
    famille: 'family',
    secrets: 'secrets',
    nuit: 'night',
    argent: 'money',
    travail: 'work',
  },
  ES: {
    amour: 'amor',
    drole: 'gracioso',
    triste: 'triste',
    famille: 'familia',
    secrets: 'secretos',
    nuit: 'noche',
    argent: 'dinero',
    travail: 'trabajo',
  },
  PT: {
    amour: 'amor',
    drole: 'engracado',
    triste: 'triste',
    famille: 'familia',
    secrets: 'segredos',
    nuit: 'noite',
    argent: 'dinheiro',
    travail: 'trabalho',
  },
  AR: {
    amour: 'amour',
    drole: 'drole',
    triste: 'triste',
    famille: 'famille',
    secrets: 'secrets',
    nuit: 'nuit',
    argent: 'argent',
    travail: 'travail',
  },
  ZH: {
    amour: 'love',
    drole: 'funny',
    triste: 'sad',
    famille: 'family',
    secrets: 'secrets',
    nuit: 'night',
    argent: 'money',
    travail: 'work',
  },
};

const CATEGORY_LABELS: Record<LangCode, Record<StoryCat, string>> = {
  FR: {
    amour: 'amour',
    drole: 'drôles',
    triste: 'tristes',
    famille: 'famille',
    secrets: 'secrets',
    nuit: 'nuit',
    argent: 'argent',
    travail: 'travail',
  },
  EN: {
    amour: 'love',
    drole: 'funny',
    triste: 'sad',
    famille: 'family',
    secrets: 'secret',
    nuit: 'late-night',
    argent: 'money',
    travail: 'work',
  },
  ES: {
    amour: 'amor',
    drole: 'divertidas',
    triste: 'tristes',
    famille: 'familia',
    secrets: 'secretos',
    nuit: 'noche',
    argent: 'dinero',
    travail: 'trabajo',
  },
  PT: {
    amour: 'amor',
    drole: 'engraçadas',
    triste: 'tristes',
    famille: 'família',
    secrets: 'segredos',
    nuit: 'noite',
    argent: 'dinheiro',
    travail: 'trabalho',
  },
  AR: {
    amour: 'الحب',
    drole: 'مضحكة',
    triste: 'حزينة',
    famille: 'العائلة',
    secrets: 'أسرار',
    nuit: 'الليل',
    argent: 'المال',
    travail: 'العمل',
  },
  ZH: {
    amour: '爱情',
    drole: '搞笑',
    triste: '伤感',
    famille: '家庭',
    secrets: '秘密',
    nuit: '深夜',
    argent: '金钱',
    travail: '工作',
  },
};

const HOME_SEO_COPY: Record<
  LangCode,
  { title: string; description: string; heading: string; intro: string }
> = {
  FR: {
    title: 'confess. - Confessions anonymes et histoires de vie',
    description:
      'Lis et écoute des confessions anonymes et histoires vraies en texte et vocal. Amour, famille, secrets, humour — sans inscription et sans jugement.',
    heading: 'Confessions anonymes et histoires vraies en français',
    intro:
      'Sur confess., découvre chaque jour des confessions anonymes écrites et enregistrées en vocal par la communauté francophone. Amour, ruptures, famille, secrets, argent ou travail : partage librement ce que tu ressens, sans jugement.',
  },
  EN: {
    title: 'confess. - Anonymous confessions and real life stories',
    description:
      'Read and listen to anonymous confessions and true life stories in text and voice. Love, family, secrets, funny moments — no sign-up required.',
    heading: 'Anonymous confessions and true life stories in English',
    intro:
      'Explore authentic anonymous confessions written and spoken by the English-speaking community. Share love, family, secrets, money, or work stories safely and without judgment.',
  },
  ES: {
    title: 'confess. - Confesiones anónimas e historias reales',
    description:
      'Lee y escucha confesiones anónimas e historias de vida en texto y audio. Amor, familia, secretos y humor, sin registro ni juicios.',
    heading: 'Confesiones anónimas e historias de vida en español',
    intro:
      'Descubre confesiones reales compartidas de forma anónima en texto y voz por la comunidad hispanohablante. Habla de amor, familia, secretos, trabajo o dinero en un espacio respetuoso.',
  },
  PT: {
    title: 'confess. - Confissões anônimas e histórias reais',
    description:
      'Leia e ouça confissões anônimas e histórias de vida em texto e áudio. Amor, família, segredos e humor, sem cadastro e sem julgamentos.',
    heading: 'Confissões anônimas e histórias de vida em português',
    intro:
      'Encontre confissões verdadeiras compartilhadas anonimamente em texto e voz pela comunidade lusófona. Compartilhe sentimentos sobre amor, família, segredos, dinheiro ou trabalho com empatia.',
  },
  AR: {
    title: 'confess. - اعترافات مجهولة وقصص حياة حقيقية',
    description:
      'اقرأ واستمع إلى اعترافات مجهولة وقصص حياة حقيقية نصاً وصوتاً. حب، عائلة، أسرار ولحظات صادقة بدون تسجيل وبدون أحكام.',
    heading: 'اعترافات مجهولة وقصص حياة بالعربية',
    intro:
      'مساحة آمنة ومجهولة لقراءة ومشاركة القصص والاعترافات الحقيقية نصاً وصوتاً حول الحب والعائلة والأسرار والعمل والحياة اليومية دون أحكام مسبقة.',
  },
  ZH: {
    title: 'confess. - 匿名树洞与真实生活故事',
    description:
      '阅读和收听文字与语音匿名倾诉和真实人生故事。爱情、家庭、秘密与职场，无需注册，安心倾吐。',
    heading: '中文匿名倾诉与真实生活故事',
    intro:
      '在 confess. 匿名阅读与收听来自中文社区的真实故事与语音倾诉。无论关于爱情、家庭、秘密、金钱还是工作，这里都是安全、无评判的倾诉空间。',
  },
};

function getCategorySeoCopy(
  lang: LangCode,
  cat: StoryCat
): { title: string; description: string; heading: string; intro: string } {
  const label = CATEGORY_LABELS[lang][cat];
  if (lang === 'EN') {
    return {
      title: `Anonymous ${label} confessions | confess.`,
      description: `Read and listen to anonymous ${label} confessions and true stories on confess. Safe, honest, judgment-free.`,
      heading: `Anonymous ${label} confessions`,
      intro: `Browse real anonymous ${label} confessions in text and voice. React with empathy or share your own anonymously.`,
    };
  }
  if (lang === 'ES') {
    return {
      title: `Confesiones de ${label} anónimas | confess.`,
      description: `Lee y escucha confesiones de ${label} anónimas e historias reales en texto y audio en confess.`,
      heading: `Confesiones de ${label} anónimas`,
      intro: `Explora historias reales y confesiones de ${label} escritas o grabadas en voz de forma anónima.`,
    };
  }
  if (lang === 'PT') {
    return {
      title: `Confissões de ${label} anônimas | confess.`,
      description: `Leia e ouça confissões de ${label} anônimas e histórias reais em texto e áudio no confess.`,
      heading: `Confissões de ${label} anônimas`,
      intro: `Descubra histórias verdadeiras e confissões de ${label} em texto e voz, sem cadastro e com respeito.`,
    };
  }
  if (lang === 'AR') {
    return {
      title: `اعترافات ${label} مجهولة | confess.`,
      description: `اقرأ واستمع إلى اعترافات وقصص ${label} مجهولة وحقيقية نصاً وصوتاً على confess.`,
      heading: `اعترافات ${label} مجهولة`,
      intro: `مجموعة من القصص والاعترافات الحقيقية حول ${label} مكتوبة ومسجلة بصوت مجهول في بيئة آمنة.`,
    };
  }
  if (lang === 'ZH') {
    return {
      title: `匿名${label}倾诉 | confess.`,
      description: `在 confess. 阅读和收听匿名${label}故事与真实语音倾诉，无需注册。`,
      heading: `匿名${label}倾诉`,
      intro: `浏览由社区成员匿名分享的真实${label}故事与语音倾诉。`,
    };
  }
  return {
    title: `Confessions ${label} anonymes | confess.`,
    description: `Lis et écoute des confessions ${label} anonymes et des histoires vraies en texte et vocal sur confess.`,
    heading: `Confessions ${label} anonymes`,
    intro: `Découvre des confessions ${label} anonymes et sincères partagées en texte et en audio sur confess. Sans inscription et sans jugement.`,
  };
}

// Mirror exact SHARE_CARD_THEMES palette from src/utils/shareCard.ts for /og/story/:id.svg
interface OgTheme {
  bg: string;
  text: string;
  accent: string;
  pillBg: string;
  pillText: string;
  label: string;
}

const OG_THEMES: Record<string, OgTheme> = {
  amour: {
    bg: '#FFE4EE',
    text: '#0A0A0A',
    accent: '#FF2E7A',
    pillBg: '#0A0A0A',
    pillText: '#FFFFFF',
    label: 'Amour',
  },
  triste: {
    bg: '#0F172A',
    text: '#FFFFFF',
    accent: '#8CB4FF',
    pillBg: '#FFFFFF',
    pillText: '#0F172A',
    label: 'Triste',
  },
  tristesse: {
    bg: '#0F172A',
    text: '#FFFFFF',
    accent: '#8CB4FF',
    pillBg: '#FFFFFF',
    pillText: '#0F172A',
    label: 'Tristesse',
  },
  famille: {
    bg: '#FDF6E9',
    text: '#0A0A0A',
    accent: '#C96A3A',
    pillBg: '#0A0A0A',
    pillText: '#FFFFFF',
    label: 'Famille',
  },
  drole: {
    bg: '#FEF3C7',
    text: '#0A0A0A',
    accent: '#D97706',
    pillBg: '#0A0A0A',
    pillText: '#FFFFFF',
    label: 'Drôle',
  },
  colere: {
    bg: '#FEE2E2',
    text: '#0A0A0A',
    accent: '#DC2626',
    pillBg: '#0A0A0A',
    pillText: '#FFFFFF',
    label: 'Colère',
  },
  secrets: {
    bg: '#1A102B',
    text: '#FFFFFF',
    accent: '#C084FC',
    pillBg: '#FFFFFF',
    pillText: '#1A102B',
    label: 'Secret',
  },
  secret: {
    bg: '#1A102B',
    text: '#FFFFFF',
    accent: '#C084FC',
    pillBg: '#FFFFFF',
    pillText: '#1A102B',
    label: 'Secret',
  },
  nuit: {
    bg: '#0F172A',
    text: '#FFFFFF',
    accent: '#8CB4FF',
    pillBg: '#FFFFFF',
    pillText: '#0F172A',
    label: 'Nuit',
  },
  argent: {
    bg: '#E2F6EA',
    text: '#0A0A0A',
    accent: '#15803D',
    pillBg: '#0A0A0A',
    pillText: '#FFFFFF',
    label: 'Argent',
  },
  travail: {
    bg: '#E2F6EA',
    text: '#0A0A0A',
    accent: '#15803D',
    pillBg: '#0A0A0A',
    pillText: '#FFFFFF',
    label: 'École / Travail',
  },
  default: {
    bg: '#FFE4EE',
    text: '#0A0A0A',
    accent: '#FF2E7A',
    pillBg: '#0A0A0A',
    pillText: '#FFFFFF',
    label: 'Confession',
  },
};

function resolveOgTheme(category: string, emotion?: string): OgTheme {
  const normCat = category
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (OG_THEMES[normCat]) return OG_THEMES[normCat];
  if (normCat.includes('amour')) return OG_THEMES.amour;
  if (normCat.includes('trist')) return OG_THEMES.triste;
  if (normCat.includes('famill')) return OG_THEMES.famille;
  if (normCat.includes('drol')) return OG_THEMES.drole;
  if (normCat.includes('secret')) return OG_THEMES.secret;
  if (normCat.includes('coler')) return OG_THEMES.colere;
  if (normCat.includes('travail') || normCat.includes('ecole') || normCat.includes('argent')) {
    return OG_THEMES.travail;
  }
  const normEmo = (emotion || '').toLowerCase();
  if (normEmo.includes('trist')) return OG_THEMES.tristesse;
  if (normEmo.includes('coler')) return OG_THEMES.colere;
  return OG_THEMES.default;
}

function slugifyText(input: string, maxLen = 48): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, maxLen)
    .replace(/^-|-$/g, '');
}

function parseStoryIdFromSegment(segment: string): string {
  const clean = decodeURIComponent(segment).trim();
  const firestoreMatch = clean.match(/^(s_\d+_[a-z0-9]+)(?:-|$)/i);
  if (firestoreMatch) return firestoreMatch[1];
  const sampleMatch = clean.match(/^([a-z]{2}-\d+)(?:-|$)/i);
  if (sampleMatch) return sampleMatch[1];
  return clean;
}

function buildStoryPath(storyId: string, _title?: string): string {
  return `/histoire/${encodeURIComponent(storyId)}`;
}

function slugToLang(slug: string): LangCode | null {
  const up = slug.toUpperCase();
  if (up === 'FR' || up === 'EN' || up === 'ES' || up === 'PT' || up === 'AR' || up === 'ZH') {
    return up;
  }
  return null;
}

function slugToCategory(lang: LangCode, slug: string): StoryCat | null {
  const clean = slug.toLowerCase();
  const entries = Object.entries(CATEGORY_SLUGS_BY_LANG[lang]) as Array<[StoryCat, string]>;
  for (const [cat, catSlug] of entries) {
    if (catSlug === clean) return cat;
  }
  return null;
}

interface DynamicStorySeo {
  id: string;
  title: string;
  snippet: string;
  lang: string;
  category: string;
  detectedCategory: string;
  emotion: string;
  author: string;
  isAnonymous: boolean;
  createdAtIso: string;
}

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${fbConfig.projectId}/databases/${fbConfig.firestoreDatabaseId}/documents`;

let cachedStories: { ts: number; items: DynamicStorySeo[] } = { ts: 0, items: [] };
let cachedAdsTxt: { ts: number; text: string } = { ts: 0, text: '' };
const storyDetailCache = new Map<string, { ts: number; item: DynamicStorySeo | null }>();
const CACHE_TTL_MS = 60 * 1000;

interface FirestoreFields {
  [key: string]:
    | {
        stringValue?: string;
        booleanValue?: boolean;
        integerValue?: string;
        timestampValue?: string;
      }
    | undefined;
}

function readStringField(fields: FirestoreFields | undefined, key: string): string {
  return fields?.[key]?.stringValue || '';
}

function mapDocToStorySeo(id: string, fields: FirestoreFields): DynamicStorySeo {
  const createdMsRaw = fields.createdAtMs?.integerValue;
  let createdAtIso = '';
  if (createdMsRaw && Number.isFinite(Number(createdMsRaw))) {
    createdAtIso = new Date(Number(createdMsRaw)).toISOString();
  } else if (fields.createdAt?.timestampValue) {
    createdAtIso = fields.createdAt.timestampValue;
  }
  const rawText = readStringField(fields, 'text').replace(/\s+/g, ' ').trim();
  return {
    id,
    title: readStringField(fields, 'title') || 'Confession anonyme',
    snippet: rawText.slice(0, 180),
    lang: (readStringField(fields, 'lang') || 'FR').toLowerCase(),
    category: readStringField(fields, 'category') || 'secrets',
    detectedCategory:
      readStringField(fields, 'detectedCategory') ||
      readStringField(fields, 'category') ||
      'Confession',
    emotion: readStringField(fields, 'emotion') || '',
    author: readStringField(fields, 'author') || 'Anonyme',
    isAnonymous: fields.isAnonymous?.booleanValue !== false,
    createdAtIso,
  };
}

async function fetchPublicStoriesForSeo(): Promise<DynamicStorySeo[]> {
  if (!fbConfig.projectId) return [];
  if (Date.now() - cachedStories.ts < CACHE_TTL_MS && cachedStories.items.length > 0) {
    return cachedStories.items;
  }
  try {
    const res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'stories' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'isHidden' },
              op: 'EQUAL',
              value: { booleanValue: false },
            },
          },
          limit: 500,
        },
      }),
    });
    if (!res.ok) return cachedStories.items;
    const rows = (await res.json()) as Array<{
      document?: { name: string; fields?: FirestoreFields };
    }>;

    const items: DynamicStorySeo[] = [];
    for (const row of rows) {
      if (!row.document?.name || !row.document.fields) continue;
      const parts = row.document.name.split('/');
      const id = parts[parts.length - 1];
      items.push(mapDocToStorySeo(id, row.document.fields));
    }
    cachedStories = { ts: Date.now(), items };
    return items;
  } catch {
    return cachedStories.items;
  }
}

async function fetchSingleStoryForSeo(storyId: string): Promise<DynamicStorySeo | null> {
  if (!fbConfig.projectId || !/^[a-zA-Z0-9_-]{1,128}$/.test(storyId)) return null;
  const cached = storyDetailCache.get(storyId);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.item;
  }
  try {
    const res = await fetch(`${FIRESTORE_BASE}/stories/${encodeURIComponent(storyId)}`);
    if (!res.ok) {
      storyDetailCache.set(storyId, { ts: Date.now(), item: null });
      return null;
    }
    const doc = (await res.json()) as { fields?: FirestoreFields };
    if (!doc.fields || doc.fields.isHidden?.booleanValue === true) {
      storyDetailCache.set(storyId, { ts: Date.now(), item: null });
      return null;
    }
    const item = mapDocToStorySeo(storyId, doc.fields);
    storyDetailCache.set(storyId, { ts: Date.now(), item });
    return item;
  } catch {
    return null;
  }
}

async function fetchAdsTxtFromConfig(): Promise<string> {
  if (!fbConfig.projectId) return '';
  if (Date.now() - cachedAdsTxt.ts < CACHE_TTL_MS) {
    return cachedAdsTxt.text;
  }
  try {
    const res = await fetch(`${FIRESTORE_BASE}/siteConfig/global`);
    if (!res.ok) return cachedAdsTxt.text;
    const doc = (await res.json()) as { fields?: FirestoreFields };
    const text = readStringField(doc.fields, 'adsTxt').trim();
    cachedAdsTxt = { ts: Date.now(), text };
    return text;
  } catch {
    return cachedAdsTxt.text;
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapSvgLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  }
  const joinedLen = lines.join(' ').length;
  if (joinedLen < text.length && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = last.replace(/[.,;:!?-]*$/, '') + '…';
  }
  return lines;
}

function buildHreflangTags(baseUrl: string, category?: StoryCat): string {
  const tags: string[] = [];
  for (const slug of LANG_SLUGS) {
    const lang = slug.toUpperCase() as LangCode;
    const href = category
      ? `${baseUrl}/${slug}/${CATEGORY_SLUGS_BY_LANG[lang][category]}`
      : `${baseUrl}/${slug}`;
    tags.push(`<link rel="alternate" hreflang="${slug}" href="${escapeHtml(href)}" />`);
  }
  const defaultHref = category
    ? `${baseUrl}/fr/${CATEGORY_SLUGS_BY_LANG.FR[category]}`
    : `${baseUrl}/`;
  tags.push(`<link rel="alternate" hreflang="x-default" href="${escapeHtml(defaultHref)}" />`);
  return tags.join('');
}

function buildBaseJsonLd(baseUrl: string): string {
  return JSON.stringify([
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'confess.',
      url: baseUrl,
      inLanguage: ['fr', 'en', 'es', 'pt', 'ar', 'zh'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${baseUrl}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'confess.',
      url: baseUrl,
      logo: `${baseUrl}/pwa-512x512.png`,
    },
  ]);
}

function applyHeadMeta(
  html: string,
  opts: {
    lang: string;
    dir: 'ltr' | 'rtl';
    title: string;
    description: string;
    robots: string;
    canonical: string;
    ogType: string;
    ogImage: string;
    extraHead: string;
    fallbackBody: string;
  }
): string {
  let out = html
    .replace(/<html[^>]*>/i, `<html lang="${escapeHtml(opts.lang)}" dir="${opts.dir}">`)
    .replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(opts.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(opts.description)}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${escapeHtml(opts.robots)}" />`
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${escapeHtml(opts.ogType)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(opts.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtml(opts.description)}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeHtml(opts.ogImage)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(opts.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtml(opts.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeHtml(opts.ogImage)}" />`
    )
    .replace(
      '</head>',
      `<link rel="canonical" href="${escapeHtml(opts.canonical)}" /><meta property="og:url" content="${escapeHtml(opts.canonical)}" />${opts.extraHead}</head>`
    );

  if (opts.fallbackBody) {
    out = out.replace(
      /<div id="root">[\s\S]*?<script/,
      `<div id="root"></div><noscript>${opts.fallbackBody}</noscript><script`
    );
  }
  return out;
}

async function injectSeo(
  html: string,
  reqPath: string,
  baseUrl: string
): Promise<{ html: string; status: number; redirectTo?: string }> {
  const cleanPath = reqPath.replace(/\/+$/, '') || '/';
  const defaultOgImage = `${baseUrl}/og-default.jpg`;

  // 0. Editorial Actu article detail route: /actus/:slug
  const actuMatch = cleanPath.match(/^\/actus\/([^/]+)$/i);
  if (actuMatch) {
    const slugSeg = decodeURIComponent(actuMatch[1] || '').trim().toLowerCase();
    const article = slugSeg ? await fetchSingleActuForSeo(slugSeg) : null;
    if (!article) {
      return {
        status: 404,
        html: applyHeadMeta(html, {
          lang: 'fr',
          dir: 'ltr',
          title: 'Article introuvable — confess.',
          description: "Cet article éditorial n'est plus disponible ou n'a pas encore été publié.",
          robots: 'noindex,nofollow',
          canonical: `${baseUrl}/actus/${encodeURIComponent(slugSeg)}`,
          ogType: 'website',
          ogImage: defaultOgImage,
          extraHead: '',
          fallbackBody:
            '<main style="max-width:720px;margin:48px auto;padding:20px;font-family:sans-serif"><h1>Article introuvable</h1><p>Cet article n\'est plus disponible.</p><a href="/actus">Voir les actus confess.</a></main>',
        }),
      };
    }

    const canonical = `${baseUrl}${buildActuPath(article.slug)}`;
    const ogImage = resolveAbsoluteMediaUrl(article.coverImageUrl, defaultOgImage);
    const title = `${article.title} | Actus confess.`;
    const description = (article.excerpt || article.content.replace(/\s+/g, ' ').trim()).slice(0, 160);
    const articleLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description,
      image: [ogImage],
      inLanguage: article.lang,
      ...(article.storyCategory ? { articleSection: article.storyCategory } : {}),
      ...(article.publishedAtIso ? { datePublished: article.publishedAtIso } : {}),
      ...(article.lastmodIso ? { dateModified: article.lastmodIso } : {}),
      author: { '@type': 'Person', name: article.author || 'La rédaction confess.' },
      publisher: {
        '@type': 'Organization',
        name: 'confess.',
        logo: { '@type': 'ImageObject', url: `${baseUrl}/pwa-512x512.png` },
      },
      mainEntityOfPage: canonical,
      ...(article.storyId ? { isBasedOn: `${baseUrl}${buildStoryPath(article.storyId)}` } : {}),
    });
    const parasHtml = article.content
      .split(/\n{2,}|\r\n\r\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join('');
    const sourceHtml = article.storyId
      ? `<p><a href="${escapeHtml(buildStoryPath(article.storyId))}">Lire l’histoire d’origine sur confess.</a></p>`
      : '';

    return {
      status: 200,
      html: applyHeadMeta(html, {
        lang: article.lang,
        dir: article.lang === 'ar' ? 'rtl' : 'ltr',
        title,
        description,
        robots: 'index,follow',
        canonical,
        ogType: 'article',
        ogImage,
        extraHead: `<script type="application/ld+json">${articleLd}</script>`,
        fallbackBody: `<main style="max-width:760px;margin:40px auto;padding:20px;font-family:sans-serif"><article><h1>${escapeHtml(article.title)}</h1><p>Par ${escapeHtml(article.author)}${article.publishedAtIso ? ` · ${escapeHtml(article.publishedAtIso.slice(0, 10))}` : ''}</p><img src="${escapeHtml(ogImage)}" alt="${escapeHtml(article.title)}" style="max-width:100%;height:auto;border-radius:16px" />${parasHtml}${sourceHtml}</article></main>`,
      }),
    };
  }

  // 0b. Editorial Actus list route: /actus
  if (cleanPath === '/actus') {
    const actusRes = await fetchPublishedActusWithStatus(50);
    const itemsHtml = actusRes.items
      .map((a) => {
        const img = resolveAbsoluteMediaUrl(a.coverImageUrl, defaultOgImage);
        return `<article style="margin:0 0 20px"><img src="${escapeHtml(img)}" alt="${escapeHtml(a.title)}" style="max-width:100%;height:auto" /><h2><a href="${escapeHtml(buildActuPath(a.slug))}">${escapeHtml(a.title)}</a></h2><p>${escapeHtml(a.excerpt)}</p></article>`;
      })
      .join('');
    const blogLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'confess. — Actus',
      url: `${baseUrl}/actus`,
      description: 'Articles éditoriaux signés de confess., inspirés des histoires vraies de la communauté.',
      publisher: {
        '@type': 'Organization',
        name: 'confess.',
        logo: { '@type': 'ImageObject', url: `${baseUrl}/pwa-512x512.png` },
      },
    });
    return {
      status: 200,
      html: applyHeadMeta(html, {
        lang: 'fr',
        dir: 'ltr',
        title: 'Actus — Récits éditoriaux et sélections | confess.',
        description:
          'Découvre les articles éditoriaux signés de confess., inspirés des confessions les plus marquantes de la communauté.',
        robots: 'index,follow',
        canonical: `${baseUrl}/actus`,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: `<script type="application/ld+json">${blogLd}</script>`,
        fallbackBody: `<main style="max-width:960px;margin:40px auto;padding:20px;font-family:sans-serif"><h1>Actus — Récits éditoriaux confess.</h1>${itemsHtml}</main>`,
      }),
    };
  }

  // 1. Story detail route: /histoire/:segment
  const storyMatch = cleanPath.match(/^\/histoire\/([^/]+)$/);
  if (storyMatch) {
    const rawSeg = storyMatch[1];
    const storyId = parseStoryIdFromSegment(rawSeg);
    const found = await fetchSingleStoryForSeo(storyId);

    if (!found) {
      return {
        status: 404,
        html: applyHeadMeta(html, {
          lang: 'fr',
          dir: 'ltr',
          title: 'Histoire introuvable — confess.',
          description: "Cette confession n'est plus disponible ou a été masquée.",
          robots: 'noindex,nofollow',
          canonical: `${baseUrl}/histoire/${encodeURIComponent(storyId)}`,
          ogType: 'website',
          ogImage: defaultOgImage,
          extraHead: '',
          fallbackBody:
            '<main style="max-width:720px;margin:48px auto;padding:20px;font-family:sans-serif"><h1>Histoire introuvable</h1><p>Cette confession n\'est plus disponible.</p><a href="/">Retour à confess.</a></main>',
        }),
      };
    }

    const canonicalPath = buildStoryPath(found.id);

    const ogImage = `${baseUrl}/og/story/${encodeURIComponent(found.id)}.svg`;
    const title = `${found.title} — ${found.detectedCategory} | confess.`;
    const description = found.snippet || `Lis et écoute cette confession anonyme sur confess.`;
    const articleLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: found.title,
      description,
      inLanguage: found.lang,
      articleSection: found.detectedCategory,
      ...(found.createdAtIso ? { datePublished: found.createdAtIso } : {}),
      author: { '@type': 'Person', name: found.isAnonymous ? 'Anonyme' : found.author },
      publisher: {
        '@type': 'Organization',
        name: 'confess.',
        logo: { '@type': 'ImageObject', url: `${baseUrl}/pwa-512x512.png` },
      },
      mainEntityOfPage: `${baseUrl}${canonicalPath}`,
      image: ogImage,
    });

    return {
      status: 200,
      html: applyHeadMeta(html, {
        lang: found.lang,
        dir: found.lang === 'ar' ? 'rtl' : 'ltr',
        title,
        description,
        robots: 'index,follow',
        canonical: `${baseUrl}${canonicalPath}`,
        ogType: 'article',
        ogImage,
        extraHead: `<script type="application/ld+json">${articleLd}</script>`,
        fallbackBody: `<main style="max-width:760px;margin:40px auto;padding:20px;font-family:sans-serif"><article><h1>${escapeHtml(found.title)}</h1><p>${escapeHtml(found.snippet)}</p><p>Confession anonyme · ${escapeHtml(found.detectedCategory)} · ${escapeHtml(found.lang.toUpperCase())}</p></article></main>`,
      }),
    };
  }

  // 2. Private / noindex routes
  const lowerPath = cleanPath.toLowerCase();
  const isAdminPath =
    lowerPath === '/admin' ||
    lowerPath.startsWith('/admin/') ||
    /^\/(fr|en|es|pt|ar|zh)\/admin(?:\/|$)/.test(lowerPath);
  if (isAdminPath || lowerPath === '/profil') {
    const isAdminRoute = isAdminPath;
    return {
      status: 200,
      html: applyHeadMeta(html, {
        lang: 'fr',
        dir: 'ltr',
        title: isAdminRoute ? 'Administration — confess.' : 'Mon profil — confess.',
        description: isAdminRoute
          ? 'Espace de modération et pilotage confess.'
          : 'Tes lectures et confessions locales sur confess.',
        robots: 'noindex,nofollow',
        canonical: `${baseUrl}${isAdminRoute ? '/admin' : '/profil'}`,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: '',
        fallbackBody: '',
      }),
    };
  }

  // 3. Language + Category routes: /:lang or /:lang/:catSlug
  const langCatMatch = cleanPath.match(/^\/(fr|en|es|pt|ar|zh)(?:\/([a-z-]+))?$/i);
  if (langCatMatch) {
    const lang = slugToLang(langCatMatch[1]);
    const catSlug = langCatMatch[2];
    if (lang) {
      if (catSlug) {
        const cat = slugToCategory(lang, catSlug);
        if (cat) {
          const copy = getCategorySeoCopy(lang, cat);
          const canonical = `${baseUrl}/${lang.toLowerCase()}/${CATEGORY_SLUGS_BY_LANG[lang][cat]}`;
          return {
            status: 200,
            html: applyHeadMeta(html, {
              lang: lang.toLowerCase(),
              dir: lang === 'AR' ? 'rtl' : 'ltr',
              title: copy.title,
              description: copy.description,
              robots: 'index,follow',
              canonical,
              ogType: 'website',
              ogImage: defaultOgImage,
              extraHead: `${buildHreflangTags(baseUrl, cat)}<script type="application/ld+json">${buildBaseJsonLd(baseUrl)}</script>`,
              fallbackBody: `<main style="max-width:960px;margin:48px auto;padding:20px;font-family:sans-serif"><h1>${escapeHtml(copy.heading)}</h1><p>${escapeHtml(copy.intro)}</p></main>`,
            }),
          };
        }
      } else {
        const copy = HOME_SEO_COPY[lang];
        const canonical = `${baseUrl}/${lang.toLowerCase()}`;
        return {
          status: 200,
          html: applyHeadMeta(html, {
            lang: lang.toLowerCase(),
            dir: lang === 'AR' ? 'rtl' : 'ltr',
            title: copy.title,
            description: copy.description,
            robots: 'index,follow',
            canonical,
            ogType: 'website',
            ogImage: defaultOgImage,
            extraHead: `${buildHreflangTags(baseUrl)}<script type="application/ld+json">${buildBaseJsonLd(baseUrl)}</script>`,
            fallbackBody: `<main style="max-width:960px;margin:48px auto;padding:20px;font-family:sans-serif"><h1>${escapeHtml(copy.heading)}</h1><p>${escapeHtml(copy.intro)}</p></main>`,
          }),
        };
      }
    }
  }

  // 4. Static public routes (sections & legal pages)
  const routeMeta: Record<string, { title: string; description: string; heading: string; body: string }> = {
    '/tendances': {
      title: 'Tendances — confessions les plus lues | confess.',
      description: 'Les confessions et histoires anonymes les plus lues et partagées sur confess.',
      heading: 'Confessions tendances',
      body: 'Découvre les histoires anonymes les plus lues, écoutées et partagées du moment.',
    },
    '/vocal': {
      title: 'Vocal — confessions audio anonymes | confess.',
      description: 'Écoute des histoires vraies et confessions anonymes en audio en continu sur confess.',
      heading: 'Confessions vocales anonymes',
      body: 'Écoute des témoignages audio anonymes partagés par la communauté en continu.',
    },
    '/communaute': {
      title: 'Communauté en direct — confess.',
      description: 'Rejoins des lecteurs et auditeurs anonymes bienveillants sur confess.',
      heading: 'Communauté confess.',
      body: 'Un espace bienveillant pour lire, écouter et répondre anonymement.',
    },
    '/confidentialite': {
      title: 'Politique de confidentialité — confess.',
      description: 'Transparence sur les données, Firebase, cookies, Google Analytics, AdSense et droits de suppression.',
      heading: 'Politique de confidentialité',
      body: 'Découvre comment confess. protège tes données, utilise Firebase, les cookies, Google Analytics et AdSense après ton consentement.',
    },
    '/conditions': {
      title: "Conditions d'utilisation — confess.",
      description: "Âge minimum 13 ans, contenus interdits, propriété des histoires, modération et suspension sur confess.",
      heading: "Conditions d'utilisation",
      body: "Règles d'utilisation de confess., âge minimum requis, modération et droits liés aux publications.",
    },
    '/regles': {
      title: 'Règles de la communauté — confess.',
      description: 'Pas de noms réels, téléphones, adresses, haine, harcèlement, spam ni contenus interdits sur confess.',
      heading: 'Règles de la communauté',
      body: 'Restons bienveillants : pas de données personnelles, pas de harcèlement, signalement et masquage automatique.',
    },
    '/a-propos': {
      title: 'À propos — confess.',
      description: 'Présentation de confess., plateforme multilingue de confessions et histoires anonymes texte et vocal.',
      heading: 'À propos de confess.',
      body: 'confess. permet de lire, écouter et partager des histoires de vie anonymes en texte et vocal dans 6 langues.',
    },
    '/contact': {
      title: 'Contact — confess.',
      description: "Contacte l'équipe confess. pour une question, un retrait de contenu ou un signalement.",
      heading: 'Contacter confess.',
      body: "Écris directement à l'équipe de modération via notre formulaire sécurisé.",
    },
  };

  const meta = routeMeta[cleanPath];
  if (meta) {
    return {
      status: 200,
      html: applyHeadMeta(html, {
        lang: 'fr',
        dir: 'ltr',
        title: meta.title,
        description: meta.description,
        robots: 'index,follow',
        canonical: `${baseUrl}${cleanPath}`,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: `<script type="application/ld+json">${buildBaseJsonLd(baseUrl)}</script>`,
        fallbackBody: `<main style="max-width:780px;margin:48px auto;padding:20px;font-family:sans-serif"><h1>${escapeHtml(meta.heading)}</h1><p>${escapeHtml(meta.body)}</p></main>`,
      }),
    };
  }

  // 5. Default home /
  const home = HOME_SEO_COPY.FR;
  return {
    status: 200,
    html: applyHeadMeta(html, {
      lang: 'fr',
      dir: 'ltr',
      title: home.title,
      description: home.description,
      robots: 'index,follow',
      canonical: `${baseUrl}/`,
      ogType: 'website',
      ogImage: defaultOgImage,
      extraHead: `${buildHreflangTags(baseUrl)}<script type="application/ld+json">${buildBaseJsonLd(baseUrl)}</script>`,
      fallbackBody: `<main style="max-width:960px;margin:48px auto;padding:20px;font-family:sans-serif"><h1>${escapeHtml(home.heading)}</h1><p>${escapeHtml(home.intro)}</p></main>`,
    }),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Server-side Gemini classification endpoint (falls back gracefully on client if key missing)
  app.post('/api/classify', async (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title : '';
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    if (!title.trim() && !text.trim()) {
      res.status(400).json({ error: 'Missing title or text' });
      return;
    }
    const result = await classifyStoryWithGemini(title, text);
    res.status(result.status).json(result.body);
  });

  // Server-side Gemini audio transcription endpoint (v1beta gemini-3.5-transcribe)
  app.post('/api/transcribe', async (req, res) => {
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';
    if (!audioBase64 || audioBase64.length > 16 * 1024 * 1024) {
      res.status(400).json({ error: 'Invalid or oversized audio payload' });
      return;
    }
    const result = await transcribeAudioWithGeminiServer(audioBase64, mimeType);
    res.status(result.status).json(result.body);
  });

  // Free pinned Hero audio upload/replace/delete (writes directly to public/audio/ or GitHub repo)
  app.post('/api/hero-audio', async (req, res) => {
    const result = await handleHeroAudioUpload({
      authHeader: req.get('authorization'),
      audioBase64: req.body?.audioBase64,
      mimeType: req.body?.mimeType,
      fileName: req.body?.fileName,
    });
    res.status(result.status).json(result.body);
  });

  app.delete('/api/hero-audio', async (req, res) => {
    const result = await handleHeroAudioDelete({
      authHeader: req.get('authorization'),
    });
    res.status(result.status).json(result.body);
  });

  // Event-driven sitemap + RSS cache invalidation/regeneration (publish, hide, restore, delete)
  app.post('/api/sitemap-refresh', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const result = await handleSitemapRefresh(req.get('authorization'));
    res.status(result.status).json(result.body);
  });

  // Free admin-only Actus cover image upload (writes to public/actus/ or GitHub repo)
  app.post('/api/actus-image', async (req, res) => {
    const result = await handleActuImageUpload({
      authHeader: req.get('authorization'),
      imageBase64: req.body?.imageBase64,
      mimeType: req.body?.mimeType,
      slug: req.body?.slug,
    });
    res.status(result.status).json(result.body);
  });

  // Privacy-first approximate GeoIP endpoint mirroring Vercel /api/geo
  app.get('/api/geo', (req, res) => {
    const rawCountry = String(
      req.get('x-vercel-ip-country') || req.get('cf-ipcountry') || req.get('x-geo-country') || ''
    )
      .trim()
      .toUpperCase();
    const countryCode = /^[A-Z]{2}$/.test(rawCountry) && rawCountry !== 'XX' ? rawCountry : '';
    const rawCity = String(
      req.get('x-vercel-ip-city') || req.get('cf-ipcity') || req.get('x-geo-city') || ''
    ).trim();
    let city = '';
    try {
      city = decodeURIComponent(rawCity).replace(/\s+/g, ' ').trim().slice(0, 48);
    } catch {
      city = rawCity.slice(0, 48);
    }
    const region = String(
      req.get('x-vercel-ip-country-region') || req.get('x-geo-region') || ''
    )
      .trim()
      .slice(0, 24);
    let countryName = countryCode;
    if (countryCode) {
      try {
        countryName = new Intl.DisplayNames(['fr'], { type: 'region' }).of(countryCode) || countryCode;
      } catch {
        countryName = countryCode;
      }
    }
    const parts: string[] = [];
    if (city) parts.push(city);
    if (countryName) parts.push(countryName);
    res.set('Cache-Control', 'private, max-age=600');
    res.json({
      locationLabel: parts.join(', ').slice(0, 80),
      countryCode,
      city,
      region,
    });
  });

  // Dynamic /ads.txt served directly from Firestore siteConfig/global
  app.get('/ads.txt', async (_req, res) => {
    const content = await fetchAdsTxtFromConfig();
    res.set('Cache-Control', 'public, max-age=60');
    res
      .type('text/plain; charset=utf-8')
      .send(content || '# ads.txt non configuré dans /admin\n');
  });

  // Dynamic /robots.txt linking canonical sitemap URL
  app.get('/robots.txt', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400');
    res.set('X-Content-Type-Options', 'nosniff');
    res
      .type('text/plain; charset=utf-8')
      .send('User-agent: *\nAllow: /\n\nSitemap: https://www.confess.website/sitemap.xml\n');
  });

  // Dynamic OG SVG card for each public story mirroring NGL theme colors
  app.get('/og/story/:id.svg', async (req, res) => {
    const storyId = parseStoryIdFromSegment(req.params.id || '');
    const found = await fetchSingleStoryForSeo(storyId);
    if (!found) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }

    const theme = resolveOgTheme(found.detectedCategory || found.category, found.emotion);
    const snippet = found.snippet || found.title;
    const lines = wrapSvgLines(snippet, 34, 4);
    const startY = 305 - (lines.length - 1) * 32;
    const textElements = lines
      .map(
        (line, i) =>
          `<text x="600" y="${startY + i * 62}" text-anchor="middle" fill="${theme.text}" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="44" font-weight="800">${escapeXml(line)}</text>`
      )
      .join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${theme.bg}" />
  <text x="600" y="96" text-anchor="middle" fill="${theme.text}" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="38" font-weight="800" letter-spacing="-1">confess<tspan fill="${theme.accent}">.</tspan></text>
  <rect x="495" y="122" width="210" height="42" rx="21" fill="${theme.accent}" fill-opacity="0.18" />
  <text x="600" y="150" text-anchor="middle" fill="${theme.accent}" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="20" font-weight="700">${escapeXml(found.detectedCategory || theme.label)}</text>
  ${textElements}
  <rect x="420" y="502" width="360" height="62" rx="31" fill="${theme.pillBg}" />
  <text x="600" y="541" text-anchor="middle" fill="${theme.pillText}" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="22" font-weight="700">Réponds anonymement</text>
</svg>`;

    res.set('Cache-Control', 'public, max-age=300');
    res.type('image/svg+xml; charset=utf-8').send(svg);
  });

  // Cached server-side /sitemap.xml regenerated on publish/hide/delete via /api/sitemap-refresh
  app.get('/sitemap.xml', async (req, res) => {
    const result = await getCachedSitemapResponse({
      method: req.method,
      ifNoneMatch: req.get('if-none-match'),
      ifModifiedSince: req.get('if-modified-since'),
    });
    res.status(result.status);
    for (const [key, value] of Object.entries(result.headers)) {
      res.set(key, value);
    }
    res.end(result.body);
  });

  // Cached server-side RSS 2.0 feed at /rss.xml (50 latest published Actus articles ONLY)
  app.get(['/rss.xml', '/rss.xml/'], async (req, res) => {
    try {
      const result = await getCachedRssResponse({
        method: req.method,
        ifNoneMatch: req.get('if-none-match'),
      });
      res.status(result.status);
      for (const [key, value] of Object.entries(result.headers)) {
        res.set(key, value);
      }
      res.end(result.body);
    } catch {
      res
        .status(503)
        .set('Content-Type', 'application/xml; charset=utf-8')
        .set('Cache-Control', 'no-store')
        .end(
          '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>confess. — Actus</title><link>https://www.confess.website/actus</link><description>Flux temporairement indisponible.</description></channel></rss>'
        );
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl.split('?')[0];
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
        const result = await injectSeo(transformed, url, baseUrl);
        if (result.redirectTo) {
          res.redirect(result.status, result.redirectTo);
          return;
        }
        res.status(result.status).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(result.html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const publicAudioPath = path.resolve(__dirname, 'public/audio');
    const publicActusPath = path.resolve(__dirname, 'public/actus');
    app.use('/audio', express.static(publicAudioPath, { fallthrough: true }));
    app.use('/actus', express.static(publicActusPath, { fallthrough: true }));
    app.use(express.static(distPath, { index: false }));
    app.use('*', async (req, res) => {
      const url = req.originalUrl.split('?')[0];
      const template = fs.readFileSync(path.resolve(distPath, 'index.html'), 'utf-8');
      const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
      const result = await injectSeo(template, url, baseUrl);
      if (result.redirectTo) {
        res.redirect(result.status, result.redirectTo);
        return;
      }
      res.status(result.status).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(result.html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`confess. server listening on http://localhost:${PORT}`);
  });
}

startServer();
