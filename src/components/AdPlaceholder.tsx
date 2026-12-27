import React, { useEffect, useRef } from 'react';

export interface PageAdConfig {
  enabled: boolean;
  consentAccepted: boolean;
  pubId: string;
  slotFeed: string;
  slotSidebar: string;
  feedFrequency?: number;
}

interface AdPlaceholderProps {
  variant?: 'feed' | 'sidebar';
  enabled?: boolean;
  consentAccepted?: boolean;
  pubId?: string;
  slot?: string;
  className?: string;
}

const ADSENSE_SCRIPT_ID = 'confess-adsense-script';

function ensureAdSenseScript(pubId: string) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(ADSENSE_SCRIPT_ID) as HTMLScriptElement | null;
  const expectedSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}`;
  if (existing) {
    if (existing.src === expectedSrc) return;
    existing.remove();
  }
  const script = document.createElement('script');
  script.id = ADSENSE_SCRIPT_ID;
  script.async = true;
  script.src = expectedSrc;
  script.crossOrigin = 'anonymous';
  document.head.appendChild(script);
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export const AdPlaceholder: React.FC<AdPlaceholderProps> = ({
  variant = 'feed',
  enabled = false,
  consentAccepted = false,
  pubId = '',
  slot = '',
  className = '',
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const cleanPubId = pubId.trim();
  const cleanSlot = slot.trim();
  const canInjectScript = Boolean(enabled && cleanPubId && consentAccepted);
  const hasRealUnit = Boolean(canInjectScript && cleanSlot);

  useEffect(() => {
    if (!canInjectScript) return;
    ensureAdSenseScript(cleanPubId);
  }, [canInjectScript, cleanPubId]);

  useEffect(() => {
    if (!hasRealUnit) return;
    let rafId = 0;
    let attempts = 0;

    const pushAd = () => {
      const el = insRef.current;
      if (!el || el.dataset.adsbygoogleStatus) return;
      if (el.getBoundingClientRect().width <= 0) {
        if (attempts < 10) {
          attempts += 1;
          rafId = window.requestAnimationFrame(pushAd);
        }
        return;
      }
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // AdSense may skip duplicate pushes in strict mode or before script loads
      }
    };

    rafId = window.requestAnimationFrame(pushAd);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasRealUnit, cleanPubId, cleanSlot]);

  // Do not display empty placeholder boxes when disabled, before consent, or when only Auto Ads are used (no manual slot)
  if (!enabled || !consentAccepted || !hasRealUnit) return null;

  return (
    <div
      aria-label="Publicité"
      className={`${
        variant === 'sidebar'
          ? 'min-h-[250px] overflow-hidden rounded-[20px] border border-[#F3E4EC] bg-white p-2 dark:border-white/10 dark:bg-[#141018]'
          : 'min-h-[96px] overflow-hidden rounded-[20px] border border-[#F3E4EC] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#141018]'
      }${className ? ` ${className}` : ''}`}
    >
      <div className="mb-1 text-right text-[10px] font-semibold uppercase tracking-wider text-[#9A8991] dark:text-zinc-500">
        Publicité
      </div>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%' }}
        data-ad-client={cleanPubId}
        data-ad-slot={cleanSlot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
