import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { LanguageCode, StoryCategory } from '../types';
import { formatRelativeTimeFR } from './storiesService';
import {
  getClientActivityMeta,
  getDeviceLabel,
  getOrCreateDeviceId,
  resetDeviceId,
} from '../utils/clientMeta';

export { getDeviceLabel, getOrCreateDeviceId, resetDeviceId };

export const CONTACT_COLLECTION = 'contactMessages';
export const BANNED_COLLECTION = 'bannedUsers';
export const PRESENCE_COLLECTION = 'presence';
export const ANALYTICS_COLLECTION = 'analyticsDaily';
export const ADMIN_LOGS_COLLECTION = 'adminLogs';

export interface AdminCommentItem {
  id: string;
  storyId: string;
  author: string;
  authorId: string;
  avatarGradient: string;
  text: string;
  deviceLabel?: string;
  locationLabel?: string;
  countryCode?: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export type ReportStatus = 'en_attente' | 'traite' | 'rejete';

export interface AdminReportItem {
  id: string;
  storyId: string;
  userId: string;
  reason: string;
  status: ReportStatus;
  deviceLabel?: string;
  locationLabel?: string;
  countryCode?: string;
  moderatedBy?: string;
  updatedAtLabel?: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export interface AdminReactionItem {
  id: string;
  storyId: string;
  userId: string;
  type: string;
  deviceLabel?: string;
  locationLabel?: string;
  countryCode?: string;
  createdAtMs: number;
}

export interface ContactMessageItem {
  id: string;
  email: string;
  message: string;
  status: 'nouveau' | 'traite' | 'archive';
  deviceLabel?: string;
  locationLabel?: string;
  countryCode?: string;
  moderatedBy?: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export interface BannedUserItem {
  userId: string;
  reason: string;
  bannedBy: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export interface AdminUserSummary {
  uid: string;
  pseudo: string;
  avatarGradient: string;
  isAnonymous: boolean;
  onboardingCompleted: boolean;
  langue: string;
  lastActiveMs: number;
  lastActiveLabel: string;
  isBanned: boolean;
}

export interface AnalyticsDailyDoc {
  date: string;
  pageViews: number;
  storyReads: number;
  audioPlays: number;
  shares: number;
  publishes: number;
  byLang: Record<string, number>;
  byCategory: Record<string, number>;
}

export interface AdminLogItem {
  id: string;
  action: string;
  target: string;
  details: string;
  adminEmail: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export const PRESENCE_ONLINE_WINDOW_MS = 60 * 1000;
export const PRESENCE_MAX_DISPLAY_AGE_MS = 24 * 60 * 60 * 1000;

export interface PresenceUserItem {
  sessionId: string;
  uid: string;
  deviceLabel?: string;
  locationLabel?: string;
  countryCode?: string;
  isAnonymous: boolean;
  displayName: string;
  language: string;
  currentPage: string;
  lastSeenMs: number;
  lastSeenLabel: string;
  online: boolean;
  mode: 'reading' | 'listening';
}

export interface PresenceSnapshot {
  onlineCount: number;
  anonCount: number;
  registeredCount: number;
  listeningCount: number;
  onlineUsers: PresenceUserItem[];
}

export function computePresenceSnapshot(
  items: PresenceUserItem[],
  nowMs = Date.now()
): PresenceSnapshot {
  // Deduplicate strictly by device sessionId so multiple devices on the same account each appear
  const bySession = new Map<string, PresenceUserItem>();
  for (const item of items) {
    const key = item.sessionId || item.uid;
    if (!key || item.lastSeenMs <= 0) continue;
    if (nowMs - item.lastSeenMs > PRESENCE_MAX_DISPLAY_AGE_MS) continue;
    const prev = bySession.get(key);
    if (!prev || item.lastSeenMs >= prev.lastSeenMs) {
      bySession.set(key, item);
    }
  }

  const onlineUsers: PresenceUserItem[] = [];
  let anonCount = 0;
  let registeredCount = 0;
  let listeningCount = 0;

  bySession.forEach((user) => {
    const isFreshOnline = user.online && nowMs - user.lastSeenMs < PRESENCE_ONLINE_WINDOW_MS;
    if (!isFreshOnline) return;
    onlineUsers.push({
      ...user,
      lastSeenLabel: formatRelativeTimeFR(new Date(user.lastSeenMs)),
    });
    if (user.isAnonymous) anonCount += 1;
    else registeredCount += 1;
    if (user.mode === 'listening') listeningCount += 1;
  });

  onlineUsers.sort((a, b) => b.lastSeenMs - a.lastSeenMs);
  return {
    onlineCount: onlineUsers.length,
    anonCount,
    registeredCount,
    listeningCount,
    onlineUsers,
  };
}

// ── Public helpers: Contact, Ban check, Presence, Analytics ─────────────────

export async function submitContactMessage(email: string, message: string): Promise<void> {
  const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `${CONTACT_COLLECTION}/${id}`;
  const meta = await getClientActivityMeta();
  try {
    await setDoc(doc(db, CONTACT_COLLECTION, id), {
      email: email.trim().slice(0, 160),
      message: message.trim().slice(0, 3000),
      status: 'nouveau',
      deviceId: meta.deviceId,
      deviceLabel: meta.deviceLabel,
      ...(meta.locationLabel ? { locationLabel: meta.locationLabel } : {}),
      ...(meta.countryCode ? { countryCode: meta.countryCode } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function checkIsUserBanned(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, BANNED_COLLECTION, uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface PresenceWriteInput {
  displayName?: string;
  language: LanguageCode;
  currentPage: string;
  mode?: 'reading' | 'listening';
  online: boolean;
}

/** Write presence/{deviceId} for the current device (works with or without Firebase Auth). */
export async function updateUserPresence(input: PresenceWriteInput): Promise<void> {
  const user = auth.currentUser;
  const meta = await getClientActivityMeta();
  const uid = user?.uid || meta.deviceId;
  const isAnonymous = user ? Boolean(user.isAnonymous) : true;
  const fallbackName = isAnonymous ? 'Anonyme' : 'Utilisateur';
  const displayName = (input.displayName || user?.displayName || fallbackName)
    .trim()
    .slice(0, 64) || 'Anonyme';
  const currentPage = (input.currentPage || 'feed').trim().slice(0, 64) || 'feed';
  try {
    await setDoc(doc(db, PRESENCE_COLLECTION, meta.deviceId), {
      uid,
      deviceId: meta.deviceId,
      deviceLabel: meta.deviceLabel,
      ...(meta.locationLabel ? { locationLabel: meta.locationLabel } : {}),
      ...(meta.countryCode ? { countryCode: meta.countryCode } : {}),
      isAnonymous,
      displayName,
      language: input.language,
      currentPage,
      mode: input.mode === 'listening' ? 'listening' : 'reading',
      online: Boolean(input.online),
      lastSeen: serverTimestamp(),
    });
  } catch {
    // Non-blocking heartbeat: never loop or throw into UI
  }
}

export async function markUserOffline(
  language: LanguageCode = 'FR',
  currentPage = 'feed',
  displayName?: string
): Promise<void> {
  await updateUserPresence({
    displayName,
    language,
    currentPage,
    mode: 'reading',
    online: false,
  });
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export type AnalyticsEventType =
  | 'pageViews'
  | 'storyReads'
  | 'audioPlays'
  | 'shares'
  | 'publishes';

export async function trackAnalyticsEvent(
  event: AnalyticsEventType,
  lang?: LanguageCode,
  category?: StoryCategory
): Promise<void> {
  if (!auth.currentUser) return;
  const dateKey = getTodayDateKey();
  const ref = doc(db, ANALYTICS_COLLECTION, dateKey);
  try {
    const payload: Record<string, unknown> = {
      date: dateKey,
      pageViews: increment(event === 'pageViews' ? 1 : 0),
      storyReads: increment(event === 'storyReads' ? 1 : 0),
      audioPlays: increment(event === 'audioPlays' ? 1 : 0),
      shares: increment(event === 'shares' ? 1 : 0),
      publishes: increment(event === 'publishes' ? 1 : 0),
      updatedAt: serverTimestamp(),
    };
    if (lang) {
      payload.byLang = { [lang]: increment(1) };
    }
    if (category) {
      payload.byCategory = { [category]: increment(1) };
    }
    await setDoc(ref, payload, { merge: true });
  } catch {
    // Non-blocking internal analytics
  }
}

// ── Admin-only real-time subscriptions (onSnapshot, single listener per collection) ──

export function subscribeAdminUsers(
  onUpdate: (users: Omit<AdminUserSummary, 'isBanned'>[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.updatedAt as Timestamp | undefined;
          const taste = (data.userTaste || {}) as Record<string, unknown>;
          const tasteActive = Number(taste.lastActiveAt || 0);
          const docUpdated = ts?.toDate ? ts.toDate().getTime() : 0;
          const lastActiveMs = Math.max(tasteActive, docUpdated);
          return {
            uid: d.id,
            pseudo: String(data.pseudo || ''),
            avatarGradient: String(
              data.avatarGradient || 'linear-gradient(135deg, #FF2E7A 0%, #FFB1CE 100%)'
            ),
            isAnonymous: typeof data.isAnonymous === 'boolean' ? data.isAnonymous : true,
            onboardingCompleted: Boolean(taste.onboardingCompleted),
            langue: typeof taste.langue === 'string' ? taste.langue.toUpperCase() : 'FR',
            lastActiveMs,
            lastActiveLabel: lastActiveMs > 0 ? formatRelativeTimeFR(new Date(lastActiveMs)) : '—',
          };
        })
        .sort((a, b) => b.lastActiveMs - a.lastActiveMs);
      onUpdate(list);
    },
    (error) => {
      console.error('Admin users live listener error:', error);
      if (onError) onError(error);
    }
  );
}

export function subscribeAdminBannedUsers(
  onUpdate: (items: BannedUserItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, BANNED_COLLECTION),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const date = ts?.toDate ? ts.toDate() : new Date();
          return {
            userId: d.id,
            reason: String(data.reason || 'Non-respect des règles'),
            bannedBy: String(data.bannedBy || ''),
            createdAtLabel: formatRelativeTimeFR(date),
            createdAtMs: date.getTime(),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      console.error('Admin bannedUsers live listener error:', error);
      if (onError) onError(error);
    }
  );
}

/** Real-time listener on all reports across all stories (sorted client-side to avoid composite index requirements). */
export function subscribeAdminReports(
  onUpdate: (reports: AdminReportItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collectionGroup(db, 'reports'),
    (snap) => {
      const list: AdminReportItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const upd = data.updatedAt as Timestamp | undefined;
          const date = ts?.toDate ? ts.toDate() : new Date();
          const storyId = d.ref.parent.parent?.id || '';
          const rawStatus = data.status;
          const status: ReportStatus =
            rawStatus === 'traite' || rawStatus === 'rejete' ? rawStatus : 'en_attente';
          return {
            id: d.id,
            storyId,
            userId: String(data.userId || d.id),
            reason: String(data.reason || 'Contenu inapproprié'),
            status,
            deviceLabel: typeof data.deviceLabel === 'string' && data.deviceLabel.trim() ? data.deviceLabel.trim().slice(0, 64) : undefined,
            locationLabel: typeof data.locationLabel === 'string' && data.locationLabel.trim() ? data.locationLabel.trim().slice(0, 80) : undefined,
            countryCode: typeof data.countryCode === 'string' && data.countryCode.trim() ? data.countryCode.trim().slice(0, 2) : undefined,
            moderatedBy: typeof data.moderatedBy === 'string' ? data.moderatedBy : undefined,
            updatedAtLabel: upd?.toDate ? formatRelativeTimeFR(upd.toDate()) : undefined,
            createdAtLabel: formatRelativeTimeFR(date),
            createdAtMs: date.getTime(),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      console.error('Admin reports live listener error:', error);
      if (onError) onError(error);
    }
  );
}

/** Real-time listener on all comments across all stories (sorted client-side to avoid composite index requirements). */
export function subscribeAdminComments(
  onUpdate: (comments: AdminCommentItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collectionGroup(db, 'comments'),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const date = ts?.toDate ? ts.toDate() : new Date();
          const parentStoryId = d.ref.parent.parent?.id || '';
          return {
            id: d.id,
            storyId: parentStoryId,
            author: String(data.author || 'Anonyme'),
            authorId: String(data.authorId || ''),
            avatarGradient: String(
              data.avatarGradient || 'linear-gradient(135deg, #FF2E7A 0%, #FFB1CE 100%)'
            ),
            text: String(data.text || ''),
            deviceLabel: typeof data.deviceLabel === 'string' && data.deviceLabel.trim() ? data.deviceLabel.trim().slice(0, 64) : undefined,
            locationLabel: typeof data.locationLabel === 'string' && data.locationLabel.trim() ? data.locationLabel.trim().slice(0, 80) : undefined,
            countryCode: typeof data.countryCode === 'string' && data.countryCode.trim() ? data.countryCode.trim().slice(0, 2) : undefined,
            createdAtLabel: formatRelativeTimeFR(date),
            createdAtMs: date.getTime(),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      console.error('Admin comments live listener error:', error);
      if (onError) onError(error);
    }
  );
}

/** Real-time listener on all reactions/likes across all stories. */
export function subscribeAdminReactions(
  onUpdate: (reactions: AdminReactionItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collectionGroup(db, 'reactions'),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const date = ts?.toDate ? ts.toDate() : new Date();
          return {
            id: d.id,
            storyId: d.ref.parent.parent?.id || '',
            userId: String(data.userId || ''),
            type: String(data.type || ''),
            deviceLabel: typeof data.deviceLabel === 'string' && data.deviceLabel.trim() ? data.deviceLabel.trim().slice(0, 64) : undefined,
            locationLabel: typeof data.locationLabel === 'string' && data.locationLabel.trim() ? data.locationLabel.trim().slice(0, 80) : undefined,
            countryCode: typeof data.countryCode === 'string' && data.countryCode.trim() ? data.countryCode.trim().slice(0, 2) : undefined,
            createdAtMs: date.getTime(),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      console.error('Admin reactions live listener error:', error);
      if (onError) onError(error);
    }
  );
}

export function subscribeAdminContactMessages(
  onUpdate: (messages: ContactMessageItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, CONTACT_COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const date = ts?.toDate ? ts.toDate() : new Date();
        const st = data.status === 'traite' || data.status === 'archive' ? data.status : 'nouveau';
        return {
          id: d.id,
          email: String(data.email || ''),
          message: String(data.message || ''),
          status: st,
          deviceLabel: typeof data.deviceLabel === 'string' && data.deviceLabel.trim() ? data.deviceLabel.trim().slice(0, 64) : undefined,
          locationLabel: typeof data.locationLabel === 'string' && data.locationLabel.trim() ? data.locationLabel.trim().slice(0, 80) : undefined,
          countryCode: typeof data.countryCode === 'string' && data.countryCode.trim() ? data.countryCode.trim().slice(0, 2) : undefined,
          moderatedBy: typeof data.moderatedBy === 'string' ? data.moderatedBy : undefined,
          createdAtLabel: formatRelativeTimeFR(date),
          createdAtMs: date.getTime(),
        };
      });
      onUpdate(list);
    },
    (error) => {
      console.error('Admin contactMessages live listener error:', error);
      if (onError) onError(error);
    }
  );
}

export function subscribeAdminPresence(
  onUpdate: (presence: PresenceSnapshot, rawItems: PresenceUserItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, PRESENCE_COLLECTION),
    (snap) => {
      const now = Date.now();
      const rawItems: PresenceUserItem[] = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        const ts = (data.lastSeen || data.updatedAt) as Timestamp | undefined;
        const lastSeenMs = ts?.toDate ? ts.toDate().getTime() : 0;
        if (lastSeenMs <= 0 || now - lastSeenMs > PRESENCE_MAX_DISPLAY_AGE_MS) return;
        const sessionId = d.id;
        const uid = String(data.uid || data.userId || d.id);
        const deviceLabel =
          typeof data.deviceLabel === 'string' && data.deviceLabel.trim()
            ? data.deviceLabel.trim().slice(0, 64)
            : undefined;
        const locationLabel =
          typeof data.locationLabel === 'string' && data.locationLabel.trim()
            ? data.locationLabel.trim().slice(0, 80)
            : undefined;
        const countryCode =
          typeof data.countryCode === 'string' && data.countryCode.trim()
            ? data.countryCode.trim().slice(0, 2)
            : undefined;
        rawItems.push({
          sessionId,
          uid,
          deviceLabel,
          locationLabel,
          countryCode,
          isAnonymous: typeof data.isAnonymous === 'boolean' ? data.isAnonymous : true,
          displayName: String(data.displayName || 'Anonyme').slice(0, 64),
          language: String(data.language || data.lang || 'FR'),
          currentPage: String(data.currentPage || 'feed'),
          lastSeenMs,
          lastSeenLabel: formatRelativeTimeFR(new Date(lastSeenMs)),
          online: data.online === true,
          mode: data.mode === 'listening' ? 'listening' : 'reading',
        });
      });
      onUpdate(computePresenceSnapshot(rawItems, now), rawItems);
    },
    (error) => {
      console.error('Admin presence live listener error:', error);
      if (onError) onError(error);
    }
  );
}

export function subscribeAdminAnalyticsDaily(
  onUpdate: (days: AnalyticsDailyDoc[]) => void,
  onError?: (err: Error) => void,
  maxDays = 90
): () => void {
  const q = query(collection(db, ANALYTICS_COLLECTION), orderBy('date', 'desc'), limit(maxDays));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            date: String(data.date || d.id),
            pageViews: Number(data.pageViews || 0),
            storyReads: Number(data.storyReads || 0),
            audioPlays: Number(data.audioPlays || 0),
            shares: Number(data.shares || 0),
            publishes: Number(data.publishes || 0),
            byLang: (data.byLang || {}) as Record<string, number>,
            byCategory: (data.byCategory || {}) as Record<string, number>,
          };
        })
        .sort((a, b) => a.date.localeCompare(b.date));
      onUpdate(list);
    },
    (error) => {
      console.error('Admin analyticsDaily live listener error:', error);
      if (onError) onError(error);
    }
  );
}

