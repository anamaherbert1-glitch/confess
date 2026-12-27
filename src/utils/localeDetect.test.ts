import { describe, expect, it } from 'vitest';
import {
  detectLangFromBrowser,
  detectLangFromCountry,
  resolveVisitorLocale,
} from './localeDetect';

describe('localeDetect', () => {
  it('returns null for unsupported countries so visitor falls back to browser or default FR', () => {
    for (const code of ['SA', 'AE', 'EG', 'MA', 'DZ', 'TN', 'ES', 'MX', 'BR', 'PT', 'CN', 'TW', 'HK']) {
      expect(detectLangFromCountry(code, ['en-US'])).toBeNull();
      expect(resolveVisitorLocale({ countryCode: code, browserLanguages: ['en-GB'] })).toEqual({
        lang: 'EN',
        source: 'browser',
        countryCode: code,
      });
      expect(resolveVisitorLocale({ countryCode: code, browserLanguages: ['de-DE'] })).toEqual({
        lang: 'FR',
        source: 'default',
        countryCode: code,
      });
    }
  });

  it('maps Francophone and Anglophone countries to FR and EN', () => {
    expect(detectLangFromCountry('FR')).toBe('FR');
    expect(detectLangFromCountry('CI')).toBe('FR');
    expect(detectLangFromCountry('SN')).toBe('FR');
    expect(detectLangFromCountry('US')).toBe('EN');
    expect(detectLangFromCountry('GB')).toBe('EN');
    expect(detectLangFromCountry('NG')).toBe('EN');
    expect(detectLangFromCountry('SG')).toBe('EN');
  });

  it('handles bilingual countries using browser preference', () => {
    expect(detectLangFromCountry('CA', ['fr-CA', 'en-CA'])).toBe('FR');
    expect(detectLangFromCountry('CA', ['en-CA'])).toBe('EN');
    expect(detectLangFromCountry('SG', ['zh-SG', 'en-SG'])).toBe('EN');
    expect(detectLangFromCountry('SG', ['en-SG'])).toBe('EN');
  });

  it('falls back to browser language when country is missing or unsupported, defaulting to FR', () => {
    expect(detectLangFromBrowser(['en-US', 'fr-FR'])).toBe('EN');
    expect(detectLangFromBrowser(['fr-FR', 'en-US'])).toBe('FR');
    expect(detectLangFromBrowser(['ar-EG', 'en-US'])).toBe('EN');
    expect(detectLangFromBrowser(['es-AR'])).toBeNull();
    expect(detectLangFromBrowser(['pt-BR'])).toBeNull();
    expect(detectLangFromBrowser(['zh-Hans-CN'])).toBeNull();
    expect(resolveVisitorLocale({ countryCode: 'DE', browserLanguages: ['en-GB'] })).toEqual({
      lang: 'EN',
      source: 'browser',
      countryCode: 'DE',
    });
    expect(resolveVisitorLocale({ countryCode: '', browserLanguages: ['de-DE'] })).toEqual({
      lang: 'FR',
      source: 'default',
      countryCode: '',
    });
  });

  it('prioritizes explicit URL route language for SEO and shared links', () => {
    expect(
      resolveVisitorLocale({
        routeLang: 'EN',
        countryCode: 'FR',
        browserLanguages: ['fr-FR'],
      })
    ).toEqual({
      lang: 'EN',
      source: 'url',
      countryCode: 'FR',
    });
  });
});
