import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Flame } from 'lucide-react';
import { LIVE_COMMUNITY_EVENTS } from '../data/stories';
import { AVATAR_GRADIENTS, CATEGORY_MAP, Story } from '../types';
import { formatCompact, formatNumberFR } from '../utils/audio';
import { AdPlaceholder } from './AdPlaceholder';

interface SidebarProps {
  trendingStories: Story[];
  onlineCount: number;
  sessionMinutes: number;
  readCount: number;
  adConfig?: {
    enabled: boolean;
    consentAccepted: boolean;
    pubId: string;
    slotSidebar: string;
  };
  onOpenStory: (storyId: string) => void;
  onOpenConfess: () => void;
  onOpenProfile: () => void;
  onOpenCommunity: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  trendingStories,
  onlineCount,
  sessionMinutes,
  readCount,
  adConfig,
  onOpenStory,
  onOpenConfess,
  onOpenProfile,
  onOpenCommunity,
}) => {
  const [tickerOffset, setTickerOffset] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTickerOffset((prev) => (prev + 1) % LIVE_COMMUNITY_EVENTS.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, []);

  const visibleEvents = [0, 1, 2].map(
    (offset) => LIVE_COMMUNITY_EVENTS[(tickerOffset + offset) % LIVE_COMMUNITY_EVENTS.length]
  );

  const badgeGoal = 5;
  const remaining = Math.max(0, badgeGoal - readCount);
  const progressPct = Math.min(100, Math.round((readCount / badgeGoal) * 100));

  return (
    <aside className="space-y-4 lg:sticky lg:top-[100px] lg:self-start">
      {/* 1. Black Card: Tendances du moment */}
      <div className="rounded-[20px] bg-[#0B0A0D] p-5 text-white shadow-[0_18px_42px_-18px_rgba(10,10,10,0.45)] ring-1 ring-white/10">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-[#FF6B3D]" />
          <h2 className="font-display text-[15px] font-bold tracking-tight">Tendances du moment</h2>
        </div>

        <ol className="mt-4 space-y-3">
          {trendingStories.slice(0, 3).map((story, idx) => {
            const cat = CATEGORY_MAP[story.category];
            return (
              <li key={story.id}>
                <button
                  type="button"
                  onClick={() => onOpenStory(story.id)}
                  className="group flex w-full items-start gap-2.5 text-left transition-opacity hover:opacity-90"
                >
                  <span className="mt-0.5 w-4 shrink-0 font-display text-[13px] font-extrabold tabular-nums text-[#FF4F8E]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-zinc-100 group-hover:text-[#FF7DAE]">
                      {cat.label} — &ldquo;{story.title}&rdquo;
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium tabular-nums text-zinc-400">
                    {formatCompact(story.views)} lectures
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* 2. Communauté en direct */}
      <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-bold text-[#0A0A0A] dark:text-white">
            Communauté en direct
          </h2>
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF2E7A] opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FF2E7A]" />
          </span>
        </div>

        <ul className="mt-3.5 space-y-2.5">
          {visibleEvents.map((ev, i) => (
            <li
              key={`${ev.user}-${tickerOffset}-${i}`}
              className="animate-ticker-in flex items-center gap-2.5 text-[12px]"
            >
              <span
                style={{ background: AVATAR_GRADIENTS[(tickerOffset + i) % AVATAR_GRADIENTS.length] }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
              >
                {ev.user.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1 truncate text-[#3E363B] dark:text-zinc-300">
                <strong className="font-bold text-[#0A0A0A] dark:text-white">{ev.user}</strong>{' '}
                {ev.action} • <span className="font-semibold">{ev.lang}</span>
              </div>
              <span className="shrink-0 text-[10.5px] text-[#6B5F66] dark:text-zinc-400">
                {ev.time}
              </span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onOpenCommunity}
          className="bg-pink-gradient shadow-pink-btn mt-4 flex w-full items-center justify-center rounded-full px-4 py-2.5 text-[13px] font-bold text-white transition-transform hover:scale-[1.01] active:scale-[0.98]"
        >
          {onlineCount > 1
            ? `Rejoindre ${formatNumberFR(onlineCount)} en ligne`
            : 'Rejoindre la communauté'}
        </button>
      </div>

      {/* 3. Ton moment / Session streak */}
      <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
        <div className="flex items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0E8] text-[#FF6B3D] dark:bg-[#3A2117]">
            <Flame className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-[14.5px] font-bold text-[#0A0A0A] dark:text-white">
              Ton moment
            </h2>
            <p className="text-[12px] text-[#6B5F66] dark:text-zinc-400">
              Tu lis depuis{' '}
              <strong className="tabular-nums text-[#0A0A0A] dark:text-white">
                {Math.max(1, sessionMinutes)} min
              </strong>
            </p>
          </div>
        </div>

        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#F5E7EE] dark:bg-white/10">
          <div
            style={{ width: `${Math.max(12, progressPct)}%` }}
            className="bg-pink-gradient h-full rounded-full transition-all duration-500"
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-[12px] leading-snug text-[#5C5157] dark:text-zinc-300">
            {remaining > 0 ? (
              <>
                Encore <strong>{remaining} histoire{remaining > 1 ? 's' : ''}</strong> et tu
                débloques le badge <strong>Auditeur fidèle</strong>
              </>
            ) : (
              <>Badge <strong>Auditeur fidèle</strong> débloqué ! Merci d&apos;être là.</>
            )}
          </p>
          <Award
            className={`h-6 w-6 shrink-0 ${
              remaining === 0 ? 'text-[#FF2E7A]' : 'text-[#C9B3BE] dark:text-zinc-600'
            }`}
          />
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-bold text-[#0A0A0A] hover:text-[#D01057] dark:text-white dark:hover:text-[#FF6B9D]"
        >
          <span>Voir mes lectures</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 4. Light Pink Confession CTA Card */}
      <div className="rounded-[20px] border border-[#F9D4E4] bg-gradient-to-br from-[#FFF0F6] to-[#FFE1EE] p-5 dark:border-[#FF2E7A]/25 dark:from-[#2A1120] dark:to-[#1E0F1B]">
        <h2 className="font-display text-[17px] font-extrabold leading-tight text-[#0A0A0A] dark:text-white">
          Une envie de tout lâcher ?
        </h2>
        <p className="mt-1 text-[13px] text-[#5C4952] dark:text-zinc-300">
          Écris. Personne ne saura.
        </p>
        <button
          type="button"
          onClick={onOpenConfess}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-4 py-3 text-[13px] font-bold text-white transition-transform hover:scale-[1.01] active:scale-[0.98] dark:bg-white dark:text-[#0A0A0A]"
        >
          <span>Confesser anonymement</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 5. AdSense Sidebar Slot */}
      <AdPlaceholder
        variant="sidebar"
        enabled={adConfig?.enabled ?? false}
        consentAccepted={adConfig?.consentAccepted ?? false}
        pubId={adConfig?.pubId ?? ''}
        slot={adConfig?.slotSidebar ?? ''}
      />
    </aside>
  );
};
