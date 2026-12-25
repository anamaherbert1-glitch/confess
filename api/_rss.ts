import crypto from 'crypto';
import {
  buildActuPath,
  buildStoryPath,
  CANONICAL_SITE_URL,
  escapeHtml,
  escapeXml,
  fetchPublishedActusWithStatus,
  resolveAbsoluteMediaUrl,
} from './_shared.js';
import type { DynamicActuSeo } from './_shared.js';

interface RssCacheEntry {
  xml: string;
  etag: string;
  lastModified: string;
  generatedAt: number;
  itemCount: number;
  ok: boolean;
}

export interface RssHttpResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
  cacheState: 'MEMORY-HIT' | 'FRESH' | 'STALE-FALLBACK' | 'DEGRADED';
  generatedAt: number;
  itemCount: number;
}

const MEMORY_MAX_AGE_MS = 60 * 60 * 1000;
const MAX_RSS_ITEMS = 50;

let cachedRss: RssCacheEntry | null = null;
let inFlightRss: Promise<RssCacheEntry> | null = null;

function wrapCdata(raw: string): string {
  // Safely escape any accidental closing CDATA sequence
  return `<![CDATA[${raw.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

function formatArticleContentHtml(article: DynamicActuSeo): string {
  const coverUrl = resolveAbsoluteMediaUrl(article.coverImageUrl);
  const paragraphs = article.content
    .split(/\n{2,}|\r\n\r\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
    .join('');

  const coverHtml = `<p><img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(article.title)}" style="max-width:100%;height:auto;border-radius:12px;" /></p>`;
  const sourceLink = article.storyId
    ? `<p><strong>Histoire d’origine :</strong> <a href="${escapeHtml(`${CANONICAL_SITE_URL}${buildStoryPath(article.storyId)}`)}">Lire la confession complète sur confess.</a></p>`
    : '';

  return `${coverHtml}${paragraphs}${sourceLink}`;
}

function guessImageMime(url: string): string {
  const lower = url.toLowerCase().split('?')[0];
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.avif')) return 'image/avif';
  return 'image/jpeg';
}

export function buildRssXml(articles: DynamicActuSeo[]): {
  xml: string;
  itemCount: number;
  latestIso: string;
} {
  const publishedOnly = articles
    .filter((a) => a.isPublished && a.slug && a.title)
    .sort((a, b) =>
      (b.publishedAtIso || b.lastmodIso).localeCompare(a.publishedAtIso || a.lastmodIso)
    )
    .slice(0, MAX_RSS_ITEMS);

  let latestIso = '';
  const itemsXml: string[] = [];

  for (const a of publishedOnly) {
    const pubIso = a.publishedAtIso || a.lastmodIso;
    if (pubIso && pubIso > latestIso) latestIso = pubIso;
    const pubDateObj = pubIso ? new Date(pubIso) : new Date();
    const pubDateRfc = Number.isNaN(pubDateObj.getTime())
      ? new Date().toUTCString()
      : pubDateObj.toUTCString();

    const link = `${CANONICAL_SITE_URL}${buildActuPath(a.slug)}`;
    const mediaUrl = resolveAbsoluteMediaUrl(a.coverImageUrl);
    const mediaMime = guessImageMime(mediaUrl);
    const description =
      a.excerpt || a.content.replace(/\s+/g, ' ').trim().slice(0, 180) || a.title;
    const fullHtml = formatArticleContentHtml(a);

    itemsXml.push(
      `<item>` +
        `<title>${escapeXml(a.title)}</title>` +
        `<link>${escapeXml(link)}</link>` +
        `<guid isPermaLink="true">${escapeXml(link)}</guid>` +
        `<pubDate>${escapeXml(pubDateRfc)}</pubDate>` +
        `<dc:creator>${escapeXml(a.author || 'La rédaction confess.')}</dc:creator>` +
        (a.storyCategory ? `<category>${escapeXml(a.storyCategory)}</category>` : '') +
        `<description>${escapeXml(description)}</description>` +
        `<content:encoded>${wrapCdata(fullHtml)}</content:encoded>` +
        `<media:thumbnail url="${escapeXml(mediaUrl)}" width="1200" height="630" />` +
        `<media:content url="${escapeXml(mediaUrl)}" medium="image" type="${escapeXml(mediaMime)}" width="1200" height="630" />` +
      `</item>`
    );
  }

  const lastBuildDate =
    latestIso && !Number.isNaN(new Date(latestIso).getTime())
      ? new Date(latestIso).toUTCString()
      : new Date().toUTCString();

  // Strictly start at byte 0 with XML declaration (no BOM, no whitespace before it)
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">` +
    `<channel>` +
    `<title>confess. — Actus &amp; Récits éditoriaux</title>` +
    `<link>${CANONICAL_SITE_URL}/actus</link>` +
    `<description>Les derniers articles éditoriaux signés de confess., inspirés des histoires vraies de la communauté.</description>` +
    `<language>fr</language>` +
    `<lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>` +
    `<atom:link href="${CANONICAL_SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />` +
    `<image>` +
      `<url>${CANONICAL_SITE_URL}/pwa-512x512.png</url>` +
      `<title>confess. — Actus</title>` +
      `<link>${CANONICAL_SITE_URL}/actus</link>` +
    `</image>` +
    itemsXml.join('') +
    `</channel></rss>`;

  return { xml, itemCount: publishedOnly.length, latestIso };
}

