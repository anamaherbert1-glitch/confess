import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, firebaseConfig, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  LanguageCode,
  ReactionType,
  Story,
  StoryCategory,
  StoryComment,
} from '../types';
import { getClientActivityMeta } from '../utils/clientMeta';

export const STORIES_COLLECTION = 'stories';
export const USERS_COLLECTION = 'users';

export interface FirestoreStoryDoc {
  title: string;
  text: string;
  lang: LanguageCode;
  category: StoryCategory;
  author: string;
  authorId: string;
  isAnonymous: boolean;
  avatarGradient: string;
  audioUrl: string;
  audioDurationSec: number;
  views: number;
  moiAussi: number;
  reactions: {
    love: number;
    laugh: number;
    sad: number;
    hug: number;
  };
  commentsCount: number;
  reportsCount: number;
  isHidden: boolean;
  detectedCategory?: string;
  categorie?: string;
  langue?: 'fr' | 'en';
  subCategory?: string;
  sousCategorie?: string;
  emotion?: string;
  intensite?: number;
  confiance?: number;
  tags?: string[];
  transcription?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  moderatedBy?: string;
  deviceId?: string;
  deviceLabel?: string;
  locationLabel?: string;
  countryCode?: string;
  parentStoryId?: string;
  isSequel?: boolean;
}

export function formatRelativeTimeFR(date: Date): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "à l'instant";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}

export function mapFirestoreStory(id: string, data: DocumentData): Story {
  const createdTs = data.createdAt as Timestamp | undefined;
  const createdDate = createdTs?.toDate ? createdTs.toDate() : new Date();
  const minutesAgo = Math.max(0, Math.floor((Date.now() - createdDate.getTime()) / 60000));
  const textStr = String(data.text || '');
  const wordCount = textStr.split(/\s+/).filter(Boolean).length;
  const rawLang = String(data.lang || data.langue || 'FR').toUpperCase();
  const normalizedLang: LanguageCode = rawLang === 'EN' ? 'EN' : 'FR';
  return {
    id,
    title: String(data.title || 'Confession anonyme'),
    text: textStr,
    lang: normalizedLang,
    category: (data.category as StoryCategory) || 'secrets',
    author: String(data.author || 'Anonyme'),
    authorId: String(data.authorId || ''),
    isAnonymous: Boolean(data.isAnonymous),
    avatarGradient: String(
      data.avatarGradient || 'linear-gradient(135deg, #FF2E7A 0%, #FFB1CE 100%)'
    ),
    createdAtMinutesAgo: minutesAgo,
    createdAtMs: createdDate.getTime(),
    createdAtLabel: formatRelativeTimeFR(createdDate),
    readTimeMinutes: Math.max(1, Math.ceil(wordCount / 160)),
    views: Number(data.views || 0),
    isAudio: false,
    audioDurationSec: 0,
    audioUrl: '',
    waveform: undefined,
    reactions: {
      love: Number(data.reactions?.love || 0),
      laugh: Number(data.reactions?.laugh || 0),
      sad: Number(data.reactions?.sad || 0),
      hug: Number(data.reactions?.hug || 0),
    },
    meTooCount: Number(data.moiAussi || 0),
    commentsCount: Number(data.commentsCount || 0),
    reportsCount: Number(data.reportsCount || 0),
    isHidden: Boolean(data.isHidden),
    detectedCategory: typeof data.detectedCategory === 'string' ? data.detectedCategory : undefined,
    categorie: typeof data.categorie === 'string' ? data.categorie : typeof data.detectedCategory === 'string' ? data.detectedCategory : undefined,
    langue: normalizedLang === 'EN' ? 'en' : 'fr',
    subCategory: typeof data.subCategory === 'string' ? data.subCategory : undefined,
    sousCategorie: typeof data.sousCategorie === 'string' ? data.sousCategorie : typeof data.subCategory === 'string' ? data.subCategory : undefined,
    emotion: typeof data.emotion === 'string' ? data.emotion : undefined,
    intensite: typeof data.intensite === 'number' ? data.intensite : undefined,
    confiance: typeof data.confiance === 'number' ? data.confiance : undefined,
    tags: Array.isArray(data.tags) ? data.tags.filter((t): t is string => typeof t === 'string').slice(0, 3) : [],
    transcription: typeof data.transcription === 'string' ? data.transcription : undefined,
    updatedAtMs:
      data.updatedAt && typeof (data.updatedAt as Timestamp).toDate === 'function'
        ? (data.updatedAt as Timestamp).toDate().getTime()
        : undefined,
    moderatedBy: typeof data.moderatedBy === 'string' ? data.moderatedBy : undefined,
    deviceId: typeof data.deviceId === 'string' ? data.deviceId : undefined,
    deviceLabel: typeof data.deviceLabel === 'string' ? data.deviceLabel : undefined,
    locationLabel: typeof data.locationLabel === 'string' ? data.locationLabel : undefined,
    countryCode: typeof data.countryCode === 'string' ? data.countryCode : undefined,
    parentStoryId: typeof data.parentStoryId === 'string' && data.parentStoryId ? data.parentStoryId : undefined,
    isSequel: Boolean(data.isSequel),
    comments: [],
    isFromFirestore: true,
  };
}

