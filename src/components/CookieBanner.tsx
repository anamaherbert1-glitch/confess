import React from 'react';
import { Cookie } from 'lucide-react';
import { LEGAL_CONTENT } from '../data/legalContent';
import { LanguageCode } from '../types';

interface CookieBannerProps {
  isOpen: boolean;
  lang: LanguageCode;
  onAccept: () => void;
  onRefuse: () => void;
  onOpenPrivacy: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  isOpen,
  lang,
  onAccept,
  onRefuse,
  onOpenPrivacy,
}) => {
  if (!isOpen) return null;
  const copy = LEGAL_CONTENT[lang].cookieBanner;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={copy.title}
      className="fixed inset-x-3 bottom-[calc(74px+env(safe-area-inset-bottom,0px))] z-50 mx-auto max-w-[680px] rounded-[20px] border border-[#F0DCE6] bg-white/95 p-4 shadow-[0_18px_45px_-16px_rgba(10,10,10,0.28)] backdrop-blur-md md:bottom-5 md:px-5 md:py-4 dark:border-white/15 dark:bg-[#141018]/95"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE6F0] text-[#FF2E7A] dark:bg-[#3A1427]">
            <Cookie className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[14px] font-extrabold text-[#0A0A0A] dark:text-white">
              {copy.title}
            </p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-[#5C5157] dark:text-zinc-300">
              {copy.body}{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="font-semibold text-[#D01057] underline underline-offset-2 hover:opacity-80 dark:text-[#FF8BB4]"
              >
                {copy.learnMore}
              </button>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch md:flex-row">
          <button
            type="button"
            onClick={onRefuse}
            className="flex-1 rounded-full border border-[#E6D6DE] bg-white px-4 py-2 text-[12.5px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#FAF2F6] sm:flex-none dark:border-white/15 dark:bg-[#1D1723] dark:text-white dark:hover:bg-white/10"
          >
            {copy.refuse}
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="bg-pink-gradient shadow-pink-btn flex-1 rounded-full px-5 py-2 text-[12.5px] font-bold text-white transition-transform hover:scale-[1.02] active:scale-[0.98] sm:flex-none"
          >
            {copy.accept}
          </button>
        </div>
      </div>
    </div>
  );
};
