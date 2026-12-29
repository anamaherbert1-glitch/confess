import fs from 'fs';
import path from 'path';
import {
  ALL_STORY_CATS,
  buildActuPath,
  buildStoryPath,
  CANONICAL_SITE_URL,
  CATEGORY_LABELS,
  CATEGORY_SLUGS_BY_LANG,
  escapeHtml,
  fetchAdsTxtFromConfig,
  fetchPublishedActusWithStatus,
  fetchPublicStoriesForSeo,
  fetchSingleActuForSeo,
  fetchSingleStoryForSeo,
  getCategorySeoCopy,
  HOME_SEO_COPY,
  LANG_SLUGS,
  parseStoryIdFromSegment,
  resolveAbsoluteMediaUrl,
  slugToCategory,
  slugToLang,
  STATIC_ROUTE_SEO,
} from './_shared.js';
import { getCachedRssResponse } from './_rss.js';
import { getCachedSitemapSectionResponse } from './_sitemap.js';
import type { SitemapSection } from './_sitemap.js';
import type {
  DynamicActuSeo,
  DynamicStorySeo,
  LangCode,
  SeoFaqItem,
  StoryCat,
  VercelReq,
  VercelRes,
} from './_shared.js';

function buildHreflangTags(baseUrl: string, category?: StoryCat): string {
  const tags: string[] = [];
  for (const slug of LANG_SLUGS) {
    const lang = slug.toUpperCase() as LangCode;
    const href = category
      ? `${baseUrl}/${slug}/${CATEGORY_SLUGS_BY_LANG[lang][category]}`
      : `${baseUrl}/${slug}`;
    tags.push(`<link rel="alternate" hreflang="${slug}" href="${escapeHtml(href)}" />`);
  }
  const defaultHref = category
    ? `${baseUrl}/fr/${CATEGORY_SLUGS_BY_LANG.FR[category]}`
    : `${baseUrl}/`;
  tags.push(`<link rel="alternate" hreflang="x-default" href="${escapeHtml(defaultHref)}" />`);
  return tags.join('');
}

function buildPageJsonLd(opts: {
  baseUrl: string;
  canonical: string;
  title: string;
  description: string;
  lang: string;
  schemaType?: 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'WebPage';
  breadcrumbs: Array<{ name: string; url: string }>;
  faqs?: SeoFaqItem[];
}): string {
  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      name: 'confess.',
      url: opts.baseUrl,
      logo: `${opts.baseUrl}/pwa-512x512.png`,
    },
    {
      '@type': 'WebSite',
      name: 'confess.',
      url: opts.baseUrl,
      inLanguage: ['fr', 'en'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${opts.baseUrl}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': opts.schemaType || 'WebPage',
      name: opts.title,
      description: opts.description,
      url: opts.canonical,
      inLanguage: opts.lang,
      isPartOf: { '@type': 'WebSite', name: 'confess.', url: opts.baseUrl },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: opts.breadcrumbs.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: b.name,
        item: b.url,
      })),
    },
  ];
  if (opts.faqs && opts.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: opts.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
}

function buildBreadcrumbJsonLd(
  breadcrumbs: Array<{ name: string; url: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: b.name,
      item: b.url,
    })),
  };
}

function renderFaqsHtml(faqs: SeoFaqItem[] | undefined, lang: LangCode): string {
  if (!faqs || faqs.length === 0) return '';
  const heading = lang === 'EN' ? 'Frequently asked questions' : 'Questions fréquentes';
  const items = faqs
    .map(
      (f) =>
        `<div style="margin:0 0 14px"><h3 style="font-size:16px;font-weight:700;margin:0 0 4px">${escapeHtml(f.q)}</h3><p style="margin:0;font-size:14.5px;opacity:0.86">${escapeHtml(f.a)}</p></div>`
    )
    .join('');
  return `<section style="margin-top:28px"><h2 style="font-size:20px;font-weight:800;margin:0 0 12px">${heading}</h2>${items}</section>`;
}

