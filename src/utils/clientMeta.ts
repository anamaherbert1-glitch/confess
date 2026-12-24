const DEVICE_ID_STORAGE_KEY = 'confess_device_id_v1';
const GEO_CACHE_STORAGE_KEY = 'confess_geo_v1';
const GEO_CACHE_TTL_MS = 10 * 60 * 1000;

let memoryDeviceId = '';
let memoryGeo: ApproxLocation | null = null;
let memoryGeoFetchedAt = 0;
let inFlightGeoPromise: Promise<ApproxLocation> | null = null;

export interface ApproxLocation {
  locationLabel: string;
  countryCode: string;
}

export interface ClientActivityMeta {
  deviceId: string;
  deviceLabel: string;
  locationLabel?: string;
  countryCode?: string;
}

const EMPTY_GEO: ApproxLocation = { locationLabel: '', countryCode: '' };

function sanitizeDeviceId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
}

function generateDeviceId(): string {
  const randomUuid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? sanitizeDeviceId(crypto.randomUUID())
      : '';
  if (randomUuid.length >= 12) {
    return `dev_${randomUuid}`.slice(0, 64);
  }
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 12);
  const fallback = sanitizeDeviceId(`${ts}_${rand}_${Math.random().toString(36).slice(2, 8)}`);
  return `dev_${fallback.padEnd(16, 'x')}`.slice(0, 64);
}

export function getOrCreateDeviceId(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (existing && /^dev_[a-zA-Z0-9_-]{12,60}$/.test(existing)) {
        memoryDeviceId = existing;
        return existing;
      }
      const next = generateDeviceId();
      window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, next);
      memoryDeviceId = next;
      return next;
    }
  } catch {
    // Private mode / blocked storage: use in-memory ID for this tab
  }
  if (!memoryDeviceId || !/^dev_[a-zA-Z0-9_-]{12,60}$/.test(memoryDeviceId)) {
    memoryDeviceId = generateDeviceId();
  }
  return memoryDeviceId;
}

export function resetDeviceId(): string {
  const next = generateDeviceId();
  memoryDeviceId = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, next);
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

function detectAndroidModel(ua: string): string {
  // Known brand/model patterns commonly exposed in Android User-Agents
  const modelMatch = ua.match(/Android\s+[\d.]+;\s*([^;)]+?)(?:\s+Build\/|[;)])/i);
  const rawModel = (modelMatch?.[1] || '').trim();
  const cleaned = rawModel && rawModel !== 'K' && rawModel.length <= 28 ? rawModel : '';

  if (/\bSM-[A-Z0-9]{3,10}/i.test(cleaned)) return `Samsung ${cleaned}`;
  if (/samsung/i.test(ua) || /SM-/i.test(cleaned)) return cleaned ? `Samsung ${cleaned}` : 'Samsung';
  if (/pixel/i.test(ua)) return cleaned || 'Google Pixel';
  if (/redmi/i.test(ua)) return cleaned || 'Redmi';
  if (/poco/i.test(ua)) return cleaned || 'POCO';
  if (/xiaomi|\bMI\s+\d/i.test(ua)) return cleaned || 'Xiaomi';
  if (/tecno/i.test(ua)) return cleaned || 'Tecno';
  if (/infinix/i.test(ua)) return cleaned || 'Infinix';
  if (/itel/i.test(ua)) return cleaned || 'itel';
  if (/oppo|\bCPH\d/i.test(ua)) return cleaned ? `OPPO ${cleaned}` : 'OPPO';
  if (/vivo/i.test(ua)) return cleaned || 'vivo';
  if (/realme|\bRMX\d/i.test(ua)) return cleaned ? `Realme ${cleaned}` : 'Realme';
  if (/oneplus/i.test(ua)) return cleaned || 'OnePlus';
  if (/huawei|honor/i.test(ua)) return cleaned || 'Huawei';
  if (/motorola|\bmoto\s/i.test(ua)) return cleaned || 'Motorola';
  if (/nokia/i.test(ua)) return cleaned || 'Nokia';

  if (cleaned) return `Android (${cleaned})`;
  return 'Android';
}

