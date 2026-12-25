import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ActuArticle, LanguageCode } from '../types';

export const ACTUS_COLLECTION = 'actus';

export function buildActuSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 88)
    .replace(/^-+|-+$/g, '');
  return base || `article-${Date.now()}`;
}

export function isValidActuSlugClient(slug: string): boolean {
  return slug.length >= 1 && slug.length <= 100 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}

export function isValidActuCoverUrl(url: string): boolean {
  const clean = url.trim();
  if (clean === '') return true;
  if (clean.length > 1200) return false;
  return (
    /^https:\/\/.+/.test(clean) ||
    /^\/actus\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp|avif)$/.test(clean)
  );
}

function toMs(val: unknown): number {
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return 0;
}

export function mapFirestoreActu(docId: string, data: DocumentData): ActuArticle {
  const rawLang = String(data.lang || 'FR').toUpperCase();
  const lang: LanguageCode =
    rawLang === 'EN' ||
    rawLang === 'ES' ||
    rawLang === 'PT' ||
    rawLang === 'AR' ||
    rawLang === 'ZH'
      ? rawLang
      : 'FR';

  return {
    slug: String(data.slug || docId),
    title: String(data.title || 'Article confess.'),
    excerpt: String(data.excerpt || ''),
    content: String(data.content || ''),
    coverImageUrl: String(data.coverImageUrl || ''),
    author: String(data.author || 'La rédaction confess.'),
    storyId: String(data.storyId || ''),
    storyTitle: data.storyTitle ? String(data.storyTitle) : undefined,
    storyCategory: data.storyCategory ? String(data.storyCategory) : undefined,
    lang,
    isPublished: data.isPublished === true,
    createdBy: String(data.createdBy || ''),
    publishedAtMs: toMs(data.publishedAt) || toMs(data.createdAt),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt) || toMs(data.publishedAt),
  };
}

/**
 * Triggers server-side regeneration of both /sitemap.xml and /rss.xml caches.
 * Non-blocking best-effort helper.
 */