function renderStoryListHtml(stories: DynamicStorySeo[], heading: string): string {
  if (stories.length === 0) return '';
  const items = stories
    .slice(0, 12)
    .map(
      (s) =>
        `<article style="margin:0 0 18px;padding:16px;border-radius:16px;border:1px solid rgba(255,255,255,0.12)"><h3 style="font-size:17px;margin:0 0 6px"><a href="${escapeHtml(buildStoryPath(s.id))}" style="color:inherit;text-decoration:none">${escapeHtml(s.title)}</a></h3><p style="margin:0;font-size:14.5px;opacity:0.86">${escapeHtml(s.snippet)}</p></article>`
    )
    .join('');
  return `<section style="margin-top:28px"><h2 style="font-size:21px;font-weight:800;margin:0 0 14px">${escapeHtml(heading)}</h2>${items}</section>`;
}

const LANG_LABELS: Record<LangCode, string> = {
  FR: 'Français',
  EN: 'English',
};

function renderShellHtml(opts: {
  heading: string;
  intro: string;
  paragraphs?: string[];
  faqs?: SeoFaqItem[];
  extraHtml?: string;
  lang?: LangCode;
}): string {
  const activeLang: LangCode = opts.lang || 'FR';
  const activeLangSlug = activeLang.toLowerCase();
  const paras = (opts.paragraphs || [])
    .map((p) => `<p style="font-size:15px;max-width:740px;margin:0 0 14px;opacity:0.86">${escapeHtml(p)}</p>`)
    .join('');
  const catLinks = ALL_STORY_CATS.map(
    (c) =>
      `<a href="/${activeLangSlug}/${CATEGORY_SLUGS_BY_LANG[activeLang][c]}" style="color:#FF5E96;text-decoration:none">${escapeHtml(CATEGORY_LABELS[activeLang][c])}</a>`
  ).join(' · ');
  const langLinks = LANG_SLUGS.map((slug) => {
    const lc = slug.toUpperCase() as LangCode;
    return `<a href="/${slug}" style="color:#FF5E96;text-decoration:none">${escapeHtml(LANG_LABELS[lc])}</a>`;
  }).join(' · ');

  return `<div style="max-width:980px;margin:0 auto;padding:32px 20px 64px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;line-height:1.65">
    <header style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.08)">
      <a href="/" style="font-size:24px;font-weight:800;text-decoration:none;color:inherit">confess<span style="color:#FF2E7A">.</span></a>
      <nav aria-label="Navigation principale" style="display:flex;flex-wrap:wrap;gap:16px;font-size:14px;font-weight:600">
        <a href="/tendances" style="color:inherit;text-decoration:none">Tendances</a>
        <a href="/actus" style="color:inherit;text-decoration:none">Actus</a>
        <a href="/communaute" style="color:inherit;text-decoration:none">Communauté</a>
        <a href="/a-propos" style="color:inherit;text-decoration:none">À propos</a>
        <a href="/contact" style="color:inherit;text-decoration:none">Contact</a>
      </nav>
    </header>
    <main style="padding-top:28px">
      <h1 style="font-size:32px;line-height:1.18;font-weight:800;margin:0 0 12px">${escapeHtml(opts.heading)}</h1>
      <p style="font-size:16px;max-width:740px;margin:0 0 20px;opacity:0.88">${escapeHtml(opts.intro)}</p>
      ${paras}
      ${opts.extraHtml || ''}
      ${renderFaqsHtml(opts.faqs, activeLang)}
      <section style="margin-top:28px">
        <h2 style="font-size:20px;font-weight:800;margin:0 0 10px">${activeLang === 'EN' ? 'Explore all categories' : 'Explorer toutes les rubriques'}</h2>
        <p style="font-size:14.5px;margin:0 0 14px">${catLinks}</p>
        <h2 style="font-size:18px;font-weight:800;margin:0 0 8px">${activeLang === 'EN' ? 'Languages' : 'Langues'}</h2>
        <p style="font-size:14px;margin:0">${langLinks}</p>
      </section>
    </main>
    <footer style="margin-top:40px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.08);font-size:13.5px;opacity:0.82">
      <nav aria-label="Liens légaux" style="display:flex;flex-wrap:wrap;gap:16px">
        <a href="/confidentialite" style="color:inherit">Politique de confidentialité</a>
        <a href="/conditions" style="color:inherit">Conditions d'utilisation</a>
        <a href="/regles" style="color:inherit">Règles de la communauté</a>
        <a href="/a-propos" style="color:inherit">À propos</a>
        <a href="/actus" style="color:inherit">Actus</a>
        <a href="/rss.xml" style="color:inherit">RSS</a>
        <a href="/sitemap.xml" style="color:inherit">Sitemap</a>
        <a href="/sitemap-all.xml" style="color:inherit">Sitemap complet</a>
        <a href="/sitemap-pages.xml" style="color:inherit">Sitemap pages</a>
        <a href="/sitemap-categories.xml" style="color:inherit">Sitemap catégories</a>
        <a href="/sitemap-actus.xml" style="color:inherit">Sitemap actus</a>
        <a href="/sitemap-stories.xml" style="color:inherit">Sitemap histoires</a>
        <a href="/contact" style="color:inherit">Contact</a>
      </nav>
    </footer>
  </div>`;
}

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
    bodyHtml: string;
  }
): string {
  // Remove existing hreflang and JSON-LD blocks so every page outputs only its own accurate tags
  let out = html
    .replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>\s*/gi, '')
    .replace(/<script\s+id="confess-jsonld"[^>]*>[\s\S]*?<\/script>\s*/gi, '')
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
    .replace(
      '</head>',
      `${/<link\s+rel="sitemap"/i.test(html) ? '' : `<link rel="sitemap" type="application/xml" title="Sitemap" href="${CANONICAL_SITE_URL}/sitemap.xml" />`}${opts.extraHead}</head>`
    );

  if (opts.bodyHtml) {
    out = out.replace(
      /<div id="root">[\s\S]*?(?=\s*<noscript|\s*<script\s+type="module"|\s*<script>)/i,
      `<div id="root">${opts.bodyHtml}</div>`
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
  return '<!doctype html><html lang="fr"><head><meta charset="UTF-8" /><title>confess.</title><meta name="description" content="Confessions anonymes" /><meta name="robots" content="index,follow" /><link rel="canonical" href="https://www.confess.website/" /><meta property="og:type" content="website" /><meta property="og:url" content="https://www.confess.website/" /><meta property="og:title" content="confess." /><meta property="og:description" content="Confessions anonymes" /><meta property="og:image" content="" /><meta name="twitter:title" content="confess." /><meta name="twitter:description" content="Confessions anonymes" /><meta name="twitter:image" content="" /></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>';
}

function sendHtml(res: VercelRes, status: number, cacheControl: string, html: string): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', status >= 400 ? 'noindex, nofollow' : 'index, follow');
  res.setHeader('Cache-Control', cacheControl);
  res.end(html);
}

