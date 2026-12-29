import React from 'react';

interface ConfessLoaderProps {
  variant?: 'page' | 'compact';
  label?: string;
  className?: string;
}

function getConnectionBarDuration(): string {
  if (typeof navigator === 'undefined') return '1.1s';
  const nav = navigator as Navigator & {
    connection?: { effectiveType?: string; saveData?: boolean };
  };
  const eff = (nav.connection?.effectiveType || '').toLowerCase();
  if (eff === 'slow-2g' || eff === '2g' || nav.connection?.saveData) return '1.8s';
  if (eff === '3g') return '1.4s';
  return '1.1s';
}

export const ConfessLoader: React.FC<ConfessLoaderProps> = ({
  variant = 'page',
  label,
  className = '',
}) => {
  const isPage = variant === 'page';
  const barDuration = React.useMemo(() => getConnectionBarDuration(), []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || 'Chargement…'}
      className={`flex flex-col items-center justify-center text-center select-none ${
        isPage ? 'min-h-[46vh] px-4 py-14' : 'px-4 py-8'
      } ${className}`}
    >
      <div className="relative flex items-center justify-center">
        <div
          aria-hidden="true"
          className="confess-loader-glow absolute rounded-full"
        />
        <div className="confess-loader-ring relative flex h-[54px] w-[54px] items-center justify-center rounded-[18px_18px_18px_5px] bg-pink-gradient shadow-pink-btn">
          <span className="flex items-center gap-[5px]" aria-hidden="true">
            <span className="confess-loader-eye h-[7px] w-[7px] rounded-full bg-white" />
            <span className="confess-loader-eye confess-loader-eye-delay h-[7px] w-[7px] rounded-full bg-white" />
          </span>
        </div>
      </div>

      <div className="mt-4 font-display text-[26px] font-extrabold leading-none tracking-[-0.04em] text-[#0A0A0A] dark:text-white">
        confess<span className="confess-loader-dot inline-block text-[#FF2E7A]">.</span>
      </div>

      <div
        aria-hidden="true"
        className="mt-4 h-[4px] w-[148px] overflow-hidden rounded-full bg-[#F5D8E5] dark:bg-white/10"
      >
        <div
          className="confess-loader-bar h-full w-1/2 rounded-full bg-pink-gradient"
          style={{ animationDuration: barDuration }}
        />
      </div>

      {label && (
        <p className="mt-3 text-[13px] font-medium text-[#6B5F66] dark:text-zinc-400">
          {label}
        </p>
      )}
    </div>
  );
};
