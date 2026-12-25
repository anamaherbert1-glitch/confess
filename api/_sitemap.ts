import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ALL_STORY_CATS,
  buildActuPath,
  buildStoryPath,
  CANONICAL_SITE_URL,
  CATEGORY_SLUGS_BY_LANG,
  escapeXml,
  fetchPublishedActusWithStatus,
  fetchStoriesForSitemapWithStatus,
  LANG_SLUGS,
} from './_shared.js';
import type { DynamicActuSeo, LangCode, SitemapStoryItem } from './_shared.js';
import { invalidateRssCache } from './_rss.js';

interface SitemapCacheEntry {
  xml: string;
  etag: string;
  lastModified: string;
  generatedAt: number;
  urlCount: number;
  storyCount: number;
  ok: boolean;
}

export interface SitemapHttpResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
  cacheState: 'MEMORY-HIT' | 'FRESH' | 'STALE-FALLBACK' | 'DEGRADED';
  generatedAt: number;
  urlCount: number;
  storyCount: number;
}

// Keep cached XML in memory until invalidated by publish/hide/delete (with a generous 1h safety ceiling for serverless isolates)
const MEMORY_MAX_AGE_MS = 60 * 60 * 1000;
const REFRESH_COOLDOWN_MS = 10 * 1000;

let cachedEntry: SitemapCacheEntry | null = null;
let inFlightBuild: Promise<SitemapCacheEntry> | null = null;
let lastForcedRefreshAt = 0;
let cachedWebApiKey: string | null = null;

function getFirebaseWebApiKey(): string {
  const fromEnv = (process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  if (fromEnv) return fromEnv;
  if (cachedWebApiKey !== null) return cachedWebApiKey;
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'firebase-applet-config.json'),
  ];
  for (const cfgPath of candidates) {
    try {
      const raw = fs.readFileSync(cfgPath, 'utf-8');
      const parsed = JSON.parse(raw) as { apiKey?: string };
      if (typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
        cachedWebApiKey = parsed.apiKey.trim();
        return cachedWebApiKey;
      }
    } catch {
      // Try next candidate path
    }
  }
  cachedWebApiKey = '';
  return cachedWebApiKey;
}

async function verifySignedInToken(authHeader: string | undefined): Promise<boolean> {
  const raw = (authHeader || '').trim();
  const match = raw.match(/^Bearer\s+(.+)$/i);
  const idToken = match ? match[1].trim() : '';
  if (!idToken || idToken.length < 20) return false;

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) return false;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ idToken }),
      }
    ).finally(() => clearTimeout(timer));
    if (!resp.ok) return false;
    const data = (await resp.json()) as { users?: Array<{ disabled?: boolean }> };
    return Boolean(data.users?.[0] && !data.users[0].disabled);
  } catch {
    return false;
  }
}