export function subscribeAdminLogs(
  onUpdate: (logs: AdminLogItem[]) => void,
  onError?: (err: Error) => void,
  maxItems = 100
): () => void {
  const q = query(collection(db, ADMIN_LOGS_COLLECTION), orderBy('createdAt', 'desc'), limit(maxItems));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const date = ts?.toDate ? ts.toDate() : new Date();
        return {
          id: d.id,
          action: String(data.action || ''),
          target: String(data.target || ''),
          details: String(data.details || ''),
          adminEmail: String(data.adminEmail || ''),
          createdAtLabel: formatRelativeTimeFR(date),
          createdAtMs: date.getTime(),
        };
      });
      onUpdate(list);
    },
    (error) => {
      console.error('Admin logs live listener error:', error);
      if (onError) onError(error);
    }
  );
}

// ── Admin-only write operations (all record updatedAt & moderatedBy when applicable) ──

export async function logAdminAction(
  action: string,
  target: string,
  details: string
): Promise<void> {
  const email = auth.currentUser?.email;
  if (!email) return;
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, ADMIN_LOGS_COLLECTION, id), {
      action: action.slice(0, 80),
      target: target.slice(0, 160),
      details: details.slice(0, 400),
      adminEmail: email.slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Admin log write error:', error);
  }
}