async function notifyFeedsChanged(): Promise<void> {
  try {
    const user = auth.currentUser;
    if (!user) return;
    const idToken = await user.getIdToken();
    await fetch('/api/sitemap-refresh', {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}` },
    });
  } catch {
    // Best-effort refresh
  }
}

export function subscribePublishedActus(
  onData: (items: ActuArticle[]) => void,
  onError?: (err: unknown) => void,
  maxItems = 50
): () => void {
  const q = query(
    collection(db, ACTUS_COLLECTION),
    where('isPublished', '==', true),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapFirestoreActu(d.id, d.data()))
        .sort((a, b) => (b.publishedAtMs || b.updatedAtMs) - (a.publishedAtMs || a.updatedAtMs));
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('subscribePublishedActus error:', err);
    }
  );
}

export function subscribeAllActusAdmin(
  onData: (items: ActuArticle[]) => void,
  onError?: (err: unknown) => void,
  maxItems = 100
): () => void {
  const q = query(collection(db, ACTUS_COLLECTION), limit(maxItems));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapFirestoreActu(d.id, d.data()))
        .sort((a, b) => (b.updatedAtMs || b.publishedAtMs) - (a.updatedAtMs || a.publishedAtMs));
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('subscribeAllActusAdmin error:', err);
    }
  );
}

export async function fetchActuBySlug(slug: string): Promise<ActuArticle | null> {
  const clean = slug.trim().toLowerCase();
  if (!isValidActuSlugClient(clean)) return null;
  try {
    const snap = await getDoc(doc(db, ACTUS_COLLECTION, clean));
    if (!snap.exists()) return null;
    const item = mapFirestoreActu(snap.id, snap.data());
    return item.isPublished ? item : null;
  } catch (err) {
    console.warn('fetchActuBySlug error:', err);
    return null;
  }
}

export interface SaveActuInput {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  author: string;
  storyId: string;
  storyTitle?: string;
  storyCategory?: string;
  lang: LanguageCode;
  isPublished: boolean;
  isEdit?: boolean;
}

export async function saveActuArticle(input: SaveActuInput): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) {
    throw new Error('Connexion administrateur requise.');
  }

  const slug = input.slug.trim().toLowerCase();
  if (!isValidActuSlugClient(slug)) {
    throw new Error('Slug invalide (utilise uniquement lettres minuscules, chiffres et tirets).');
  }
  const title = input.title.trim().slice(0, 160);
  if (title.length < 3) {
    throw new Error('Le titre doit contenir au moins 3 caractères.');
  }
  const content = input.content.trim().slice(0, 30000);
  if (content.length < 10) {
    throw new Error('Le texte de l’article doit contenir au moins 10 caractères.');
  }
  const excerptRaw = input.excerpt.trim() || content.replace(/\s+/g, ' ').slice(0, 180);
  const excerpt = excerptRaw.slice(0, 400);
  const author = (input.author.trim() || 'La rédaction confess.').slice(0, 80);
  const coverImageUrl = input.coverImageUrl.trim();
  if (!isValidActuCoverUrl(coverImageUrl)) {
    throw new Error(
      "URL d'image invalide. Utilise un lien https:// ou téléverse une image JPG/PNG/WEBP/AVIF."
    );
  }
  const storyId = input.storyId.trim();
  if (!storyId) {
    throw new Error('Choisis une histoire d’origine existante.');
  }
  const storyTitle = (input.storyTitle || '').trim().slice(0, 160);
  const storyCategory = (input.storyCategory || '').trim().slice(0, 40);

  const docRef = doc(db, ACTUS_COLLECTION, slug);
  try {
    if (input.isEdit) {
      const updatePayload: Record<string, unknown> = {
        title,
        excerpt,
        content,
        coverImageUrl,
        author,
        storyId,
        storyTitle,
        storyCategory,
        lang: input.lang,
        isPublished: input.isPublished,
        updatedAt: serverTimestamp(),
      };
      if (input.isPublished) {
        const existingSnap = await getDoc(docRef);
        const wasPublished = existingSnap.exists() && existingSnap.data()?.isPublished === true;
        if (!wasPublished) {
          updatePayload.publishedAt = serverTimestamp();
        }
      }
      await updateDoc(docRef, updatePayload);
    } else {
      await setDoc(docRef, {
        slug,
        title,
        excerpt,
        content,
        coverImageUrl,
        author,
        storyId,
        storyTitle,
        storyCategory,
        lang: input.lang,
        isPublished: input.isPublished,
        createdBy: user.uid,
        publishedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    void notifyFeedsChanged();
  } catch (err) {
    handleFirestoreError(
      err,
      input.isEdit ? OperationType.UPDATE : OperationType.CREATE,
      `${ACTUS_COLLECTION}/${slug}`
    );
  }
}

export async function toggleActuPublished(slug: string, isPublished: boolean): Promise<void> {
  const clean = slug.trim().toLowerCase();
  try {
    const payload: Record<string, unknown> = {
      isPublished,
      updatedAt: serverTimestamp(),
    };
    if (isPublished) {
      payload.publishedAt = serverTimestamp();
    }
    await updateDoc(doc(db, ACTUS_COLLECTION, clean), payload);
    void notifyFeedsChanged();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ACTUS_COLLECTION}/${clean}`);
  }
}

export async function deleteActuArticle(slug: string): Promise<void> {
  const clean = slug.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, ACTUS_COLLECTION, clean));
    void notifyFeedsChanged();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ACTUS_COLLECTION}/${clean}`);
  }
}

export async function uploadActuCoverDirect(
  file: File,
  slug: string
): Promise<{ url: string; storage: string }> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) {
    throw new Error('Connexion administrateur requise.');
  }
  if (file.size > 2.5 * 1024 * 1024) {
    throw new Error('Image trop lourde (maximum 2,5 Mo).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error("Impossible de lire le fichier image."));
    reader.readAsDataURL(file);
  });

  const idToken = await user.getIdToken();
  const resp = await fetch('/api/actus-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      imageBase64: dataUrl,
      mimeType: file.type || 'image/jpeg',
      slug,
    }),
  });

  const body = (await resp.json().catch(() => ({}))) as {
    error?: string;
    url?: string;
    storage?: string;
  };
  if (!resp.ok || !body.url) {
    throw new Error(body.error || "Échec de l'envoi de l'image.");
  }
  return { url: body.url, storage: body.storage || 'local' };
}
