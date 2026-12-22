export type ConsentStatus = 'accepted' | 'refused' | null;

const CONSENT_STORAGE_KEY = 'confess_cookie_consent_v1';
const CONSENT_EVENT_NAME = 'confess:consent-change';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function getCookieConsent(): ConsentStatus {
  if (typeof window === 'undefined') return null;
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'refused') return val;
    return null;
  } catch {
    return null;
  }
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
