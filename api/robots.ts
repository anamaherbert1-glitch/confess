import { CANONICAL_SITE_URL } from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default function handler(_req: VercelReq, res: VercelRes): void {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(`User-agent: *\nAllow: /\n\nSitemap: ${CANONICAL_SITE_URL}/sitemap.xml\n`);
}
