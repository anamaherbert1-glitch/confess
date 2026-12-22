import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Load Firebase project/database coordinates from firebase-applet-config.json (no secrets)
interface FirebaseConfigLite {
  projectId: string;
  firestoreDatabaseId: string;
}
let fbConfig: FirebaseConfigLite = { projectId: '', firestoreDatabaseId: '(default)' };
try {
  const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf-8');
  const parsed = JSON.parse(raw) as Partial<FirebaseConfigLite>;
  fbConfig = {
    projectId: parsed.projectId || '',
    firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
  };
} catch {
  // Keep defaults
}

interface DynamicStorySeo {
  id: string;
  title: string;
  snippet: string;
  lang: string;
  category: string;
}

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${fbConfig.projectId}/databases/${fbConfig.firestoreDatabaseId}/documents`;

let cachedStories: { ts: number; items: DynamicStorySeo[] } = { ts: 0, items: [] };
let cachedAdsTxt: { ts: number; text: string } = { ts: 0, text: '' };
const storyDetailCache = new Map<string, { ts: number; item: DynamicStorySeo | null }>();
const CACHE_TTL_MS = 60 * 1000;

function readStringField(fields: Record<string, { stringValue?: string; booleanValue?: boolean }> | undefined, key: string): string {
  return fields?.[key]?.stringValue || '';
}

async function fetchPublicStoriesForSeo(): Promise<DynamicStorySeo[]> {
  if (!fbConfig.projectId) return [];
  if (Date.now() - cachedStories.ts < CACHE_TTL_MS && cachedStories.items.length > 0) {
    return cachedStories.items;
  }
  try {
    const res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'stories' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'isHidden' },
              op: 'EQUAL',
              value: { booleanValue: false },
            },
          },
          limit: 500,
        },
      }),
    });
    if (!res.ok) return cachedStories.items;
    const rows = (await res.json()) as Array<{
      document?: {
        name: string;
        fields?: Record<string, { stringValue?: string; booleanValue?: boolean }>;
      };
    }>;

    const items: DynamicStorySeo[] = [];
    for (const row of rows) {
      if (!row.document?.name || !row.document.fields) continue;
      const parts = row.document.name.split('/');
      const id = parts[parts.length - 1];
      const title = readStringField(row.document.fields, 'title') || 'Confession anonyme';
      const rawText = readStringField(row.document.fields, 'text');
      const snippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 160);
      const lang = (readStringField(row.document.fields, 'lang') || 'FR').toLowerCase();
      const category =
        readStringField(row.document.fields, 'detectedCategory') ||
        readStringField(row.document.fields, 'category') ||
        'confession';
      items.push({ id, title, snippet, lang, category });
    }
    cachedStories = { ts: Date.now(), items };
    return items;
  } catch {
    return cachedStories.items;
  }
}

async function fetchSingleStoryForSeo(storyId: string): Promise<DynamicStorySeo | null> {
  if (!fbConfig.projectId || !/^[a-zA-Z0-9_-]{1,128}$/.test(storyId)) return null;
  const cached = storyDetailCache.get(storyId);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.item;
  }
  try {
    const res = await fetch(`${FIRESTORE_BASE}/stories/${encodeURIComponent(storyId)}`);
    if (!res.ok) {
      storyDetailCache.set(storyId, { ts: Date.now(), item: null });
      return null;
    }
    const doc = (await res.json()) as {
      fields?: Record<string, { stringValue?: string; booleanValue?: boolean }>;
    };
    if (!doc.fields || doc.fields.isHidden?.booleanValue === true) {
      storyDetailCache.set(storyId, { ts: Date.now(), item: null });
      return null;
    }
    const item: DynamicStorySeo = {
      id: storyId,
      title: readStringField(doc.fields, 'title') || 'Confession anonyme',
      snippet: readStringField(doc.fields, 'text').replace(/\s+/g, ' ').trim().slice(0, 160),
      lang: (readStringField(doc.fields, 'lang') || 'FR').toLowerCase(),
      category:
        readStringField(doc.fields, 'detectedCategory') ||
        readStringField(doc.fields, 'category') ||
        'confession',
    };
    storyDetailCache.set(storyId, { ts: Date.now(), item });
    return item;
  } catch {
    return null;
  }
}

async function fetchAdsTxtFromConfig(): Promise<string> {
  if (!fbConfig.projectId) return '';
  if (Date.now() - cachedAdsTxt.ts < CACHE_TTL_MS) {
    return cachedAdsTxt.text;
  }
  try {
    const res = await fetch(`${FIRESTORE_BASE}/siteConfig/global`);
    if (!res.ok) return cachedAdsTxt.text;
    const doc = (await res.json()) as {
      fields?: Record<string, { stringValue?: string; booleanValue?: boolean }>;
    };
    const text = readStringField(doc.fields, 'adsTxt').trim();
    cachedAdsTxt = { ts: Date.now(), text };
    return text;
  } catch {
    return cachedAdsTxt.text;
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function injectSeo(html: string, reqPath: string, baseUrl: string): Promise<string> {
  const storyMatch = reqPath.match(/^\/histoire\/([a-zA-Z0-9_-]+)/);
  if (storyMatch) {
    const storyId = storyMatch[1];
    const found = await fetchSingleStoryForSeo(storyId);
    if (found) {
      const title = `${found.title} — confess.`;
      const description = `${found.snippet} Lis et écoute cette confession anonyme (${found.category}) sur confess.`;
      const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: found.title,
        description: found.snippet,
        inLanguage: found.lang,
        articleSection: found.category,
        author: { '@type': 'Person', name: 'Anonyme' },
        publisher: { '@type': 'Organization', name: 'confess.' },
        mainEntityOfPage: `${baseUrl}/histoire/${found.id}`,
      });

      let out = html
        .replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`)
        .replace(
          /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
          `<meta name="description" content="${escapeHtml(description)}" />`
        )
        .replace(
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
          `<meta property="og:title" content="${escapeHtml(title)}" />`
        )
        .replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
          `<meta property="og:description" content="${escapeHtml(description)}" />`
        )
        .replace(
          '</head>',
          `<link rel="canonical" href="${escapeHtml(baseUrl + '/histoire/' + found.id)}" /><script type="application/ld+json">${jsonLd}</script></head>`
        );

      out = out.replace(
        /<div id="root">[\s\S]*?<\/div>\s*<script/,
        `<div id="root"><article style="max-width:720px;margin:40px auto;padding:20px;font-family:sans-serif"><h1>${escapeHtml(found.title)}</h1><p>${escapeHtml(found.snippet)}</p><p>Confession anonyme · ${escapeHtml(found.category)} · ${escapeHtml(found.lang.toUpperCase())}</p></article></div><script`
      );
      return out;
    }
  }

  const routeMeta: Record<string, { title: string; description: string }> = {
    '/tendances': {
      title: 'Tendances — confessions les plus lues | confess.',
      description: 'Les confessions et histoires anonymes les plus écoutées et partagées du moment sur confess.',
    },
    '/vocal': {
      title: 'Vocal — confessions audio en continu | confess.',
      description: 'Écoute des histoires vraies et confessions anonymes en audio, enchaînées sans interruption.',
    },
    '/communaute': {
      title: 'Communauté en direct — confess.',
      description: "Rejoins des lecteurs et auditeurs anonymes en direct sur confess.",
    },
    '/regles': {
      title: 'Règles de la communauté — confess.',
      description: "Bienveillance, anonymat et sécurité : découvre les règles d'utilisation de confess.",
    },
    '/confidentialite': {
      title: 'Politique de confidentialité — confess.',
      description: 'Transparence sur les données locales, la modération, les cookies et la publicité sur confess.',
    },
    '/contact': {
      title: 'Contact — confess.',
      description: "Contacte l'équipe de confess. pour une question, un signalement ou une demande de partenariat.",
    },
    '/admin': {
      title: 'Administration — confess.',
      description: 'Tableau de bord de modération et de pilotage confess.',
    },
  };

  const meta = routeMeta[reqPath];
  if (meta) {
    return html
      .replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${escapeHtml(meta.description)}" />`
      )
      .replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
      );
  }

  return html;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Dynamic /ads.txt served directly from Firestore siteConfig/global
  app.get('/ads.txt', async (_req, res) => {
    const content = await fetchAdsTxtFromConfig();
    res.set('Cache-Control', 'public, max-age=60');
    res
      .type('text/plain; charset=utf-8')
      .send(content || '# ads.txt non configuré dans /admin\n');
  });

  // Dynamic /sitemap.xml generated from real public Firestore stories
  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticRoutes = [
      '/',
      '/tendances',
      '/vocal',
      '/communaute',
      '/profil',
      '/regles',
      '/confidentialite',
      '/contact',
    ];
    const stories = await fetchPublicStoriesForSeo();
    const urls = [
      ...staticRoutes.map(
        (route) =>
          `<url><loc>${escapeXml(baseUrl + route)}</loc><changefreq>${route === '/' ? 'hourly' : 'daily'}</changefreq><priority>${route === '/' ? '1.0' : '0.8'}</priority></url>`
      ),
      ...stories.map(
        (s) =>
          `<url><loc>${escapeXml(`${baseUrl}/histoire/${s.id}`)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`
      ),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
    res.set('Cache-Control', 'public, max-age=60');
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl.split('?')[0];
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
        const finalHtml = await injectSeo(transformed, url, baseUrl);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
    app.use('*', async (req, res) => {
      const url = req.originalUrl.split('?')[0];
      const template = fs.readFileSync(path.resolve(distPath, 'index.html'), 'utf-8');
      const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      const finalHtml = await injectSeo(template, url, baseUrl);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`confess. server listening on http://localhost:${PORT}`);
  });
}

startServer();
