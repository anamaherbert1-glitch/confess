import { handleHeroAudioDelete, handleHeroAudioUpload } from './_heroAudio.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(
  req: VercelReq & {
    method?: string;
    body?: { audioBase64?: unknown; mimeType?: unknown; fileName?: unknown };
  },
  res: VercelRes
): Promise<void> {
  const rawAuth = req.headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    let parsedBody: { audioBase64?: unknown; mimeType?: unknown; fileName?: unknown } | undefined;
    if (typeof req.body === 'string') {
      try {
        parsedBody = JSON.parse(req.body) as {
          audioBase64?: unknown;
          mimeType?: unknown;
          fileName?: unknown;
        };
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Requête JSON invalide.' }));
        return;
      }
    } else if (req.body && typeof req.body === 'object') {
      parsedBody = req.body;
    }

    const result = await handleHeroAudioUpload({
      authHeader,
      audioBase64: parsedBody?.audioBase64,
      mimeType: parsedBody?.mimeType,
      fileName: parsedBody?.fileName,
    });
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
    return;
  }

  if (req.method === 'DELETE') {
    const result = await handleHeroAudioDelete({ authHeader });
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ error: 'Method not allowed' }));
}
