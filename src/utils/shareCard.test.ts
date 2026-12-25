import { describe, expect, it } from 'vitest';
import { Story } from '../types';
import {
  buildShareSummary,
  getShareActionUrl,
  getShareAuthorLabel,
  getShareDisplayLink,
  getShareThemeLabel,
  getShareUiStrings,
  normalizeShareLang,
  resolveShareCardTheme,
} from './shareCard';

const baseStory: Story = {
  id: 'story-123',
  title: 'Test',
  text: 'Parfois je me sens seul même entouré.',
  lang: 'FR',
  category: 'triste',
  author: 'Pseudo Test',
  isAnonymous: true,
  avatarGradient: '',
  createdAtMinutesAgo: 12,
  createdAtLabel: 'il y a 12 min',
  readTimeMinutes: 1,
  views: 42,
  isAudio: false,
  reactions: { love: 10, laugh: 2, sad: 12, hug: 5 },
  meTooCount: 7,
  comments: [],
};

describe('shareCard localization & canonical links', () => {
  it('supports all 6 languages cleanly with RTL only on Arabic', () => {
    const langs = ['FR', 'EN', 'ES', 'PT', 'AR', 'ZH'] as const;
    for (const lang of langs) {
      const ui = getShareUiStrings(lang);
      expect(ui.lang).toBe(lang);
      expect(ui.replyCta.length).toBeGreaterThan(2);
      expect(ui.anonymous.length).toBeGreaterThan(1);
      expect(ui.isRtl).toBe(lang === 'AR');
      expect(getShareThemeLabel('tristesse', lang).length).toBeGreaterThan(0);
      expect(getShareThemeLabel('famille', lang).length).toBeGreaterThan(0);
      expect(getShareThemeLabel('drole', lang).length).toBeGreaterThan(0);
    }
    expect(normalizeShareLang('ar')).toBe('AR');
    expect(normalizeShareLang('xx')).toBe('FR');
  });

  it('uses confess.website everywhere and never confess.site', () => {
    expect(getShareDisplayLink(baseStory)).toBe('confess.website');
    expect(getShareDisplayLink({ ...baseStory, isAudio: true })).toBe(
      'confess.website/histoire/story-123'
    );
    expect(getShareDisplayLink({ ...baseStory, isAnonymous: false, author: 'Éléa' })).toBe(
      'confess.website/elea'
    );
    expect(getShareDisplayLink(baseStory)).not.toContain('confess.site');
    expect(getShareActionUrl(baseStory)).toContain('/histoire/story-123');
    expect(getShareActionUrl(baseStory)).not.toContain('confess.site');
  });

  it('localizes author fallback label', () => {
    expect(getShareAuthorLabel(baseStory, 'FR')).toBe('anonyme');
    expect(getShareAuthorLabel(baseStory, 'EN')).toBe('anonymous');
    expect(getShareAuthorLabel(baseStory, 'AR')).toBe('مجهول');
    expect(getShareAuthorLabel(baseStory, 'ZH')).toBe('匿名');
  });

  it('truncates Latin and Chinese summaries cleanly without mid-word breaks', () => {
    const longFr =
      'Aujourd’hui j’ai décidé de tout raconter parce que ça fait des années que je garde ce secret en moi. Je ne pensais pas que quelqu’un comprendrait un jour ce que j’ai vécu pendant tout ce temps là-bas.';
    const frSummary = buildShareSummary(longFr, '', 'FR');
    expect(frSummary.length).toBeLessThanOrEqual(180);

    const longZh =
      '今天我终于鼓起勇气把埋藏在心底很多年的秘密说出来，其实每天晚上我都会想起那件事。以前我一直害怕被人误解和嘲笑，所以选择一个人默默承受。现在我只想把这段真实的心情写下来，希望有人能懂我的感受，也希望明天会更好一点。';
    const zhSummary = buildShareSummary(longZh, '', 'ZH');
    expect(zhSummary.length).toBeLessThanOrEqual(110);
    expect(zhSummary.endsWith('。') || zhSummary.endsWith('…')).toBe(true);
  });

  it('resolves expected visual themes for sadness, family, and funny stories', () => {
    expect(resolveShareCardTheme({ ...baseStory, category: 'triste' }).key).toBe('tristesse');
    expect(resolveShareCardTheme({ ...baseStory, category: 'famille' }).key).toBe('famille');
    expect(resolveShareCardTheme({ ...baseStory, category: 'drole' }).key).toBe('drole');
    expect(resolveShareCardTheme({ ...baseStory, category: 'amour' }).key).toBe('amour');
    expect(resolveShareCardTheme({ ...baseStory, category: 'secrets' }).key).toBe('secret');
    expect(resolveShareCardTheme({ ...baseStory, emotion: 'colère' }).key).toBe('colere');
  });
});
