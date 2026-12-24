import type { VercelReq, VercelRes } from './_shared.js';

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

/**
 * Privacy-first approximate geolocation from CDN/edge headers only.
 * Never reads, logs, or returns the visitor's raw IP address.
 */
export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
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
    readHeader(headers, 'x-vercel-ip-country-region') ||
      readHeader(headers, 'x-geo-region')
  ).slice(0, 24);

  const countryName = resolveCountryName(countryCode);
  const parts: string[] = [];
  if (city) parts.push(city);
  if (countryName) parts.push(countryName);
  const locationLabel = parts.join(', ').slice(0, 80);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, max-age=600');
  res.end(
    JSON.stringify({
      locationLabel,
      countryCode,
      city,
      region,
    })
  );
}
