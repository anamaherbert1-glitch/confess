import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  MessageCircle,
  Share2,
  Smartphone,
  Square,
  X,
} from 'lucide-react';
import { LanguageCode, Story } from '../types';
import {
  buildShareSummary,
  canvasToPngBlob,
  getShareActionUrl,
  getShareDisplayLink,
  getShareThemeLabel,
  getShareUiStrings,
  normalizeShareLang,
  renderShareCardToCanvas,
  resolveShareCardTheme,
  ShareCardFormat,
} from '../utils/shareCard';

interface ShareCardModalProps {
  story: Story | null;
  activeLang?: LanguageCode;
  onClose: () => void;
  onShared?: (story: Story) => void;
  onNotify: (msg: string, sub?: string, tone?: 'pink' | 'dark' | 'success') => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  story,
  activeLang,
  onClose,
  onShared,
  onNotify,
}) => {
  const [format, setFormat] = useState<ShareCardFormat>('story');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<'download' | 'share' | 'whatsapp' | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pngBlobRef = useRef<Blob | null>(null);

  const lang = useMemo(
    () => normalizeShareLang(story?.lang ?? story?.langue ?? activeLang),
    [story?.lang, story?.langue, activeLang]
  );
  const ui = useMemo(() => getShareUiStrings(lang), [lang]);
  const theme = useMemo(() => (story ? resolveShareCardTheme(story) : null), [story]);
  const themeLabel = useMemo(
    () => (theme ? getShareThemeLabel(theme.key, lang) : ''),
    [theme, lang]
  );
  const summary = useMemo(
    () => (story ? buildShareSummary(story.text, story.title, lang) : ''),
    [story, lang]
  );
  const shareUrl = useMemo(() => (story ? getShareActionUrl(story) : ''), [story]);
  const displayLink = useMemo(() => (story ? getShareDisplayLink(story) : ''), [story]);

  useEffect(() => {
    if (!story) return;
    setFormat('story');
    setCopied(false);
  }, [story?.id]);

  // Render exact high-res PNG and pre-cache Blob so navigator.share({ files }) fires immediately on tap
  useEffect(() => {
    if (!story) return;
    let cancelled = false;
    setRendering(true);
    pngBlobRef.current = null;

    const canvas = canvasRef.current || document.createElement('canvas');
    canvasRef.current = canvas;

    renderShareCardToCanvas(canvas, story, format, lang)
      .then(async (dataUrl) => {
        if (cancelled) return;
        setPreviewUrl(dataUrl);
        const blob = await canvasToPngBlob(canvas);
        if (!cancelled) {
          pngBlobRef.current = blob;
          setRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [story, format, lang]);

  // Close on Escape
  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [story, onClose]);

  if (!story || !theme) return null;

  const fileName = `confess-${story.id}-${format === 'story' ? '1080x1920' : '1080x1080'}.png`;
  const maxSummaryLen = lang === 'ZH' ? 110 : 180;

  const getPngBlob = async (): Promise<Blob | null> => {
    if (pngBlobRef.current) return pngBlobRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const blob = await canvasToPngBlob(canvas);
    pngBlobRef.current = blob;
    return blob;
  };

  const triggerDownload = (blob: Blob | null) => {
    const url = blob ? URL.createObjectURL(blob) : previewUrl;
    if (!url) return false;

    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    if (blob) {
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    return true;
  };

  const handleDownload = async () => {
    setBusyAction('download');
    try {
      const blob = await getPngBlob();
      if (triggerDownload(blob)) {
        if (onShared) onShared(story);
        onNotify(
          ui.notifyDownloadedTitle,
          `${format === 'story' ? 'Story 1080×1920' : 'Post 1080×1080'} · ${ui.notifyDownloadedSub}`,
          'pink'
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  /** Shares strictly the PNG image file (no text, no URL duplicate) via native Web Share API. */
  const invokeFileShare = (blob: Blob | null): Promise<'shared' | 'aborted' | 'unsupported'> => {
    if (!blob || typeof File === 'undefined') return Promise.resolve('unsupported');

    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };
    if (!nav.share) return Promise.resolve('unsupported');

    const file = new File([blob], fileName, { type: 'image/png' });
    const fileOnlyPayload: ShareData = { files: [file] };

    if (nav.canShare && !nav.canShare(fileOnlyPayload)) {
      return Promise.resolve('unsupported');
    }

    return nav
      .share(fileOnlyPayload)
      .then(() => 'shared' as const)
      .catch((err) =>
        err instanceof Error && err.name === 'AbortError'
          ? ('aborted' as const)
          : ('unsupported' as const)
      );
  };

  const handleNativeShare = async () => {
    const initialPromise = pngBlobRef.current ? invokeFileShare(pngBlobRef.current) : null;
    setBusyAction('share');
    try {
      const result = initialPromise
        ? await initialPromise
        : await invokeFileShare(await getPngBlob());
      if (result === 'shared') {
        if (onShared) onShared(story);
        return;
      }
      if (result === 'aborted') return;

      const blob = await getPngBlob();
      if (triggerDownload(blob)) {
        if (onShared) onShared(story);
        onNotify(ui.notifyDownloadedTitle, ui.notifyShareFallbackSub, 'pink');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleWhatsAppImage = async () => {
    const initialPromise = pngBlobRef.current ? invokeFileShare(pngBlobRef.current) : null;
    setBusyAction('whatsapp');
    try {
      const result = initialPromise
        ? await initialPromise
        : await invokeFileShare(await getPngBlob());
      if (result === 'shared') {
        if (onShared) onShared(story);
        return;
      }
      if (result === 'aborted') return;

      const blob = await getPngBlob();
      if (!blob) return;

      let copiedImage = false;
      try {
        if (
          typeof ClipboardItem !== 'undefined' &&
          navigator.clipboard &&
          typeof navigator.clipboard.write === 'function'
        ) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          copiedImage = true;
        }
      } catch {
        copiedImage = false;
      }

      if (copiedImage) {
        if (onShared) onShared(story);
        onNotify(ui.notifyWaCopiedTitle, ui.notifyWaCopiedSub, 'success');
        return;
      }

      if (triggerDownload(blob)) {
        if (onShared) onShared(story);
        onNotify(ui.notifyWaDownloadedTitle, ui.notifyWaDownloadedSub, 'success');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyLink = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      void navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setCopied(true);
    if (onShared) onShared(story);
    onNotify(ui.notifyLinkCopiedTitle, displayLink, 'success');
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ui.modalTitle}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0A0A0A]/75 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-fade-up flex max-h-[94dvh] w-full max-w-[960px] flex-col overflow-hidden rounded-t-[26px] bg-white text-[#0A0A0A] shadow-2xl sm:rounded-[26px] md:grid md:grid-cols-[minmax(0,1fr)_360px] dark:bg-[#141018] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Preview Column */}
        <div className="relative flex min-h-[220px] shrink-0 flex-col items-center justify-center bg-[#F4EEF2] px-4 pb-3 pt-4 sm:min-h-[300px] sm:p-6 md:min-h-[540px] dark:bg-[#0D0A11]">
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.modalClose}
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#0A0A0A] shadow-sm transition-transform hover:scale-105 active:scale-95 md:hidden dark:bg-white/15 dark:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div
            className={`relative flex items-center justify-center overflow-hidden rounded-[22px] shadow-[0_28px_70px_-22px_rgba(10,10,10,0.48)] transition-all duration-300 ${
              format === 'story'
                ? 'aspect-[9/16] max-h-[40dvh] w-auto max-w-full sm:max-h-[48dvh] md:max-h-[76vh]'
                : 'aspect-square max-h-[36dvh] w-auto max-w-[min(100%,340px)] sm:max-w-[440px] md:max-h-[68vh] md:max-w-[min(100%,500px)]'
            }`}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                loading="eager"
                decoding="async"
                alt={`${ui.modalPreviewAlt} ${themeLabel}`}
                className="block h-full w-full select-none object-contain"
              />
            ) : (
              <div className="flex h-full w-full min-w-[180px] items-center justify-center bg-white/60 dark:bg-white/5">
                <Loader2 className="h-7 w-7 animate-spin text-[#FF2E7A]" />
              </div>
            )}

            {rendering && previewUrl && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/15 backdrop-blur-[1px]">
                <Loader2 className="h-7 w-7 animate-spin text-white drop-shadow" />
              </div>
            )}
          </div>

          <p className="mt-2.5 text-center text-[11.5px] font-medium tabular-nums text-[#6E6068] sm:mt-3 dark:text-zinc-400">
            {format === 'story' ? '1080 × 1920 px · Story' : '1080 × 1080 px · Post'} · {themeLabel}
          </p>
        </div>

        {/* Controls & Image-First Share Actions */}
        <div
          dir={ui.isRtl ? 'rtl' : 'ltr'}
          className="flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:gap-5 sm:p-6"
        >
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#FF2E7A]">{ui.modalBadge}</p>
                <h2 className="mt-0.5 font-display text-[21px] font-extrabold leading-tight text-[#0A0A0A] sm:text-[22px] dark:text-white">
                  {ui.modalTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={ui.modalClose}
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EFE0E8] text-[#5C5157] transition-colors hover:border-[#FF2E7A] hover:text-[#0A0A0A] md:flex dark:border-white/15 dark:text-zinc-300 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Format Selector: Story 1080x1920 vs Post 1080x1080 */}
            <div className="mt-4 sm:mt-5">
              <p className="mb-2 text-[12px] font-semibold text-[#5C5157] dark:text-zinc-300">
                {ui.modalFormat}
              </p>
              <div className="grid grid-cols-2 gap-1.5 rounded-[14px] bg-[#F5EDF1] p-1 dark:bg-white/5">
                <button
                  type="button"
                  onClick={() => setFormat('story')}
                  className={`flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-2.5 text-[12.5px] font-bold transition-all active:scale-[0.98] sm:text-[13px] ${
                    format === 'story'
                      ? 'bg-white text-[#0A0A0A] shadow-sm dark:bg-[#2A1F31] dark:text-white'
                      : 'text-[#665961] hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="h-4 w-4 shrink-0 text-[#FF2E7A]" />
                  <span>{ui.modalStoryLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('post')}
                  className={`flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-2.5 text-[12.5px] font-bold transition-all active:scale-[0.98] sm:text-[13px] ${
                    format === 'post'
                      ? 'bg-white text-[#0A0A0A] shadow-sm dark:bg-[#2A1F31] dark:text-white'
                      : 'text-[#665961] hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Square className="h-4 w-4 shrink-0 text-[#FF2E7A]" />
                  <span>{ui.modalPostLabel}</span>
                </button>
              </div>
            </div>

            {/* Quiet unboxed metadata line */}
            <div className="mt-3.5 flex items-center gap-2.5 text-[12.5px] text-[#665961] sm:mt-4 dark:text-zinc-400">
              <span
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.isDark
                    ? 'rgba(255,255,255,0.22)'
                    : 'rgba(10,10,10,0.14)',
                }}
                className="h-4 w-4 shrink-0 rounded-full border"
              />
              <span className="min-w-0 truncate">
                <strong className="font-semibold text-[#0A0A0A] dark:text-white">
                  {themeLabel}
                </strong>
                {story.isAudio ? ` · ${ui.vocal}` : ''} · {summary.length} / {maxSummaryLen}{' '}
                {ui.modalCharsUnit}
                {format === 'post' ? ` · ${ui.modalQrIncluded}` : ''}
              </span>
            </div>
          </div>

          {/* Image-First Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={rendering || busyAction !== null}
              onClick={() => void handleWhatsAppImage()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#16A34A] px-4 py-3 text-[13.5px] font-extrabold text-white shadow-[0_10px_24px_-10px_rgba(22,163,74,0.65)] transition-transform hover:bg-[#15803D] active:scale-[0.98] disabled:opacity-60 sm:text-[14px]"
            >
              {busyAction === 'whatsapp' ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <MessageCircle className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">{ui.modalWhatsApp}</span>
            </button>

            <button
              type="button"
              disabled={rendering || busyAction !== null}
              onClick={() => void handleNativeShare()}
              className="bg-pink-gradient shadow-pink-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-extrabold text-white transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60 sm:text-[14px]"
            >
              {busyAction === 'share' ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <Share2 className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">{ui.modalShareImage}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={rendering || busyAction !== null}
                onClick={() => void handleDownload()}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#0A0A0A] px-3 py-2.5 text-[12.5px] font-bold text-white transition-transform hover:opacity-90 active:scale-[0.98] disabled:opacity-60 sm:text-[13px] dark:bg-white dark:text-[#0A0A0A]"
              >
                {busyAction === 'download' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">{ui.modalDownload}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#EEDCE5] bg-white px-3 py-2.5 text-[12.5px] font-bold text-[#0A0A0A] transition-colors hover:border-[#FF2E7A] active:scale-[0.98] sm:text-[13px] dark:border-white/15 dark:bg-white/5 dark:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="truncate">{ui.modalCopied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 shrink-0" />
                    <span className="truncate">{ui.modalCopyLink}</span>
                  </>
                )}
              </button>
            </div>

            <p className="pt-0.5 text-center text-[11.5px] leading-snug text-[#7A6B73] dark:text-zinc-400">
              {ui.modalFootnote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
