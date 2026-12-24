export interface VercelReq {
  headers: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

export interface VercelRes {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export function getHeader(req: VercelReq, name: string): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

export function getBaseUrl(req: VercelReq): string {
  const envUrl = process.env.APP_URL;
  if (envUrl && envUrl.trim()) return envUrl.trim().replace(/\/+$/, '');
  const proto = getHeader(req, 'x-forwarded-proto') || 'https';
  const host = getHeader(req, 'x-forwarded-host') || getHeader(req, 'host') || 'www.confess.website';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

export const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || 'oceanic-mariner-c4cnq';
export const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  'ai-studio-confess-58126b87-4218-44b2-ae69-eac57b14a2f1';
export const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents`;

export type LangCode = 'FR' | 'EN' | 'ES' | 'PT' | 'AR' | 'ZH';
export type StoryCat =
  | 'amour'
  | 'drole'
  | 'triste'
  | 'famille'
  | 'secrets'
  | 'nuit'
  | 'argent'
  | 'travail';

export const LANG_SLUGS = ['fr', 'en', 'es', 'pt', 'ar', 'zh'] as const;

export const CATEGORY_SLUGS_BY_LANG: Record<LangCode, Record<StoryCat, string>> = {
  FR: {
    amour: 'amour',
    drole: 'drole',
    triste: 'triste',
    famille: 'famille',
    secrets: 'secrets',
    nuit: 'nuit',
    argent: 'argent',
    travail: 'travail',
  },
  EN: {
    amour: 'love',
    drole: 'funny',
    triste: 'sad',
    famille: 'family',
    secrets: 'secrets',
    nuit: 'night',
    argent: 'money',
    travail: 'work',
  },
  ES: {
    amour: 'amor',
    drole: 'gracioso',
    triste: 'triste',
    famille: 'familia',
    secrets: 'secretos',
    nuit: 'noche',
    argent: 'dinero',
    travail: 'trabajo',
  },
  PT: {
    amour: 'amor',
    drole: 'engracado',
    triste: 'triste',
    famille: 'familia',
    secrets: 'segredos',
    nuit: 'noite',
    argent: 'dinheiro',
    travail: 'trabalho',
  },
  AR: {
    amour: 'amour',
    drole: 'drole',
    triste: 'triste',
    famille: 'famille',
    secrets: 'secrets',
    nuit: 'nuit',
    argent: 'argent',
    travail: 'travail',
  },
  ZH: {
    amour: 'love',
    drole: 'funny',
    triste: 'sad',
    famille: 'family',
    secrets: 'secrets',
    nuit: 'night',
    argent: 'money',
    travail: 'work',
  },
};

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function slugifyText(input: string, maxLen = 48): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, maxLen)
    .replace(/^-|-$/g, '');
}

export function parseStoryIdFromSegment(segment: string): string {
  const clean = decodeURIComponent(segment).trim();
  const firestoreMatch = clean.match(/^(s_\d+_[a-z0-9]+)(?:-|$)/i);
  if (firestoreMatch) return firestoreMatch[1];
  const sampleMatch = clean.match(/^([a-z]{2}-\d+)(?:-|$)/i);
  if (sampleMatch) return sampleMatch[1];
  return clean;
}

export function buildStoryPath(storyId: string, title?: string): string {
  const slug = title ? slugifyText(title, 48) : '';
  return slug ? `/histoire/${storyId}-${slug}` : `/histoire/${storyId}`;
}

export interface FirestoreFields {
  [key: string]:
    | {
        stringValue?: string;
        booleanValue?: boolean;
        integerValue?: string;
        timestampValue?: string;
      }
    | undefined;
}

export interface DynamicStorySeo {
  id: string;
  title: string;
  snippet: string;
  lang: string;
  category: string;
  detectedCategory: string;
  emotion: string;
  author: string;
  isAnonymous: boolean;
  createdAtIso: string;
}

function readStringField(fields: FirestoreFields | undefined, key: string): string {
  return fields?.[key]?.stringValue || '';
}

function mapDocToStorySeo(id: string, fields: FirestoreFields): DynamicStorySeo {
  const createdMsRaw = fields.createdAtMs?.integerValue;
  let createdAtIso = '';
  if (createdMsRaw && Number.isFinite(Number(createdMsRaw))) {
    createdAtIso = new Date(Number(createdMsRaw)).toISOString();
  } else if (fields.createdAt?.timestampValue) {
    createdAtIso = fields.createdAt.timestampValue;
  }
  const rawText = readStringField(fields, 'text').replace(/\s+/g, ' ').trim();
  return {
    id,
    title: readStringField(fields, 'title') || 'Confession anonyme',
    snippet: rawText.slice(0, 180),
    lang: (readStringField(fields, 'lang') || 'FR').toLowerCase(),
    category: readStringField(fields, 'category') || 'secrets',
    detectedCategory:
      readStringField(fields, 'detectedCategory') ||
      readStringField(fields, 'category') ||
      'Confession',
    emotion: readStringField(fields, 'emotion') || '',
    author: readStringField(fields, 'author') || 'Anonyme',
    isAnonymous: fields.isAnonymous?.booleanValue !== false,
    createdAtIso,
  };
}

export async function fetchPublicStoriesForSeo(): Promise<DynamicStorySeo[]> {
  try {
    const res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'stories' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'isHidden' },
              op: 'EQUAL',
              value: { booleanValue: false },
            },
          },
          limit: 500,
        },
      }),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      document?: { name: string; fields?: FirestoreFields };
    }>;

    const items: DynamicStorySeo[] = [];
    for (const row of rows) {
      if (!row.document?.name || !row.document.fields) continue;
      const parts = row.document.name.split('/');
      const id = parts[parts.length - 1];
      items.push(mapDocToStorySeo(id, row.document.fields));
    }
    return items;
  } catch {
    return [];
  }
}

export async function fetchSingleStoryForSeo(storyId: string): Promise<DynamicStorySeo | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(storyId)) return null;
  try {
    const res = await fetch(`${FIRESTORE_BASE}/stories/${encodeURIComponent(storyId)}`);
    if (!res.ok) return null;
    const doc = (await res.json()) as { fields?: FirestoreFields };
    if (!doc.fields || doc.fields.isHidden?.booleanValue === true) return null;
    return mapDocToStorySeo(storyId, doc.fields);
  } catch {
    return null;
  }
}

export interface PublicSiteConfigResult {
  reachable: boolean;
  exists: boolean;
  config: Record<string, string | number | boolean>;
  adsTxt: string;
}

export async function fetchPublicSiteConfigFromFirestore(): Promise<PublicSiteConfigResult> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${FIRESTORE_BASE}/siteConfig/global`, {
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (res.status === 404) {
      return { reachable: true, exists: false, config: {}, adsTxt: '' };
    }
    if (!res.ok) {
      return { reachable: false, exists: false, config: {}, adsTxt: '' };
    }
    const doc = (await res.json()) as { fields?: FirestoreFields };
    const f = doc.fields || {};
    const num = (key: string, fallback: number): number => {
      const raw = (f[key] as { integerValue?: string; doubleValue?: number } | undefined);
      const val = raw?.doubleValue ?? (raw?.integerValue !== undefined ? Number(raw.integerValue) : NaN);
      return Number.isFinite(val) ? val : fallback;
    };
    const bool = (key: string, fallback: boolean): boolean => {
      const val = f[key]?.booleanValue;
      return typeof val === 'boolean' ? val : fallback;
    };
    return {
      reachable: true,
      exists: true,
      adsTxt: readStringField(f, 'adsTxt').trim(),
      config: {
        heroMode: readStringField(f, 'heroMode') === 'pinned' ? 'pinned' : 'auto',
        heroStoryId: readStringField(f, 'heroStoryId'),
        heroAudioUrl: readStringField(f, 'heroAudioUrl'),
        heroAudioTitle: readStringField(f, 'heroAudioTitle'),
        heroAudioDurationSec: num('heroAudioDurationSec', 0),
        announcementEnabled: bool('announcementEnabled', false),
        announcementText: readStringField(f, 'announcementText'),
        announcementLink: readStringField(f, 'announcementLink'),
        maintenancePublish: bool('maintenancePublish', false),
        maintenanceMessage: readStringField(f, 'maintenanceMessage'),
        autoHideThreshold: num('autoHideThreshold', 5),
        maxAudioDurationSec: num('maxAudioDurationSec', 180),
        maxTextLength: num('maxTextLength', 5000),
        adFeedFrequency: num('adFeedFrequency', 5),
        adsEnabled: bool('adsEnabled', false),
        adsensePubId: readStringField(f, 'adsensePubId'),
        adsenseSlotFeed: readStringField(f, 'adsenseSlotFeed'),
        adsenseSlotSidebar: readStringField(f, 'adsenseSlotSidebar'),
        ga4MeasurementId: readStringField(f, 'ga4MeasurementId'),
        publishCooldownSec: num('publishCooldownSec', 30),
        maxAudioSizeMB: num('maxAudioSizeMB', 10),
      },
    };
  } catch {
    return { reachable: false, exists: false, config: {}, adsTxt: '' };
  }
}

export async function fetchAdsTxtFromConfig(): Promise<string> {
  const result = await fetchPublicSiteConfigFromFirestore();
  return result.adsTxt;
}
