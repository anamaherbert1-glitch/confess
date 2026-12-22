import React from 'react';
import { Check, X } from 'lucide-react';
import { ALL_LANGUAGES, LANGUAGE_META, LanguageCode } from '../types';
import { formatNumberFR } from '../utils/audio';

interface LanguageFilterModalProps {
  isOpen: boolean;
  selectedLang: LanguageCode | 'ALL';
  totalStories?: number;
  countsByLang?: Partial<Record<LanguageCode, number>>;
  onSelect: (lang: LanguageCode | 'ALL') => void;
  onClose: () => void;
}

export const LanguageFilterModal: React.FC<LanguageFilterModalProps> = ({
  isOpen,
  selectedLang,
  totalStories,
  countsByLang,
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A0A0A]/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Filtrer par langue"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-[24px] border border-[#F3E4EC] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-[440px] sm:rounded-[24px] sm:pb-5 dark:border-white/15 dark:bg-[#141018]"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] font-extrabold text-[#0A0A0A] dark:text-white">
            Filtrer par langue
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF2F6] text-[#5C5157] hover:text-[#FF2E7A] dark:bg-white/10 dark:text-zinc-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={() => {
              onSelect('ALL');
              onClose();
            }}
            className={`flex w-full items-center justify-between rounded-[14px] border px-4 py-3 text-left transition-colors ${
              selectedLang === 'ALL'
                ? 'border-[#FF2E7A] bg-[#FFF0F6] dark:bg-[#3A1427]'
                : 'border-[#F2E3EB] bg-white hover:bg-[#FFF9FB] dark:border-white/10 dark:bg-white/5'
            }`}
          >
            <div>
              <p className="text-[14px] font-bold text-[#0A0A0A] dark:text-white">
                Toutes les langues
              </p>
              <p className="text-[12px] text-[#6B5F66] dark:text-zinc-400">
                FR, EN, ES, PT, AR, ZH — {formatNumberFR(totalStories ?? 0)} histoires
              </p>
            </div>
            {selectedLang === 'ALL' && <Check className="h-4.5 w-4.5 text-[#FF2E7A]" />}
          </button>

          <div className="grid grid-cols-2 gap-2">
            {ALL_LANGUAGES.map((code) => {
              const meta = LANGUAGE_META[code];
              const active = selectedLang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    onSelect(code);
                    onClose();
                  }}
                  className={`flex items-center justify-between rounded-[14px] border px-3.5 py-3 text-left transition-colors ${
                    active
                      ? 'border-[#FF2E7A] bg-[#FFF0F6] dark:bg-[#3A1427]'
                      : 'border-[#F2E3EB] bg-white hover:bg-[#FFF9FB] dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#0A0A0A] dark:text-white">
                      <span>{meta.flag}</span>
                      <span className="truncate">{meta.name}</span>
                    </p>
                    <p className="text-[11px] text-[#7A6B73] dark:text-zinc-400">
                      {countsByLang
                        ? `${formatNumberFR(countsByLang[code] ?? 0)} ${meta.unitLabel}`
                        : `${meta.storyCountDisplay} ${meta.unitLabel}`}
                    </p>
                  </div>
                  {active && <Check className="h-4 w-4 shrink-0 text-[#FF2E7A]" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