function detectBrowser(ua: string): string {
  if (/WhatsApp/i.test(ua)) return 'WhatsApp';
  if (/Instagram/i.test(ua)) return 'Instagram';
  if (/FBAN|FBAV/i.test(ua)) return 'Facebook';
  if (/EdgA?|Edge/i.test(ua)) return 'Edge';
  if (/OPR|Opera/i.test(ua)) return 'Opera';
  if (/Firefox|FxiOS/i.test(ua)) return 'Firefox';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/Chrome|CriOS/i.test(ua)) return 'Chrome';
  if (/Safari/i.test(ua)) return 'Safari';
  return '';
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Appareil web';
  const ua = navigator.userAgent || '';

  let device = 'Web';
  if (/iPhone/i.test(ua)) {
    device = 'iPhone';
  } else if (/iPad/i.test(ua)) {
    device = 'iPad';
  } else if (/Android/i.test(ua)) {
    device = detectAndroidModel(ua);
  } else if (/CrOS/i.test(ua)) {
    device = 'Chromebook';
  } else if (/Windows/i.test(ua)) {
    device = 'Windows';
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    device = 'Mac';
  } else if (/Linux/i.test(ua)) {
    device = 'Linux';
  }

  const browser = detectBrowser(ua);
  const label = browser ? `${device} · ${browser}` : device;
  return label.replace(/\s+/g, ' ').trim().slice(0, 64) || 'Appareil web';
}

function sanitizeGeo(input: unknown): ApproxLocation {
  if (!input || typeof input !== 'object') return EMPTY_GEO;
  const obj = input as Record<string, unknown>;
  const rawLabel = typeof obj.locationLabel === 'string' ? obj.locationLabel.trim() : '';
  const rawCode = typeof obj.countryCode === 'string' ? obj.countryCode.trim().toUpperCase() : '';
  return {
    locationLabel: rawLabel.slice(0, 80),
    countryCode: /^[A-Z]{2}$/.test(rawCode) ? rawCode : '',
  };
}

export function getCachedApproxLocation(): ApproxLocation {
  if (memoryGeo && Date.now() - memoryGeoFetchedAt < GEO_CACHE_TTL_MS) {
    return memoryGeo;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(GEO_CACHE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { ts?: number; data?: unknown };
        if (typeof parsed.ts === 'number' && Date.now() - parsed.ts < GEO_CACHE_TTL_MS) {
          memoryGeo = sanitizeGeo(parsed.data);
          memoryGeoFetchedAt = parsed.ts;
          return memoryGeo;
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return EMPTY_GEO;
}

export async function fetchApproxLocation(): Promise<ApproxLocation> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return EMPTY_GEO;
  }
  const cached = getCachedApproxLocation();
  if (cached.locationLabel || (memoryGeo && Date.now() - memoryGeoFetchedAt < GEO_CACHE_TTL_MS)) {
    return cached;
  }
  if (inFlightGeoPromise) {
    return inFlightGeoPromise;
  }

  inFlightGeoPromise = (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 2500) : null;
    try {
      const res = await fetch('/api/geo', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        signal: controller?.signal,
      });
      if (!res.ok) return EMPTY_GEO;
      const data = sanitizeGeo(await res.json());
      const now = Date.now();
      memoryGeo = data;
      memoryGeoFetchedAt = now;
      try {
        window.sessionStorage?.setItem(
          GEO_CACHE_STORAGE_KEY,
          JSON.stringify({ ts: now, data })
        );
      } catch {
        // Ignore storage errors
      }
      return data;
    } catch {
      const now = Date.now();
      memoryGeo = EMPTY_GEO;
      memoryGeoFetchedAt = now;
      return EMPTY_GEO;
    } finally {
      if (timer !== null) window.clearTimeout(timer);
      inFlightGeoPromise = null;
    }
  })();

  return inFlightGeoPromise;
}

/** Build optional sanitized device & approximate location metadata for activity writes. */
export async function getClientActivityMeta(): Promise<ClientActivityMeta> {
  const deviceId = getOrCreateDeviceId();
  const deviceLabel = getDeviceLabel();
  const geo = await fetchApproxLocation();
  return {
    deviceId,
    deviceLabel,
    ...(geo.locationLabel ? { locationLabel: geo.locationLabel } : {}),
    ...(geo.countryCode ? { countryCode: geo.countryCode } : {}),
  };
}
