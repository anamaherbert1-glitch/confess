import { fetchPublicSiteConfigFromFirestore } from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(_req: VercelReq, res: VercelRes): Promise<void> {
  const result = await fetchPublicSiteConfigFromFirestore();
  res.statusCode = result.reachable ? 200 : 502;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
  res.end(
    JSON.stringify({
      source: result.exists ? 'firestore' : 'default',
      reachable: result.reachable,
      config: result.config,
    })
  );
}
