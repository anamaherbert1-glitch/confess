import React from 'react';

interface AdPlaceholderProps {
  variant?: 'feed' | 'sidebar';
}

export const AdPlaceholder: React.FC<AdPlaceholderProps> = ({ variant = 'feed' }) => {
  if (variant === 'sidebar') {
    return (
      <div
        aria-label="Emplacement publicitaire AdSense"
        className="flex min-h-[180px] flex-col items-center justify-center rounded-[20px] border border-dashed border-[#E6CFD9] bg-white/75 p-5 text-center dark:border-white/15 dark:bg-[#141018]/70"
      >
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#9A8991] dark:text-zinc-500">
          AD PLACEHOLDER
        </span>
        <p className="mt-1.5 text-[12.5px] font-medium text-[#7A6B73] dark:text-zinc-400">
          Espace publicitaire AdSense
        </p>
        <span className="mt-1 text-[11px] text-[#9A8991] dark:text-zinc-500">300 × 250 responsive</span>
      </div>
    );
  }

  return (
    <div
      aria-label="Emplacement publicitaire AdSense"
      className="flex items-center justify-between gap-4 rounded-[20px] border border-dashed border-[#E6CFD9] bg-white/75 px-5 py-4 dark:border-white/15 dark:bg-[#141018]/70"
    >
      <div>
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#9A8991] dark:text-zinc-500">
          AD PLACEHOLDER
        </span>
        <p className="mt-0.5 text-[13px] font-medium text-[#6B5F66] dark:text-zinc-400">
          Espace sponsorisé discret • Format natif AdSense
        </p>
      </div>
      <span className="shrink-0 rounded-full bg-[#F7ECF1] px-3 py-1 text-[11px] font-semibold text-[#8A7780] dark:bg-white/10 dark:text-zinc-400">
        Publicité
      </span>
    </div>
  );
};
