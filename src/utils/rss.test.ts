import { describe, expect, it } from 'vitest';
import { buildRssXml } from '../../api/_rss';
import type { DynamicActuSeo } from '../../api/_shared';

function makeActu(overrides: Partial<DynamicActuSeo> = {}): DynamicActuSeo {
  return {
    slug: 'secret-de-famille',
    title: 'Il découvre le secret de son frère',
    excerpt: 'Une confession bouleversante partagée sur confess.',
    content: 'Premier paragraphe complet.\n\nDeuxième paragraphe avec ]]> safe escape.',
    coverImageUrl: '/actus/actu-secret-1.jpg',
    author: 'Clara — Rédaction confess.',
    storyId: 's_1798137971438_nbigw',
    storyTitle: 'Mon frère me cachait tout',
    storyCategory: 'Famille',
    lang: 'fr',
    isPublished: true,
    publishedAtIso: '2026-12-24T12:00:00.000Z',
    updatedAtIso: '2026-12-24T12:00:00.000Z',
    lastmodIso: '2026-12-24T12:00:00.000Z',
    ...overrides,
  };
}

describe('buildRssXml', () => {
  it('starts strictly with XML declaration and produces valid RSS 2.0 with media:thumbnail and content:encoded', () => {
    const { xml, itemCount } = buildRssXml([
      makeActu(),
      makeActu({
        slug: 'brouillon-secret',
        title: 'Brouillon interdit',
        isPublished: false,
      }),
    ]);

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" ')).toBe(true);
    expect(xml.endsWith('</channel></rss>')).toBe(true);
    expect(itemCount).toBe(1);
    expect(xml).toContain('<link>https://www.confess.website/actus/secret-de-famille</link>');
    expect(xml).toContain('<dc:creator>Clara — Rédaction confess.</dc:creator>');
    expect(xml).toContain('<pubDate>');
    expect(xml).toContain('<description>Une confession bouleversante partagée sur confess.</description>');
    expect(xml).toContain('<content:encoded><![CDATA[');
    expect(xml).toContain('https://www.confess.website/histoire/s_1798137971438_nbigw');
    expect(xml).toContain(']]&gt;');
    expect(xml).toContain('<media:thumbnail url="https://www.confess.website/actus/actu-secret-1.jpg" width="1200" height="630" />');
    expect(xml).not.toContain('brouillon-secret');
    expect(xml).not.toContain('https://confess.website/');
  });

  it('caps feed strictly at the 50 latest published articles', () => {
    const articles: DynamicActuSeo[] = Array.from({ length: 65 }, (_, i) => {
      const day = String(i % 28 + 1).padStart(2, '0');
      const month = i >= 28 ? '12' : '11';
      return makeActu({
        slug: `article-${i + 1}`,
        title: `Article numéro ${i + 1}`,
        publishedAtIso: `2026-${month}-${day}T10:00:00.000Z`,
        lastmodIso: `2026-${month}-${day}T10:00:00.000Z`,
      });
    });

    const { xml, itemCount } = buildRssXml(articles);
    expect(itemCount).toBe(50);
    const items = xml.match(/<item>/g) || [];
    expect(items.length).toBe(50);
    // Newest article (December 28) is included; oldest (November 1) is excluded
    expect(xml).toContain('article-56');
  });
});
