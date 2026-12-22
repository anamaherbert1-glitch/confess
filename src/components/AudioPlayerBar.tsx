import React from 'react';
import { FastForward, Pause, Play, SkipForward, UserRound, X } from 'lucide-react';
import { CATEGORY_MAP, Story } from '../types';
import { formatDuration } from '../utils/audio';
import { Waveform } from './Waveform';

interface AudioPlayerBarProps {
  story: Story;
  isPlaying: boolean;
  elapsed: number;
  duration: number;
  onTogglePlay: () => void;
  onSeek: (ratio: number) => void;
  onForward15: () => void;
  onNext: () => void;
  onClose: () => void;
  onOpenStory: (id: string) => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  story,
  isPlaying,
  elapsed,
  duration,
  onTogglePlay,
  onSeek,
  onForward15,
  onNext,
  onClose,
  onOpenStory,
}) => {
  const cat = CATEGORY_MAP[story.category];
  const progress = duration > 0 ? Math.min(1, elapsed / duration) : 0;

  return (
    <div
      role="region"
      aria-label="Lecteur vocal en cours"
      className="fixed bottom-[calc(70px+env(safe-area-inset-bottom,0px))] left-2.5 right-2.5 z-50 md:bottom-4 md:left-1/2 md:right-auto md:w-[min(780px,calc(100%-32px))] md:-translate-x-1/2"
    >
      <div className="relative flex items-center gap-2.5 overflow-hidden rounded-[20px] bg-[#0B0A0D]/95 px-3 py-2.5 text-white shadow-[0_18px_46px_-12px_rgba(10,10,10,0.65)] ring-1 ring-white/15 backdrop-blur-md sm:gap-3 sm:px-4">
        {/* Thin mobile progress indicator along top edge */}
        <div className="absolute inset-x-0 top-0 h-[2.5px] bg-white/10 md:hidden">
          <div
            style={{ width: `${Math.round(progress * 100)}%` }}
            className="bg-pink-gradient h-full transition-all duration-200"
          />
        </div>

        {/* Avatar */}
        <button
          type="button"
          onClick={() => onOpenStory(story.id)}
          style={{ background: story.avatarGradient }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ring-2 ring-[#FF2E7A]/40 active:scale-95"
          aria-label="Voir la confession"
        >
          {story.isAnonymous ? (
            <UserRound className="h-4.5 w-4.5" />
          ) : (
            <span className="text-xs font-extrabold">{story.author.slice(0, 1)}</span>
          )}
        </button>

        {/* Meta */}
        <button
          type="button"
          onClick={() => onOpenStory(story.id)}
          className="min-w-0 flex-1 text-left md:max-w-[190px] md:flex-none"
        >
          <p className="truncate text-[10.5px] font-bold text-[#FF6B9D] sm:text-[11px]">
            Écoute en cours{' '}
            <span className="ml-1 font-semibold tabular-nums text-zinc-300 sm:hidden">
              · {formatDuration(elapsed)}/{formatDuration(duration)}
            </span>
          </p>
          <p className="truncate text-[12.5px] font-semibold text-white">
            {story.author} • {cat.label}
          </p>
        </button>

        {/* Waveform desktop */}
        <div className="hidden min-w-0 flex-1 md:block">
          <Waveform
            bars={story.waveform || []}
            progress={progress}
            isPlaying={isPlaying}
            onSeek={onSeek}
            variant="dark"
            height={24}
            maxBars={38}
          />
        </div>

        {/* Time */}
        <span className="hidden shrink-0 text-[12px] font-semibold tabular-nums text-zinc-300 sm:inline">
          {formatDuration(elapsed)} / {formatDuration(duration)}
        </span>

        {/* Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Lecture'}
            className="bg-pink-gradient flex h-10 w-10 items-center justify-center rounded-full text-white shadow-pink-btn transition-transform hover:scale-105 active:scale-95 md:h-9 md:w-9"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={onForward15}
            aria-label="Avancer de 15 secondes"
            title="+15s"
            className="inline-flex h-9 items-center gap-0.5 rounded-full bg-white/10 px-2 text-[11px] font-bold text-white hover:bg-white/20 active:scale-95 md:h-8"
          >
            <FastForward className="h-3 w-3" />
            <span>15</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Vocal suivant"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 md:h-8 md:w-8"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le lecteur"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white active:scale-95 md:h-8 md:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
