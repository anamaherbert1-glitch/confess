import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_FORBIDDEN_WORDS } from '../utils/moderation';

export const SITE_CONFIG_COLLECTION = 'siteConfig';
export const SITE_CONFIG_DOC = 'global';

export interface SiteConfig {
  heroMode: 'auto' | 'pinned';
  heroStoryId: string;
  heroAudioUrl: string;
  heroAudioTitle: string;
  heroAudioDurationSec: number;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink: string;
  maintenancePublish: boolean;
  maintenanceMessage: string;
  forbiddenWords: string[];
  autoHideThreshold: number;
  maxAudioDurationSec: number;
  maxTextLength: number;
  adFeedFrequency: number;
  adsEnabled: boolean;
  adsensePubId: string;
  adsenseSlotFeed: string;
  adsenseSlotSidebar: string;
  adsTxt: string;
  ga4MeasurementId: string;
  publishCooldownSec: number;
  maxAudioSizeMB: number;
  algoPersonalizedPct: number;
  algoDiscoveryPct: number;
  algoTrendingPct: number;
  algoVocalBonus: number;
  launchModeEnabled: boolean;
  launchOnlineBaseline: number;
  launchListeningBaseline: number;
  launchStoriesTodayBaseline: number;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  heroMode: 'auto',
  heroStoryId: '',
  heroAudioUrl: '',
  heroAudioTitle: '',
  heroAudioDurationSec: 0,
  announcementEnabled: false,
  announcementText: '',
  announcementLink: '',
  maintenancePublish: false,
  maintenanceMessage: 'Les publications sont temporairement en pause pour maintenance. Reviens dans quelques instants !',
  forbiddenWords: [...DEFAULT_FORBIDDEN_WORDS],
  autoHideThreshold: 5,
  maxAudioDurationSec: 180,
  maxTextLength: 5000,
  adFeedFrequency: 5,
  adsEnabled: true,
  adsensePubId: 'ca-pub-9797090889551041',
  adsenseSlotFeed: '5575873534',
  adsenseSlotSidebar: '7495817683',
  adsTxt: 'google.com, pub-9797090889551041, DIRECT, f08c47fec0942fa0',
  ga4MeasurementId: '',
  publishCooldownSec: 30,
  maxAudioSizeMB: 10,
  algoPersonalizedPct: 70,
  algoDiscoveryPct: 20,
  algoTrendingPct: 10,
  algoVocalBonus: 15,
  launchModeEnabled: false,
  launchOnlineBaseline: 0,
  launchListeningBaseline: 0,
  launchStoriesTodayBaseline: 0,
};

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export const LOCAL_HERO_AUDIO_PATH_RE =
  /^\/audio\/[a-zA-Z0-9._-]+\.(mp3|m4a|ogg|wav|aac|flac|webm)$/i;

export function isValidHeroAudioUrl(url: string): boolean {
  const clean = url.trim();
  if (!clean) return false;
  return clean.startsWith('https://') || LOCAL_HERO_AUDIO_PATH_RE.test(clean);
}

