import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { CATEGORY_MAP, LanguageCode, ReactionType, Story, StoryCategory } from '../types';
import {
  generateSecretCode,
  isValidSecretCode,
  normalizeSecretCode,
  readStoredSecretCode,
  saveRecoveredStoryIds,
  saveStoredSecretCode,
} from '../utils/secretIdentity';
import { mapFirestoreStory } from './storiesService';
import { StoryPollCounts } from './pollService';

export const SECRET_CODES_COLLECTION = 'secretCodes';
export const LIVE_EVENTS_COLLECTION = 'liveEvents';
export const ONLINE_PINGS_COLLECTION = 'onlinePings';

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export type StoryNotificationType = 'comment' | 'reaction' | 'trending' | 'poll_against';

export interface StoryNotificationDoc {
  id: string;
  type: StoryNotificationType;
  storyId: string;
  storyTitle: string;
  message: string;
  read: boolean;
  actorUid: string;
  percentAgainst?: number;
  reactionCount?: number;
  createdAtMs: number;
}

export type LiveEventType = ReactionType | 'moiAussi' | 'comment' | 'vote' | 'publish';

export interface LiveEventDoc {
  id: string;
  type: LiveEventType;
  category: StoryCategory;
  lang: LanguageCode;
  storyId: string;
  storyTitle: string;
  createdAtMs: number;
}

function toMs(raw: unknown): number {
  if (raw && typeof (raw as Timestamp).toDate === 'function') {
    return (raw as Timestamp).toDate().getTime();
  }
  return Date.now();
}

export function formatLiveEventMessage(event: LiveEventDoc, lang: LanguageCode): string {
  const catLabel = CATEGORY_MAP[event.category]?.label || event.category;
  if (lang === 'EN') {
    switch (event.type) {
      case 'comment':
        return `Someone just commented on a ${catLabel} story`;
      case 'vote':
        return `Someone just voted on a ${catLabel} dilemma`;
      case 'moiAussi':
        return `Someone just said "Me too" on a ${catLabel} story`;
      case 'publish':
        return `New anonymous confession posted in ${catLabel}`;
      default:
        return `Someone just reacted to a ${catLabel} story`;
    }
  }
  switch (event.type) {
    case 'comment':
      return `Quelqu’un vient de commenter une histoire ${catLabel}`;
    case 'vote':
      return `Quelqu’un vient de voter sur un dilemme ${catLabel}`;
    case 'moiAussi':
      return `Quelqu’un vient de dire « Moi aussi » (${catLabel})`;
    case 'publish':
      return `Nouvelle confession anonyme en ${catLabel}`;
    default:
      return `Quelqu’un vient de réagir à une histoire ${catLabel}`;
  }
}

