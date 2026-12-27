import { getVapidStatus } from './_push.js';
import {
  fetchPublicSiteConfigFromFirestore,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
} from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

function readAction(req: VercelReq): string {
  const q = req.query?.action;
  if (typeof q === 'string' && q.trim()) return q.trim().toLowerCase();
  if (Array.isArray(q) && q[0]) return q[0].trim().toLowerCase();
  const rawPath = (req.url || '').split('?')[0].toLowerCase();
  if (rawPath.endsWith('/geo')) return 'geo';
  if (rawPath.endsWith('/site-config')) return 'site-config';
  if (rawPath.endsWith('/health')) return 'health';
  if (rawPath.endsWith('/push-config')) return 'push-config';
  return '';
}

function readHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string
): string {
  if (!headers) return '';
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() !== target) continue;
    const raw = Array.isArray(v) ? v[0] : v;
    return typeof raw === 'string' ? raw.trim() : '';
  }
  return '';
}

function safeDecode(raw: string): string {
  if (!raw) return '';
  try {
    return decodeURIComponent(raw).replace(/\s+/g, ' ').trim();
  } catch {
    return raw.replace(/\s+/g, ' ').trim();
  }
}

let frRegionNames: Intl.DisplayNames | null = null;
try {
  frRegionNames = new Intl.DisplayNames(['fr'], { type: 'region' });
} catch {
  frRegionNames = null;
}

function resolveCountryName(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return '';
  if (frRegionNames) {
    try {
      return frRegionNames.of(code) || code;
    } catch {
      return code;
    }
  }
  return code;
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const action = readAction(req);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (action === 'geo') {
    const headers = req.headers;
    const rawCountry = (
      readHeader(headers, 'x-vercel-ip-country') ||
      readHeader(headers, 'cf-ipcountry') ||
      readHeader(headers, 'x-geo-country')
    ).toUpperCase();

    const countryCode = /^[A-Z]{2}$/.test(rawCountry) && rawCountry !== 'XX' ? rawCountry : '';
    const city = safeDecode(
      readHeader(headers, 'x-vercel-ip-city') ||
        readHeader(headers, 'cf-ipcity') ||
        readHeader(headers, 'x-geo-city')
    ).slice(0, 48);
    const region = safeDecode(
      readHeader(headers, 'x-vercel-ip-country-region') || readHeader(headers, 'x-geo-region')
    ).slice(0, 24);

    const countryName = resolveCountryName(countryCode);
    const parts: string[] = [];
    if (city) parts.push(city);
    if (countryName) parts.push(countryName);
    const locationLabel = parts.join(', ').slice(0, 80);

    res.statusCode = 200;
    res.setHeader('Cache-Control', 'private, max-age=600');
    res.end(JSON.stringify({ locationLabel, countryCode, city, region }));
    return;
  }

  if (action === 'site-config') {
    const result = await fetchPublicSiteConfigFromFirestore();
    res.statusCode = result.reachable ? 200 : 502;
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    res.end(
      JSON.stringify({
        source: result.exists ? 'firestore' : 'default',
        reachable: result.reachable,
        config: result.config,
      })
    );
    return;
  }

  if (action === 'health') {
    const siteConfigStatus = await fetchPublicSiteConfigFromFirestore();
    res.statusCode = siteConfigStatus.reachable ? 200 : 502;
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        ok: siteConfigStatus.reachable,
        service: 'confess-vercel-firebase-bridge',
        projectId: FIREBASE_PROJECT_ID,
        databaseId: FIRESTORE_DATABASE_ID,
        firestoreReachable: siteConfigStatus.reachable,
        siteConfigExists: siteConfigStatus.exists,
        aiMode: process.env.GEMINI_API_KEY?.trim() ? 'gemini' : 'local-keywords',
        appUrlConfigured: Boolean(process.env.APP_URL && process.env.APP_URL.trim()),
        checkedAt: new Date().toISOString(),
      })
    );
    return;
  }

  if (action === 'push-config') {
    const status = getVapidStatus();
    res.statusCode = 200;
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.end(JSON.stringify(status));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Unknown endpoint' }));
}
