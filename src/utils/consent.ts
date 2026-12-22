export type ConsentStatus = 'accepted' | 'refused' | null;

const CONSENT_STORAGE_KEY = 'confess_cookie_consent_v1';
const CONSENT_EVENT_NAME = 'confess:consent-change';
const CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 180; // 180 days

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function readConsentCookie(): ConsentStatus {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === CONSENT_STORAGE_KEY) {
      const val = decodeURIComponent(rest.join('='));
      if (val === 'accepted' || val === 'refused') return val;
    }
  }
  return null;
}

function writeConsentCookie(status: 'accepted' | 'refused'): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${CONSENT_STORAGE_KEY}=${encodeURIComponent(
      status
    )}; path=/; max-age=${CONSENT_COOKIE_MAX_AGE}; SameSite=Lax`;
  } catch {
    // Ignore cookie write errors
  }
}

export function getCookieConsent(): ConsentStatus {
  if (typeof window === 'undefined') return null;
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'refused') return val;
  } catch {
    // Fallback to cookie below
  }
  const cookieVal = readConsentCookie();
  if (cookieVal) return cookieVal;
  return null;
}

export function applyGoogleConsentMode(status: ConsentStatus): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  const granted = status === 'accepted' ? 'granted' : 'denied';
  window.gtag('consent', 'update', {
    ad_storage: granted,
    ad_user_data: granted,
    ad_personalization: granted,
    analytics_storage: granted,
  });
}

export function setCookieConsent(status: 'accepted' | 'refused'): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, status);
  } catch {
    // Ignore storage quota error
  }
  writeConsentCookie(status);
  applyGoogleConsentMode(status);
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: status }));
}

export function subscribeCookieConsent(cb: (status: ConsentStatus) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const detail = (ev as CustomEvent<ConsentStatus>).detail;
    cb(detail === 'accepted' || detail === 'refused' ? detail : getCookieConsent());
  };
  window.addEventListener(CONSENT_EVENT_NAME, handler);
  return () => window.removeEventListener(CONSENT_EVENT_NAME, handler);
}