const AUDIO_EXT_TO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  flac: 'audio/flac',
  webm: 'audio/webm',
};

function resolveAudioFormat(blob: Blob): { mime: string; ext: string } | null {
  const fileName = blob instanceof File ? blob.name.trim().toLowerCase() : '';
  const nameExtMatch = fileName.match(/\.([a-z0-9]{2,5})$/);
  const nameExt = nameExtMatch ? nameExtMatch[1] : '';
  const rawMime = (blob.type || '').trim().toLowerCase();

  if (rawMime.startsWith('audio/')) {
    let ext = 'webm';
    if (rawMime.includes('mpeg') || rawMime.includes('mp3')) ext = 'mp3';
    else if (rawMime.includes('mp4') || rawMime.includes('x-m4a') || rawMime.includes('m4a')) ext = 'm4a';
    else if (rawMime.includes('ogg') || rawMime.includes('opus')) ext = 'ogg';
    else if (rawMime.includes('wav')) ext = 'wav';
    else if (rawMime.includes('aac')) ext = 'aac';
    else if (rawMime.includes('flac')) ext = 'flac';
    else if (nameExt && AUDIO_EXT_TO_MIME[nameExt]) ext = nameExt === 'mp4' ? 'm4a' : nameExt;
    const mime = rawMime === 'audio/mp3' ? 'audio/mpeg' : rawMime;
    return { mime, ext };
  }

  if (nameExt && AUDIO_EXT_TO_MIME[nameExt]) {
    return {
      mime: AUDIO_EXT_TO_MIME[nameExt],
      ext: nameExt === 'mp4' ? 'm4a' : nameExt,
    };
  }

  // Recorded MediaRecorder blobs can occasionally have an empty type
  if (!rawMime && !fileName) {
    return { mime: 'audio/webm', ext: 'webm' };
  }

  return null;
}

function translateStorageUploadError(err: unknown): Error {
  const obj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : null;
  const code = typeof obj?.code === 'string' ? obj.code : '';
  const serverResponse =
    typeof obj?.serverResponse === 'string' ? obj.serverResponse : '';
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const combined = `${code} ${serverResponse} ${rawMsg}`.toLowerCase();

  const bucket = (firebaseConfig.storageBucket || '').trim() || 'bucket non configuré';
  const project = (firebaseConfig.projectId || '').trim() || 'ton projet Firebase';

  if (
    code === 'storage/bucket-not-found' ||
    (code === 'storage/unknown' &&
      (combined.includes('404') || combined.includes('not found') || !serverResponse))
  ) {
    return new Error(
      `Firebase Storage n’est pas encore activé pour le projet « ${project} » (bucket introuvable : ${bucket}). Active Build → Storage dans la console Firebase puis applique storage.rules, ou colle directement une URL HTTPS audio ci-dessous.`
    );
  }
  if (code === 'storage/unauthorized') {
    return new Error(
      'Envoi refusé par les règles Firebase Storage (storage/unauthorized). Vérifie que tu es bien connecté et que storage.rules est bien publié dans Firebase.'
    );
  }
  if (code === 'storage/unauthenticated') {
    return new Error(
      'Session expirée : reconnecte-toi avant d’importer un fichier audio.'
    );
  }
  if (code === 'storage/retry-limit-exceeded' || code === 'storage/canceled') {
    return new Error('Envoi audio interrompu (délai réseau dépassé). Réessaie.');
  }
  return new Error(
    rawMsg || 'Impossible d’importer le fichier audio sur Firebase Storage.'
  );
}

