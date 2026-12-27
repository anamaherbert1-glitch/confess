import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { LanguageCode, Story, StoryCategory } from '../types';
import { getClientActivityMeta } from '../utils/clientMeta';
import {
  FollowSubscriptionDoc,
  PushDeviceDoc,
  PushTargetMode,
  sanitizeClientNotificationUrl,
} from '../utils/pushAudience';

export const SUBSCRIPTIONS_COLLECTION = 'subscriptions';
export const PUSH_SUBSCRIPTIONS_COLLECTION = 'pushSubscriptions';
export const STORY_ALERTS_COLLECTION = 'storyAlerts';
export const PUSH_CAMPAIGNS_COLLECTION = 'pushCampaigns';

const SEEN_ALERTS_STORAGE_KEY = 'confess_seen_notification_ids_v1';
const LOCAL_FOLLOWS_STORAGE_KEY = 'confess_local_follows_v1';

export interface StoryAlertDoc {
  id: string;
  storyId: string;
  parentStoryId: string;
  storyTitle: string;
  authorId: string;
  authorName: string;
  category: StoryCategory;
  lang: LanguageCode;
  isSequel: boolean;
  pushedAtMs?: number;
  pushedCount?: number;
  createdAtMs: number;
}

export interface PushCampaignDoc {
  id: string;
  title: string;
  body: string;
  url: string;
  targetMode: PushTargetMode;
  targetCategory: string;
  targetAuthorId?: string;
  targetStoryId?: string;
  recipientCount: number;
  pushSentCount: number;
  pushFailedCount: number;
  sentBy: string;
  createdAtMs: number;
}

function toMs(raw: unknown): number {
  if (raw && typeof (raw as Timestamp).toDate === 'function') {
    return (raw as Timestamp).toDate().getTime();
  }
  return Date.now();
}

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

// ── Seen Notification IDs (localStorage) ─────────────────────────────────
export function readSeenNotificationIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_ALERTS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === 'string').slice(-200));
  } catch {
    return new Set();
  }
}

