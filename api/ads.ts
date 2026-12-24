import { fetchAdsTxtFromConfig } from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(_req: VercelReq, res: VercelRes): Promise<void> {
  const content = await fetchAdsTxtFromConfig();
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.end(content || 'google.com, pub-4287025061262732, DIRECT, f08c47fec0942fa0\n');
}
