import { describe, expect, it } from 'vitest';
import {
  buildActusSitemapXml,
  buildCategoriesSitemapXml,
  buildPagesSitemapXml,
  buildSitemapIndexXml,
  buildSitemapXml,
  buildStoriesSitemapXml,
} from '../../api/_sitemap';

const SAMPLE_STORIES = [
  {
    id: 's_1798137971438_nbigw',
    lang: 'fr',
    category: 'amour',
    lastmodIso: '2026-12-24T12:00:00.000Z',
  },
  {
    id: 's_1797947089790_dya2l',
    lang: 'ar',
    category: 'secrets',
    lastmodIso: '2026-12-22T08:30:00.000Z',
  },
  // Duplicate ID must be deduplicated
  {
    id: 's_1798137971438_nbigw',
    lang: 'fr',
    category: 'amour',
    lastmodIso: '2026-12-24T12:00:00.000Z',
  },
];

const SAMPLE_ACTUS = [
  {
    slug: 'mon-article-publie',
    title: 'Mon article publié',
    excerpt: 'Résumé',
    content: 'Contenu complet de l article publié.',
    coverImageUrl: 'https://www.confess.website/actus/cover.jpg',
    author: 'La rédaction confess.',
    storyId: 's_1798137971438_nbigw',
    storyTitle: 'Titre histoire',
    storyCategory: 'amour',
    lang: 'fr',
    isPublished: true,
    publishedAtIso: '2026-12-24T14:00:00.000Z',
    updatedAtIso: '2026-12-24T14:00:00.000Z',
    lastmodIso: '2026-12-24T14:00:00.000Z',
  },
  {
    slug: 'brouillon-non-publie',
    title: 'Brouillon',
    excerpt: 'Résumé',
    content: 'Texte brouillon',
    coverImageUrl: '',
    author: 'Admin',
    storyId: 's_1798137971438_nbigw',
    storyTitle: '',
    storyCategory: '',
    lang: 'fr',
    isPublished: false,
    publishedAtIso: '2026-12-24T15:00:00.000Z',
    updatedAtIso: '2026-12-24T15:00:00.000Z',
    lastmodIso: '2026-12-24T15:00:00.000Z',
  },
];

describe('buildSitemapXml', () => {
  it('starts strictly with XML declaration and contains canonical URLs only', () => {
    const { xml, urlCount, storyCount, actuCount } = buildSitemapXml(
      SAMPLE_STORIES,
      SAMPLE_ACTUS
    );

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?><urlset ')).toBe(true);
    expect(xml.endsWith('</urlset>')).toBe(true);
    expect(storyCount).toBe(2);
    expect(actuCount).toBe(1);
    expect(urlCount).toBe(30); // 9 core (incl. /actus) + 2 langs + 16 cat pages + 1 actu + 2 stories
    expect(xml).toContain('<loc>https://www.confess.website/actus</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/actus/mon-article-publie</loc>');
    expect(xml).not.toContain('brouillon-non-publie');
    expect(xml).toContain('<loc>https://www.confess.website/histoire/s_1798137971438_nbigw</loc>');
    expect(xml).toContain('<lastmod>2026-12-24</lastmod>');
    expect(xml).toContain('<loc>https://www.confess.website/fr/amour</loc>');
    expect(xml).not.toContain('https://confess.website/');
    expect(xml).not.toContain('vercel.app');

    const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
    expect(new Set(locs).size).toBe(locs.length);
  });
});

