import {
  ALL_STORY_CATS,
  buildStoryPath,
  CANONICAL_SITE_URL,
  CATEGORY_SLUGS_BY_LANG,
  escapeXml,
  fetchPublicStoriesForSeoWithStatus,
  LANG_SLUGS,
} from './_shared.js';
import type { LangCode, VercelReq, VercelRes } from './_shared.js';

export default async function handler(_req: VercelReq, res: VercelRes): Promise<void> {
  const baseUrl = CANONICAL_SITE_URL;
  const { ok, items: stories } = await fetchPublicStoriesForSeoWithStatus();

  // Compute real latest modification dates per language & language+category (no fabricated dates)
  let newestAny = '';
  const newestByLang = new Map<string, string>();
  const newestByLangCat = new Map<string, string>();

  for (const s of stories) {
    const day = s.lastmodIso ? s.lastmodIso.slice(0, 10) : '';
    if (!day) continue;
    if (day > newestAny) newestAny = day;
    const prevLang = newestByLang.get(s.lang) || '';
    if (day > prevLang) newestByLang.set(s.lang, day);
    const lcKey = `${s.lang}:${s.category}`;
    const prevLc = newestByLangCat.get(lcKey) || '';
    if (day > prevLc) newestByLangCat.set(lcKey, day);
  }

  const lastmodTag = (day: string | undefined): string =>
    day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? `<lastmod>${escapeXml(day)}</lastmod>` : '';

  const coreRoutes = [
    { path: '/', freq: 'hourly', priority: '1.0', lastmod: newestAny },
    { path: '/tendances', freq: 'daily', priority: '0.9', lastmod: newestAny },
    { path: '/vocal', freq: 'daily', priority: '0.9', lastmod: newestAny },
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

  const urls = [
    ...[...coreRoutes, ...langAndCatRoutes].map(
      (r) =>
        `<url><loc>${escapeXml(baseUrl + r.path)}</loc>${lastmodTag(r.lastmod)}<changefreq>${r.freq}</changefreq><priority>${r.priority}</priority></url>`
    ),
    ...stories.map((s) => {
      const storyPath = buildStoryPath(s.id);
      const day = s.lastmodIso ? s.lastmodIso.slice(0, 10) : '';
      return `<url><loc>${escapeXml(baseUrl + storyPath)}</loc>${lastmodTag(day)}<changefreq>weekly</changefreq><priority>0.7</priority></url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  // Short CDN cache when Firestore succeeds so publish/hide/delete reflect quickly; never cache transient failures
  res.setHeader(
    'Cache-Control',
    ok ? 'public, s-maxage=60, stale-while-revalidate=120' : 'no-store'
  );
  res.end(xml);
}
