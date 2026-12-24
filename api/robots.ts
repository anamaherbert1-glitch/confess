import { getBaseUrl } from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default function handler(req: VercelReq, res: VercelRes): void {
  const baseUrl = getBaseUrl(req);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
}
