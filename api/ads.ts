import { fetchAdsTxtFromConfig, VercelReq, VercelRes } from './_shared';

export default async function handler(_req: VercelReq, res: VercelRes): Promise<void> {
  const content = await fetchAdsTxtFromConfig();
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.end(content || '# ads.txt non configuré dans /admin\n');
}
