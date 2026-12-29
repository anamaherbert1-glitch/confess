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
  resolveAbsoluteMediaUrl,
} from './_shared.js';
import type { DynamicActuSeo, LangCode, SitemapStoryItem, StoryCat } from './_shared.js';
import { invalidateRssCache } from './_rss.js';

export type SitemapSection = 'index' | 'all' | 'pages' | 'categories' | 'actus' | 'stories';

interface CachedSectionXml {
  xml: string;
  etag: string;
  lastModified: string;
  urlCount: number;
}

interface SitemapSnapshot {
  sections: Record<SitemapSection, CachedSectionXml>;
  generatedAt: number;
  urlCount: number;
  storyCount: number;
  actuCount: number;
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

let cachedSnapshot: SitemapSnapshot | null = null;
let inFlightBuild: Promise<SitemapSnapshot> | null = null;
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

interface SitemapDates {
  newestDay: string;
  newestIso: string;
  newestActuDay: string;
  newestActuIso: string;
  newestStoryIso: string;
  newestByLang: Map<string, string>;
  newestByLangCat: Map<string, string>;
}

function collectSitemapDates(
  stories: SitemapStoryItem[],
  actus: DynamicActuSeo[]
): SitemapDates {
  let newestDay = '';
  let newestIso = '';
  let newestActuDay = '';
  let newestActuIso = '';
  let newestStoryIso = '';
  const newestByLang = new Map<string, string>();
  const newestByLangCat = new Map<string, string>();

  for (const s of stories) {
    if (s.lastmodIso && s.lastmodIso > newestStoryIso) newestStoryIso = s.lastmodIso;
    if (s.lastmodIso && s.lastmodIso > newestIso) newestIso = s.lastmodIso;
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
    if (iso && iso > newestActuIso) newestActuIso = iso;
    if (iso && iso > newestIso) newestIso = iso;
    const day = iso ? iso.slice(0, 10) : '';
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day) && day > newestActuDay) {
      newestActuDay = day;
    }
  }

  return {
    newestDay,
    newestIso,
    newestActuDay,
    newestActuIso,
    newestStoryIso,
    newestByLang,
    newestByLangCat,
  };
}

function validDay(value: string | undefined): string {
  const day = value ? value.slice(0, 10) : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '';
}

function lastmodInlineTag(day: string | undefined): string {
  const clean = validDay(day);
  return clean ? `<lastmod>${escapeXml(clean)}</lastmod>` : '';
}

function buildHreflangLinksXml(baseUrl: string, category?: StoryCat): string {
  const links: string[] = [];
  for (const slug of LANG_SLUGS) {
    const lang = slug.toUpperCase() as LangCode;
    const href = category
      ? `${baseUrl}/${slug}/${CATEGORY_SLUGS_BY_LANG[lang][category]}`
      : `${baseUrl}/${slug}`;
    links.push(
      `    <xhtml:link rel="alternate" hreflang="${slug}" href="${escapeXml(href)}" />`
    );
  }
  const defaultHref = category
    ? `${baseUrl}/fr/${CATEGORY_SLUGS_BY_LANG.FR[category]}`
    : `${baseUrl}/`;
  links.push(
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(defaultHref)}" />`
  );
  return links.join('\n');
}

const STATIC_FALLBACK_LASTMOD = '2026-12-28';

function buildCoreRoutes(dates: SitemapDates) {
  const siteDay = validDay(dates.newestDay) || STATIC_FALLBACK_LASTMOD;
  const actuDay = validDay(dates.newestActuDay) || siteDay;
  return [
    { path: '/', freq: 'hourly', priority: '1.0', lastmod: siteDay },
    { path: '/actus', freq: 'daily', priority: '0.9', lastmod: actuDay },
    { path: '/tendances', freq: 'daily', priority: '0.9', lastmod: siteDay },
    { path: '/communaute', freq: 'daily', priority: '0.8', lastmod: siteDay },
    { path: '/a-propos', freq: 'monthly', priority: '0.7', lastmod: STATIC_FALLBACK_LASTMOD },
    { path: '/contact', freq: 'monthly', priority: '0.7', lastmod: STATIC_FALLBACK_LASTMOD },
    { path: '/regles', freq: 'monthly', priority: '0.6', lastmod: STATIC_FALLBACK_LASTMOD },
    { path: '/confidentialite', freq: 'monthly', priority: '0.6', lastmod: STATIC_FALLBACK_LASTMOD },
    { path: '/conditions', freq: 'monthly', priority: '0.6', lastmod: STATIC_FALLBACK_LASTMOD },
  ];
}

