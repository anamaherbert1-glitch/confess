import fs from 'fs';
import path from 'path';
import {
  buildStoryPath,
  escapeHtml,
  fetchSingleStoryForSeo,
  getBaseUrl,
  parseStoryIdFromSegment,
} from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

function applyHeadMeta(
  html: string,
  opts: {
    lang: string;
    dir: 'ltr' | 'rtl';
    title: string;
    description: string;
    robots: string;
    canonical: string;
    ogType: string;
    ogImage: string;
    extraHead: string;
    fallbackBody: string;
  }
): string {
  let out = html
    .replace(/<html[^>]*>/i, `<html lang="${escapeHtml(opts.lang)}" dir="${opts.dir}">`)
    .replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(opts.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(opts.description)}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${escapeHtml(opts.robots)}" />`
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${escapeHtml(opts.ogType)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(opts.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtml(opts.description)}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeHtml(opts.ogImage)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(opts.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtml(opts.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeHtml(opts.ogImage)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(opts.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(opts.canonical)}" />`
    )
    .replace('</head>', `${opts.extraHead}</head>`);

  if (opts.fallbackBody) {
    out = out.replace(
      /<div id="root">[\s\S]*?<script/,
      `<div id="root"></div><noscript>${opts.fallbackBody}</noscript><script`
    );
  }
  return out;
}

async function loadIndexHtml(baseUrl: string): Promise<string> {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        return fs.readFileSync(file, 'utf-8');
      }
    } catch {
      // Try next candidate
    }
  }
  try {
    const res = await fetch(`${baseUrl}/index.html`);
    if (res.ok) return await res.text();
  } catch {
    // Fall through to minimal HTML shell
  }
  return '<!doctype html><html lang="fr"><head><meta charset="UTF-8" /><title>confess.</title><meta name="description" content="Confessions anonymes" /><meta name="robots" content="index,follow" /><meta property="og:type" content="website" /><meta property="og:title" content="confess." /><meta property="og:description" content="Confessions anonymes" /><meta property="og:image" content="" /><meta name="twitter:title" content="confess." /><meta name="twitter:description" content="Confessions anonymes" /><meta name="twitter:image" content="" /></head><body><div id="root"></div><script></script></body></html>';
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const baseUrl = getBaseUrl(req);
  const rawSlug = Array.isArray(req.query?.slug) ? req.query?.slug[0] : req.query?.slug;
  const fallbackMatch = (req.url || '').match(/^\/histoire\/([^/?#]+)/);
  const slugSegment = (rawSlug || fallbackMatch?.[1] || '').trim();
  const storyId = parseStoryIdFromSegment(slugSegment);
  const defaultOgImage = `${baseUrl}/og-default.jpg`;
  const template = await loadIndexHtml(baseUrl);

  const found = storyId ? await fetchSingleStoryForSeo(storyId) : null;

  if (!found) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    res.end(
      applyHeadMeta(template, {
        lang: 'fr',
        dir: 'ltr',
        title: 'Histoire introuvable — confess.',
        description: "Cette confession n'est plus disponible ou a été masquée.",
        robots: 'noindex,nofollow',
        canonical: `${baseUrl}/histoire/${encodeURIComponent(storyId)}`,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: '',
        fallbackBody:
          '<main style="max-width:720px;margin:48px auto;padding:20px;font-family:sans-serif"><h1>Histoire introuvable</h1><p>Cette confession n\'est plus disponible.</p><a href="/">Retour à confess.</a></main>',
      })
    );
    return;
  }

  const canonicalPath = buildStoryPath(found.id, found.title);
  const title = `${found.title} — ${found.detectedCategory} | confess.`;
  const description = found.snippet || 'Lis et écoute cette confession anonyme sur confess.';
  const articleLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: found.title,
    description,
    inLanguage: found.lang,
    articleSection: found.detectedCategory,
    ...(found.createdAtIso ? { datePublished: found.createdAtIso } : {}),
    author: { '@type': 'Person', name: found.isAnonymous ? 'Anonyme' : found.author },
    publisher: {
      '@type': 'Organization',
      name: 'confess.',
      logo: { '@type': 'ImageObject', url: `${baseUrl}/pwa-512x512.png` },
    },
    mainEntityOfPage: `${baseUrl}${canonicalPath}`,
    image: defaultOgImage,
  });

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  res.end(
    applyHeadMeta(template, {
      lang: found.lang,
      dir: found.lang === 'ar' ? 'rtl' : 'ltr',
      title,
      description,
      robots: 'index,follow',
      canonical: `${baseUrl}${canonicalPath}`,
      ogType: 'article',
      ogImage: defaultOgImage,
      extraHead: `<script type="application/ld+json">${articleLd}</script>`,
      fallbackBody: `<main style="max-width:760px;margin:40px auto;padding:20px;font-family:sans-serif"><article><h1>${escapeHtml(found.title)}</h1><p>${escapeHtml(found.snippet)}</p><p>Confession anonyme · ${escapeHtml(found.detectedCategory)} · ${escapeHtml(found.lang.toUpperCase())}</p></article></main>`,
    })
  );
}
