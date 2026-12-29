import React from 'react';
import { Flame } from 'lucide-react';
import { LanguageCode } from '../types';
import { formatLiveEventMessage, LiveEventDoc } from '../services/loopService';
import { formatRelativeTimeFR } from '../services/storiesService';

interface LivePulseStripProps {
  onlineCount: number;
  latestEvent: LiveEventDoc | null;
  trendingCount: number;
  lang: LanguageCode;
  onOpenStory?: (storyId: string) => void;
  onOpenTrending?: () => void;
}

export const LivePulseStrip: React.FC<LivePulseStripProps> = ({
  onlineCount,
  latestEvent,
  trendingCount,
  lang,
  onOpenStory,
  onOpenTrending,
}) => {
  const showOnline = onlineCount > 0;
  const eventText = latestEvent ? formatLiveEventMessage(latestEvent, lang) : null;

  if (!showOnline && !eventText) return null;

  return (
    <div
      aria-live="polite"
      className="mb-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[12px] text-[#5C5157] md:mb-3 dark:text-zinc-400"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
        {showOnline && (
          <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#0A0A0A] dark:text-zinc-200">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF2E7A] opacity-65" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF2E7A]" />
            </span>
            <span className="tabular-nums">{onlineCount}</span>
            <span className="font-normal text-[#6B5F66] dark:text-zinc-400">
              {lang === 'EN' ? 'online' : 'en ligne'}
            </span>
          </span>
        )}

        {showOnline && eventText && (
          <span className="text-[#D4BEC8] dark:text-white/20" aria-hidden="true">
            ·
          </span>
        )}

        {eventText && latestEvent && (
          <button
            type="button"
            onClick={() => onOpenStory?.(latestEvent.storyId)}
            className="min-w-0 truncate text-left transition-colors hover:text-[#FF2E7A] dark:hover:text-[#FF8BB4]"
          >
            <span className="truncate">{eventText}</span>
            <span className="ml-1.5 text-[11px] text-[#8A7B83] dark:text-zinc-500">
              {formatRelativeTimeFR(new Date(latestEvent.createdAtMs))}
            </span>
          </button>
        )}
      </div>

      {trendingCount > 0 && onOpenTrending && (
        <button
          type="button"
          onClick={onOpenTrending}
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#D01057] transition-opacity hover:opacity-80 dark:text-[#FF8BB4]"
        >
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {lang === 'EN' ? `${trendingCount} trending` : `${trendingCount} en tendance`}
          </span>
        </button>
      )}
    </div>
  );
};
