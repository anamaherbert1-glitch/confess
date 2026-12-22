import React, { useEffect, useRef } from 'react';

interface AdPlaceholderProps {
  variant?: 'feed' | 'sidebar';
  enabled?: boolean;
  consentAccepted?: boolean;
  pubId?: string;
  slot?: string;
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
    if (!hasRealUnit || !insRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense may skip duplicate pushes in strict mode or before script loads
    }
  }, [hasRealUnit, cleanPubId, cleanSlot]);

  // Do not display ads when disabled in /admin or before cookie consent is granted
  if (!enabled || !consentAccepted) return null;

  if (hasRealUnit) {
    return (
      <div
        aria-label="Publicité"
        className={
          variant === 'sidebar'
            ? 'min-h-[250px] overflow-hidden rounded-[20px] border border-[#F3E4EC] bg-white p-2 dark:border-white/10 dark:bg-[#141018]'
            : 'min-h-[96px] overflow-hidden rounded-[20px] border border-[#F3E4EC] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#141018]'
        }
      >
        <div className="mb-1 text-right text-[10px] font-semibold uppercase tracking-wider text-[#9A8991] dark:text-zinc-500">
          Publicité
        </div>
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={{ display: 'block', minHeight: variant === 'sidebar' ? '220px' : '72px' }}
          data-ad-client={cleanPubId}
          data-ad-slot={cleanSlot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div
        aria-label="Emplacement publicitaire AdSense"
        className="flex min-h-[250px] flex-col items-center justify-center rounded-[20px] border border-dashed border-[#E6CFD9] bg-white/75 p-5 text-center dark:border-white/15 dark:bg-[#141018]/70"
      >
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#9A8991] dark:text-zinc-500">
          PUBLICITÉ
        </span>
        <p className="mt-1.5 text-[12.5px] font-medium text-[#7A6B73] dark:text-zinc-400">
          Espace publicitaire AdSense
        </p>
        <span className="mt-1 text-[11px] text-[#9A8991] dark:text-zinc-500">
          {cleanPubId ? 'Renseigne adSlot Sidebar dans /admin' : '300 × 250 responsive'}
        </span>
      </div>
    );
  }

  return (
    <div
      aria-label="Emplacement publicitaire AdSense"
      className="flex min-h-[96px] items-center justify-between gap-4 rounded-[20px] border border-dashed border-[#E6CFD9] bg-white/75 px-5 py-4 dark:border-white/15 dark:bg-[#141018]/70"
    >
      <div>
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#9A8991] dark:text-zinc-500">
          PUBLICITÉ
        </span>
        <p className="mt-0.5 text-[13px] font-medium text-[#6B5F66] dark:text-zinc-400">
          {cleanPubId
            ? 'Emplacement Feed prêt — renseigne adSlot Feed dans /admin'
            : 'Espace sponsorisé discret • Format natif AdSense'}
        </p>
      </div>
      <span className="shrink-0 rounded-full bg-[#F7ECF1] px-3 py-1 text-[11px] font-semibold text-[#8A7780] dark:bg-white/10 dark:text-zinc-400">
        Publicité
      </span>
    </div>
  );
};
