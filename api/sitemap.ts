import { getCachedSitemapResponse } from './_sitemap.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(
  req: VercelReq & { method?: string },
  res: VercelRes
): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Allow', 'GET, HEAD');
    res.end('Method not allowed');
    return;
  }

  const rawInm = req.headers['if-none-match'];
  const rawIms = req.headers['if-modified-since'];
  const result = await getCachedSitemapResponse({
    method,
    ifNoneMatch: Array.isArray(rawInm) ? rawInm[0] : rawInm,
    ifModifiedSince: Array.isArray(rawIms) ? rawIms[0] : rawIms,
  });

  res.statusCode = result.status;
  for (const [key, value] of Object.entries(result.headers)) {
    res.setHeader(key, value);
  }
  res.end(result.body);
}
