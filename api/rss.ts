import { getCachedRssResponse } from './_rss.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(
  req: VercelReq & { method?: string },
  res: VercelRes
): Promise<void> {
  const ifNoneMatchRaw = req.headers['if-none-match'];
  const ifNoneMatch = Array.isArray(ifNoneMatchRaw) ? ifNoneMatchRaw[0] : ifNoneMatchRaw;

  const result = await getCachedRssResponse({
    method: req.method,
    ifNoneMatch,
  });

  res.statusCode = result.status;
  for (const [key, value] of Object.entries(result.headers)) {
    res.setHeader(key, value);
  }
  res.end(result.body);
}