export function invalidateRssCache(): void {
  cachedRss = null;
}

async function generateRssEntry(): Promise<RssCacheEntry> {
  if (inFlightRss) return inFlightRss;

  inFlightRss = (async () => {
    const { ok, items } = await fetchPublishedActusWithStatus(MAX_RSS_ITEMS * 2);
    const { xml, itemCount, latestIso } = buildRssXml(items);
    const hash = crypto.createHash('sha256').update(xml).digest('hex').slice(0, 16);
    const now = Date.now();
    const parsedLatest = latestIso ? new Date(latestIso) : null;
    const lastModified =
      parsedLatest && !Number.isNaN(parsedLatest.getTime())
        ? parsedLatest.toUTCString()
        : new Date(now).toUTCString();

    const entry: RssCacheEntry = {
      xml,
      etag: `"${hash}"`,
      lastModified,
      generatedAt: now,
      itemCount,
      ok,
    };

    if (ok) {
      cachedRss = entry;
    }
    return entry;
  })().finally(() => {
    inFlightRss = null;
  });

  return inFlightRss;
}

export async function getCachedRssResponse(opts?: {
  method?: string;
  ifNoneMatch?: string;
}): Promise<RssHttpResponse> {
  const method = (opts?.method || 'GET').toUpperCase();
  const now = Date.now();
  let entry: RssCacheEntry;
  let cacheState: RssHttpResponse['cacheState'];

  if (cachedRss && now - cachedRss.generatedAt < MEMORY_MAX_AGE_MS) {
    entry = cachedRss;
    cacheState = 'MEMORY-HIT';
  } else {
    const fresh = await generateRssEntry();
    if (fresh.ok) {
      entry = fresh;
      cacheState = 'FRESH';
    } else if (cachedRss) {
      entry = cachedRss;
      cacheState = 'STALE-FALLBACK';
    } else {
      entry = fresh;
      cacheState = 'DEGRADED';
    }
  }

  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/xml; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ETag: entry.etag,
    'Last-Modified': entry.lastModified,
    'Cache-Control':
      entry.ok || cacheState === 'STALE-FALLBACK'
        ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400, stale-if-error=604800'
        : 'no-store',
  };

  if (method === 'GET' && opts?.ifNoneMatch && opts.ifNoneMatch.trim() === entry.etag) {
    return {
      status: 304,
      headers: baseHeaders,
      body: '',
      cacheState,
      generatedAt: entry.generatedAt,
      itemCount: entry.itemCount,
    };
  }

  return {
    status: 200,
    headers: baseHeaders,
    body: method === 'HEAD' ? '' : entry.xml,
    cacheState,
    generatedAt: entry.generatedAt,
    itemCount: entry.itemCount,
  };
}
