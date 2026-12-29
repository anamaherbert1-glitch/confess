import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { CATEGORY_MAP } from '../types';
import { DailyChallenge } from '../utils/dailyChallenge';

interface DailyChallengeCardProps {
  challenge: DailyChallenge;
  onStart: (challenge: DailyChallenge) => void;
}

export const DailyChallengeCard: React.FC<DailyChallengeCardProps> = ({
  challenge,
  onStart,
}) => {
  const catMeta = CATEGORY_MAP[challenge.category];

  return (
    <section
      aria-label={challenge.badgeLabel}
      className="mb-3 rounded-[18px] border border-[#F2DCE6] bg-white px-4 py-3.5 shadow-pink-soft transition-colors md:mb-4 md:px-5 md:py-4 dark:border-white/10 dark:bg-[#141018]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#D01057] dark:text-[#FF8BB4]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{challenge.badgeLabel}</span>
            <span className="text-[#C8B4BE] dark:text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[#6B5F66] normal-case tracking-normal dark:text-zinc-400">
              {catMeta?.emoji ? `${catMeta.emoji} ` : ''}
              {catMeta?.label || challenge.category}
            </span>
          </div>
          <h2 className="mt-1 font-display text-[17px] font-extrabold leading-snug tracking-tight text-[#0A0A0A] md:text-[18.5px] dark:text-white">
            {challenge.title}
          </h2>
          <p className="mt-0.5 text-[13px] leading-snug text-[#5C5157] dark:text-zinc-300">
            {challenge.prompt}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStart(challenge)}
          className="bg-pink-gradient shadow-pink-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[12.5px] font-bold text-white transition-transform hover:scale-[1.02] active:scale-[0.97]"
        >
          <span>{challenge.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
