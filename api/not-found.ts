import fs from 'fs';
import path from 'path';
import { escapeHtml } from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

function loadNotFoundTemplate(): string {
  const candidates = [
    path.resolve(process.cwd(), 'dist', '404.html'),
    path.resolve(process.cwd(), 'public', '404.html'),
  ];
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        return fs.readFileSync(file, 'utf-8');
      }
    } catch {
      // try next candidate
    }
  }
  return `<!doctype html><html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><meta name="robots" content="noindex,nofollow" /><title>404 — Page introuvable | confess.</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b090d;color:#f8f5f7;font-family:system-ui,sans-serif;text-align:center;padding:24px"><main><h1>404 — Page introuvable</h1><p>Type d'erreur : HTTP 404</p><p id="err-path">Chemin : /</p><a href="/" style="color:#ff2e7a">Retour à l'accueil</a></main></body></html>`;
}

export default function handler(req: VercelReq, res: VercelRes): void {
  const rawUrl = (req.url || '/').split('?')[0] || '/';
  const safePath = escapeHtml(rawUrl.slice(0, 200));
  const template = loadNotFoundTemplate();
  const body = template.replace(
    /<p class="detail" id="err-path">[^<]*<\/p>/,
    `<p class="detail" id="err-path">Chemin : ${safePath}</p>`
  );

  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.end(body);
}
