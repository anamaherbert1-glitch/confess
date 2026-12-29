import { describe, expect, it } from 'vitest';
import {
  formatRepublishInviteText,
  formatReturnBannerText,
  generateSecretCode,
  isValidSecretCode,
  normalizeSecretCode,
} from './secretIdentity';
import { DAILY_CHALLENGE_TEMPLATES, getDailyChallenge } from './dailyChallenge';

describe('secretIdentity', () => {
  it('generates valid confess-XXXX codes', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateSecretCode();
      expect(isValidSecretCode(code)).toBe(true);
      expect(code).toMatch(/^confess-\d{4}$/);
    }
  });

  it('normalizes and validates user-entered codes', () => {
    expect(normalizeSecretCode('  CONFESS 4821 ')).toBe('confess-4821');
    expect(isValidSecretCode('CONFESS-4821')).toBe(true);
    expect(isValidSecretCode('confess-123456')).toBe(true);
    expect(isValidSecretCode('confess-12')).toBe(false);
    expect(isValidSecretCode('random-4821')).toBe(false);
  });

  it('formats return banner and republish messages in FR and EN', () => {
    expect(formatReturnBannerText(1, 'FR').headline).toContain('1 nouvelle réaction');
    expect(formatReturnBannerText(5, 'FR').headline).toContain('5 nouvelles réactions');
    expect(formatReturnBannerText(3, 'EN').headline).toContain('3 new reactions');
    expect(formatRepublishInviteText(12, 'FR')).toContain('12 réactions');
    expect(formatRepublishInviteText(1, 'EN')).toContain('1 reaction');
  });
});

describe('dailyChallenge', () => {
  it('returns the same challenge for the same UTC day and rotates the next day', () => {
    const d1 = new Date('2026-12-28T08:00:00Z');
    const d1Later = new Date('2026-12-28T23:55:00Z');
    const d2 = new Date('2026-12-29T00:05:00Z');

    const c1 = getDailyChallenge('FR', d1);
    const c1b = getDailyChallenge('FR', d1Later);
    const c2 = getDailyChallenge('FR', d2);

    expect(c1.id).toBe(c1b.id);
    expect(c1.id).not.toBe(c2.id);
    expect(c1.badgeLabel).toBe('Défi du jour');
    expect(getDailyChallenge('EN', d1).badgeLabel).toBe('Daily challenge');
    expect(DAILY_CHALLENGE_TEMPLATES.length).toBeGreaterThanOrEqual(4);
  });
});
