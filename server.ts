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
  getCachedSitemapSectionResponse,
  handleSitemapRefresh,
} from './api/_sitemap';
import type { SitemapSection } from './api/_sitemap';
import { handleActuImageUpload } from './api/_actusImage';
import { getVapidStatus, handlePushBroadcast } from './api/_push';
import { getCachedRssResponse } from './api/_rss';
import {
  ALL_STORY_CATS,
  buildActuPath,
  CANONICAL_SITE_URL,
  fetchPublishedActusWithStatus,
  fetchSingleActuForSeo,
  getCategorySeoCopy as getSharedCategorySeoCopy,
  HOME_SEO_COPY as SHARED_HOME_SEO_COPY,
  resolveAbsoluteMediaUrl,
  STATIC_ROUTE_SEO,
} from './api/_shared';
import type { SeoFaqItem } from './api/_shared';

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

type LangCode = 'FR' | 'EN';
type StoryCat =
  | 'amour'
  | 'drole'
  | 'triste'
  | 'famille'
  | 'secrets'
  | 'nuit'
  | 'argent'
  | 'travail';

const LANG_SLUGS = ['fr', 'en'] as const;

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
};

const HOME_SEO_COPY: Record<
  LangCode,
  { title: string; description: string; heading: string; intro: string }
> = {
  FR: {
    title: 'confess. - Confessions anonymes et histoires de vie',
    description:
      'Lis des confessions anonymes et histoires vraies. Amour, famille, secrets, humour — sans inscription et sans jugement.',
    heading: 'Confessions anonymes et histoires vraies en français',
    intro:
      'Sur confess., découvre chaque jour des confessions anonymes écrites par la communauté francophone. Amour, ruptures, famille, secrets, argent ou travail : partage librement ce que tu ressens, sans jugement.',
  },
  EN: {
    title: 'confess. - Anonymous confessions and real life stories',
    description:
      'Read anonymous confessions and true life stories. Love, family, secrets, funny moments — no sign-up required.',
    heading: 'Anonymous confessions and true life stories in English',
    intro:
      'Explore authentic anonymous confessions written by the English-speaking community. Share love, family, secrets, money, or work stories safely and without judgment.',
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
      description: `Read anonymous ${label} confessions and true stories on confess. Safe, honest, judgment-free.`,
      heading: `Anonymous ${label} confessions`,
      intro: `Browse real anonymous ${label} confessions. React with empathy or share your own anonymously.`,
    };
  }
  return {
    title: `Confessions ${label} anonymes | confess.`,
    description: `Lis des confessions ${label} anonymes et des histoires vraies sur confess.`,
    heading: `Confessions ${label} anonymes`,
    intro: `Découvre des confessions ${label} anonymes et sincères partagées sur confess. Sans inscription et sans jugement.`,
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
  if (up === 'FR' || up === 'EN') {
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
    lang: (readStringField(fields, 'lang') || 'FR').toUpperCase() === 'EN' ? 'en' : 'fr',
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
      inLanguage: ['fr', 'en'],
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

function renderServerShellHtml(opts: {
  heading: string;
  intro: string;
  paragraphs?: string[];
  faqs?: SeoFaqItem[];
  extraHtml?: string;
  lang?: LangCode;
}): string {
  const activeLang: LangCode = opts.lang || 'FR';
  const activeLangSlug = activeLang.toLowerCase();
  const paras = (opts.paragraphs || [])
    .map((p) => `<p style="font-size:15px;max-width:740px;margin:0 0 14px;opacity:0.86">${escapeHtml(p)}</p>`)
    .join('');
  const faqsHtml =
    opts.faqs && opts.faqs.length > 0
      ? `<section style="margin-top:28px"><h2 style="font-size:20px;font-weight:800;margin:0 0 12px">${activeLang === 'EN' ? 'Frequently asked questions' : 'Questions fréquentes'}</h2>${opts.faqs
          .map(
            (f) =>
              `<div style="margin:0 0 14px"><h3 style="font-size:16px;font-weight:700;margin:0 0 4px">${escapeHtml(f.q)}</h3><p style="margin:0;font-size:14.5px;opacity:0.86">${escapeHtml(f.a)}</p></div>`
          )
          .join('')}</section>`
      : '';
  const catLinks = ALL_STORY_CATS.map(
    (c) =>
      `<a href="/${activeLangSlug}/${CATEGORY_SLUGS_BY_LANG[activeLang][c]}" style="color:#FF5E96;text-decoration:none">${escapeHtml(CATEGORY_LABELS[activeLang][c])}</a>`
  ).join(' · ');

  return `<div style="max-width:980px;margin:0 auto;padding:32px 20px 64px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;line-height:1.65">
    <header style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.08)">
      <a href="/" style="font-size:24px;font-weight:800;text-decoration:none;color:inherit">confess<span style="color:#FF2E7A">.</span></a>
      <nav aria-label="Navigation principale" style="display:flex;flex-wrap:wrap;gap:16px;font-size:14px;font-weight:600">
        <a href="/tendances" style="color:inherit;text-decoration:none">Tendances</a>
        <a href="/actus" style="color:inherit;text-decoration:none">Actus</a>
        <a href="/communaute" style="color:inherit;text-decoration:none">Communauté</a>
        <a href="/a-propos" style="color:inherit;text-decoration:none">À propos</a>
        <a href="/contact" style="color:inherit;text-decoration:none">Contact</a>
      </nav>
    </header>
    <main style="padding-top:28px">
      <h1 style="font-size:32px;line-height:1.18;font-weight:800;margin:0 0 12px">${escapeHtml(opts.heading)}</h1>
      <p style="font-size:16px;max-width:740px;margin:0 0 20px;opacity:0.88">${escapeHtml(opts.intro)}</p>
      ${paras}
      ${opts.extraHtml || ''}
      ${faqsHtml}
      <section style="margin-top:28px">
        <h2 style="font-size:20px;font-weight:800;margin:0 0 10px">${activeLang === 'EN' ? 'Explore all categories' : 'Explorer toutes les rubriques'}</h2>
        <p style="font-size:14.5px;margin:0 0 14px">${catLinks}</p>
        <p style="font-size:14px;margin:0"><a href="/fr" style="color:#FF5E96">Français</a> · <a href="/en" style="color:#FF5E96">English</a></p>
      </section>
    </main>
    <footer style="margin-top:40px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.08);font-size:13.5px;opacity:0.82">
      <nav aria-label="Liens légaux" style="display:flex;flex-wrap:wrap;gap:16px">
        <a href="/confidentialite" style="color:inherit">Politique de confidentialité</a>
        <a href="/conditions" style="color:inherit">Conditions d'utilisation</a>
        <a href="/regles" style="color:inherit">Règles de la communauté</a>
        <a href="/a-propos" style="color:inherit">À propos</a>
        <a href="/actus" style="color:inherit">Actus</a>
        <a href="/rss.xml" style="color:inherit">RSS</a>
        <a href="/sitemap.xml" style="color:inherit">Sitemap</a>
        <a href="/sitemap-all.xml" style="color:inherit">Sitemap complet</a>
        <a href="/sitemap-pages.xml" style="color:inherit">Sitemap pages</a>
        <a href="/sitemap-categories.xml" style="color:inherit">Sitemap catégories</a>
        <a href="/sitemap-actus.xml" style="color:inherit">Sitemap actus</a>
        <a href="/sitemap-stories.xml" style="color:inherit">Sitemap histoires</a>
        <a href="/contact" style="color:inherit">Contact</a>
      </nav>
    </footer>
  </div>`;
}

function buildRichPageLd(opts: {
  baseUrl: string;
  canonical: string;
  title: string;
  description: string;
  lang: string;
  schemaType?: 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'WebPage';
  breadcrumbs: Array<{ name: string; url: string }>;
  faqs?: SeoFaqItem[];
}): string {
  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      name: 'confess.',
      url: opts.baseUrl,
      logo: `${opts.baseUrl}/pwa-512x512.png`,
    },
    {
      '@type': 'WebSite',
      name: 'confess.',
      url: opts.baseUrl,
      inLanguage: ['fr', 'en'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${opts.baseUrl}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': opts.schemaType || 'WebPage',
      name: opts.title,
      description: opts.description,
      url: opts.canonical,
      inLanguage: opts.lang,
      isPartOf: { '@type': 'WebSite', name: 'confess.', url: opts.baseUrl },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: opts.breadcrumbs.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: b.name,
        item: b.url,
      })),
    },
  ];
  if (opts.faqs && opts.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: opts.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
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
    .replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>\s*/gi, '')
    .replace(/<script\s+id="confess-jsonld"[^>]*>[\s\S]*?<\/script>\s*/gi, '')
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
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(opts.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(opts.canonical)}" />`
    )
    .replace('</head>', `${opts.extraHead}</head>`);

  if (opts.fallbackBody) {
    out = out.replace(
      /<div id="root">[\s\S]*?(?=\s*<noscript|\s*<script\s+type="module"|\s*<script>)/i,
      `<div id="root">${opts.fallbackBody}</div>`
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
        dir: 'ltr',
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
    const description = found.snippet || `Lis cette confession anonyme sur confess.`;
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
        dir: 'ltr',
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
    /^\/(fr|en)\/admin(?:\/|$)/.test(lowerPath);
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
  const langCatMatch = cleanPath.match(/^\/(fr|en)(?:\/([a-z-]+))?$/i);
  if (langCatMatch) {
    const lang = slugToLang(langCatMatch[1]);
    const catSlug = langCatMatch[2];
    if (lang) {
      if (catSlug) {
        const cat = slugToCategory(lang, catSlug);
        if (cat) {
          const copy = getSharedCategorySeoCopy(lang, cat);
          const canonical = `${CANONICAL_SITE_URL}/${lang.toLowerCase()}/${CATEGORY_SLUGS_BY_LANG[lang][cat]}`;
          const pageLd = buildRichPageLd({
            baseUrl: CANONICAL_SITE_URL,
            canonical,
            title: copy.title,
            description: copy.description,
            lang: lang.toLowerCase(),
            schemaType: 'CollectionPage',
            breadcrumbs: [
              { name: 'confess.', url: `${CANONICAL_SITE_URL}/` },
              { name: lang === 'EN' ? 'English' : 'Français', url: `${CANONICAL_SITE_URL}/${lang.toLowerCase()}` },
              { name: CATEGORY_LABELS[lang][cat], url: canonical },
            ],
            faqs: copy.faqs,
          });
          return {
            status: 200,
            html: applyHeadMeta(html, {
              lang: lang.toLowerCase(),
              dir: 'ltr',
              title: copy.title,
              description: copy.description,
              robots: 'index,follow',
              canonical,
              ogType: 'website',
              ogImage: defaultOgImage,
              extraHead: `${buildHreflangTags(CANONICAL_SITE_URL, cat)}<script id="confess-jsonld" type="application/ld+json">${pageLd}</script>`,
              fallbackBody: renderServerShellHtml({
                heading: copy.heading,
                intro: copy.intro,
                paragraphs: copy.paragraphs,
                faqs: copy.faqs,
                lang,
              }),
            }),
          };
        }
      } else {
        const copy = SHARED_HOME_SEO_COPY[lang];
        const canonical = `${CANONICAL_SITE_URL}/${lang.toLowerCase()}`;
        const pageLd = buildRichPageLd({
          baseUrl: CANONICAL_SITE_URL,
          canonical,
          title: copy.title,
          description: copy.description,
          lang: lang.toLowerCase(),
          schemaType: 'CollectionPage',
          breadcrumbs: [
            { name: 'confess.', url: `${CANONICAL_SITE_URL}/` },
            { name: lang === 'EN' ? 'English' : 'Français', url: canonical },
          ],
          faqs: copy.faqs,
        });
        return {
          status: 200,
          html: applyHeadMeta(html, {
            lang: lang.toLowerCase(),
            dir: 'ltr',
            title: copy.title,
            description: copy.description,
            robots: 'index,follow',
            canonical,
            ogType: 'website',
            ogImage: defaultOgImage,
            extraHead: `${buildHreflangTags(CANONICAL_SITE_URL)}<script id="confess-jsonld" type="application/ld+json">${pageLd}</script>`,
            fallbackBody: renderServerShellHtml({
              heading: copy.heading,
              intro: copy.intro,
              paragraphs: copy.paragraphs,
              faqs: copy.faqs,
              lang,
            }),
          }),
        };
      }
    }
  }

  // 4. Static public routes (sections & legal pages)
  const staticSeo = STATIC_ROUTE_SEO[cleanPath];
  if (staticSeo) {
    const canonical = `${CANONICAL_SITE_URL}${cleanPath}`;
    const pageLd = buildRichPageLd({
      baseUrl: CANONICAL_SITE_URL,
      canonical,
      title: staticSeo.title,
      description: staticSeo.description,
      lang: 'fr',
      schemaType: staticSeo.schemaType,
      breadcrumbs: [
        { name: 'confess.', url: `${CANONICAL_SITE_URL}/` },
        { name: staticSeo.heading, url: canonical },
      ],
      faqs: staticSeo.faqs,
    });
    return {
      status: 200,
      html: applyHeadMeta(html, {
        lang: 'fr',
        dir: 'ltr',
        title: staticSeo.title,
        description: staticSeo.description,
        robots: 'index,follow',
        canonical,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: `<script id="confess-jsonld" type="application/ld+json">${pageLd}</script>`,
        fallbackBody: renderServerShellHtml({
          heading: staticSeo.heading,
          intro: staticSeo.intro,
          paragraphs: staticSeo.paragraphs,
          faqs: staticSeo.faqs,
        }),
      }),
    };
  }

  // 5. Default home /
  const home = SHARED_HOME_SEO_COPY.FR;
  const homeLd = buildRichPageLd({
    baseUrl: CANONICAL_SITE_URL,
    canonical: `${CANONICAL_SITE_URL}/`,
    title: home.title,
    description: home.description,
    lang: 'fr',
    schemaType: 'CollectionPage',
    breadcrumbs: [{ name: 'confess.', url: `${CANONICAL_SITE_URL}/` }],
    faqs: home.faqs,
  });
  return {
    status: 200,
    html: applyHeadMeta(html, {
      lang: 'fr',
      dir: 'ltr',
      title: home.title,
      description: home.description,
      robots: 'index,follow',
      canonical: `${CANONICAL_SITE_URL}/`,
      ogType: 'website',
      ogImage: defaultOgImage,
      extraHead: `${buildHreflangTags(CANONICAL_SITE_URL)}<script id="confess-jsonld" type="application/ld+json">${homeLd}</script>`,
      fallbackBody: renderServerShellHtml({
        heading: home.heading,
        intro: home.intro,
        paragraphs: home.paragraphs,
        faqs: home.faqs,
      }),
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

  // Public Web Push VAPID configuration status (never exposes private key)
  app.get('/api/push-config', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.status(200).json(getVapidStatus());
  });

  // Admin-only Web Push dispatch endpoint (mirrors Vercel /api/admin?action=push-broadcast)
  app.post('/api/push-broadcast', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const result = await handlePushBroadcast({
      authHeader: req.get('authorization'),
      title: req.body?.title,
      body: req.body?.body,
      url: req.body?.url,
      tag: req.body?.tag,
      subscriptions: req.body?.subscriptions,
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

  // Dynamic /robots.txt linking all canonical sitemap URLs
  app.get('/robots.txt', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400');
    res.set('X-Content-Type-Options', 'nosniff');
    res
      .type('text/plain; charset=utf-8')
      .send(
        [
          'User-agent: *',
          'Allow: /',
          '',
          `Sitemap: ${CANONICAL_SITE_URL}/sitemap.xml`,
          `Sitemap: ${CANONICAL_SITE_URL}/sitemap-all.xml`,
          `Sitemap: ${CANONICAL_SITE_URL}/sitemap-pages.xml`,
          `Sitemap: ${CANONICAL_SITE_URL}/sitemap-categories.xml`,
          `Sitemap: ${CANONICAL_SITE_URL}/sitemap-actus.xml`,
          `Sitemap: ${CANONICAL_SITE_URL}/sitemap-stories.xml`,
          '',
        ].join('\n')
      );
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

  // Cached server-side sitemap index + unified sitemap-all.xml + 4 section sitemaps regenerated on publish/hide/delete via /api/sitemap-refresh
  const sitemapRoutes: Array<{ paths: string[]; section: SitemapSection }> = [
    { paths: ['/sitemap.xml', '/sitemap.xml/'], section: 'index' },
    { paths: ['/sitemap-all.xml', '/sitemap-all.xml/'], section: 'all' },
    { paths: ['/sitemap-pages.xml', '/sitemap-pages.xml/'], section: 'pages' },
    { paths: ['/sitemap-categories.xml', '/sitemap-categories.xml/'], section: 'categories' },
    { paths: ['/sitemap-actus.xml', '/sitemap-actus.xml/'], section: 'actus' },
    { paths: ['/sitemap-stories.xml', '/sitemap-stories.xml/'], section: 'stories' },
  ];
  for (const route of sitemapRoutes) {
    app.get(route.paths, async (req, res) => {
      const result = await getCachedSitemapSectionResponse(route.section, {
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
  }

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
