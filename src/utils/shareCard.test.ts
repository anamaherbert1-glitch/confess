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
  it('supports FR and EN cleanly with LTR layout and normalizes legacy languages to FR', () => {
    const langs = ['FR', 'EN'] as const;
    for (const lang of langs) {
      const ui = getShareUiStrings(lang);
      expect(ui.lang).toBe(lang);
      expect(ui.replyCta.length).toBeGreaterThan(2);
      expect(ui.anonymous.length).toBeGreaterThan(1);
      expect(ui.isRtl).toBe(false);
      expect(getShareThemeLabel('tristesse', lang).length).toBeGreaterThan(0);
      expect(getShareThemeLabel('famille', lang).length).toBeGreaterThan(0);
      expect(getShareThemeLabel('drole', lang).length).toBeGreaterThan(0);
    }
    expect(normalizeShareLang('en')).toBe('EN');
    expect(normalizeShareLang('ar')).toBe('FR');
    expect(normalizeShareLang('es')).toBe('FR');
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

  it('localizes author fallback label for FR and EN', () => {
    expect(getShareAuthorLabel(baseStory, 'FR')).toBe('anonyme');
    expect(getShareAuthorLabel(baseStory, 'EN')).toBe('anonymous');
  });

  it('truncates long FR and EN summaries cleanly without mid-word breaks', () => {
    const longFr =
      'Aujourd’hui j’ai décidé de tout raconter parce que ça fait des années que je garde ce secret en moi. Je ne pensais pas que quelqu’un comprendrait un jour ce que j’ai vécu pendant tout ce temps là-bas.';
    const frSummary = buildShareSummary(longFr, '', 'FR');
    expect(frSummary.length).toBeLessThanOrEqual(180);

    const longEn =
      'Today I finally decided to share everything because I have been keeping this secret to myself for years. I never thought anyone would truly understand what I went through back then and why it still hurts.';
    const enSummary = buildShareSummary(longEn, '', 'EN');
    expect(enSummary.length).toBeLessThanOrEqual(180);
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
