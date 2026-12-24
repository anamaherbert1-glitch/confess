import { describe, expect, it } from 'vitest';
import {
  detectLangFromBrowser,
  detectLangFromCountry,
  resolveVisitorLocale,
} from './localeDetect';

describe('localeDetect', () => {
  it('maps Arab countries strictly to AR even when browser language is English or French', () => {
    for (const code of ['SA', 'AE', 'EG', 'MA', 'DZ', 'TN', 'QA', 'KW', 'JO', 'LB', 'IQ']) {
      expect(detectLangFromCountry(code, ['en-US'])).toBe('AR');
      expect(detectLangFromCountry(code, ['fr-FR'])).toBe('AR');
      expect(resolveVisitorLocale({ countryCode: code, browserLanguages: ['en-GB'] })).toEqual({
        lang: 'AR',
        source: 'country',
        countryCode: code,
      });
    }
  });

  it('maps major countries to their supported language', () => {
    expect(detectLangFromCountry('FR')).toBe('FR');
    expect(detectLangFromCountry('CI')).toBe('FR');
    expect(detectLangFromCountry('SN')).toBe('FR');
    expect(detectLangFromCountry('US')).toBe('EN');
    expect(detectLangFromCountry('GB')).toBe('EN');
    expect(detectLangFromCountry('NG')).toBe('EN');
    expect(detectLangFromCountry('ES')).toBe('ES');
    expect(detectLangFromCountry('MX')).toBe('ES');
    expect(detectLangFromCountry('BR')).toBe('PT');
    expect(detectLangFromCountry('PT')).toBe('PT');
    expect(detectLangFromCountry('CN')).toBe('ZH');
    expect(detectLangFromCountry('TW')).toBe('ZH');
    expect(detectLangFromCountry('HK')).toBe('ZH');
  });

  it('handles bilingual countries using browser preference', () => {
    expect(detectLangFromCountry('CA', ['fr-CA', 'en-CA'])).toBe('FR');
    expect(detectLangFromCountry('CA', ['en-CA'])).toBe('EN');
    expect(detectLangFromCountry('SG', ['zh-SG', 'en-SG'])).toBe('ZH');
    expect(detectLangFromCountry('SG', ['en-SG'])).toBe('EN');
  });

  it('falls back to browser language when country is missing or unsupported', () => {
    expect(detectLangFromBrowser(['ar-EG', 'en-US'])).toBe('AR');
    expect(detectLangFromBrowser(['es-AR'])).toBe('ES');
    expect(detectLangFromBrowser(['pt-BR'])).toBe('PT');
    expect(detectLangFromBrowser(['zh-Hans-CN'])).toBe('ZH');
    expect(resolveVisitorLocale({ countryCode: 'DE', browserLanguages: ['ar-SA'] })).toEqual({
      lang: 'AR',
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
        countryCode: 'MA',
        browserLanguages: ['ar-MA'],
      })
    ).toEqual({
      lang: 'EN',
      source: 'url',
      countryCode: 'MA',
    });
  });
});
