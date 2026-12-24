import { classifyStoryWithGemini } from './_gemini.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(
  req: VercelReq & { method?: string; body?: { title?: string; text?: string } },
  res: VercelRes
): Promise<void> {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const title = typeof req.body?.title === 'string' ? req.body.title : '';
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  if (!title.trim() && !text.trim()) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Missing title or text' }));
    return;
  }

  const result = await classifyStoryWithGemini(title, text);
  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result.body));
}