export function buildSitemapIndexXml(
  stories: SitemapStoryItem[],
  actus: DynamicActuSeo[] = []
): {
  xml: string;
  sitemapCount: number;
  latestIso: string;
} {
  const baseUrl = CANONICAL_SITE_URL;
  const dates = collectSitemapDates(stories, actus);
  const globalDay = validDay(dates.newestIso) || STATIC_FALLBACK_LASTMOD;
  const entries = [
    { loc: `${baseUrl}/sitemap-pages.xml`, lastmod: globalDay },
    { loc: `${baseUrl}/sitemap-categories.xml`, lastmod: validDay(dates.newestDay) || STATIC_FALLBACK_LASTMOD },
    { loc: `${baseUrl}/sitemap-actus.xml`, lastmod: validDay(dates.newestActuDay) || globalDay },
    { loc: `${baseUrl}/sitemap-stories.xml`, lastmod: validDay(dates.newestDay) || globalDay },
  ];

  const nodes = entries.map((item) => {
    const lm = item.lastmod ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : '';
    return `  <sitemap>\n    <loc>${escapeXml(item.loc)}</loc>${lm}\n  </sitemap>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${nodes.join('\n')}\n</sitemapindex>`;
  return { xml, sitemapCount: entries.length, latestIso: dates.newestIso };
}

export function buildPagesSitemapXml(
  stories: SitemapStoryItem[],
  actus: DynamicActuSeo[] = []
): { xml: string; urlCount: number; latestIso: string } {
  const baseUrl = CANONICAL_SITE_URL;
  const dates = collectSitemapDates(stories, actus);
  const coreRoutes = buildCoreRoutes(dates);

  const nodes = coreRoutes.map((r) => {
    const loc = `${baseUrl}${r.path}`;
    const lm = validDay(r.lastmod) ? `\n    <lastmod>${escapeXml(validDay(r.lastmod))}</lastmod>` : '';
    const alternates = r.path === '/' ? `\n${buildHreflangLinksXml(baseUrl)}` : '';
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lm}\n    <changefreq>${r.freq}</changefreq>\n    <priority>${r.priority}</priority>${alternates}\n  </url>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${nodes.join('\n')}\n</urlset>`;
  return { xml, urlCount: nodes.length, latestIso: dates.newestIso };
}

export function buildCategoriesSitemapXml(
  stories: SitemapStoryItem[]
): { xml: string; urlCount: number; latestIso: string } {
  const baseUrl = CANONICAL_SITE_URL;
  const dates = collectSitemapDates(stories, []);
  const nodes: string[] = [];

  const fallbackCatDay = validDay(dates.newestDay) || STATIC_FALLBACK_LASTMOD;
  for (const slug of LANG_SLUGS) {
    const lang = slug.toUpperCase() as LangCode;
    const hubLoc = `${baseUrl}/${slug}`;
    const hubDay = validDay(dates.newestByLang.get(slug)) || fallbackCatDay;
    const hubLm = hubDay ? `\n    <lastmod>${escapeXml(hubDay)}</lastmod>` : '';
    nodes.push(
      `  <url>\n    <loc>${escapeXml(hubLoc)}</loc>${hubLm}\n    <changefreq>hourly</changefreq>\n    <priority>0.9</priority>\n${buildHreflangLinksXml(baseUrl)}\n  </url>`
    );

    for (const cat of ALL_STORY_CATS) {
      const catSlug = CATEGORY_SLUGS_BY_LANG[lang][cat];
      const catLoc = `${baseUrl}/${slug}/${catSlug}`;
      const catDay = validDay(dates.newestByLangCat.get(`${slug}:${cat}`)) || hubDay;
      const catLm = catDay ? `\n    <lastmod>${escapeXml(catDay)}</lastmod>` : '';
      nodes.push(
        `  <url>\n    <loc>${escapeXml(catLoc)}</loc>${catLm}\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n${buildHreflangLinksXml(baseUrl, cat)}\n  </url>`
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${nodes.join('\n')}\n</urlset>`;
  return { xml, urlCount: nodes.length, latestIso: dates.newestStoryIso };
}

export function buildActusSitemapXml(
  actus: DynamicActuSeo[]
): { xml: string; urlCount: number; latestIso: string } {
  const baseUrl = CANONICAL_SITE_URL;
  const dates = collectSitemapDates([], actus);
  const seenLocs = new Set<string>();
  const nodes: string[] = [];

  for (const a of actus) {
    if (!a.isPublished || !a.slug) continue;
    const loc = `${baseUrl}${buildActuPath(a.slug)}`;
    if (seenLocs.has(loc)) continue;
    seenLocs.add(loc);
    const day = validDay(a.lastmodIso || a.publishedAtIso);
    const lm = day ? `\n    <lastmod>${escapeXml(day)}</lastmod>` : '';
    const rawCover = (a.coverImageUrl || '').trim();
    let imageBlock = '';
    if (rawCover) {
      const absImg = resolveAbsoluteMediaUrl(rawCover, `${baseUrl}/og-default.jpg`);
      if (absImg.startsWith('https://') || absImg.startsWith('http://')) {
        const titleTag = a.title ? `\n      <image:title>${escapeXml(a.title)}</image:title>` : '';
        imageBlock = `\n    <image:image>\n      <image:loc>${escapeXml(absImg)}</image:loc>${titleTag}\n    </image:image>`;
      }
    }
    nodes.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>${lm}\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>${imageBlock}\n  </url>`
    );
  }

  const body = nodes.length > 0 ? `\n${nodes.join('\n')}\n` : '\n';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${body}</urlset>`;
  return { xml, urlCount: nodes.length, latestIso: dates.newestActuIso };
}

export function buildStoriesSitemapXml(
  stories: SitemapStoryItem[]
): { xml: string; urlCount: number; latestIso: string } {
  const baseUrl = CANONICAL_SITE_URL;
  const dates = collectSitemapDates(stories, []);
  const seenLocs = new Set<string>();
  const nodes: string[] = [];

  for (const s of stories) {
    const loc = `${baseUrl}${buildStoryPath(s.id)}`;
    if (seenLocs.has(loc)) continue;
    seenLocs.add(loc);
    const day = validDay(s.lastmodIso);
    const lm = day ? `\n    <lastmod>${escapeXml(day)}</lastmod>` : '';
    nodes.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>${lm}\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`
    );
  }

  const body = nodes.length > 0 ? `\n${nodes.join('\n')}\n` : '\n';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`;
  return { xml, urlCount: nodes.length, latestIso: dates.newestStoryIso };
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
  const dates = collectSitemapDates(stories, actus);
  const coreRoutes = buildCoreRoutes(dates);

  const langAndCatRoutes: Array<{ path: string; freq: string; priority: string; lastmod: string }> =
    [];
  for (const slug of LANG_SLUGS) {
    const lang = slug.toUpperCase() as LangCode;
    langAndCatRoutes.push({
      path: `/${slug}`,
      freq: 'hourly',
      priority: '0.9',
      lastmod: dates.newestByLang.get(slug) || '',
    });
    for (const cat of ALL_STORY_CATS) {
      const catSlug = CATEGORY_SLUGS_BY_LANG[lang][cat];
      langAndCatRoutes.push({
        path: `/${slug}/${catSlug}`,
        freq: 'daily',
        priority: '0.8',
        lastmod: dates.newestByLangCat.get(`${slug}:${cat}`) || '',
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
      `<url><loc>${escapeXml(loc)}</loc>${lastmodInlineTag(r.lastmod)}<changefreq>${r.freq}</changefreq><priority>${r.priority}</priority></url>`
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
      `<url><loc>${escapeXml(loc)}</loc>${lastmodInlineTag(day)}<changefreq>weekly</changefreq><priority>0.8</priority></url>`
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
      `<url><loc>${escapeXml(loc)}</loc>${lastmodInlineTag(day)}<changefreq>weekly</changefreq><priority>0.7</priority></url>`
    );
  }

  // Must start strictly at byte 0 with XML declaration (no BOM, no whitespace, no text before it)
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlNodes.join('')}</urlset>`;
  return { xml, urlCount: urlNodes.length, storyCount, actuCount, latestIso: dates.newestIso };
}

function makeCachedSection(
  xml: string,
  latestIso: string,
  urlCount: number,
  now: number
): CachedSectionXml {
  const hash = crypto.createHash('sha256').update(xml).digest('hex').slice(0, 16);
  const parsedLatest = latestIso ? new Date(latestIso) : null;
  const lastModified =
    parsedLatest && !Number.isNaN(parsedLatest.getTime())
      ? parsedLatest.toUTCString()
      : new Date(now).toUTCString();
  return {
    xml,
    etag: `"${hash}"`,
    lastModified,
    urlCount,
  };
}

async function generateSitemapSnapshot(): Promise<SitemapSnapshot> {
  if (inFlightBuild) return inFlightBuild;

  inFlightBuild = (async () => {
    const [storiesRes, actusRes] = await Promise.all([
      fetchStoriesForSitemapWithStatus(),
      fetchPublishedActusWithStatus(500),
    ]);
    const ok = storiesRes.ok;
    const now = Date.now();

    const indexBuilt = buildSitemapIndexXml(storiesRes.items, actusRes.items);
    const allBuilt = buildSitemapXml(storiesRes.items, actusRes.items);
    const pagesBuilt = buildPagesSitemapXml(storiesRes.items, actusRes.items);
    const catsBuilt = buildCategoriesSitemapXml(storiesRes.items);
    const actusBuilt = buildActusSitemapXml(actusRes.items);
    const storiesBuilt = buildStoriesSitemapXml(storiesRes.items);

    const totalUrls =
      pagesBuilt.urlCount + catsBuilt.urlCount + actusBuilt.urlCount + storiesBuilt.urlCount;

    const snapshot: SitemapSnapshot = {
      sections: {
        index: makeCachedSection(indexBuilt.xml, indexBuilt.latestIso, totalUrls, now),
        all: makeCachedSection(allBuilt.xml, allBuilt.latestIso, allBuilt.urlCount, now),
        pages: makeCachedSection(pagesBuilt.xml, pagesBuilt.latestIso, pagesBuilt.urlCount, now),
        categories: makeCachedSection(catsBuilt.xml, catsBuilt.latestIso, catsBuilt.urlCount, now),
        actus: makeCachedSection(actusBuilt.xml, actusBuilt.latestIso, actusBuilt.urlCount, now),
        stories: makeCachedSection(
          storiesBuilt.xml,
          storiesBuilt.latestIso,
          storiesBuilt.urlCount,
          now
        ),
      },
      generatedAt: now,
      urlCount: totalUrls,
      storyCount: storiesBuilt.urlCount,
      actuCount: actusBuilt.urlCount,
      ok,
    };

    if (ok) {
      cachedSnapshot = snapshot;
    }
    return snapshot;
  })().finally(() => {
    inFlightBuild = null;
  });

  return inFlightBuild;
}

export async function getCachedSitemapSectionResponse(
  section: SitemapSection,
  opts?: {
    method?: string;
    ifNoneMatch?: string;
    ifModifiedSince?: string;
  }
): Promise<SitemapHttpResponse> {
  const method = (opts?.method || 'GET').toUpperCase();
  const now = Date.now();
  let snapshot: SitemapSnapshot;
  let cacheState: SitemapHttpResponse['cacheState'];

  if (cachedSnapshot && now - cachedSnapshot.generatedAt < MEMORY_MAX_AGE_MS) {
    snapshot = cachedSnapshot;
    cacheState = 'MEMORY-HIT';
  } else {
    const fresh = await generateSitemapSnapshot();
    if (fresh.ok) {
      snapshot = fresh;
      cacheState = 'FRESH';
    } else if (cachedSnapshot) {
      snapshot = cachedSnapshot;
      cacheState = 'STALE-FALLBACK';
    } else {
      snapshot = fresh;
      cacheState = 'DEGRADED';
    }
  }

  const entry = snapshot.sections[section];
  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/xml; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, follow',
    'ETag': entry.etag,
    'Last-Modified': entry.lastModified,
    // Fast CDN hits + serve stale instantly during background refresh or transient errors
    'Cache-Control':
      snapshot.ok || cacheState === 'STALE-FALLBACK'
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
      generatedAt: snapshot.generatedAt,
      urlCount: entry.urlCount,
      storyCount: snapshot.storyCount,
    };
  }

  return {
    status: 200,
    headers: baseHeaders,
    body: method === 'HEAD' ? '' : entry.xml,
    cacheState,
    generatedAt: snapshot.generatedAt,
    urlCount: entry.urlCount,
    storyCount: snapshot.storyCount,
  };
}

export async function getCachedSitemapResponse(opts?: {
  method?: string;
  ifNoneMatch?: string;
  ifModifiedSince?: string;
}): Promise<SitemapHttpResponse> {
  return getCachedSitemapSectionResponse('index', opts);
}

/**
 * Triggered automatically after a story or actu is published, hidden, restored, or deleted.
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
  if (cachedSnapshot && now - lastForcedRefreshAt < REFRESH_COOLDOWN_MS) {
    return {
      status: 200,
      body: {
        ok: true,
        throttled: true,
        urlCount: cachedSnapshot.urlCount,
        storyCount: cachedSnapshot.storyCount,
      },
    };
  }

  lastForcedRefreshAt = now;
  invalidateRssCache();
  const snapshot = await generateSitemapSnapshot();
  return {
    status: snapshot.ok ? 200 : 502,
    body: {
      ok: snapshot.ok,
      throttled: false,
      urlCount: snapshot.urlCount,
      storyCount: snapshot.storyCount,
      actuCount: snapshot.actuCount,
      generatedAt: snapshot.generatedAt,
    },
  };
}