export async function adminUpdateStoryCategory(
  storyId: string,
  category: StoryCategory,
  detectedCategoryLabel: string
): Promise<void> {
  const adminEmail = (auth.currentUser?.email || '').slice(0, 160);
  await updateDoc(doc(db, 'stories', storyId), {
    category,
    detectedCategory: detectedCategoryLabel.slice(0, 40),
    categorie: detectedCategoryLabel.slice(0, 40),
    updatedAt: serverTimestamp(),
    ...(adminEmail ? { moderatedBy: adminEmail } : {}),
  });
}

export async function adminUpdateReportStatus(
  storyId: string,
  reportUserId: string,
  status: ReportStatus
): Promise<void> {
  const adminEmail = (auth.currentUser?.email || '').slice(0, 160);
  await updateDoc(doc(db, 'stories', storyId, 'reports', reportUserId), {
    status,
    updatedAt: serverTimestamp(),
    ...(adminEmail ? { moderatedBy: adminEmail } : {}),
  });
}

export async function adminFetchStoryReports(storyId: string): Promise<AdminReportItem[]> {
  try {
    const q = query(collection(db, 'stories', storyId, 'reports'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const date = ts?.toDate ? ts.toDate() : new Date();
        const rawStatus = data.status;
        const status: ReportStatus =
          rawStatus === 'traite' || rawStatus === 'rejete' ? rawStatus : 'en_attente';
        return {
          id: d.id,
          storyId,
          userId: String(data.userId || d.id),
          reason: String(data.reason || 'Contenu inapproprié'),
          status,
          deviceLabel: typeof data.deviceLabel === 'string' && data.deviceLabel.trim() ? data.deviceLabel.trim().slice(0, 64) : undefined,
          locationLabel: typeof data.locationLabel === 'string' && data.locationLabel.trim() ? data.locationLabel.trim().slice(0, 80) : undefined,
          countryCode: typeof data.countryCode === 'string' && data.countryCode.trim() ? data.countryCode.trim().slice(0, 2) : undefined,
          moderatedBy: typeof data.moderatedBy === 'string' ? data.moderatedBy : undefined,
          createdAtLabel: formatRelativeTimeFR(date),
          createdAtMs: date.getTime(),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export async function adminUpdateContactStatus(
  id: string,
  status: 'nouveau' | 'traite' | 'archive'
): Promise<void> {
  const adminEmail = (auth.currentUser?.email || '').slice(0, 160);
  await updateDoc(doc(db, CONTACT_COLLECTION, id), {
    status,
    updatedAt: serverTimestamp(),
    ...(adminEmail ? { moderatedBy: adminEmail } : {}),
  });
}

export async function adminDeleteContactMessage(id: string): Promise<void> {
  await deleteDoc(doc(db, CONTACT_COLLECTION, id));
}

export async function adminBanUser(userId: string, reason: string): Promise<void> {
  const email = auth.currentUser?.email || 'admin';
  await setDoc(doc(db, BANNED_COLLECTION, userId), {
    userId,
    reason: reason.trim().slice(0, 240) || 'Non-respect des règles',
    bannedBy: email.slice(0, 160),
    createdAt: serverTimestamp(),
  });
}

export async function adminUnbanUser(userId: string): Promise<void> {
  await deleteDoc(doc(db, BANNED_COLLECTION, userId));
}