export async function uploadStoryAudio(
  storyId: string,
  blob: Blob,
  maxSizeMB = 10
): Promise<string> {
  const maxBytes = Math.max(1, Math.min(25, maxSizeMB)) * 1024 * 1024;
  if (blob.size > maxBytes) {
    throw new Error(`Le vocal dépasse la taille maximale autorisée (${maxSizeMB} Mo).`);
  }
  const format = resolveAudioFormat(blob);
  if (!format) {
    throw new Error(
      'Format audio non reconnu. Utilise un fichier MP3, M4A, WAV, OGG, AAC ou WebM.'
    );
  }
  const storageRef = ref(storage, `audios/${storyId}.${format.ext}`);
  try {
    await uploadBytes(storageRef, blob, { contentType: format.mime });
    return await getDownloadURL(storageRef);
  } catch (err) {
    throw translateStorageUploadError(err);
  }
}

const HERO_DIRECT_MAX_BYTES = 3 * 1024 * 1024;

function readBlobAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Impossible de lire le fichier audio.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadHeroAudioDirect(file: File): Promise<{
  url: string;
  fileName: string;
  mode: 'github' | 'local';
  deletedFiles: string[];
  failedDeletes: string[];
}> {
  if (!auth.currentUser) {
    throw new Error('Connexion admin requise.');
  }
  if (file.size === 0) {
    throw new Error('Le fichier audio est vide.');
  }
  if (file.size > HERO_DIRECT_MAX_BYTES) {
    throw new Error(
      'Audio trop lourd (max 3 Mo pour le remplacement gratuit dans public/audio/). Compresse-le légèrement en MP3 puis réessaie.'
    );
  }
  const format = resolveAudioFormat(file);
  if (!format) {
    throw new Error(
      'Format audio non reconnu. Utilise un fichier MP3, M4A, WAV, OGG, AAC, FLAC ou WebM.'
    );
  }
  const idToken = await auth.currentUser.getIdToken();
  const audioBase64 = await readBlobAsBase64(file);
  const resp = await fetch('/api/hero-audio', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      audioBase64,
      mimeType: format.mime,
      fileName: file.name,
    }),
  });
  let payload: Record<string, unknown> = {};
  try {
    payload = (await resp.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }
  if (!resp.ok || typeof payload.url !== 'string') {
    throw new Error(
      typeof payload.error === 'string'
        ? payload.error
        : `Impossible d’enregistrer l’audio (HTTP ${resp.status}).`
    );
  }
  return {
    url: payload.url,
    fileName: typeof payload.fileName === 'string' ? payload.fileName : '',
    mode: payload.mode === 'github' ? 'github' : 'local',
    deletedFiles: Array.isArray(payload.deletedFiles)
      ? payload.deletedFiles.filter((x): x is string => typeof x === 'string')
      : [],
    failedDeletes: Array.isArray(payload.failedDeletes)
      ? payload.failedDeletes.filter((x): x is string => typeof x === 'string')
      : [],
  };
}