describe('sitemap index and section sitemaps', () => {
  it('builds a valid sitemapindex pointing to all 4 child sitemaps', () => {
    const { xml, sitemapCount } = buildSitemapIndexXml(SAMPLE_STORIES, SAMPLE_ACTUS);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex ')).toBe(true);
    expect(xml.endsWith('</sitemapindex>')).toBe(true);
    expect(sitemapCount).toBe(4);
    expect(xml).toContain('<loc>https://www.confess.website/sitemap-pages.xml</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/sitemap-categories.xml</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/sitemap-actus.xml</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/sitemap-stories.xml</loc>');
    expect(xml).toContain('<lastmod>2026-12-24</lastmod>');
  });

  it('builds sitemap-pages.xml with all 9 core pages and homepage hreflang links', () => {
    const { xml, urlCount } = buildPagesSitemapXml(SAMPLE_STORIES, SAMPLE_ACTUS);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset ')).toBe(true);
    expect(urlCount).toBe(9);
    expect(xml).toContain('<loc>https://www.confess.website/</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/actus</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/tendances</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/communaute</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/a-propos</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/contact</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/regles</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/confidentialite</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/conditions</loc>');
    expect(xml).toContain('hreflang="x-default"');
    expect(xml).toContain('hreflang="fr"');
    expect(xml).toContain('hreflang="en"');
    expect(xml).not.toContain('hreflang="ar"');
  });

  it('builds sitemap-categories.xml with 18 language/category pages and hreflang alternates', () => {
    const { xml, urlCount } = buildCategoriesSitemapXml(SAMPLE_STORIES);
    expect(urlCount).toBe(18); // 2 langs * (1 hub + 8 categories)
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain('<loc>https://www.confess.website/fr</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/en</loc>');
    expect(xml).not.toContain('<loc>https://www.confess.website/zh</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/fr/amour</loc>');
    expect(xml).toContain('hreflang="en" href="https://www.confess.website/en/love"');
    expect(xml).toContain('hreflang="x-default" href="https://www.confess.website/fr/amour"');
  });

  it('builds sitemap-actus.xml with published articles and image:image metadata', () => {
    const { xml, urlCount } = buildActusSitemapXml(SAMPLE_ACTUS);
    expect(urlCount).toBe(1);
    expect(xml).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
    expect(xml).toContain('<loc>https://www.confess.website/actus/mon-article-publie</loc>');
    expect(xml).toContain('<image:loc>https://www.confess.website/actus/cover.jpg</image:loc>');
    expect(xml).toContain('<image:title>Mon article publié</image:title>');
    expect(xml).not.toContain('brouillon-non-publie');
  });

  it('builds sitemap-stories.xml deduplicated by story id', () => {
    const { xml, urlCount } = buildStoriesSitemapXml(SAMPLE_STORIES);
    expect(urlCount).toBe(2);
    expect(xml).toContain('<loc>https://www.confess.website/histoire/s_1798137971438_nbigw</loc>');
    expect(xml).toContain('<loc>https://www.confess.website/histoire/s_1797947089790_dya2l</loc>');
    expect(xml).toContain('<lastmod>2026-12-24</lastmod>');
    expect(xml).toContain('<lastmod>2026-12-22</lastmod>');
  });

  it('includes valid lastmod dates on every core page and category page', () => {
    const pages = buildPagesSitemapXml([], []);
    const pageLastmods = Array.from(pages.xml.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g));
    expect(pageLastmods.length).toBe(pages.urlCount);

    const cats = buildCategoriesSitemapXml([]);
    const catLastmods = Array.from(cats.xml.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g));
    expect(catLastmods.length).toBe(cats.urlCount);
  });
});

import {
  ALL_STORY_CATS,
  getCategorySeoCopy,
  HOME_SEO_COPY,
  STATIC_ROUTE_SEO,
} from '../../api/_shared';

describe('per-page SEO copy quality', () => {
  it('provides unique, rich titles, descriptions, and multi-paragraph content for every page', () => {
    const allPages = [
      HOME_SEO_COPY.FR,
      HOME_SEO_COPY.EN,
      ...Object.values(STATIC_ROUTE_SEO),
      ...ALL_STORY_CATS.map((c) => getCategorySeoCopy('FR', c)),
      ...ALL_STORY_CATS.map((c) => getCategorySeoCopy('EN', c)),
    ];

    const titles = allPages.map((p) => p.title);
    const descs = allPages.map((p) => p.description);

    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descs).size).toBe(descs.length);

    for (const p of allPages) {
      expect(p.title.length).toBeGreaterThanOrEqual(30);
      expect(p.title.length).toBeLessThanOrEqual(70);
      expect(p.description.length).toBeGreaterThanOrEqual(115);
      expect(p.description.length).toBeLessThanOrEqual(170);
      expect(p.paragraphs.length).toBeGreaterThanOrEqual(2);
      expect(p.faqs.length).toBeGreaterThanOrEqual(1);
    }
  });
});

