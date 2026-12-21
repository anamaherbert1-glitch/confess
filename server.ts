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

// Lightweight SEO summary list synced with starter story IDs for /sitemap.xml and SSR meta injection
const SEO_STORIES: Array<{ id: string; title: string; snippet: string; lang: string; category: string }> = [
  { id: 'fr-01', title: 'Je lui ai envoyé un message ce soir', snippet: "Ça fait 3 ans qu'on ne se parle plus. Je l'ai supprimé... puis je l'ai réécrit. Personne ne le sait.", lang: 'fr', category: 'Amour' },
  { id: 'fr-02', title: "Le cours de yoga prénatal par erreur", snippet: "Aujourd'hui je me suis trompée de salle et j'ai assisté à un cours de yoga prénatal alors que je ne suis pas enceinte.", lang: 'fr', category: 'Drôle' },
  { id: 'fr-03', title: 'Chez mes parents à 27 ans', snippet: "Je dors chez mes parents à 27 ans et je me sens en retard sur tout. J'ai honte d'en parler, même à mes amis.", lang: 'fr', category: 'Triste' },
  { id: 'fr-04', title: 'Mon père travaille deux jobs', snippet: "Mon père travaille 2 jobs et il ne sait pas que je suis fière de lui. Je n'ose pas lui dire en face.", lang: 'fr', category: 'Famille' },
  { id: 'fr-05', title: "J'ai pleuré dans le métro pour lui", snippet: "J'ai jamais dit à personne que je pleurais encore pour lui presque chaque soir avant de dormir.", lang: 'fr', category: 'Amour' },
  { id: 'fr-06', title: "J'ai fait semblant d'être malade", snippet: "J'ai fait semblant d'avoir une gastro pour éviter un mariage. J'ai passé la journée à manger des pâtes en peignoir.", lang: 'fr', category: 'Drôle' },
  { id: 'fr-07', title: 'La vérité sur mon salaire', snippet: "Toute ma famille croit que je gagne super bien ma vie alors que je finis chaque mois à découvert.", lang: 'fr', category: 'Argent' },
  { id: 'fr-08', title: "Insomnie à 3h du matin", snippet: "Il est 3h42, tout le monde dort et je repense à cette phrase que j'aurais dû dire il y a six ans.", lang: 'fr', category: 'Nuit' },
  { id: 'en-01', title: 'I still check his Spotify playlist', snippet: "We broke up two years ago, yet I still check if he added a new song every Friday night.", lang: 'en', category: 'Amour' },
  { id: 'en-02', title: 'I waved back at a stranger', snippet: "He was waving at his wife behind me. To save face, I pretended to stretch and ran to my bus.", lang: 'en', category: 'Drôle' },
  { id: 'es-01', title: 'Mi madre nunca leyó esa carta', snippet: "Escribí una carta pidiendo perdón hace tres años y la escondí detrás de su libro favorito.", lang: 'es', category: 'Famille' },
  { id: 'pt-01', title: 'Fingi que esqueci o aniversário dele', snippet: "Na verdade comprei o presente, mas fiquei com medo de parecer intenso demais.", lang: 'pt', category: 'Amour' },
];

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

function injectSeo(html: string, reqPath: string, baseUrl: string): string {
  const storyMatch = reqPath.match(/^\/histoire\/([a-zA-Z0-9_-]+)/);
  if (storyMatch) {
    const storyId = storyMatch[1];
    const found = SEO_STORIES.find((s) => s.id === storyId);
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
      description: "Rejoins des milliers de lecteurs et d'auditeurs anonymes en direct sur confess.",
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

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticRoutes = ['/', '/tendances', '/vocal', '/communaute', '/profil', '/regles', '/confidentialite', '/contact'];
    const urls = [
      ...staticRoutes.map(
        (route) =>
          `<url><loc>${escapeXml(baseUrl + route)}</loc><changefreq>${route === '/' ? 'hourly' : 'daily'}</changefreq><priority>${route === '/' ? '1.0' : '0.8'}</priority></url>`
      ),
      ...SEO_STORIES.map(
        (s) =>
          `<url><loc>${escapeXml(`${baseUrl}/histoire/${s.id}`)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`
      ),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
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
        res.status(200).set({ 'Content-Type': 'text/html' }).end(injectSeo(transformed, url, baseUrl));
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
    app.use('*', (req, res) => {
      const url = req.originalUrl.split('?')[0];
      const template = fs.readFileSync(path.resolve(distPath, 'index.html'), 'utf-8');
      const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      res.status(200).set({ 'Content-Type': 'text/html' }).end(injectSeo(template, url, baseUrl));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`confess. server listening on http://localhost:${PORT}`);
  });
}

startServer();
