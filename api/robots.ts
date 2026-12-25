import { CANONICAL_SITE_URL } from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

const ROBOTS_BODY = `User-agent: *\nAllow: /\n\nSitemap: ${CANONICAL_SITE_URL}/sitemap.xml\n`;

export default function handler(req: VercelReq & { method?: string }, res: VercelRes): void {
  const method = (req.method || 'GET').toUpperCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400');
  res.end(method === 'HEAD' ? '' : ROBOTS_BODY);
}