// ── Secret Anonymous Code (confess-XXXX) ────────────────────────────────────
export async function ensureVisitorSecretCode(
  uid: string,
  storyIds: string[]
): Promise<string> {
  if (!uid || !VALID_ID_RE.test(uid)) {
    return readStoredSecretCode() || saveStoredSecretCode(generateSecretCode());
  }

  const cleanIds = Array.from(
    new Set(storyIds.filter((id) => VALID_ID_RE.test(id)))
  ).slice(0, 50);

  // 1. Check user profile doc first
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      const existingCode = String(userSnap.data().secretCode || '');
      if (isValidSecretCode(existingCode)) {
        const normalized = saveStoredSecretCode(existingCode);
        void syncSecretCodeStories(normalized, cleanIds, uid);
        return normalized;
      }
    }
  } catch {
    // Continue gracefully to local/new code generation
  }

  // 2. Reuse local code if present and unclaimed, otherwise mint a fresh one
  const candidates = [
    readStoredSecretCode(),
    generateSecretCode(4),
    generateSecretCode(4),
    generateSecretCode(5),
  ].filter((c): c is string => Boolean(c && isValidSecretCode(c)));

  for (const candidate of candidates) {
    const codeRef = doc(db, SECRET_CODES_COLLECTION, candidate);
    try {
      const snap = await getDoc(codeRef);
      if (!snap.exists()) {
        await setDoc(codeRef, {
          ownerUid: uid,
          storyIds: cleanIds,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(
          doc(db, 'users', uid),
          {
            secretCode: candidate,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        return saveStoredSecretCode(candidate);
      }
      if (snap.data().ownerUid === uid) {
        await setDoc(
          doc(db, 'users', uid),
          {
            secretCode: candidate,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        void syncSecretCodeStories(candidate, cleanIds, uid);
        return saveStoredSecretCode(candidate);
      }
    } catch {
      // Try next candidate
    }
  }

  return readStoredSecretCode() || saveStoredSecretCode(generateSecretCode(5));
}

export async function syncSecretCodeStories(
  code: string,
  storyIds: string[],
  uidOverride?: string
): Promise<void> {
  const uid = uidOverride || auth.currentUser?.uid;
  const normalized = normalizeSecretCode(code);
  if (!uid || !isValidSecretCode(normalized)) return;

  const cleanIds = Array.from(
    new Set(storyIds.filter((id) => VALID_ID_RE.test(id)))
  ).slice(0, 50);

  const codeRef = doc(db, SECRET_CODES_COLLECTION, normalized);
  try {
    const snap = await getDoc(codeRef);
    if (!snap.exists()) {
      await setDoc(codeRef, {
        ownerUid: uid,
        storyIds: cleanIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    if (snap.data().ownerUid !== uid) {
      // Recovered from another session/device; keep local without overwriting original owner
      return;
    }
    const existingIds = Array.isArray(snap.data().storyIds)
      ? (snap.data().storyIds as string[]).filter((id) => VALID_ID_RE.test(id))
      : [];
    const merged = Array.from(new Set([...cleanIds, ...existingIds])).slice(0, 50);
    if (
      merged.length === existingIds.length &&
      merged.every((id, i) => id === existingIds[i])
    ) {
      return;
    }
    await updateDoc(codeRef, {
      storyIds: merged,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking sync
  }
}

export async function recoverStoriesBySecretCode(
  rawCode: string
): Promise<{
  ok: boolean;
  code: string;
  storyIds: string[];
  stories: Story[];
  error?: string;
}> {
  const code = normalizeSecretCode(rawCode);
  if (!isValidSecretCode(code)) {
    return {
      ok: false,
      code,
      storyIds: [],
      stories: [],
      error: 'Format invalide. Exemple : confess-4821',
    };
  }

  try {
    const snap = await getDoc(doc(db, SECRET_CODES_COLLECTION, code));
    if (!snap.exists()) {
      return {
        ok: false,
        code,
        storyIds: [],
        stories: [],
        error: 'Aucun espace trouvé pour ce code.',
      };
    }

    const rawIds: unknown[] = Array.isArray(snap.data().storyIds) ? snap.data().storyIds : [];
    const storyIds: string[] = Array.from(
      new Set(
        rawIds.filter(
          (id): id is string => typeof id === 'string' && VALID_ID_RE.test(id)
        )
      )
    ).slice(0, 50);

    saveStoredSecretCode(code);
    saveRecoveredStoryIds(storyIds);

    const fetched: Story[] = [];
    for (let i = 0; i < Math.min(storyIds.length, 30); i += 10) {
      const chunk = storyIds.slice(i, i + 10);
      if (chunk.length === 0) continue;
      const q = query(collection(db, 'stories'), where(documentId(), 'in', chunk));
      const docsSnap = await getDocs(q);
      for (const d of docsSnap.docs) {
        fetched.push(mapFirestoreStory(d.id, d.data()));
      }
    }
    fetched.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

    return { ok: true, code, storyIds, stories: fetched };
  } catch (error) {
    return {
      ok: false,
      code,
      storyIds: [],
      stories: [],
      error:
        error instanceof Error
          ? 'Impossible de vérifier ce code pour le moment.'
          : 'Erreur réseau.',
    };
  }
}

// ── Real-Time "Mes histoires" & Poll Votes Subscriptions ────────────────────
export function subscribeMyPublishedStories(
  uid: string,
  recoveredIds: string[],
  onUpdate: (stories: Story[]) => void
): () => void {
  const byOwnMap = new Map<string, Story>();
  const byRecoveredMap = new Map<string, Story>();
  const unsubs: Array<() => void> = [];

  const emitMerged = () => {
    const merged = new Map<string, Story>();
    byRecoveredMap.forEach((s, id) => merged.set(id, s));
    byOwnMap.forEach((s, id) => merged.set(id, s));
    const list = Array.from(merged.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    );
    onUpdate(list);
  };

  if (uid && VALID_ID_RE.test(uid)) {
    const ownQuery = query(
      collection(db, 'stories'),
      where('authorId', '==', uid),
      limit(30)
    );
    unsubs.push(
      onSnapshot(
        ownQuery,
        (snap) => {
          byOwnMap.clear();
          snap.docs.forEach((d) => {
            byOwnMap.set(d.id, mapFirestoreStory(d.id, d.data()));
          });
          emitMerged();
        },
        (error) => {
          console.warn('My stories listener warning:', error);
        }
      )
    );
  }

  const cleanRecovered = Array.from(
    new Set(recoveredIds.filter((id) => VALID_ID_RE.test(id)))
  ).slice(0, 10);

  if (cleanRecovered.length > 0) {
    const recQuery = query(
      collection(db, 'stories'),
      where(documentId(), 'in', cleanRecovered)
    );
    unsubs.push(
      onSnapshot(
        recQuery,
        (snap) => {
          byRecoveredMap.clear();
          snap.docs.forEach((d) => {
            byRecoveredMap.set(d.id, mapFirestoreStory(d.id, d.data()));
          });
          emitMerged();
        },
        () => {
          // Ignore recovered query warning if offline
        }
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export function subscribeStoryPollsMap(
  storyIds: string[],
  onUpdate: (countsMap: Record<string, StoryPollCounts>) => void
): () => void {
  const cleanIds = Array.from(
    new Set(storyIds.filter((id) => VALID_ID_RE.test(id)))
  ).slice(0, 10);

  if (cleanIds.length === 0) {
    onUpdate({});
    return () => {};
  }

  const q = query(
    collection(db, 'storyPolls'),
    where(documentId(), 'in', cleanIds)
  );
  return onSnapshot(
    q,
    (snap) => {
      const next: Record<string, StoryPollCounts> = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        next[d.id] = {
          countA: typeof data.countA === 'number' ? Math.max(0, Math.floor(data.countA)) : 0,
          countB: typeof data.countB === 'number' ? Math.max(0, Math.floor(data.countB)) : 0,
        };
      });
      onUpdate(next);
    },
    () => {
      // Non-blocking
    }
  );
}

// ── Internal Real-Time Notifications for Story Authors ──────────────────────
export function subscribeStoryNotifications(
  uid: string,
  onUpdate: (items: StoryNotificationDoc[]) => void
): () => void {
  if (!uid || !VALID_ID_RE.test(uid)) return () => {};
  const path = `users/${uid}/notifications`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(30));

  return onSnapshot(
    q,
    (snap) => {
      const list: StoryNotificationDoc[] = snap.docs.map((d) => {
        const data = d.data();
        const rawType = String(data.type || 'reaction');
        const type: StoryNotificationType =
          rawType === 'comment' || rawType === 'trending' || rawType === 'poll_against'
            ? rawType
            : 'reaction';
        return {
          id: d.id,
          type,
          storyId: String(data.storyId || ''),
          storyTitle: String(data.storyTitle || 'Ta confession'),
          message: String(data.message || ''),
          read: Boolean(data.read),
          actorUid: String(data.actorUid || ''),
          percentAgainst:
            typeof data.percentAgainst === 'number' ? data.percentAgainst : undefined,
          reactionCount:
            typeof data.reactionCount === 'number' ? data.reactionCount : undefined,
          createdAtMs: toMs(data.createdAt),
        };
      });
      onUpdate(list);
    },
    (error) => {
      console.warn('Notifications listener warning:', path, error);
    }
  );
}

export async function markStoryNotificationsRead(
  uid: string,
  notifIds: string[]
): Promise<void> {
  if (!uid || !VALID_ID_RE.test(uid) || notifIds.length === 0) return;
  const cleanIds = notifIds.filter((id) => VALID_ID_RE.test(id)).slice(0, 30);
  if (cleanIds.length === 0) return;

  const batch = writeBatch(db);
  for (const id of cleanIds) {
    batch.update(doc(db, 'users', uid, 'notifications', id), { read: true });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications`);
  }
}

export async function emitStoryNotification(params: {
  recipientAuthorId: string;
  storyId: string;
  storyTitle: string;
  type: StoryNotificationType;
  message: string;
  notifId: string;
  percentAgainst?: number;
  reactionCount?: number;
  allowSelf?: boolean;
}): Promise<void> {
  const actorUid = auth.currentUser?.uid;
  if (
    !actorUid ||
    !VALID_ID_RE.test(params.recipientAuthorId) ||
    !VALID_ID_RE.test(params.storyId) ||
    !VALID_ID_RE.test(params.notifId)
  ) {
    return;
  }
  if (!params.allowSelf && actorUid === params.recipientAuthorId) {
    return;
  }

  const ref = doc(db, 'users', params.recipientAuthorId, 'notifications', params.notifId);
  const payload: Record<string, unknown> = {
    type: params.type,
    storyId: params.storyId.slice(0, 128),
    storyTitle: params.storyTitle.trim().slice(0, 120) || 'Confession anonyme',
    message: params.message.trim().slice(0, 220),
    read: false,
    actorUid,
    createdAt: serverTimestamp(),
  };
  if (typeof params.percentAgainst === 'number' && Number.isFinite(params.percentAgainst)) {
    payload.percentAgainst = Math.max(0, Math.min(100, Math.round(params.percentAgainst)));
  }
  if (typeof params.reactionCount === 'number' && Number.isFinite(params.reactionCount)) {
    payload.reactionCount = Math.max(0, Math.min(1000000, Math.round(params.reactionCount)));
  }

  try {
    await setDoc(ref, payload);
  } catch {
    // Non-blocking (e.g. duplicate deterministic notifId or offline)
  }
}

// ── Public Non-PII Live Pulse Events ────────────────────────────────────────
export async function emitLiveEvent(params: {
  type: LiveEventType;
  category: StoryCategory;
  lang: LanguageCode;
  storyId: string;
  storyTitle: string;
}): Promise<void> {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !VALID_ID_RE.test(params.storyId)) return;

  const eventId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, LIVE_EVENTS_COLLECTION, eventId), {
      type: params.type,
      category: params.category,
      lang: params.lang === 'EN' ? 'EN' : 'FR',
      storyId: params.storyId.slice(0, 128),
      storyTitle: params.storyTitle.trim().slice(0, 120) || 'Confession',
      actorUid,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking
  }
}

export function subscribeLiveEvents(
  onUpdate: (events: LiveEventDoc[]) => void,
  maxItems = 8
): () => void {
  const q = query(
    collection(db, LIVE_EVENTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: LiveEventDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          type: (data.type as LiveEventType) || 'love',
          category: (data.category as StoryCategory) || 'secrets',
          lang: data.lang === 'EN' ? 'EN' : 'FR',
          storyId: String(data.storyId || ''),
          storyTitle: String(data.storyTitle || ''),
          createdAtMs: toMs(data.createdAt),
        };
      });
      onUpdate(list);
    },
    () => {
      // Non-blocking
    }
  );
}

// ── Zero-PII Real-Time Online Visitor Count ─────────────────────────────────
export async function pingOnlinePresence(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !VALID_ID_RE.test(uid)) return;
  try {
    await setDoc(doc(db, ONLINE_PINGS_COLLECTION, uid), {
      lastSeenAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking
  }
}

export function subscribeLiveOnlineCount(onUpdate: (count: number) => void): () => void {
  // Window of 3 minutes (pings every 60s when visible)
  const cutoff = Timestamp.fromMillis(Date.now() - 3 * 60 * 1000);
  const q = query(
    collection(db, ONLINE_PINGS_COLLECTION),
    where('lastSeenAt', '>=', cutoff),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      let active = 0;
      snap.docs.forEach((d) => {
        const ts = d.data().lastSeenAt as Timestamp | undefined;
        if (ts?.toMillis && now - ts.toMillis() <= 3 * 60 * 1000) {
          active += 1;
        }
      });
      onUpdate(Math.max(1, active));
    },
    () => {
      // Non-blocking
    }
  );
}
