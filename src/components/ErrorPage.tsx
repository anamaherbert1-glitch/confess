import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export interface ErrorPageProps {
  code?: string;
  errorType: string;
  title?: string;
  description?: string;
  detail?: string;
  onGoHome?: () => void;
  onRetry?: () => void;
}

export const ErrorPage: React.FC<ErrorPageProps> = ({
  code = '404',
  errorType,
  title = 'Cette page ne fonctionne pas',
  description = "La page que tu essaies d'ouvrir est introuvable ou a rencontré un problème inattendu.",
  detail,
  onGoHome,
  onRetry,
}) => {
  const handleHome = () => {
    if (onGoHome) {
      onGoHome();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <section
      aria-live="polite"
      className="relative flex min-h-[72vh] w-full flex-col items-center justify-center overflow-hidden px-4 py-12 sm:px-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#FF2E7A]/15 blur-3xl dark:bg-[#FF2E7A]/20"
      />

      <div className="relative w-full max-w-[520px] rounded-[28px] border border-[#F3E4EC] bg-white p-7 text-center shadow-[0_18px_50px_-20px_rgba(255,46,122,0.22)] sm:p-9 dark:border-white/10 dark:bg-[#141018] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)]">
        <div className="mb-5 inline-flex items-center gap-2">
          <span className="font-display text-[22px] font-extrabold tracking-tight text-[#0A0A0A] dark:text-white">
            confess<span className="text-[#FF2E7A]">.</span>
          </span>
        </div>

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F6] text-[#FF2E7A] dark:bg-[#FF2E7A]/15">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="font-display bg-gradient-to-r from-[#FF2E7A] via-[#FF5E96] to-[#FF8A5B] bg-clip-text text-[64px] font-extrabold leading-none tracking-tight text-transparent sm:text-[76px]">
          {code}
        </p>

        <h1 className="font-display mt-3 text-[23px] font-extrabold tracking-tight text-[#0A0A0A] sm:text-[26px] dark:text-white">
          {title}
        </h1>

        <p className="mx-auto mt-2.5 max-w-[400px] text-[14px] leading-relaxed text-[#6B5F66] dark:text-zinc-400">
          {description}
        </p>

        <div className="mt-6 rounded-[18px] border border-[#F3E4EC] bg-[#FFF9FB] p-4 text-left dark:border-white/10 dark:bg-[#0B090D]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8E7D86] dark:text-zinc-500">
              Type d&apos;erreur
            </span>
            <span className="rounded-full bg-[#FFE4EF] px-2.5 py-0.5 text-[11.5px] font-bold text-[#C81255] dark:bg-[#FF2E7A]/15 dark:text-[#FF7AAE]">
              {errorType}
            </span>
          </div>
          {detail && (
            <p className="mt-2 break-words font-mono text-[12px] leading-relaxed text-[#5C5157] dark:text-zinc-300">
              {detail}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={handleHome}
            className="bg-pink-gradient shadow-pink-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-white transition-transform hover:scale-[1.01] active:scale-[0.98]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Retour à l&apos;accueil</span>
          </button>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#EFE0E8] bg-white px-6 py-3 text-[14px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#FFF3F8] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Recharger la page</span>
          </button>
        </div>
      </div>
    </section>
  );
};