export function markNotificationIdsSeen(ids: string[]): Set<string> {
  const current = readSeenNotificationIds();
  ids.forEach((id) => {
    if (id) current.add(id);
  });
  const trimmed = Array.from(current).slice(-200);
  try {
    localStorage.setItem(SEEN_ALERTS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage error
  }
  return new Set(trimmed);
}

// ── Local Follow Fallback (keeps UX instant if offline) ──────────────────
export function readLocalFollows(): FollowSubscriptionDoc[] {
  try {
    const raw = localStorage.getItem(LOCAL_FOLLOWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FollowSubscriptionDoc[]) : [];
  } catch {
    return [];
  }
}

function saveLocalFollows(list: FollowSubscriptionDoc[]): void {
  try {
    localStorage.setItem(LOCAL_FOLLOWS_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore storage error
  }
}

// ── Follow / Sequel Subscription CRUD ────────────────────────────────────
export function buildSubscriptionTarget(story: Story): {
  targetType: 'author' | 'story';
  targetId: string;
  authorId: string;
} | null {
  const authorId = (story.authorId || '').trim();
  if (!authorId || !/^[a-zA-Z0-9_-]{1,128}$/.test(authorId)) {
    if (story.id && /^[a-zA-Z0-9_-]{1,128}$/.test(story.id)) {
      return { targetType: 'story', targetId: story.id, authorId: story.id };
    }
    return null;
  }
  return { targetType: 'author', targetId: authorId, authorId };
}

export function isStoryFollowed(story: Story, subs: FollowSubscriptionDoc[]): boolean {
  const target = buildSubscriptionTarget(story);
  if (!target) return false;
  return subs.some(
    (s) =>
      s.targetId === target.targetId ||
      (story.authorId && s.authorId === story.authorId) ||
      s.storyId === story.id
  );
}

export async function subscribeToStoryAuthor(story: Story): Promise<FollowSubscriptionDoc | null> {
  const uid = auth.currentUser?.uid;
  const target = buildSubscriptionTarget(story);
  if (!target) return null;

  const subId = uid ? `${uid}__${target.targetId}` : `local__${target.targetId}`;
  const docData: FollowSubscriptionDoc = {
    id: subId,
    subscriberId: uid || 'local',
    targetType: target.targetType,
    targetId: target.targetId,
    authorId: target.authorId,
    authorName: (story.author || 'Anonyme').slice(0, 60),
    storyId: story.id.slice(0, 128),
    storyTitle: story.title.slice(0, 160),
    category: story.category,
    lang: story.lang === 'EN' ? 'EN' : 'FR',
    createdAtMs: Date.now(),
  };

  if (!uid) {
    const next = [docData, ...readLocalFollows().filter((s) => s.targetId !== target.targetId)];
    saveLocalFollows(next);
    return docData;
  }

  try {
    await setDoc(doc(db, SUBSCRIPTIONS_COLLECTION, subId), {
      subscriberId: uid,
      targetType: target.targetType,
      targetId: target.targetId,
      authorId: target.authorId,
      authorName: docData.authorName,
      storyId: docData.storyId,
      storyTitle: docData.storyTitle,
      category: docData.category,
      lang: docData.lang,
      createdAt: serverTimestamp(),
    });
    return docData;
  } catch (err) {
    console.warn('Subscription save failed, falling back locally:', err);
    const next = [docData, ...readLocalFollows().filter((s) => s.targetId !== target.targetId)];
    saveLocalFollows(next);
    return docData;
  }
}

export async function unsubscribeFromStoryAuthor(story: Story): Promise<void> {
  const target = buildSubscriptionTarget(story);
  if (!target) return;

  saveLocalFollows(
    readLocalFollows().filter((s) => s.targetId !== target.targetId && s.storyId !== story.id)
  );

  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const subId = `${uid}__${target.targetId}`;
  try {
    await deleteDoc(doc(db, SUBSCRIPTIONS_COLLECTION, subId));
  } catch (err) {
    console.warn('Unsubscribe error:', err);
  }
}

export function subscribeMySubscriptions(
  uid: string,
  onUpdate: (subs: FollowSubscriptionDoc[]) => void
): () => void {
  const q = query(
    collection(db, SUBSCRIPTIONS_COLLECTION),
    where('subscriberId', '==', uid),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: FollowSubscriptionDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          subscriberId: String(data.subscriberId || ''),
          targetType: data.targetType === 'story' ? 'story' : 'author',
          targetId: String(data.targetId || ''),
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Anonyme'),
          storyId: String(data.storyId || ''),
          storyTitle: String(data.storyTitle || ''),
          category: (data.category as StoryCategory) || 'secrets',
          lang: String(data.lang || 'FR').toUpperCase() === 'EN' ? 'EN' : 'FR',
          createdAtMs: toMs(data.createdAt),
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (err) => {
      console.warn('My subscriptions listener skipped:', err);
    }
  );
}

// ── Story Alerts (for instant online & admin sequel push dispatch) ───────
export async function createStoryAlertOnPublish(story: Story): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const alertId = `alert-${safeId(story.id)}`;
  try {
    await setDoc(doc(db, STORY_ALERTS_COLLECTION, alertId), {
      storyId: story.id.slice(0, 128),
      parentStoryId: (story.parentStoryId || '').slice(0, 128),
      storyTitle: story.title.slice(0, 160),
      authorId: uid,
      authorName: (story.author || 'Anonyme').slice(0, 60),
      category: story.category,
      lang: story.lang === 'EN' ? 'EN' : 'FR',
      isSequel: Boolean(story.isSequel),
      createdAt: serverTimestamp(),
    });
    return alertId;
  } catch (err) {
    console.warn('Story alert creation skipped:', err);
    return null;
  }
}

export function subscribeRecentStoryAlerts(
  onUpdate: (alerts: StoryAlertDoc[]) => void,
  maxItems = 30
): () => void {
  const q = query(
    collection(db, STORY_ALERTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: StoryAlertDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          storyId: String(data.storyId || ''),
          parentStoryId: String(data.parentStoryId || ''),
          storyTitle: String(data.storyTitle || ''),
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Anonyme'),
          category: (data.category as StoryCategory) || 'secrets',
          lang: String(data.lang || 'FR').toUpperCase() === 'EN' ? 'EN' : 'FR',
          isSequel: Boolean(data.isSequel),
          pushedAtMs: data.pushedAt ? toMs(data.pushedAt) : undefined,
          pushedCount: typeof data.pushedCount === 'number' ? data.pushedCount : undefined,
          createdAtMs: toMs(data.createdAt),
        };
      });
      onUpdate(list);
    },
    (err) => {
      console.warn('Story alerts listener skipped:', err);
    }
  );
}

export function subscribePushCampaigns(
  onUpdate: (campaigns: PushCampaignDoc[]) => void,
  maxItems = 25
): () => void {
  const q = query(
    collection(db, PUSH_CAMPAIGNS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: PushCampaignDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          body: String(data.body || ''),
          url: sanitizeClientNotificationUrl(String(data.url || '/')),
          targetMode:
            data.targetMode === 'category' || data.targetMode === 'followers'
              ? data.targetMode
              : 'all',
          targetCategory: String(data.targetCategory || ''),
          targetAuthorId: typeof data.targetAuthorId === 'string' ? data.targetAuthorId : undefined,
          targetStoryId: typeof data.targetStoryId === 'string' ? data.targetStoryId : undefined,
          recipientCount: Number(data.recipientCount || 0),
          pushSentCount: Number(data.pushSentCount || 0),
          pushFailedCount: Number(data.pushFailedCount || 0),
          sentBy: String(data.sentBy || ''),
          createdAtMs: toMs(data.createdAt),
        };
      });
      onUpdate(list);
    },
    (err) => {
      console.warn('Push campaigns listener skipped:', err);
    }
  );
}