export function normalizeSiteConfig(raw?: Partial<SiteConfig> | null): SiteConfig {
  if (!raw) return { ...DEFAULT_SITE_CONFIG, forbiddenWords: [...DEFAULT_FORBIDDEN_WORDS] };
  const cleanWords = Array.isArray(raw.forbiddenWords)
    ? Array.from(
        new Set(
          raw.forbiddenWords
            .filter((w): w is string => typeof w === 'string')
            .map((w) => w.trim().toLowerCase().slice(0, 64))
            .filter(Boolean)
        )
      ).slice(0, 200)
    : [...DEFAULT_FORBIDDEN_WORDS];

  return {
    heroMode: raw.heroMode === 'pinned' ? 'pinned' : 'auto',
    heroStoryId: typeof raw.heroStoryId === 'string' ? raw.heroStoryId.slice(0, 128) : '',
    heroAudioUrl:
      typeof raw.heroAudioUrl === 'string' &&
      (raw.heroAudioUrl.trim() === '' || isValidHeroAudioUrl(raw.heroAudioUrl))
        ? raw.heroAudioUrl.trim().slice(0, 1200)
        : '',
    heroAudioTitle: typeof raw.heroAudioTitle === 'string' ? raw.heroAudioTitle.trim().slice(0, 160) : '',
    heroAudioDurationSec: clampInt(raw.heroAudioDurationSec, 0, 0, 600),
    announcementEnabled: Boolean(raw.announcementEnabled),
    announcementText:
      typeof raw.announcementText === 'string' ? raw.announcementText.slice(0, 240) : '',
    announcementLink:
      typeof raw.announcementLink === 'string' ? raw.announcementLink.slice(0, 300) : '',
    maintenancePublish: Boolean(raw.maintenancePublish),
    maintenanceMessage:
      typeof raw.maintenanceMessage === 'string' && raw.maintenanceMessage.trim()
        ? raw.maintenanceMessage.slice(0, 300)
        : DEFAULT_SITE_CONFIG.maintenanceMessage,
    forbiddenWords: cleanWords,
    autoHideThreshold: clampInt(raw.autoHideThreshold, 5, 1, 100),
    maxAudioDurationSec: clampInt(raw.maxAudioDurationSec, 180, 15, 600),
    maxTextLength: clampInt(raw.maxTextLength, 5000, 200, 10000),
    adFeedFrequency: clampInt(raw.adFeedFrequency, 5, 1, 50),
    adsEnabled: Boolean(raw.adsEnabled),
    adsensePubId: (() => {
      const cleaned = typeof raw.adsensePubId === 'string' ? raw.adsensePubId.trim().slice(0, 64) : '';
      if (!cleaned || cleaned === 'ca-pub-4287025061262732') {
        return DEFAULT_SITE_CONFIG.adsensePubId;
      }
      return cleaned;
    })(),
    adsenseSlotFeed:
      typeof raw.adsenseSlotFeed === 'string' && raw.adsenseSlotFeed.trim()
        ? raw.adsenseSlotFeed.trim().slice(0, 64)
        : DEFAULT_SITE_CONFIG.adsenseSlotFeed,
    adsenseSlotSidebar:
      typeof raw.adsenseSlotSidebar === 'string' && raw.adsenseSlotSidebar.trim()
        ? raw.adsenseSlotSidebar.trim().slice(0, 64)
        : DEFAULT_SITE_CONFIG.adsenseSlotSidebar,
    adsTxt: typeof raw.adsTxt === 'string' ? raw.adsTxt.slice(0, 4000) : '',
    ga4MeasurementId:
      typeof raw.ga4MeasurementId === 'string' ? raw.ga4MeasurementId.trim().slice(0, 40) : '',
    publishCooldownSec: clampInt(raw.publishCooldownSec, 30, 0, 3600),
    maxAudioSizeMB: clampInt(raw.maxAudioSizeMB, 10, 1, 25),
    algoPersonalizedPct: clampInt(raw.algoPersonalizedPct, 70, 0, 100),
    algoDiscoveryPct: clampInt(raw.algoDiscoveryPct, 20, 0, 100),
    algoTrendingPct: clampInt(raw.algoTrendingPct, 10, 0, 100),
    algoVocalBonus: clampInt(raw.algoVocalBonus, 15, 0, 100),
    launchModeEnabled: Boolean(raw.launchModeEnabled),
    launchOnlineBaseline: clampInt(raw.launchOnlineBaseline, 0, 0, 1000000),
    launchListeningBaseline: clampInt(raw.launchListeningBaseline, 0, 0, 1000000),
    launchStoriesTodayBaseline: clampInt(raw.launchStoriesTodayBaseline, 0, 0, 1000000),
  };
}

export async function loadSiteConfig(): Promise<SiteConfig> {
  try {
    const snap = await getDoc(doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC));
    if (!snap.exists()) return normalizeSiteConfig();
    return normalizeSiteConfig(snap.data() as Partial<SiteConfig>);
  } catch {
    return normalizeSiteConfig();
  }
}

export function subscribeSiteConfig(
  onUpdate: (cfg: SiteConfig) => void,
  onError?: (err: Error) => void
): () => void {
  let hasReceivedSnapshot = false;
  return onSnapshot(
    doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC),
    (snap) => {
      hasReceivedSnapshot = true;
      if (snap.exists()) {
        onUpdate(normalizeSiteConfig(snap.data() as Partial<SiteConfig>));
      } else {
        onUpdate(normalizeSiteConfig());
      }
    },
    (error) => {
      console.error('siteConfig live listener error:', error);
      if (!hasReceivedSnapshot) {
        onUpdate(normalizeSiteConfig());
      }
      if (onError) onError(error);
    }
  );
}

export async function saveSiteConfig(config: SiteConfig): Promise<void> {
  if (!auth.currentUser) throw new Error('Connexion admin requise.');
  const clean = normalizeSiteConfig(config);
  const path = `${SITE_CONFIG_COLLECTION}/${SITE_CONFIG_DOC}`;
  try {
    await setDoc(doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
