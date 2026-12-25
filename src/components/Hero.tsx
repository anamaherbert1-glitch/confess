import React from 'react';
import { ArrowRight, Heart, Pause, Play } from 'lucide-react';
import { HERO_AVATARS } from '../data/stories';
import { CATEGORY_MAP, LANGUAGE_META, LanguageCode, Story } from '../types';
import { formatCompact, formatDuration, formatNumberFR } from '../utils/audio';
import { Waveform } from './Waveform';

interface HeroProps {
  featuredStory: Story;
  totalStories?: number;
  activeLang: LanguageCode;
  countryLabel?: string;
  onlineCount: number;
  listeningCount: number;
  storiesToday: number;
  isFeaturedPlaying: boolean;
  featuredProgress: number;
  featuredElapsed: number;
  onToggleFeaturedPlay: () => void;
  onSeekFeatured: (ratio: number) => void;
  onMeTooFeatured: () => void;
  isFeaturedMeToo: boolean;
  onReadFirst: () => void;
  onOpenVocal: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  featuredStory,
  totalStories,
  activeLang,
  countryLabel,
  onlineCount,
  listeningCount,
  storiesToday,
  isFeaturedPlaying,
  featuredProgress,
  featuredElapsed,
  onToggleFeaturedPlay,
  onSeekFeatured,
  onMeTooFeatured,
  isFeaturedMeToo,
  onReadFirst,
  onOpenVocal,
}) => {
  const duration = featuredStory.audioDurationSec || 47;
  const featuredCategoryLabel = CATEGORY_MAP[featuredStory.category]?.label || featuredStory.category;
  const featuredQuote = featuredStory.title.trim()
    ? featuredStory.title.trim()
    : featuredStory.text.trim().slice(0, 110);

  return (
    <section className="mx-auto max-w-[1260px] px-3 pt-2.5 pb-1.5 sm:px-4 md:px-6 md:pt-8 md:pb-7">
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-8">
        {/* Left Hero Copy (Desktop only — mobile goes straight into the app feed) */}
        <div className="hidden lg:col-span-7 lg:block">
          <h1
            className="font-display text-[31px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0A0A0A] sm:text-[46px] lg:text-[52px] dark:text-white"
            style={{ textWrap: 'balance' }}
          >
            Ici, personne ne te juge.
            <br />
            Tout le monde <span className="text-pink-gradient">te comprend.</span>
          </h1>

          <p className="mt-3 max-w-[540px] text-[14.5px] leading-[1.55] text-[#4E464B] sm:mt-4 sm:text-[16px] dark:text-zinc-300">
            Des confessions et histoires de vie anonymes, à lire et à écouter. Quand tu veux, sans jamais dire qui tu es.
          </p>

          {/* 2 Action Buttons */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <button
              type="button"
              onClick={onReadFirst}
              className="bg-pink-gradient shadow-pink-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-3 text-[13px] font-bold text-white transition-transform hover:scale-[1.02] active:scale-[0.98] sm:gap-2 sm:px-6 sm:py-3.5 sm:text-[14px]"
            >
              <span>Lire une histoire</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenVocal}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#E6D6DE] bg-white px-4 py-3 text-[13px] font-bold text-[#0A0A0A] shadow-sm transition-colors hover:border-[#FF2E7A] hover:bg-[#FFF2F7] active:scale-[0.98] sm:gap-2 sm:px-6 sm:py-3.5 sm:text-[14px] dark:border-white/15 dark:bg-[#18131E] dark:text-white dark:hover:bg-[#231B2B]"
            >
              <Play className="h-3.5 w-3.5 shrink-0 fill-current sm:h-4 sm:w-4" />
              <span>Écouter en vocal</span>
            </button>
          </div>

          {/* Live Stats Row */}
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px] font-medium text-[#52484E] dark:text-zinc-300">
            <span>
              <strong className="font-display font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
                {formatNumberFR(totalStories ?? 0)}
              </strong>{' '}
              histoires
            </span>
            <span className="h-3.5 w-[1px] bg-[#E2CFD9] dark:bg-white/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">{LANGUAGE_META[activeLang].flag}</span>
              <strong className="font-display font-extrabold text-[#0A0A0A] dark:text-white">
                {LANGUAGE_META[activeLang].name}
              </strong>
              {countryLabel ? <span>• {countryLabel}</span> : null}
            </span>
            <span className="h-3.5 w-[1px] bg-[#E2CFD9] dark:bg-white/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <strong className="font-display font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
                {formatNumberFR(storiesToday)}
              </strong>{' '}
              lues aujourd&apos;hui
              <Heart className="h-3.5 w-3.5 fill-[#FF2E7A] text-[#FF2E7A]" />
            </span>
          </div>

          {/* Stacked avatars */}
          <div className="mt-4 flex items-center gap-3">
            <div className="flex -space-x-2">
              {HERO_AVATARS.map((av, i) => (
                <span
                  key={i}
                  style={{ background: av.gradient }}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#FFF9FB] text-[10px] font-bold text-white shadow-sm dark:border-[#0B090D]"
                >
                  {av.initial}
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[#5C5358] dark:text-zinc-400">
              {onlineCount > 1 ? (
                <span>
                  Lu par{' '}
                  <strong className="font-semibold tabular-nums text-[#0A0A0A] dark:text-white">
                    {onlineCount >= 1000 ? `${Math.floor(onlineCount / 1000)}k` : formatNumberFR(onlineCount)}
                  </strong>{' '}
                  personnes en direct
                </span>
              ) : (
                <span>Communauté anonyme • Sans inscription</span>
              )}
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </span>
          </div>
        </div>

        {/* Right Live Black Audio Card (compact app-style banner on mobile) */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-[18px] bg-[#0B0A0D] p-3.5 text-white shadow-[0_16px_38px_-18px_rgba(255,46,122,0.34)] ring-1 ring-white/10 sm:rounded-[22px] sm:p-6 sm:shadow-[0_24px_55px_-20px_rgba(255,46,122,0.34)]">
            {/* Subtle rose glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#FF2E7A]/25 blur-3xl sm:h-40 sm:w-40"
            />

            <div className="relative flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF2E7A]/20 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide text-[#FF6B9D] ring-1 ring-[#FF2E7A]/35 sm:gap-2 sm:px-3 sm:py-1 sm:text-[11px]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF2E7A] sm:h-2 sm:w-2" />
                {listeningCount > 1 ? (
                  <>
                    <span>EN DIRECT •</span>
                    <span className="tabular-nums text-white">{formatNumberFR(listeningCount)}</span>
                    <span>écoutent</span>
                  </>
                ) : (
                  <span>EN DIRECT • Audio</span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-zinc-400">{featuredStory.lang}</span>
            </div>

            <blockquote className="relative mt-2.5 line-clamp-2 font-display text-[15.5px] font-bold leading-[1.28] tracking-[-0.015em] text-white sm:mt-4 sm:line-clamp-3 sm:text-[22px]">
              &ldquo;{featuredQuote}&rdquo;
            </blockquote>

            {/* Embedded dark waveform player */}
            <div className="relative mt-3 flex items-center gap-2.5 rounded-[14px] bg-white/[0.06] px-2.5 py-2 ring-1 ring-white/10 sm:mt-5 sm:gap-3 sm:rounded-[16px] sm:px-3 sm:py-2.5">
              <button
                type="button"
                onClick={onToggleFeaturedPlay}
                aria-label={isFeaturedPlaying ? 'Mettre en pause' : 'Écouter'}
                className="bg-pink-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-pink-btn transition-transform hover:scale-105 active:scale-95 sm:h-11 sm:w-11"
              >
                {isFeaturedPlaying ? (
                  <Pause className="h-4 w-4 fill-current sm:h-4.5 sm:w-4.5" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current sm:h-4.5 sm:w-4.5" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <Waveform
                  bars={featuredStory.waveform || []}
                  progress={featuredProgress}
                  isPlaying={isFeaturedPlaying}
                  onSeek={onSeekFeatured}
                  variant="dark"
                  height={24}
                  maxBars={36}
                />
              </div>

              <div className="flex shrink-0 flex-col items-end text-[11px] font-semibold tabular-nums text-zinc-300 sm:text-[11.5px]">
                <span>
                  {isFeaturedPlaying ? formatDuration(featuredElapsed) : formatDuration(duration)}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[#FF6B9D]">
                  <Heart className="h-3 w-3 fill-[#FF2E7A] text-[#FF2E7A]" />
                  {formatCompact(featuredStory.reactions.love + featuredStory.meTooCount)}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="relative mt-3 flex items-center justify-between gap-2 sm:mt-5 sm:flex-wrap sm:gap-3">
              <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                <div className="hidden -space-x-2 sm:flex">
                  {HERO_AVATARS.slice(0, 4).map((av, i) => (
                    <span
                      key={i}
                      style={{ background: av.gradient }}
                      className="flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] border-[#0B0A0D] text-[9px] font-bold text-white"
                    >
                      {av.initial}
                    </span>
                  ))}
                </div>
                <span className="truncate text-[11.5px] text-zinc-300 sm:text-[12px]">
                  {featuredStory.author} • {featuredStory.createdAtLabel} • {featuredCategoryLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={onMeTooFeatured}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold transition-all active:scale-95 sm:px-3.5 sm:py-1.5 sm:text-[12px] ${
                  isFeaturedMeToo
                    ? 'bg-pink-gradient text-white shadow-pink-btn'
                    : 'bg-[#FF2E7A]/20 text-[#FF8BB4] ring-1 ring-[#FF2E7A]/40 hover:bg-[#FF2E7A]/30'
                }`}
              >
                <span>Moi aussi</span>
                <span className="tabular-nums text-white">{featuredStory.meTooCount}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