export function buildSitemapXml(
  stories: SitemapStoryItem[],
  actus: DynamicActuSeo[] = []
): {
  xml: string;
  urlCount: number;
  storyCount: number;
  actuCount: number;
  latestIso: string;
} {
  const baseUrl = CANONICAL_SITE_URL;
  let newestDay = '';
  let newestIso = '';
  let newestActuDay = '';
  const newestByLang = new Map<string, string>();
  const newestByLangCat = new Map<string, string>();

  for (const s of stories) {
    if (s.lastmodIso && s.lastmodIso > newestIso) {
      newestIso = s.lastmodIso;
    }
    const day = s.lastmodIso ? s.lastmodIso.slice(0, 10) : '';
    if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    if (day > newestDay) newestDay = day;
    const prevLang = newestByLang.get(s.lang) || '';
    if (day > prevLang) newestByLang.set(s.lang, day);
    const lcKey = `${s.lang}:${s.category}`;
    const prevLc = newestByLangCat.get(lcKey) || '';
    if (day > prevLc) newestByLangCat.set(lcKey, day);
  }

  for (const a of actus) {
    if (!a.isPublished) continue;
    const iso = a.lastmodIso || a.publishedAtIso;
    if (iso && iso > newestIso) newestIso = iso;
    const day = iso ? iso.slice(0, 10) : '';
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day) && day > newestActuDay) {
      newestActuDay = day;
    }
  }

  const lastmodTag = (day: string | undefined): string =>
    day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? `<lastmod>${escapeXml(day)}</lastmod>` : '';

  const coreRoutes = [
    { path: '/', freq: 'hourly', priority: '1.0', lastmod: newestDay },
    { path: '/actus', freq: 'daily', priority: '0.9', lastmod: newestActuDay || newestDay },
    { path: '/tendances', freq: 'daily', priority: '0.9', lastmod: newestDay },
    { path: '/vocal', freq: 'daily', priority: '0.9', lastmod: newestDay },
    { path: '/communaute', freq: 'daily', priority: '0.7', lastmod: '' },
    { path: '/confidentialite', freq: 'monthly', priority: '0.5', lastmod: '' },
    { path: '/conditions', freq: 'monthly', priority: '0.5', lastmod: '' },
    { path: '/regles', freq: 'monthly', priority: '0.5', lastmod: '' },
    { path: '/a-propos', freq: 'monthly', priority: '0.6', lastmod: '' },
    { path: '/contact', freq: 'monthly', priority: '0.5', lastmod: '' },
  ];

  const langAndCatRoutes: Array<{ path: string; freq: string; priority: string; lastmod: string }> =
    [];
  for (const slug of LANG_SLUGS) {
    const lang = slug.toUpperCase() as LangCode;
    langAndCatRoutes.push({
      path: `/${slug}`,
      freq: 'hourly',
      priority: '0.9',
      lastmod: newestByLang.get(slug) || '',
    });
    for (const cat of ALL_STORY_CATS) {
      const catSlug = CATEGORY_SLUGS_BY_LANG[lang][cat];
      langAndCatRoutes.push({
        path: `/${slug}/${catSlug}`,
        freq: 'daily',
        priority: '0.8',
        lastmod: newestByLangCat.get(`${slug}:${cat}`) || '',
      });
    }
  }

  const seenLocs = new Set<string>();
  const urlNodes: string[] = [];

  for (const r of [...coreRoutes, ...langAndCatRoutes]) {
    const loc = `${baseUrl}${r.path}`;
    if (seenLocs.has(loc)) continue;
    seenLocs.add(loc);
    urlNodes.push(
      `<url><loc>${escapeXml(loc)}</loc>${lastmodTag(r.lastmod)}<changefreq>${r.freq}</changefreq><priority>${r.priority}</priority></url>`
    );
  }

  let actuCount = 0;
  for (const a of actus) {
    if (!a.isPublished || !a.slug) continue;
    const loc = `${baseUrl}${buildActuPath(a.slug)}`;
    if (seenLocs.has(loc)) continue;
    seenLocs.add(loc);
    actuCount += 1;
    const day = (a.lastmodIso || a.publishedAtIso || '').slice(0, 10);
    urlNodes.push(
      `<url><loc>${escapeXml(loc)}</loc>${lastmodTag(day)}<changefreq>weekly</changefreq><priority>0.8</priority></url>`
    );
  }

  let storyCount = 0;
  for (const s of stories) {
    const loc = `${baseUrl}${buildStoryPath(s.id)}`;
    if (seenLocs.has(loc)) continue;
    seenLocs.add(loc);
    storyCount += 1;
    const day = s.lastmodIso ? s.lastmodIso.slice(0, 10) : '';
    urlNodes.push(
      `<url><loc>${escapeXml(loc)}</loc>${lastmodTag(day)}<changefreq>weekly</changefreq><priority>0.7</priority></url>`
    );
  }

  // Must start strictly at byte 0 with XML declaration (no BOM, no whitespace, no text before it)
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlNodes.join('')}</urlset>`;
  return { xml, urlCount: urlNodes.length, storyCount, actuCount, latestIso: newestIso };
}

async function generateSitemapEntry(): Promise<SitemapCacheEntry> {
  if (inFlightBuild) return inFlightBuild;

  inFlightBuild = (async () => {
    const [storiesRes, actusRes] = await Promise.all([
      fetchStoriesForSitemapWithStatus(),
      fetchPublishedActusWithStatus(500),
    ]);
    const ok = storiesRes.ok;
    const { xml, urlCount, storyCount, latestIso } = buildSitemapXml(
      storiesRes.items,
      actusRes.items
    );
    const hash = crypto.createHash('sha256').update(xml).digest('hex').slice(0, 16);
    const now = Date.now();
    const parsedLatest = latestIso ? new Date(latestIso) : null;
    const lastModified =
      parsedLatest && !Number.isNaN(parsedLatest.getTime())
        ? parsedLatest.toUTCString()
        : new Date(now).toUTCString();

    const entry: SitemapCacheEntry = {
      xml,
      etag: `"${hash}"`,
      lastModified,
      generatedAt: now,
      urlCount,
      storyCount,
      ok,
    };

    if (ok) {
      cachedEntry = entry;
    }
    return entry;
  })().finally(() => {
    inFlightBuild = null;
  });

  return inFlightBuild;
}

export async function getCachedSitemapResponse(opts?: {
  method?: string;
  ifNoneMatch?: string;
  ifModifiedSince?: string;
}): Promise<SitemapHttpResponse> {
  const method = (opts?.method || 'GET').toUpperCase();
  const now = Date.now();
  let entry: SitemapCacheEntry;
  let cacheState: SitemapHttpResponse['cacheState'];

  if (cachedEntry && now - cachedEntry.generatedAt < MEMORY_MAX_AGE_MS) {
    entry = cachedEntry;
    cacheState = 'MEMORY-HIT';
  } else {
    const fresh = await generateSitemapEntry();
    if (fresh.ok) {
      entry = fresh;
      cacheState = 'FRESH';
    } else if (cachedEntry) {
      entry = cachedEntry;
      cacheState = 'STALE-FALLBACK';
    } else {
      entry = fresh;
      cacheState = 'DEGRADED';
    }
  }

  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/xml; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'ETag': entry.etag,
    'Last-Modified': entry.lastModified,
    // Fast CDN hits + serve stale instantly during background refresh or transient errors
    'Cache-Control':
      entry.ok || cacheState === 'STALE-FALLBACK'
        ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400, stale-if-error=604800'
        : 'no-store',
  };

  // Support conditional GET (304 Not Modified) for faster crawler re-checks
  if (method === 'GET' && opts?.ifNoneMatch && opts.ifNoneMatch.trim() === entry.etag) {
    return {
      status: 304,
      headers: baseHeaders,
      body: '',
      cacheState,
      generatedAt: entry.generatedAt,
      urlCount: entry.urlCount,
      storyCount: entry.storyCount,
    };
  }

  return {
    status: 200,
    headers: baseHeaders,
    body: method === 'HEAD' ? '' : entry.xml,
    cacheState,
    generatedAt: entry.generatedAt,
    urlCount: entry.urlCount,
    storyCount: entry.storyCount,
  };
}

/**
 * Triggered automatically after a story is published, hidden, restored, or deleted.
 * Protected by Firebase Auth ID token verification and a 10s server-side cooldown.
 */
export async function handleSitemapRefresh(authHeader: string | undefined): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const verified = await verifySignedInToken(authHeader);
  if (!verified) {
    return { status: 401, body: { error: 'Authentification requise.' } };
  }

  const now = Date.now();
  if (cachedEntry && now - lastForcedRefreshAt < REFRESH_COOLDOWN_MS) {
    return {
      status: 200,
      body: {
        ok: true,
        throttled: true,
        urlCount: cachedEntry.urlCount,
        storyCount: cachedEntry.storyCount,
      },
    };
  }

  lastForcedRefreshAt = now;
  invalidateRssCache();
  const entry = await generateSitemapEntry();
  return {
    status: entry.ok ? 200 : 502,
    body: {
      ok: entry.ok,
      throttled: false,
      urlCount: entry.urlCount,
      storyCount: entry.storyCount,
      generatedAt: entry.generatedAt,
    },
  };
}