export async function deleteHeroAudioDirect(): Promise<{
  mode: 'github' | 'local';
  deletedFiles: string[];
  failedDeletes: string[];
}> {
  if (!auth.currentUser) {
    throw new Error('Connexion admin requise.');
  }
  const idToken = await auth.currentUser.getIdToken();
  const resp = await fetch('/api/hero-audio', {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  let payload: Record<string, unknown> = {};
  try {
    payload = (await resp.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }
  if (!resp.ok) {
    throw new Error(
      typeof payload.error === 'string'
        ? payload.error
        : `Impossible de supprimer l’ancien audio (HTTP ${resp.status}).`
    );
  }
  return {
    mode: payload.mode === 'github' ? 'github' : 'local',
    deletedFiles: Array.isArray(payload.deletedFiles)
      ? payload.deletedFiles.filter((x): x is string => typeof x === 'string')
      : [],
    failedDeletes: Array.isArray(payload.failedDeletes)
      ? payload.failedDeletes.filter((x): x is string => typeof x === 'string')
      : [],
  };
}

/**
 * Notifies the server to regenerate the cached sitemap.xml after a story is
 * published, hidden, restored, or deleted. Never throws or blocks user actions.
 */
async function notifySitemapChanged(): Promise<void> {
  try {
    const user = auth.currentUser;
    if (!user) return;
    const idToken = await user.getIdToken();
    await fetch('/api/sitemap-refresh', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
  } catch {
    // Non-blocking best-effort cache refresh
  }
}

export async function fetchStoriesPage(opts: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  lang?: LanguageCode | 'ALL';
  category?: StoryCategory | 'tout';
}): Promise<{
  stories: Story[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> {
  const pageSize = opts.pageSize ?? 10;
  try {
    const constraints = [
      where('isHidden', '==', false),
      orderBy('createdAt', 'desc'),
      limit(pageSize),
    ];
    if (opts.cursor) {
      constraints.push(startAfter(opts.cursor) as never);
    }

    const q = query(collection(db, STORIES_COLLECTION), ...constraints);
    const snap = await getDocs(q);
    let mapped = snap.docs.map((d) => mapFirestoreStory(d.id, d.data()));

    if (opts.lang && opts.lang !== 'ALL') {
      mapped = mapped.filter((s) => s.lang === opts.lang);
    }
    if (opts.category && opts.category !== 'tout') {
      mapped = mapped.filter((s) => s.category === opts.category);
    }

    return {
      stories: mapped,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STORIES_COLLECTION);
  }
}

export function subscribeLatestStories(
  onUpdate: (
    stories: Story[],
    meta?: { lastDoc: QueryDocumentSnapshot<DocumentData> | null; hasMore: boolean }
  ) => void,
  onError?: (err: Error) => void,
  maxItems = 20
): () => void {
  const q = query(
    collection(db, STORIES_COLLECTION),
    where('isHidden', '==', false),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    (snap) => {
      const mapped = snap.docs.map((d) => mapFirestoreStory(d.id, d.data()));
      const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      onUpdate(mapped, { lastDoc, hasMore: snap.docs.length === maxItems });
    },
    (error) => {
      console.error('Firestore live feed listener error:', error);
      if (onError) onError(error);
    }
  );
}

export async function fetchStoryById(storyId: string): Promise<Story | null> {
  const path = `${STORIES_COLLECTION}/${storyId}`;
  try {
    const snap = await getDoc(doc(db, STORIES_COLLECTION, storyId));
    if (!snap.exists()) return null;
    return mapFirestoreStory(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createStoryInFirestore(params: {
  id: string;
  title: string;
  text: string;
  lang: LanguageCode;
  category: StoryCategory;
  author: string;
  isAnonymous: boolean;
  avatarGradient: string;
  audioUrl: string;
  audioDurationSec: number;
  detectedCategory?: string;
  categorie?: string;
  langue?: 'fr' | 'en';
  subCategory?: string;
  sousCategorie?: string;
  emotion?: string;
  intensite?: number;
  confiance?: number;
  tags?: string[];
  transcription?: string;
  parentStoryId?: string;
  isSequel?: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentification requise pour publier.');
  const path = `${STORIES_COLLECTION}/${params.id}`;

  const cleanTags = (params.tags || [])
    .map((t) => String(t).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 3);

  const safeDetected = (params.categorie || params.detectedCategory || 'Autre').slice(0, 40);
  const safeSub = (params.sousCategorie || params.subCategory || safeDetected).slice(0, 40);
  const safeLangue: 'fr' | 'en' = params.langue === 'en' || params.lang === 'EN' ? 'en' : 'fr';
  const safeIntensite =
    typeof params.intensite === 'number' && Number.isFinite(params.intensite)
      ? Math.max(1, Math.min(10, Math.round(params.intensite)))
      : 5;
  const safeConfiance =
    typeof params.confiance === 'number' && Number.isFinite(params.confiance)
      ? Math.max(0, Math.min(100, Math.round(params.confiance)))
      : 0;

  const meta = await getClientActivityMeta();

  const payload: Omit<FirestoreStoryDoc, 'createdAt'> & {
    createdAt: ReturnType<typeof serverTimestamp>;
  } = {
    title: params.title.slice(0, 120),
    text: params.text.slice(0, 10000),
    lang: params.lang,
    category: params.category,
    author: params.author.slice(0, 40),
    authorId: uid,
    isAnonymous: params.isAnonymous,
    avatarGradient: params.avatarGradient.slice(0, 160),
    audioUrl: params.audioUrl.slice(0, 1200),
    audioDurationSec: Math.max(0, Math.min(600, Math.round(params.audioDurationSec))),
    views: 0,
    moiAussi: 0,
    reactions: { love: 0, laugh: 0, sad: 0, hug: 0 },
    commentsCount: 0,
    reportsCount: 0,
    isHidden: false,
    detectedCategory: safeDetected,
    categorie: safeDetected,
    langue: safeLangue,
    subCategory: safeSub,
    sousCategorie: safeSub,
    emotion: (params.emotion || 'neutre').slice(0, 40),
    intensite: safeIntensite,
    confiance: safeConfiance,
    tags: cleanTags,
    ...(params.transcription ? { transcription: params.transcription.slice(0, 9999) } : {}),
    deviceId: meta.deviceId,
    deviceLabel: meta.deviceLabel,
    ...(meta.locationLabel ? { locationLabel: meta.locationLabel } : {}),
    ...(meta.countryCode ? { countryCode: meta.countryCode } : {}),
    ...(params.parentStoryId ? { parentStoryId: params.parentStoryId.slice(0, 128) } : {}),
    ...(params.isSequel ? { isSequel: true } : {}),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, STORIES_COLLECTION, params.id), payload);
    void notifySitemapChanged();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function incrementStoryView(storyId: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `${STORIES_COLLECTION}/${storyId}`;
  try {
    await updateDoc(doc(db, STORIES_COLLECTION, storyId), {
      views: increment(1),
    });
  } catch (error) {
    console.warn('View increment skipped:', path, error);
  }
}

export async function toggleReactionInFirestore(
  storyId: string,
  type: ReactionType | 'moiAussi',
  currentlyActive: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const storyRef = doc(db, STORIES_COLLECTION, storyId);
  const reactionDocId = `${uid}_${type}`;
  const reactionRef = doc(db, STORIES_COLLECTION, storyId, 'reactions', reactionDocId);
  const batch = writeBatch(db);

  if (currentlyActive) {
    batch.delete(reactionRef);
    if (type === 'moiAussi') {
      batch.update(storyRef, { moiAussi: increment(-1) });
    } else {
      batch.update(storyRef, { [`reactions.${type}`]: increment(-1) });
    }
  } else {
    const meta = await getClientActivityMeta();
    batch.set(reactionRef, {
      userId: uid,
      type,
      deviceId: meta.deviceId,
      deviceLabel: meta.deviceLabel,
      ...(meta.locationLabel ? { locationLabel: meta.locationLabel } : {}),
      ...(meta.countryCode ? { countryCode: meta.countryCode } : {}),
      createdAt: serverTimestamp(),
    });
    if (type === 'moiAussi') {
      batch.update(storyRef, { moiAussi: increment(1) });
    } else {
      batch.update(storyRef, { [`reactions.${type}`]: increment(1) });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STORIES_COLLECTION}/${storyId}`);
  }
}

export async function fetchUserReactionTypesForStory(storyId: string): Promise<Set<string>> {
  const uid = auth.currentUser?.uid;
  if (!uid) return new Set();
  const colPath = `${STORIES_COLLECTION}/${storyId}/reactions`;
  try {
    const q = query(collection(db, colPath), where('userId', '==', uid), limit(10));
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => String(d.data().type)));
  } catch {
    return new Set();
  }
}

export async function fetchStoryComments(storyId: string): Promise<StoryComment[]> {
  const colPath = `${STORIES_COLLECTION}/${storyId}/comments`;
  try {
    const q = query(collection(db, colPath), orderBy('createdAt', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: d.id,
        author: String(data.author || 'Anonyme'),
        authorId: String(data.authorId || ''),
        avatarGradient: String(
          data.avatarGradient || 'linear-gradient(135deg, #FF2E7A 0%, #FFB1CE 100%)'
        ),
        text: String(data.text || ''),
        createdAtLabel: formatRelativeTimeFR(ts?.toDate ? ts.toDate() : new Date()),
        likes: Number(data.likes || 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export function subscribeStoryComments(
  storyId: string,
  onUpdate: (comments: StoryComment[]) => void,
  onError?: (err: Error) => void
): () => void {
  const colPath = `${STORIES_COLLECTION}/${storyId}/comments`;
  const q = query(collection(db, colPath), orderBy('createdAt', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          author: String(data.author || 'Anonyme'),
          authorId: String(data.authorId || ''),
          avatarGradient: String(
            data.avatarGradient || 'linear-gradient(135deg, #FF2E7A 0%, #FFB1CE 100%)'
          ),
          text: String(data.text || ''),
          createdAtLabel: formatRelativeTimeFR(ts?.toDate ? ts.toDate() : new Date()),
          likes: Number(data.likes || 0),
        };
      });
      onUpdate(list);
    },
    (error) => {
      console.error('Comments live listener error:', error);
      if (onError) onError(error);
    }
  );
}

export async function deleteCommentInFirestore(storyId: string, commentId: string): Promise<void> {
  const path = `${STORIES_COLLECTION}/${storyId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, STORIES_COLLECTION, storyId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addCommentInFirestore(
  storyId: string,
  author: string,
  avatarGradient: string,
  text: string
): Promise<StoryComment> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Connexion requise.');
  const commentId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const storyRef = doc(db, STORIES_COLLECTION, storyId);
  const commentRef = doc(db, STORIES_COLLECTION, storyId, 'comments', commentId);
  const meta = await getClientActivityMeta();
  const batch = writeBatch(db);

  batch.set(commentRef, {
    author: author.slice(0, 40),
    authorId: uid,
    avatarGradient: avatarGradient.slice(0, 160),
    text: text.slice(0, 1000),
    likes: 0,
    deviceId: meta.deviceId,
    deviceLabel: meta.deviceLabel,
    ...(meta.locationLabel ? { locationLabel: meta.locationLabel } : {}),
    ...(meta.countryCode ? { countryCode: meta.countryCode } : {}),
    createdAt: serverTimestamp(),
  });
  batch.update(storyRef, { commentsCount: increment(1) });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${STORIES_COLLECTION}/${storyId}/comments`);
  }

  return {
    id: commentId,
    author,
    authorId: uid,
    avatarGradient,
    text,
    createdAtLabel: "à l'instant",
    likes: 0,
  };
}

export async function reportStoryInFirestore(
  storyId: string,
  currentReportsCount: number,
  reason = 'Contenu inapproprié',
  autoHideThreshold = 5
): Promise<{ autoHidden: boolean }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Connexion requise.');
  const storyRef = doc(db, STORIES_COLLECTION, storyId);
  const reportRef = doc(db, STORIES_COLLECTION, storyId, 'reports', uid);
  const willHide = currentReportsCount + 1 >= Math.max(1, autoHideThreshold);

  const meta = await getClientActivityMeta();
  const batch = writeBatch(db);
  batch.set(reportRef, {
    userId: uid,
    reason: reason.slice(0, 240),
    deviceId: meta.deviceId,
    deviceLabel: meta.deviceLabel,
    ...(meta.locationLabel ? { locationLabel: meta.locationLabel } : {}),
    ...(meta.countryCode ? { countryCode: meta.countryCode } : {}),
    createdAt: serverTimestamp(),
  });
  batch.update(storyRef, {
    reportsCount: increment(1),
    isHidden: willHide,
  });

  try {
    await batch.commit();
    if (willHide) {
      void notifySitemapChanged();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STORIES_COLLECTION}/${storyId}`);
  }
  return { autoHidden: willHide };
}

export async function saveUserProfileInFirestore(
  pseudo: string,
  avatarGradient: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    await setDoc(
      doc(db, USERS_COLLECTION, uid),
      {
        pseudo: pseudo.slice(0, 32),
        avatarGradient: avatarGradient.slice(0, 160),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function registerUserInFirestore(user: {
  uid: string;
  isAnonymous: boolean;
  displayName?: string | null;
}): Promise<void> {
  if (!user.uid) return;
  try {
    await setDoc(
      doc(db, USERS_COLLECTION, user.uid),
      {
        isAnonymous: user.isAnonymous,
        ...(user.displayName && !user.isAnonymous
          ? { pseudo: user.displayName.slice(0, 32) }
          : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    console.warn('User session registration skipped:', error);
  }
}

export async function saveUserTasteInFirestore(userTaste: Record<string, unknown>): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  try {
    await setDoc(
      doc(db, USERS_COLLECTION, uid),
      {
        userTaste,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    console.warn('userTaste sync skipped:', error);
  }
}

export async function loadUserProfileFromFirestore(
  uid: string
): Promise<{
  pseudo: string;
  avatarGradient: string;
  userTaste?: Record<string, unknown> | null;
} | null> {
  try {
    const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      pseudo: String(data.pseudo || ''),
      avatarGradient: String(data.avatarGradient || ''),
      userTaste:
        data.userTaste && typeof data.userTaste === 'object'
          ? (data.userTaste as Record<string, unknown>)
          : null,
    };
  } catch {
    return null;
  }
}

// ─── Admin Operations (protected by verified email joih852@gmail.com) ────────
/** Real-time listener for ALL stories in /admin (no limit so no data is hidden). */
export function adminSubscribeAllStories(
  onUpdate: (stories: Story[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, STORIES_COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => mapFirestoreStory(d.id, d.data())));
    },
    (error) => {
      console.error('Admin stories live listener error:', error);
      if (onError) onError(error);
    }
  );
}

export async function adminFetchAllStories(maxItems = 100): Promise<Story[]> {
  try {
    const q = query(
      collection(db, STORIES_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapFirestoreStory(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STORIES_COLLECTION);
  }
}

export async function adminSetStoryHidden(storyId: string, isHidden: boolean): Promise<void> {
  const adminEmail = (auth.currentUser?.email || '').slice(0, 160);
  try {
    await updateDoc(doc(db, STORIES_COLLECTION, storyId), {
      isHidden,
      ...(isHidden ? {} : { reportsCount: 0 }),
      updatedAt: serverTimestamp(),
      ...(adminEmail ? { moderatedBy: adminEmail } : {}),
    });
    void notifySitemapChanged();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STORIES_COLLECTION}/${storyId}`);
  }
}

export async function adminDeleteStory(storyId: string, audioUrl?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, STORIES_COLLECTION, storyId));
    void notifySitemapChanged();
    if (audioUrl && audioUrl.includes('firebasestorage.googleapis.com')) {
      try {
        const audioRef = ref(storage, audioUrl);
        await deleteObject(audioRef);
      } catch {
        // Ignore storage cleanup error if object already deleted
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${STORIES_COLLECTION}/${storyId}`);
  }
}
