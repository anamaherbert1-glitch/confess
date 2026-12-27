import { handleActuImageUpload } from './_actusImage.js';
import { handleHeroAudioDelete, handleHeroAudioUpload } from './_heroAudio.js';
import { handlePushBroadcast } from './_push.js';
import { handleSitemapRefresh } from './_sitemap.js';
import type { VercelReq, VercelRes } from './_shared.js';

function readAction(req: VercelReq): string {
  const q = req.query?.action;
  if (typeof q === 'string' && q.trim()) return q.trim().toLowerCase();
  if (Array.isArray(q) && q[0]) return q[0].trim().toLowerCase();
  const rawPath = (req.url || '').split('?')[0].toLowerCase();
  if (rawPath.endsWith('/actus-image')) return 'actus-image';
  if (rawPath.endsWith('/hero-audio')) return 'hero-audio';
  if (rawPath.endsWith('/sitemap-refresh')) return 'sitemap-refresh';
  if (rawPath.endsWith('/push-broadcast')) return 'push-broadcast';
  return '';
}

function getAuthHeader(req: VercelReq): string | undefined {
  const rawAuth = req.headers.authorization;
  return Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
}

export default async function handler(
  req: VercelReq & { method?: string; body?: unknown },
  res: VercelRes
): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  const action = readAction(req);
  const authHeader = getAuthHeader(req);

  if (action === 'actus-image') {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'POST');
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const body =
      req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const result = await handleActuImageUpload({
      authHeader,
      imageBase64: body.imageBase64,
      mimeType: body.mimeType,
      slug: body.slug,
    });
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
    return;
  }

  if (action === 'hero-audio') {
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
        parsedBody = req.body as { audioBase64?: unknown; mimeType?: unknown; fileName?: unknown };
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
    res.setHeader('Allow', 'POST, DELETE');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  if (action === 'sitemap-refresh') {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'POST');
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const result = await handleSitemapRefresh(authHeader);
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
    return;
  }

  if (action === 'push-broadcast') {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'POST');
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    let parsedBody: Record<string, unknown> = {};
    if (typeof req.body === 'string') {
      try {
        parsedBody = JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Requête JSON invalide.' }));
        return;
      }
    } else if (req.body && typeof req.body === 'object') {
      parsedBody = req.body as Record<string, unknown>;
    }

    const result = await handlePushBroadcast({
      authHeader,
      title: parsedBody.title,
      body: parsedBody.body,
      url: parsedBody.url,
      tag: parsedBody.tag,
      subscriptions: parsedBody.subscriptions,
    });
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Unknown admin endpoint' }));
}
