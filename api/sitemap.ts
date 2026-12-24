import {
  buildStoryPath,
  CATEGORY_SLUGS_BY_LANG,
  escapeXml,
  fetchPublicStoriesForSeo,
  getBaseUrl,
  LANG_SLUGS,
} from './_shared.js';
import type { LangCode, VercelReq, VercelRes } from './_shared.js';

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const baseUrl = getBaseUrl(req);
  const coreRoutes = [
    { path: '/', freq: 'hourly', priority: '1.0' },
    { path: '/tendances', freq: 'daily', priority: '0.9' },
    { path: '/vocal', freq: 'daily', priority: '0.9' },
    { path: '/communaute', freq: 'daily', priority: '0.7' },
    { path: '/confidentialite', freq: 'monthly', priority: '0.5' },
    { path: '/conditions', freq: 'monthly', priority: '0.5' },
    { path: '/regles', freq: 'monthly', priority: '0.5' },
    { path: '/a-propos', freq: 'monthly', priority: '0.6' },
    { path: '/contact', freq: 'monthly', priority: '0.5' },
  ];

  const langAndCatRoutes: Array<{ path: string; freq: string; priority: string }> = [];
  for (const slug of LANG_SLUGS) {
    const lang = slug.toUpperCase() as LangCode;
    langAndCatRoutes.push({ path: `/${slug}`, freq: 'hourly', priority: '0.9' });
    for (const catSlug of Object.values(CATEGORY_SLUGS_BY_LANG[lang])) {
      langAndCatRoutes.push({
        path: `/${slug}/${catSlug}`,
        freq: 'daily',
        priority: '0.8',
      });
    }
  }

  const stories = await fetchPublicStoriesForSeo();
  const urls = [
    ...[...coreRoutes, ...langAndCatRoutes].map(
      (r) =>
        `<url><loc>${escapeXml(baseUrl + r.path)}</loc><changefreq>${r.freq}</changefreq><priority>${r.priority}</priority></url>`
    ),
    ...stories.map((s) => {
      const storyPath = buildStoryPath(s.id, s.title);
      const lastmod = s.createdAtIso
        ? `<lastmod>${escapeXml(s.createdAtIso.slice(0, 10))}</lastmod>`
        : '';
      return `<url><loc>${escapeXml(baseUrl + storyPath)}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.7</priority></url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.end(xml);
}
