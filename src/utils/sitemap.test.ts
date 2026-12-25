import { describe, expect, it } from 'vitest';
import { buildSitemapXml } from '../../api/_sitemap';

describe('buildSitemapXml', () => {
  it('starts strictly with XML declaration and contains canonical URLs only', () => {
    const { xml, urlCount, storyCount, actuCount } = buildSitemapXml(
      [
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
      ],
      [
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
      ]
    );

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?><urlset ')).toBe(true);
    expect(xml.endsWith('</urlset>')).toBe(true);
    expect(storyCount).toBe(2);
    expect(actuCount).toBe(1);
    expect(urlCount).toBe(67); // 10 core (incl. /actus) + 6 langs + 48 cat pages + 1 actu + 2 stories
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
