import { sendNotification, setVapidDetails, type PushSubscription } from 'web-push';
import { verifyAdminIdToken } from './_actusImage.js';

export interface PushSubscriptionInput {
  docId?: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface VapidPublicStatus {
  configured: boolean;
  publicKey: string;
}

const MAX_BATCH_SIZE = 500;
const CONCURRENCY = 12;

const ALLOWED_PUSH_HOST_SUFFIXES = [
  '.googleapis.com',
  '.push.services.mozilla.com',
  '.notify.windows.com',
  '.push.apple.com',
  '.push.samsungosp.com',
  '.push.hicloud.com',
];

const ALLOWED_PUSH_EXACT_HOSTS = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'android.googleapis.com',
]);

function readVapidEnv(): { publicKey: string; privateKey: string; subject: string } {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const rawSubject = (process.env.VAPID_SUBJECT || 'mailto:contact@confess.website').trim();
  const subject =
    rawSubject.startsWith('mailto:') || rawSubject.startsWith('https://')
      ? rawSubject
      : `mailto:${rawSubject}`;
  return { publicKey, privateKey, subject };
}

export function getVapidStatus(): VapidPublicStatus {
  const { publicKey, privateKey } = readVapidEnv();
  const configured = Boolean(publicKey && privateKey);
  return {
    configured,
    publicKey: configured ? publicKey : '',
  };
}

export function sanitizeNotificationUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed) return '/';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return trimmed.slice(0, 240);
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.confess.website' || parsed.hostname === 'confess.website')
    ) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`.slice(0, 240) || '/';
    }
  } catch {
    return '/';
  }
  return '/';
}

export function isAllowedPushEndpoint(rawUrl: string): boolean {
  if (typeof rawUrl !== 'string' || rawUrl.length < 12 || rawUrl.length > 1024) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) {
    return false;
  }
  if (ALLOWED_PUSH_EXACT_HOSTS.has(host)) return true;
  return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

function normalizeSubscriptions(raw: unknown): Array<{ docId?: string; sub: PushSubscription }> {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Array<{ docId?: string; sub: PushSubscription }> = [];

  for (const item of raw) {
    if (out.length >= MAX_BATCH_SIZE) break;
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const endpoint = typeof obj.endpoint === 'string' ? obj.endpoint.trim() : '';
    const keys = obj.keys && typeof obj.keys === 'object' ? (obj.keys as Record<string, unknown>) : null;
    const p256dh = typeof keys?.p256dh === 'string' ? keys.p256dh.trim() : '';
    const auth = typeof keys?.auth === 'string' ? keys.auth.trim() : '';
    if (!isAllowedPushEndpoint(endpoint) || p256dh.length < 10 || auth.length < 8) continue;
    if (seen.has(endpoint)) continue;
    seen.add(endpoint);
    const docId = typeof obj.docId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(obj.docId)
      ? obj.docId
      : undefined;
    out.push({
      docId,
      sub: {
        endpoint,
        keys: { p256dh, auth },
      },
    });
  }
  return out;
}

export async function handlePushBroadcast(params: {
  authHeader: string | undefined;
  title: unknown;
  body: unknown;
  url: unknown;
  tag?: unknown;
  subscriptions: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const authCheck = await verifyAdminIdToken(params.authHeader);
  if (!authCheck.ok) {
    return { status: authCheck.status, body: { error: authCheck.error } };
  }

  const title = typeof params.title === 'string' ? params.title.trim().slice(0, 120) : '';
  const messageBody = typeof params.body === 'string' ? params.body.trim().slice(0, 320) : '';
  if (!title || !messageBody) {
    return { status: 400, body: { error: 'Le titre et le message sont obligatoires.' } };
  }

  const targetUrl = sanitizeNotificationUrl(params.url);
  const tag =
    typeof params.tag === 'string' && params.tag.trim()
      ? params.tag.trim().slice(0, 80)
      : 'confess-push';

  const targets = normalizeSubscriptions(params.subscriptions);
  const { publicKey, privateKey, subject } = readVapidEnv();

  if (!publicKey || !privateKey) {
    return {
      status: 200,
      body: {
        configured: false,
        sent: 0,
        failed: 0,
        attempted: targets.length,
        expiredDocIds: [],
        message:
          'Les clés VAPID ne sont pas encore configurées sur le serveur. La notification est enregistrée dans la cloche en ligne.',
      },
    };
  }

  try {
    setVapidDetails(subject, publicKey, privateKey);
  } catch {
    return {
      status: 500,
      body: {
        configured: false,
        error: 'Clés VAPID invalides. Vérifie VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY.',
      },
    };
  }

  if (targets.length === 0) {
    return {
      status: 200,
      body: {
        configured: true,
        sent: 0,
        failed: 0,
        attempted: 0,
        expiredDocIds: [],
      },
    };
  }

  const payloadStr = JSON.stringify({
    title,
    body: messageBody,
    url: targetUrl,
    tag,
  });

  let sent = 0;
  let failed = 0;
  const expiredDocIds: string[] = [];

  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const chunk = targets.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(
      chunk.map((target) =>
        sendNotification(target.sub, payloadStr, {
          TTL: 60 * 60 * 24,
          urgency: 'normal',
        })
      )
    );
    results.forEach((res, idx) => {
      if (res.status === 'fulfilled') {
        sent += 1;
      } else {
        failed += 1;
        const err = res.reason as { statusCode?: number } | undefined;
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          const docId = chunk[idx]?.docId;
          if (docId) expiredDocIds.push(docId);
        }
      }
    });
  }

  return {
    status: 200,
    body: {
      configured: true,
      sent,
      failed,
      attempted: targets.length,
      expiredDocIds,
    },
  };
}
