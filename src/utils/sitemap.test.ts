import { describe, expect, it } from 'vitest';
import { buildSitemapXml } from '../../api/_sitemap';

describe('buildSitemapXml', () => {
  it('starts strictly with XML declaration and contains canonical URLs only', () => {
    const { xml, urlCount, storyCount } = buildSitemapXml([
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
    ]);

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?><urlset ')).toBe(true);
    expect(xml.endsWith('</urlset>')).toBe(true);
    expect(storyCount).toBe(2);
    expect(urlCount).toBe(65); // 9 core + 6 langs + 48 cat pages + 2 stories
    expect(xml).toContain('<loc>https://www.confess.website/histoire/s_1798137971438_nbigw</loc>');
    expect(xml).toContain('<lastmod>2026-12-24</lastmod>');
    expect(xml).toContain('<loc>https://www.confess.website/fr/amour</loc>');
    expect(xml).not.toContain('https://confess.website/');
    expect(xml).not.toContain('vercel.app');

    const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
    expect(new Set(locs).size).toBe(locs.length);
  });
});
