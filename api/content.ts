import { classifyStoryWithGemini, transcribeAudioWithGeminiServer } from './_gemini.js';
import type { VercelReq, VercelRes } from './_shared.js';

function readAction(req: VercelReq): string {
  const q = req.query?.action;
  if (typeof q === 'string' && q.trim()) return q.trim().toLowerCase();
  if (Array.isArray(q) && q[0]) return q[0].trim().toLowerCase();
  const rawPath = (req.url || '').split('?')[0].toLowerCase();
  if (rawPath.endsWith('/classify')) return 'classify';
  if (rawPath.endsWith('/transcribe')) return 'transcribe';
  return '';
}

function parseJsonBody(body: unknown): Record<string, unknown> | null {
  if (body && typeof body === 'object') return body as Record<string, unknown>;
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
  return {};
}

export default async function handler(
  req: VercelReq & { method?: string; body?: unknown },
  res: VercelRes
): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const action = readAction(req);

  if (action === 'classify') {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'POST');
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const body = parseJsonBody(req.body) || {};
    const title = typeof body.title === 'string' ? body.title : '';
    const text = typeof body.text === 'string' ? body.text : '';
    if (!title.trim() && !text.trim()) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Missing title or text' }));
      return;
    }

    const result = await classifyStoryWithGemini(title, text);
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
    return;
  }

  if (action === 'transcribe') {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'POST');
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const body = parseJsonBody(req.body) || {};
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';
    if (!audioBase64 || audioBase64.length > 16 * 1024 * 1024) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid or oversized audio payload' }));
      return;
    }

    const result = await transcribeAudioWithGeminiServer(audioBase64, mimeType);
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Unknown content endpoint' }));
}