const ROBOTS_BODY = [
  'User-agent: *',
  'Allow: /',
  '',
  `Sitemap: ${CANONICAL_SITE_URL}/sitemap.xml`,
  `Sitemap: ${CANONICAL_SITE_URL}/sitemap-all.xml`,
  `Sitemap: ${CANONICAL_SITE_URL}/sitemap-pages.xml`,
  `Sitemap: ${CANONICAL_SITE_URL}/sitemap-categories.xml`,
  `Sitemap: ${CANONICAL_SITE_URL}/sitemap-actus.xml`,
  `Sitemap: ${CANONICAL_SITE_URL}/sitemap-stories.xml`,
  '',
].join('\n');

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

export default async function handler(
  req: VercelReq & { method?: string },
  res: VercelRes
): Promise<void> {
  const baseUrl = CANONICAL_SITE_URL;
  const reqPathOnly = (req.url || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const rawAction = Array.isArray(req.query?.action) ? req.query?.action[0] : req.query?.action;
  const action = (rawAction || '').trim().toLowerCase();
  const method = (req.method || 'GET').toUpperCase();

  const sitemapActionMap: Record<string, SitemapSection> = {
    sitemap: 'index',
    'sitemap-all': 'all',
    'sitemap-pages': 'pages',
    'sitemap-categories': 'categories',
    'sitemap-actus': 'actus',
    'sitemap-stories': 'stories',
  };
  const sitemapPathMap: Record<string, SitemapSection> = {
    '/sitemap.xml': 'index',
    '/sitemap-all.xml': 'all',
    '/sitemap-pages.xml': 'pages',
    '/sitemap-categories.xml': 'categories',
    '/sitemap-actus.xml': 'actus',
    '/sitemap-stories.xml': 'stories',
  };
  const targetSitemapSection = sitemapActionMap[action] || sitemapPathMap[reqPathOnly];

  // Consolidated SEO resource endpoints (sitemap index + 4 section sitemaps, rss.xml, robots.txt, ads.txt, 404)
  if (targetSitemapSection) {
    if (method !== 'GET' && method !== 'HEAD') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Allow', 'GET, HEAD');
      res.end('Method not allowed');
      return;
    }
    const rawInm = req.headers['if-none-match'];
    const rawIms = req.headers['if-modified-since'];
    const result = await getCachedSitemapSectionResponse(targetSitemapSection, {
      method,
      ifNoneMatch: Array.isArray(rawInm) ? rawInm[0] : rawInm,
      ifModifiedSince: Array.isArray(rawIms) ? rawIms[0] : rawIms,
    });
    res.statusCode = result.status;
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
    res.end(result.body);
    return;
  }

  if (action === 'rss' || reqPathOnly === '/rss.xml') {
    if (method !== 'GET' && method !== 'HEAD') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Allow', 'GET, HEAD');
      res.end('Method not allowed');
      return;
    }
    const ifNoneMatchRaw = req.headers['if-none-match'];
    const result = await getCachedRssResponse({
      method,
      ifNoneMatch: Array.isArray(ifNoneMatchRaw) ? ifNoneMatchRaw[0] : ifNoneMatchRaw,
    });
    res.statusCode = result.status;
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
    res.end(result.body);
    return;
  }

  if (action === 'robots' || reqPathOnly === '/robots.txt') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Cache-Control',
      'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400'
    );
    res.end(method === 'HEAD' ? '' : ROBOTS_BODY);
    return;
  }

  if (action === 'ads' || reqPathOnly === '/ads.txt') {
    const content = await fetchAdsTxtFromConfig();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.end(content || 'google.com, pub-9797090889551041, DIRECT, f08c47fec0942fa0\n');
    return;
  }

  if (action === 'not-found') {
    const safePath = escapeHtml(reqPathOnly.slice(0, 200));
    const nfTemplate = loadNotFoundTemplate();
    const body = nfTemplate.replace(
      /<p class="detail" id="err-path">[^<]*<\/p>/,
      `<p class="detail" id="err-path">Chemin : ${safePath}</p>`
    );
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.end(body);
    return;
  }

  const defaultOgImage = `${baseUrl}/og-default.jpg`;
  const template = await loadIndexHtml(baseUrl);

  const rawSlug = Array.isArray(req.query?.slug) ? req.query?.slug[0] : req.query?.slug;
  const rawActu = Array.isArray(req.query?.actu) ? req.query?.actu[0] : req.query?.actu;
  const rawRoute = Array.isArray(req.query?.route) ? req.query?.route[0] : req.query?.route;

  // 0. Editorial Actu article detail route: /actus/:slug
  const actuFallbackMatch = reqPathOnly.match(/^\/actus\/([^/]+)$/i);
  if (rawActu || actuFallbackMatch) {
    const slugSeg = decodeURIComponent((rawActu || actuFallbackMatch?.[1] || '').trim()).toLowerCase();
    const article = slugSeg ? await fetchSingleActuForSeo(slugSeg) : null;

    if (!article) {
      sendHtml(
        res,
        404,
        'public, s-maxage=60',
        applyHeadMeta(template, {
          lang: 'fr',
          dir: 'ltr',
          title: 'Article introuvable — confess.',
          description: "Cet article éditorial n'est plus disponible ou n'a pas encore été publié.",
          robots: 'noindex,nofollow',
          canonical: `${baseUrl}/actus/${encodeURIComponent(slugSeg)}`,
          ogType: 'website',
          ogImage: defaultOgImage,
          extraHead: '',
          bodyHtml: renderShellHtml({
            heading: 'Article introuvable',
            intro: "Cet article n'est pas disponible pour le moment.",
            paragraphs: ['Découvre les autres articles éditoriaux dans notre rubrique Actus.'],
          }),
        })
      );
      return;
    }

    const canonical = `${baseUrl}${buildActuPath(article.slug)}`;
    const ogImage = resolveAbsoluteMediaUrl(article.coverImageUrl, defaultOgImage);
    const title = `${article.title} | Actus confess.`;
    const description = (article.excerpt || article.content.replace(/\s+/g, ' ').trim()).slice(0, 160);
    const articleLd = JSON.stringify([
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description,
        image: [ogImage],
        inLanguage: article.lang,
        ...(article.storyCategory ? { articleSection: article.storyCategory } : {}),
        ...(article.publishedAtIso ? { datePublished: article.publishedAtIso } : {}),
        ...(article.lastmodIso ? { dateModified: article.lastmodIso } : {}),
        author: {
          '@type': 'Person',
          name: article.author || 'La rédaction confess.',
        },
        publisher: {
          '@type': 'Organization',
          name: 'confess.',
          logo: { '@type': 'ImageObject', url: `${baseUrl}/pwa-512x512.png` },
        },
        mainEntityOfPage: canonical,
        ...(article.storyId ? { isBasedOn: `${baseUrl}${buildStoryPath(article.storyId)}` } : {}),
      },
      buildBreadcrumbJsonLd([
        { name: 'confess.', url: `${baseUrl}/` },
        { name: 'Actus', url: `${baseUrl}/actus` },
        { name: article.title, url: canonical },
      ]),
    ]);

    const paragraphs = article.content
      .split(/\n{2,}|\r\n\r\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const coverHtml = `<figure style="margin:0 0 24px"><img src="${escapeHtml(ogImage)}" alt="${escapeHtml(article.title)}" style="width:100%;max-width:760px;height:auto;border-radius:18px;display:block" /></figure>`;
    const sourceHtml = article.storyId
      ? `<p style="margin-top:24px;font-size:15px"><strong>Histoire d’origine :</strong> <a href="${escapeHtml(buildStoryPath(article.storyId))}" style="color:#FF5E96">Lire la confession complète sur confess.</a></p>`
      : '';

    sendHtml(
      res,
      200,
      'public, s-maxage=120, stale-while-revalidate=600',
      applyHeadMeta(template, {
        lang: article.lang,
        dir: 'ltr',
        title,
        description,
        robots: 'index,follow',
        canonical,
        ogType: 'article',
        ogImage,
        extraHead: `<link rel="alternate" type="application/rss+xml" title="confess. — Actus" href="${baseUrl}/rss.xml" /><script id="confess-jsonld" type="application/ld+json">${articleLd}</script>`,
        bodyHtml: renderShellHtml({
          heading: article.title,
          intro: `Par ${article.author}${article.publishedAtIso ? ` · ${article.publishedAtIso.slice(0, 10)}` : ''}`,
          paragraphs,
          extraHtml: `${coverHtml}${sourceHtml}`,
          lang: (article.lang.toUpperCase() as LangCode) || 'FR',
        }),
      })
    );
    return;
  }

  // 0b. Editorial Actus index route: /actus
  const routePathPre = (rawRoute || reqPathOnly).replace(/\/+$/, '') || '/';
  if (routePathPre === '/actus') {
    const actusRes = await fetchPublishedActusWithStatus(50);
    const itemsHtml = actusRes.items
      .map((a: DynamicActuSeo) => {
        const img = resolveAbsoluteMediaUrl(a.coverImageUrl, defaultOgImage);
        return `<article style="margin:0 0 24px;padding:18px;border-radius:18px;border:1px solid rgba(255,255,255,0.12)"><img src="${escapeHtml(img)}" alt="${escapeHtml(a.title)}" style="width:100%;max-width:680px;height:auto;border-radius:12px;margin-bottom:12px;display:block" /><h2 style="font-size:20px;margin:0 0 8px"><a href="${escapeHtml(buildActuPath(a.slug))}" style="color:inherit;text-decoration:none">${escapeHtml(a.title)}</a></h2><p style="margin:0 0 8px;font-size:14.5px;opacity:0.86">${escapeHtml(a.excerpt)}</p><p style="margin:0;font-size:12.5px;opacity:0.7">Par ${escapeHtml(a.author)}${a.publishedAtIso ? ` · ${escapeHtml(a.publishedAtIso.slice(0, 10))}` : ''}</p></article>`;
      })
      .join('');
    const blogLd = JSON.stringify([
      {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'confess. — Actus',
        url: `${baseUrl}/actus`,
        description:
          'Articles éditoriaux signés de confess., inspirés des histoires vraies et confessions marquantes de la communauté.',
        publisher: {
          '@type': 'Organization',
          name: 'confess.',
          logo: { '@type': 'ImageObject', url: `${baseUrl}/pwa-512x512.png` },
        },
      },
      buildBreadcrumbJsonLd([
        { name: 'confess.', url: `${baseUrl}/` },
        { name: 'Actus', url: `${baseUrl}/actus` },
      ]),
    ]);
    sendHtml(
      res,
      200,
      'public, s-maxage=120, stale-while-revalidate=600',
      applyHeadMeta(template, {
        lang: 'fr',
        dir: 'ltr',
        title: 'Actus — Récits éditoriaux et sélections | confess.',
        description:
          'Découvre les articles éditoriaux signés de confess., inspirés des confessions les plus marquantes et des dilemmes de la communauté.',
        robots: 'index,follow',
        canonical: `${baseUrl}/actus`,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: `<link rel="alternate" type="application/rss+xml" title="confess. — Actus" href="${baseUrl}/rss.xml" /><script id="confess-jsonld" type="application/ld+json">${blogLd}</script>`,
        bodyHtml: renderShellHtml({
          heading: 'Actus — Récits éditoriaux et sélections confess.',
          intro:
            'Chaque semaine, la rédaction revient sur les confessions les plus marquantes, les histoires vraies et les grands dilemmes de couple, famille, argent et travail partagés par la communauté.',
          paragraphs: [
            'La rubrique Actus prolonge les témoignages anonymes les plus forts en proposant une mise en perspective humaine, bienveillante et éditoriale.',
            'Tu peux suivre toutes nos nouvelles publications via le flux RSS ou explorer directement les 8 rubriques thématiques de confess.',
          ],
          extraHtml:
            itemsHtml ||
            '<p style="opacity:0.8">Les prochains articles éditoriaux sont publiés régulièrement par la rédaction confess.</p>',
        }),
      })
    );
    return;
  }

  // 1. Story route: /histoire/:slug
  const storyFallbackMatch = reqPathOnly.match(/^\/histoire\/([^/]+)$/);
  if (rawSlug || storyFallbackMatch) {
    const slugSegment = (rawSlug || storyFallbackMatch?.[1] || '').trim();
    const storyId = parseStoryIdFromSegment(slugSegment);
    const found = storyId ? await fetchSingleStoryForSeo(storyId) : null;

    if (!found) {
      sendHtml(
        res,
        404,
        'public, s-maxage=60',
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
          bodyHtml: renderShellHtml({
            heading: 'Histoire introuvable',
            intro: "Cette confession n'est plus disponible ou a été masquée par la modération.",
            paragraphs: ['Retourne sur la page d’accueil pour lire d’autres histoires anonymes.'],
          }),
        })
      );
      return;
    }

    const canonicalPath = buildStoryPath(found.id);
    const canonical = `${baseUrl}${canonicalPath}`;
    const title = `${found.title} — ${found.detectedCategory} | confess.`;
    const description = found.snippet || 'Lis cette confession anonyme sur confess.';
    const articleLd = JSON.stringify([
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: found.title,
        description,
        inLanguage: found.lang,
        articleSection: found.detectedCategory,
        ...(found.createdAtIso ? { datePublished: found.createdAtIso } : {}),
        ...(found.lastmodIso ? { dateModified: found.lastmodIso } : {}),
        author: { '@type': 'Person', name: found.isAnonymous ? 'Anonyme' : found.author },
        publisher: {
          '@type': 'Organization',
          name: 'confess.',
          logo: { '@type': 'ImageObject', url: `${baseUrl}/pwa-512x512.png` },
        },
        mainEntityOfPage: canonical,
        image: defaultOgImage,
      },
      buildBreadcrumbJsonLd([
        { name: 'confess.', url: `${baseUrl}/` },
        {
          name: found.detectedCategory,
          url: `${baseUrl}/${found.lang}/${found.category in CATEGORY_SLUGS_BY_LANG[(found.lang.toUpperCase() as LangCode) || 'FR'] ? CATEGORY_SLUGS_BY_LANG[(found.lang.toUpperCase() as LangCode) || 'FR'][found.category as StoryCat] : ''}`,
        },
        { name: found.title, url: canonical },
      ]),
    ]);

    const storyParagraphs = (found.fullText || found.snippet)
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    sendHtml(
      res,
      200,
      'public, s-maxage=60, stale-while-revalidate=300',
      applyHeadMeta(template, {
        lang: found.lang,
        dir: 'ltr',
        title,
        description,
        robots: 'index,follow',
        canonical,
        ogType: 'article',
        ogImage: defaultOgImage,
        extraHead: `<script id="confess-jsonld" type="application/ld+json">${articleLd}</script>`,
        bodyHtml: renderShellHtml({
          heading: found.title,
          intro: `Confession anonyme · ${found.detectedCategory} · ${found.lang.toUpperCase()}`,
          paragraphs: storyParagraphs,
          extraHtml: `<p style="font-size:13.5px;opacity:0.75">Publiée par ${escapeHtml(found.isAnonymous ? 'Anonyme' : found.author)}${found.createdAtIso ? ` le ${escapeHtml(found.createdAtIso.slice(0, 10))}` : ''}.</p>`,
          lang: (found.lang.toUpperCase() as LangCode) || 'FR',
        }),
      })
    );
    return;
  }

  const routePath = (rawRoute || reqPathOnly).replace(/\/+$/, '') || '/';

  // 2. Fixed public pages (each with its own unique title, description, canonical, JSON-LD, FAQs, and rich body content)
  const staticSeo = STATIC_ROUTE_SEO[routePath];
  if (staticSeo) {
    const stories = routePath === '/tendances' || routePath === '/communaute'
      ? await fetchPublicStoriesForSeo()
      : [];
    const canonical = `${baseUrl}${routePath}`;
    const pageLd = buildPageJsonLd({
      baseUrl,
      canonical,
      title: staticSeo.title,
      description: staticSeo.description,
      lang: 'fr',
      schemaType: staticSeo.schemaType,
      breadcrumbs: [
        { name: 'confess.', url: `${baseUrl}/` },
        { name: staticSeo.heading, url: canonical },
      ],
      faqs: staticSeo.faqs,
    });
    sendHtml(
      res,
      200,
      'public, s-maxage=300, stale-while-revalidate=3600',
      applyHeadMeta(template, {
        lang: 'fr',
        dir: 'ltr',
        title: staticSeo.title,
        description: staticSeo.description,
        robots: 'index,follow',
        canonical,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: `<script id="confess-jsonld" type="application/ld+json">${pageLd}</script>`,
        bodyHtml: renderShellHtml({
          heading: staticSeo.heading,
          intro: staticSeo.intro,
          paragraphs: staticSeo.paragraphs,
          faqs: staticSeo.faqs,
          extraHtml: renderStoryListHtml(
            stories,
            routePath === '/tendances'
              ? 'Histoires récentes en tendance'
              : 'Dernières histoires de la communauté'
          ),
        }),
      })
    );
    return;
  }

  // 3. Language & category pages (/:lang and /:lang/:cat)
  const langCatMatch = routePath.match(/^\/(fr|en)(?:\/([a-z-]+))?$/i);
  if (langCatMatch) {
    const lang = slugToLang(langCatMatch[1]);
    const catSlug = langCatMatch[2];
    if (lang && catSlug) {
      const cat = slugToCategory(lang, catSlug);
      if (cat) {
        const copy = getCategorySeoCopy(lang, cat);
        const canonical = `${baseUrl}/${lang.toLowerCase()}/${CATEGORY_SLUGS_BY_LANG[lang][cat]}`;
        const allStories = await fetchPublicStoriesForSeo();
        const catStories = allStories.filter(
          (s) => s.lang === lang.toLowerCase() && s.category === cat
        );
        const pageLd = buildPageJsonLd({
          baseUrl,
          canonical,
          title: copy.title,
          description: copy.description,
          lang: lang.toLowerCase(),
          schemaType: 'CollectionPage',
          breadcrumbs: [
            { name: 'confess.', url: `${baseUrl}/` },
            { name: LANG_LABELS[lang], url: `${baseUrl}/${lang.toLowerCase()}` },
            { name: CATEGORY_LABELS[lang][cat], url: canonical },
          ],
          faqs: copy.faqs,
        });
        sendHtml(
          res,
          200,
          'public, s-maxage=120, stale-while-revalidate=600',
          applyHeadMeta(template, {
            lang: lang.toLowerCase(),
            dir: 'ltr',
            title: copy.title,
            description: copy.description,
            robots: 'index,follow',
            canonical,
            ogType: 'website',
            ogImage: defaultOgImage,
            extraHead: `${buildHreflangTags(baseUrl, cat)}<script id="confess-jsonld" type="application/ld+json">${pageLd}</script>`,
            bodyHtml: renderShellHtml({
              heading: copy.heading,
              intro: copy.intro,
              paragraphs: copy.paragraphs,
              faqs: copy.faqs,
              lang,
              extraHtml: renderStoryListHtml(
                catStories.length > 0 ? catStories : allStories.slice(0, 6),
                catStories.length > 0
                  ? (lang === 'EN'
                      ? `Recent ${CATEGORY_LABELS[lang][cat]} confessions`
                      : `Histoires récentes (${CATEGORY_LABELS[lang][cat]})`)
                  : lang === 'EN'
                    ? 'Latest community stories'
                    : 'Dernières histoires de la communauté'
              ),
            }),
          })
        );
        return;
      }
    } else if (lang) {
      const copy = HOME_SEO_COPY[lang];
      const canonical = `${baseUrl}/${lang.toLowerCase()}`;
      const allStories = await fetchPublicStoriesForSeo();
      const langStories = allStories.filter((s) => s.lang === lang.toLowerCase());
      const pageLd = buildPageJsonLd({
        baseUrl,
        canonical,
        title: copy.title,
        description: copy.description,
        lang: lang.toLowerCase(),
        schemaType: 'CollectionPage',
        breadcrumbs: [
          { name: 'confess.', url: `${baseUrl}/` },
          { name: LANG_LABELS[lang], url: canonical },
        ],
        faqs: copy.faqs,
      });
      sendHtml(
        res,
        200,
        'public, s-maxage=120, stale-while-revalidate=600',
        applyHeadMeta(template, {
          lang: lang.toLowerCase(),
          dir: 'ltr',
          title: copy.title,
          description: copy.description,
          robots: 'index,follow',
          canonical,
          ogType: 'website',
          ogImage: defaultOgImage,
          extraHead: `${buildHreflangTags(baseUrl)}<script id="confess-jsonld" type="application/ld+json">${pageLd}</script>`,
          bodyHtml: renderShellHtml({
            heading: copy.heading,
            intro: copy.intro,
            paragraphs: copy.paragraphs,
            faqs: copy.faqs,
            lang,
            extraHtml: renderStoryListHtml(
              langStories.length > 0 ? langStories : allStories.slice(0, 8),
              lang === 'EN' ? 'Latest anonymous confessions' : 'Dernières confessions anonymes'
            ),
          }),
        })
      );
      return;
    }
  }

  // 4. Homepage /
  if (routePath === '/') {
    const home = HOME_SEO_COPY.FR;
    const allStories = await fetchPublicStoriesForSeo();
    const pageLd = buildPageJsonLd({
      baseUrl,
      canonical: `${baseUrl}/`,
      title: home.title,
      description: home.description,
      lang: 'fr',
      schemaType: 'CollectionPage',
      breadcrumbs: [{ name: 'confess.', url: `${baseUrl}/` }],
      faqs: home.faqs,
    });
    sendHtml(
      res,
      200,
      'public, s-maxage=120, stale-while-revalidate=600',
      applyHeadMeta(template, {
        lang: 'fr',
        dir: 'ltr',
        title: home.title,
        description: home.description,
        robots: 'index,follow',
        canonical: `${baseUrl}/`,
        ogType: 'website',
        ogImage: defaultOgImage,
        extraHead: `${buildHreflangTags(baseUrl)}<script id="confess-jsonld" type="application/ld+json">${pageLd}</script>`,
        bodyHtml: renderShellHtml({
          heading: home.heading,
          intro: home.intro,
          paragraphs: home.paragraphs,
          faqs: home.faqs,
          extraHtml: renderStoryListHtml(allStories, 'Dernières histoires anonymes'),
        }),
      })
    );
    return;
  }

  // 5. Any unknown path -> real HTTP 404
  sendHtml(
    res,
    404,
    'no-store',
    applyHeadMeta(template, {
      lang: 'fr',
      dir: 'ltr',
      title: 'Page introuvable — confess.',
      description: "Cette page n'existe pas sur confess.",
      robots: 'noindex,nofollow',
      canonical: `${baseUrl}/`,
      ogType: 'website',
      ogImage: defaultOgImage,
      extraHead: '',
      bodyHtml: renderShellHtml({
        heading: '404 — Page introuvable',
        intro: "Cette page n'existe pas ou a été déplacée.",
      }),
    })
  );
}
