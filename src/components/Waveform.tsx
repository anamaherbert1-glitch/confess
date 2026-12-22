import React from 'react';

interface WaveformProps {
  bars: number[];
  progress: number; // 0 to 1
  isPlaying: boolean;
  onSeek?: (ratio: number) => void;
  variant?: 'light' | 'dark';
  height?: number;
  maxBars?: number;
}

export const Waveform: React.FC<WaveformProps> = ({
  bars,
  progress,
  isPlaying,
  onSeek,
  variant = 'light',
  height = 28,
  maxBars = 42,
}) => {
  const displayBars = bars.slice(0, maxBars);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio);
  };

  return (
    <div
      role={onSeek ? 'slider' : undefined}
      aria-label={onSeek ? 'Progression audio' : undefined}
      aria-valuemin={onSeek ? 0 : undefined}
      aria-valuemax={onSeek ? 100 : undefined}
      aria-valuenow={onSeek ? Math.round(progress * 100) : undefined}
      tabIndex={onSeek ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (!onSeek) return;
        if (e.key === 'ArrowRight') onSeek(Math.min(1, progress + 0.1));
        if (e.key === 'ArrowLeft') onSeek(Math.max(0, progress - 0.1));
      }}
      style={{ height }}
      className={`flex w-full items-center justify-between gap-[2px] overflow-hidden ${onSeek ? 'cursor-pointer select-none touch-manipulation' : ''}`}
    >
      {displayBars.map((val, idx) => {
        const barRatio = idx / Math.max(1, displayBars.length - 1);
        const active = barRatio <= progress;
        const barHeightPx = Math.max(4, Math.round(val * height));

        return (
          <span
            key={idx}
            style={{
              height: `${barHeightPx}px`,
              animationDelay: `${(idx % 7) * 95}ms`,
            }}
            className={`min-w-[1.5px] max-w-[3.5px] flex-1 rounded-full transition-colors duration-150 ${
              isPlaying && active ? 'animate-wave-bar' : ''
            } ${
              active
                ? variant === 'dark'
                  ? 'bg-[#FF4F8E]'
                  : 'bg-[#FF2E7A]'
                : variant === 'dark'
                  ? 'bg-white/25'
                  : 'bg-[#E5D4DC] dark:bg-white/20'
            }`}
          />
        );
      })}
    </div>
  );
};
