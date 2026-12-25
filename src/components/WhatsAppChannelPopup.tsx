import React from 'react';
import { X } from 'lucide-react';
import { WHATSAPP_CHANNEL_URL } from '../utils/whatsappPopup';

interface WhatsAppChannelPopupProps {
  isOpen: boolean;
  onJoin: () => void;
  onDismiss: () => void;
}

const WhatsAppGlyph: React.FC<{ className?: string }> = ({ className = 'h-4.5 w-4.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.82 14.01c-.25.7-1.45 1.34-2 1.42-.51.08-1.15.11-1.85-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.6.85 2.08.92 2.23.08.15.13.32.02.52-.1.2-.15.32-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.07.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.34.07.13.07.72-.18 1.42z" />
  </svg>
);

export const WhatsAppChannelPopup: React.FC<WhatsAppChannelPopupProps> = ({
  isOpen,
  onJoin,
  onDismiss,
}) => {
  if (!isOpen) return null;

  return (
    <aside
      role="dialog"
      aria-live="polite"
      aria-label="Rejoindre la chaîne WhatsApp confess."
      className="animate-wa-popup-in fixed inset-x-3 bottom-[calc(74px+env(safe-area-inset-bottom,0px))] z-50 rounded-t-[24px] rounded-b-[20px] border border-[#F0DCE6] bg-white/95 p-5 shadow-[0_20px_50px_-16px_rgba(10,10,10,0.28)] backdrop-blur-md md:inset-x-auto md:bottom-5 md:right-5 md:w-[356px] md:rounded-[22px] dark:border-white/15 dark:bg-[#141018]/95 dark:shadow-[0_22px_54px_-16px_rgba(0,0,0,0.68)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-[28px] w-[28px] items-center justify-center rounded-[10px_10px_10px_3px] bg-[#0A0A0A] text-[9px] font-black tracking-[1px] text-[#FFF9FB] shadow-sm dark:bg-white dark:text-[#0A0A0A]">
            ●●
          </span>
          <span className="font-display text-[19px] font-extrabold tracking-[-0.04em] text-[#0A0A0A] dark:text-white">
            confess<span className="text-[#FF2E7A]">.</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7EDF2] text-[#4A3E45] transition-colors hover:bg-[#EFE0E8] hover:text-[#0A0A0A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] dark:bg-white/10 dark:text-zinc-200 dark:hover:bg-white/20 dark:hover:text-white"
        >
          <X className="h-4 w-4 stroke-[2.5]" />
        </button>
      </div>

      <h2 className="mt-3.5 font-display text-[17px] font-extrabold leading-snug tracking-[-0.015em] text-[#0A0A0A] dark:text-white">
        Les meilleures confessions, chaque jour 🤫
      </h2>

      <p className="mt-1.5 text-[13px] leading-relaxed text-[#5C5157] dark:text-zinc-300">
        Rejoins la chaîne WhatsApp confess. et reçois les histoires les plus fortes directement sur ton téléphone. Gratuit, anonyme, sans spam.
      </p>

      <div className="mt-4 flex flex-col items-center gap-2">
        <a
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onJoin}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-[13.5px] font-extrabold text-[#052E16] shadow-[0_10px_22px_-10px_rgba(37,211,102,0.75)] transition-all hover:bg-[#20BD5A] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#141018]"
        >
          <WhatsAppGlyph className="h-4.5 w-4.5" />
          <span>Rejoindre la chaîne</span>
        </a>

        <button
          type="button"
          onClick={onDismiss}
          className="px-3 py-1 text-[12px] font-semibold text-[#7A6B73] transition-colors hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white"
        >
          Plus tard
        </button>
      </div>
    </aside>
  );
};
