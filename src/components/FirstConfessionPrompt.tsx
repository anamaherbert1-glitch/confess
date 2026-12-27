import React from 'react';
import { ArrowRight, PenLine, UserRound, X } from 'lucide-react';
import { LanguageCode } from '../types';
import { getFirstConfessionCopy } from '../utils/firstConfession';

interface FirstConfessionBarProps {
  lang: LanguageCode;
  onStart: (draft?: string) => void;
}

export const FirstConfessionBar: React.FC<FirstConfessionBarProps> = ({ lang, onStart }) => {
  const copy = getFirstConfessionCopy(lang);
  const isRtl = lang === 'AR';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mb-3 rounded-[18px] border border-[#F2DAE6] bg-white p-2.5 shadow-pink-soft transition-colors hover:border-[#FF8BB4] sm:mb-4 sm:rounded-[20px] sm:p-3 dark:border-white/10 dark:bg-[#141018] dark:hover:border-[#FF2E7A]/50"
    >
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => onStart()}
          className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-[14px] bg-[#FFF8FB] px-3 py-2 text-start transition-colors hover:bg-[#FFF0F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] sm:gap-3 sm:px-3.5 dark:bg-[#1C1622] dark:hover:bg-[#241B2C]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFE6F0] text-[#D8155E] dark:bg-[#3A1427] dark:text-[#FF8BB4]">
            <UserRound className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#6B5F66] sm:text-[13.5px] dark:text-zinc-400">
            {copy.barPlaceholder}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onStart()}
          className="bg-pink-gradient shadow-pink-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[12.5px] font-bold text-white transition-transform hover:scale-[1.02] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] focus-visible:ring-offset-2 sm:px-5 sm:text-[13px] dark:focus-visible:ring-offset-[#141018]"
        >
          <PenLine className="h-3.5 w-3.5 shrink-0" />
          <span>{copy.barCta}</span>
        </button>
      </div>
    </div>
  );
};

interface FirstConfessionInFeedCardProps {
  lang: LanguageCode;
  onStart: (draft?: string) => void;
}

export const FirstConfessionInFeedCard: React.FC<FirstConfessionInFeedCardProps> = ({
  lang,
  onStart,
}) => {
  const copy = getFirstConfessionCopy(lang);
  const isRtl = lang === 'AR';

  return (
    <section
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label={copy.cardTitle}
      className="relative overflow-hidden rounded-[22px] bg-[#0B0A0D] p-5 text-white shadow-[0_20px_48px_-20px_rgba(255,46,122,0.38)] ring-1 ring-white/10 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#FF2E7A]/22 blur-3xl"
      />

      <div className="relative">
        <p className="text-[12px] font-semibold text-[#FF8BB4]">
          {copy.cardEyebrow}
          <span aria-hidden="true" className="mx-1.5 text-zinc-500">·</span>
          <span className="text-zinc-300">{copy.cardFootnote}</span>
        </p>

        <h2
          className="mt-2 font-display text-[20px] font-extrabold leading-[1.2] tracking-[-0.02em] text-white sm:text-[23px]"
          style={{ textWrap: 'balance' }}
        >
          {copy.cardTitle}
        </h2>

        <p className="mt-2 max-w-[580px] text-[13.5px] leading-relaxed text-zinc-300 sm:text-[14px]">
          {copy.cardSubtitle}
        </p>

        <div className="mt-4 divide-y divide-white/10 border-t border-b border-white/10">
          {copy.starters.map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => onStart(starter.draft)}
              className="group flex min-h-[44px] w-full items-center justify-between gap-3 py-2.5 text-start text-[13px] font-semibold text-zinc-100 transition-colors hover:text-[#FF8BB4] focus-visible:outline-none focus-visible:text-[#FF8BB4]"
            >
              <span className="min-w-0 flex-1 truncate">&ldquo;{starter.draft.trim()}…&rdquo;</span>
              <ArrowRight
                className={`h-4 w-4 shrink-0 text-[#FF6B9D] transition-transform ${
                  isRtl
                    ? 'rotate-180 group-hover:-translate-x-0.5'
                    : 'group-hover:translate-x-0.5'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onStart()}
            className="bg-pink-gradient shadow-pink-btn inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[13.5px] font-bold text-white transition-transform hover:scale-[1.02] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A0D]"
          >
            <PenLine className="h-4 w-4 shrink-0" />
            <span>{copy.cardCta}</span>
          </button>
        </div>
      </div>
    </section>
  );
};

interface FirstConfessionPopupProps {
  isOpen: boolean;
  lang: LanguageCode;
  onStart: (draft?: string) => void;
  onDismiss: () => void;
}

export const FirstConfessionPopup: React.FC<FirstConfessionPopupProps> = ({
  isOpen,
  lang,
  onStart,
  onDismiss,
}) => {
  if (!isOpen) return null;

  const copy = getFirstConfessionCopy(lang);
  const isRtl = lang === 'AR';

  return (
    <aside
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-live="polite"
      aria-label={copy.popupTitle}
      className="animate-wa-popup-in fixed inset-x-3 bottom-[calc(74px+env(safe-area-inset-bottom,0px))] z-50 rounded-t-[24px] rounded-b-[20px] border border-[#F0DCE6] bg-white/95 p-5 shadow-[0_20px_50px_-16px_rgba(10,10,10,0.28)] backdrop-blur-md md:inset-x-auto md:bottom-5 md:right-5 md:w-[360px] md:rounded-[22px] dark:border-white/15 dark:bg-[#141018]/95 dark:shadow-[0_22px_54px_-16px_rgba(0,0,0,0.68)]"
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

      <h2 className="mt-3.5 font-display text-[18px] font-extrabold leading-snug tracking-[-0.015em] text-[#0A0A0A] dark:text-white">
        {copy.popupTitle}
      </h2>

      <p className="mt-1.5 text-[13px] leading-relaxed text-[#5C5157] dark:text-zinc-300">
        {copy.popupBody}
      </p>

      <div className="mt-3 space-y-1.5">
        {copy.starters.map((starter) => (
          <button
            key={starter.label}
            type="button"
            onClick={() => onStart(starter.draft)}
            className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[12px] border border-[#F0DCE6] bg-[#FFF8FB] px-3 py-2 text-start text-[12.5px] font-semibold text-[#2E262B] transition-colors hover:border-[#FF2E7A] hover:bg-[#FFF0F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] dark:border-white/10 dark:bg-[#1C1622] dark:text-zinc-200 dark:hover:border-[#FF2E7A]/60 dark:hover:bg-[#241B2C]"
          >
            <span className="truncate">{starter.label}</span>
            <ArrowRight
              className={`h-3.5 w-3.5 shrink-0 text-[#FF2E7A] ${isRtl ? 'rotate-180' : ''}`}
            />
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => onStart()}
          className="bg-pink-gradient shadow-pink-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-extrabold text-white transition-transform hover:scale-[1.01] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#141018]"
        >
          <PenLine className="h-4 w-4 shrink-0" />
          <span>{copy.popupCta}</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[32px] px-3 py-1 text-[12px] font-semibold text-[#7A6B73] transition-colors hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white"
        >
          {copy.popupLater}
        </button>
      </div>
    </aside>
  );
};