// ── Admin-only listeners for full push devices & follow graph ────────────
export function subscribeAdminAllSubscriptions(
  onUpdate: (subs: FollowSubscriptionDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, SUBSCRIPTIONS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(500)
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            subscriberId: String(data.subscriberId || ''),
            targetType: data.targetType === 'story' ? 'story' : 'author',
            targetId: String(data.targetId || ''),
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || 'Anonyme'),
            storyId: String(data.storyId || ''),
            storyTitle: String(data.storyTitle || ''),
            category: (data.category as StoryCategory) || 'secrets',
            lang: String(data.lang || 'FR').toUpperCase() === 'EN' ? 'EN' : 'FR',
            createdAtMs: toMs(data.createdAt),
          };
        })
      );
    },
    (err) => onError?.(err)
  );
}

export function subscribeAdminPushDevices(
  onUpdate: (devices: PushDeviceDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, PUSH_SUBSCRIPTIONS_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(500)
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid: String(data.uid || ''),
            endpoint: String(data.endpoint || ''),
            keys: {
              p256dh: String(data.keys?.p256dh || ''),
              auth: String(data.keys?.auth || ''),
            },
            categories: Array.isArray(data.categories)
              ? (data.categories.slice(0, 8) as StoryCategory[])
              : [],
            lang: String(data.lang || 'FR').toUpperCase() === 'EN' ? 'EN' : 'FR',
            userAgent: typeof data.userAgent === 'string' ? data.userAgent : undefined,
            deviceLabel: typeof data.deviceLabel === 'string' ? data.deviceLabel : undefined,
            createdAtMs: toMs(data.createdAt),
            updatedAtMs: toMs(data.updatedAt),
          };
        })
      );
    },
    (err) => onError?.(err)
  );
}

// ── Browser Web Push & Service Worker helpers ────────────────────────────
export function isIosNonStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isIos && !standalone;
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function fetchServerPushConfig(): Promise<{ configured: boolean; publicKey: string }> {
  try {
    const resp = await fetch('/api/push-config', { cache: 'no-store' });
    if (!resp.ok) return { configured: false, publicKey: '' };
    const data = (await resp.json()) as { configured?: boolean; publicKey?: string };
    return {
      configured: Boolean(data.configured && data.publicKey),
      publicKey: typeof data.publicKey === 'string' ? data.publicKey : '',
    };
  } catch {
    return { configured: false, publicKey: '' };
  }
}

let swRegisterPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegisterPromise) {
    swRegisterPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => reg)
      .catch(() => null);
  }
  return swRegisterPromise;
}

export async function showLocalNotification(title: string, body: string, url = '/'): Promise<void> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  const safeUrl = sanitizeClientNotificationUrl(url);
  try {
    const reg = await registerPushServiceWorker();
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/favicon-32x32.png',
        tag: `confess-${safeUrl}`,
        data: { url: safeUrl },
      });
      return;
    }
  } catch {
    // Fallback to Notification API
  }
  try {
    const n = new Notification(title, { body, icon: '/pwa-192x192.png' });
    n.onclick = () => {
      window.focus();
      window.location.assign(safeUrl);
      n.close();
    };
  } catch {
    // Ignore in restricted frames
  }
}

