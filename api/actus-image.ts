import { handleActuImageUpload } from './_actusImage.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(
  req: VercelReq & { method?: string; body?: Record<string, unknown> },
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
  const body = req.body || {};

  const result = await handleActuImageUpload({
    authHeader,
    imageBase64: body.imageBase64,
    mimeType: body.mimeType,
    slug: body.slug,
  });

  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
}
