import { ConsentStatus, getCookieConsent } from './consent';

export type GA4EventName =
  | 'story_view'
  | 'audio_play'
  | 'audio_80pct'
  | 'reaction'
  | 'me_too'
  | 'comment'
  | 'share_card'
  | 'publish_story'
  | 'onboarding_complete';

const GA4_SCRIPT_ID = 'confess-ga4-script';
let activeMeasurementId = '';
let ga4Initialized = false;

function isValidMeasurementId(id: string): boolean {
  return /^G-[A-Z0-9]{4,20}$/i.test(id.trim());
}

/**
 * Loads Google Analytics 4 strictly when:
 * 1) measurementId is configured and valid (G-XXXXXXXX)
 * 2) user explicitly accepted cookies
 * Never sends private confession text, titles, or pseudos.
 */
export function syncGA4(measurementId: string, consent: ConsentStatus = getCookieConsent()): void {
  if (typeof window === 'undefined') return;
  const cleanId = measurementId.trim();
  activeMeasurementId = cleanId;

  if (!isValidMeasurementId(cleanId) || consent !== 'accepted') {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }

  const existing = document.getElementById(GA4_SCRIPT_ID) as HTMLScriptElement | null;
  if (!existing) {
    const script = document.createElement('script');
    script.id = GA4_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`;
    document.head.appendChild(script);
  }

  if (!ga4Initialized) {
    window.gtag('js', new Date());
    window.gtag('config', cleanId, {
      anonymize_ip: true,
      send_page_view: false,
    });
    ga4Initialized = true;
  }
}

export function trackGA4PageView(pagePath: string, pageTitle: string): void {
  if (typeof window === 'undefined') return;
  if (!ga4Initialized || !isValidMeasurementId(activeMeasurementId)) return;
  if (getCookieConsent() !== 'accepted') return;
  if (typeof window.gtag !== 'function') return;

  window.gtag('event', 'page_view', {
    page_path: pagePath,
    page_title: pageTitle,
    send_to: activeMeasurementId,
  });
}

export function trackGA4Event(
  eventName: GA4EventName,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  if (!ga4Initialized || !isValidMeasurementId(activeMeasurementId)) return;
  if (getCookieConsent() !== 'accepted') return;
  if (typeof window.gtag !== 'function') return;

  // Enforce strict non-PII allowlist (never send text/title/author/email)
  const safeParams: Record<string, string | number | boolean> = {};
  const allowedKeys = new Set([
    'lang',
    'category',
    'is_audio',
    'reaction_type',
    'format',
    'story_id_hash',
    'intention',
    'mood',
    'mode',
  ]);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (allowedKeys.has(k)) {
        safeParams[k] = typeof v === 'string' ? v.slice(0, 40) : v;
      }
    }
  }
  window.gtag('event', eventName, safeParams);
}
