import { handleSitemapRefresh } from './_sitemap.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(
  req: VercelReq & { method?: string },
  res: VercelRes
): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const rawAuth = req.headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const result = await handleSitemapRefresh(authHeader);
  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
}