export async function enableWebPushNotifications(
  categories: StoryCategory[],
  lang: LanguageCode
): Promise<{ ok: boolean; mode: 'webpush' | 'inapp' | 'denied' | 'ios-home' | 'error'; message: string }> {
  if (isIosNonStandalone()) {
    return {
      ok: false,
      mode: 'ios-home',
      message:
        "Sur iPhone/iPad, ajoute d'abord confess. à ton écran d'accueil (Partager → Sur l'écran d'accueil) puis active les notifications.",
    };
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return {
      ok: false,
      mode: 'error',
      message: 'Ton navigateur ne prend pas en charge les notifications système.',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      mode: 'denied',
      message:
        'Autorisation refusée. Tu continueras à recevoir les alertes dans la cloche confess.',
    };
  }

  const reg = await registerPushServiceWorker();
  const cfg = await fetchServerPushConfig();
  const uid = auth.currentUser?.uid;

  if (reg && 'pushManager' in reg && cfg.configured && cfg.publicKey && uid) {
    try {
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(cfg.publicKey) as BufferSource,
        });
      }
      const p256dh = arrayBufferToBase64(sub.getKey('p256dh'));
      const authKey = arrayBufferToBase64(sub.getKey('auth'));
      if (p256dh && authKey) {
        const meta = await getClientActivityMeta();
        const docId = `push_${safeId(uid)}_${safeId(meta.deviceId || 'web')}`;
        await setDoc(doc(db, PUSH_SUBSCRIPTIONS_COLLECTION, docId), {
          uid,
          endpoint: sub.endpoint.slice(0, 1024),
          keys: { p256dh, auth: authKey },
          categories: categories.slice(0, 8),
          lang: lang === 'EN' ? 'EN' : 'FR',
          userAgent: (navigator.userAgent || '').slice(0, 200),
          deviceLabel: (meta.deviceLabel || 'Appareil web').slice(0, 64),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          ok: true,
          mode: 'webpush',
          message: 'Notifications activées sur cet appareil (même navigateur fermé) !',
        };
      }
    } catch (err) {
      console.warn('Web Push subscription fallback to in-app notifications:', err);
    }
  }

  return {
    ok: true,
    mode: 'inapp',
    message:
      'Notifications activées sur cet appareil ! Tu recevras les nouvelles histoires et suites en direct.',
  };
}

// ── Admin Push Broadcast + Expired Cleanup ───────────────────────────────
export async function dispatchAdminPushCampaign(params: {
  title: string;
  body: string;
  url: string;
  targetMode: PushTargetMode;
  targetCategory: string;
  targetAuthorId?: string;
  targetStoryId?: string;
  recipientCount: number;
  devices: PushDeviceDoc[];
  alertIdToMark?: string;
}): Promise<{
  campaignId: string;
  configured: boolean;
  sent: number;
  failed: number;
  message?: string;
}> {
  const user = auth.currentUser;
  if (!user) throw new Error('Connexion admin requise.');
  const idToken = await user.getIdToken();
  const safeUrl = sanitizeClientNotificationUrl(params.url);

  const campaignId = `camp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const campaignRef = doc(db, PUSH_CAMPAIGNS_COLLECTION, campaignId);

  // Create campaign record in Firestore first so online readers see it immediately
  await setDoc(campaignRef, {
    title: params.title.trim().slice(0, 120),
    body: params.body.trim().slice(0, 320),
    url: safeUrl,
    targetMode: params.targetMode,
    targetCategory: params.targetCategory.slice(0, 40),
    ...(params.targetAuthorId ? { targetAuthorId: params.targetAuthorId.slice(0, 128) } : {}),
    ...(params.targetStoryId ? { targetStoryId: params.targetStoryId.slice(0, 128) } : {}),
    recipientCount: Math.max(0, Math.round(params.recipientCount)),
    pushSentCount: 0,
    pushFailedCount: 0,
    sentBy: (user.email || 'admin').slice(0, 160),
    createdAt: serverTimestamp(),
  });

  // Trigger real OS Web Push via server endpoint
  const resp = await fetch('/api/push-broadcast', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      title: params.title.trim().slice(0, 120),
      body: params.body.trim().slice(0, 320),
      url: safeUrl,
      tag: `confess-${params.targetMode}-${params.targetCategory || 'all'}`,
      subscriptions: params.devices.map((d) => ({
        docId: d.id,
        endpoint: d.endpoint,
        keys: d.keys,
      })),
    }),
  });

  const data = (await resp.json()) as {
    configured?: boolean;
    sent?: number;
    failed?: number;
    expiredDocIds?: string[];
    message?: string;
    error?: string;
  };

  if (!resp.ok) {
    throw new Error(data.error || 'Erreur lors de l’envoi push serveur.');
  }

  const sent = Number(data.sent || 0);
  const failed = Number(data.failed || 0);

  // Update campaign stats & optional story alert pushed marker
  await updateDoc(campaignRef, {
    pushSentCount: sent,
    pushFailedCount: failed,
  }).catch(() => {});

  if (params.alertIdToMark) {
    await updateDoc(doc(db, STORY_ALERTS_COLLECTION, params.alertIdToMark), {
      pushedAt: serverTimestamp(),
      pushedCount: sent,
    }).catch(() => {});
  }

  // Clean up expired push subscriptions automatically
  if (Array.isArray(data.expiredDocIds) && data.expiredDocIds.length > 0) {
    await Promise.allSettled(
      data.expiredDocIds.map((docId) =>
        deleteDoc(doc(db, PUSH_SUBSCRIPTIONS_COLLECTION, docId))
      )
    );
  }

  return {
    campaignId,
    configured: Boolean(data.configured),
    sent,
    failed,
    message: data.message,
  };
}
