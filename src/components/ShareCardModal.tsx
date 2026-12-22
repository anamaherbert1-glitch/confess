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
import { Story } from '../types';
import {
  buildShareSummary,
  canvasToPngBlob,
  getShareActionUrl,
  getShareDisplayLink,
  renderShareCardToCanvas,
  resolveShareCardTheme,
  ShareCardFormat,
} from '../utils/shareCard';

interface ShareCardModalProps {
  story: Story | null;
  onClose: () => void;
  onShared?: (story: Story) => void;
  onNotify: (msg: string, sub?: string, tone?: 'pink' | 'dark' | 'success') => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  story,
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

  const theme = useMemo(() => (story ? resolveShareCardTheme(story) : null), [story]);
  const summary = useMemo(
    () => (story ? buildShareSummary(story.text, story.title) : ''),
    [story]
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

    renderShareCardToCanvas(canvas, story, format)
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
  }, [story, format]);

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
          'Image téléchargée !',
          `${format === 'story' ? 'Story 1080×1920' : 'Post 1080×1080'} · PNG haute qualité`,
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
    // Call navigator.share synchronously inside the tap gesture when PNG is already cached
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
        onNotify(
          'Image téléchargée !',
          'Partage-la directement depuis ta galerie',
          'pink'
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  /**
   * WhatsApp image-only sharing:
   * 1. Mobile (iOS/Android): invokes native share sheet synchronously with ONLY the PNG file (zero text).
   * 2. Desktop / browsers without file share: copies the PNG image to clipboard (and downloads
   *    as fallback) so the user pastes/sends the IMAGE directly in WhatsApp instead of text.
   */
  const handleWhatsAppImage = async () => {
    // Call navigator.share synchronously inside the tap gesture when PNG is already cached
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

      // Try copying the actual PNG image to clipboard for instant paste into WhatsApp Web / Desktop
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
        onNotify(
          'Image copiée pour WhatsApp !',
          'Colle-la directement dans ta discussion (Ctrl+V)',
          'success'
        );
        return;
      }

      // Guaranteed image fallback: download the PNG file
      if (triggerDownload(blob)) {
        if (onShared) onShared(story);
        onNotify(
          'Image téléchargée pour WhatsApp !',
          'Ajoute cette image PNG dans ta discussion WhatsApp',
          'success'
        );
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
    onNotify('Lien copié !', displayLink, 'success');
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Partager en image"
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0A0A0A]/75 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-fade-up flex max-h-[92dvh] w-full max-w-[940px] flex-col overflow-hidden rounded-t-[26px] bg-white text-[#0A0A0A] shadow-2xl sm:rounded-[26px] md:grid md:grid-cols-[1fr_350px] dark:bg-[#141018] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Exact High-Res Canvas Preview */}
        <div className="relative flex min-h-[240px] shrink-0 flex-col items-center justify-center bg-[#F4EEF2] p-4 sm:min-h-[320px] sm:p-7 dark:bg-[#0D0A11]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#0A0A0A] shadow-sm transition-transform hover:scale-105 active:scale-95 md:hidden dark:bg-white/10 dark:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div
            className={`relative flex items-center justify-center overflow-hidden rounded-[22px] shadow-[0_28px_70px_-22px_rgba(10,10,10,0.42)] transition-all duration-300 ${
              format === 'story'
                ? 'aspect-[9/16] max-h-[40dvh] sm:max-h-[50dvh] md:max-h-[76vh]'
                : 'aspect-square max-h-[38dvh] w-full max-w-[350px] sm:max-w-[440px] md:max-h-[68vh]'
            }`}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                loading="eager"
                decoding="async"
                alt={`Aperçu de la carte ${theme.label}`}
                className="block h-full w-full select-none object-contain"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-white/60">
                <Loader2 className="h-7 w-7 animate-spin text-[#FF2E7A]" />
              </div>
            )}

            {rendering && previewUrl && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/15 backdrop-blur-[1px]">
                <Loader2 className="h-7 w-7 animate-spin text-white drop-shadow" />
              </div>
            )}
          </div>

          <p className="mt-2.5 text-[11.5px] font-medium tabular-nums text-[#6E6068] sm:mt-3 dark:text-zinc-400">
            {format === 'story' ? '1080 × 1920 px · Story' : '1080 × 1080 px · Post'} ·{' '}
            {theme.label}
          </p>
        </div>

        {/* Right: Controls & Image-First Share Actions */}
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:gap-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-[#FF2E7A]">
                  Carte prête à poster
                </p>
                <h2 className="mt-0.5 font-display text-[22px] font-extrabold leading-tight text-[#0A0A0A] dark:text-white">
                  Partager en image
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EFE0E8] text-[#5C5157] transition-colors hover:border-[#FF2E7A] hover:text-[#0A0A0A] md:flex dark:border-white/15 dark:text-zinc-300 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Format Selector: Story 1080x1920 vs Post 1080x1080 */}
            <div className="mt-5">
              <p className="mb-2 text-[12px] font-semibold text-[#5C5157] dark:text-zinc-300">
                Format
              </p>
              <div className="grid grid-cols-2 gap-1.5 rounded-[14px] bg-[#F5EDF1] p-1 dark:bg-white/5">
                <button
                  type="button"
                  onClick={() => setFormat('story')}
                  className={`flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3 text-[13px] font-bold transition-all active:scale-[0.98] ${
                    format === 'story'
                      ? 'bg-white text-[#0A0A0A] shadow-sm dark:bg-[#2A1F31] dark:text-white'
                      : 'text-[#665961] hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="h-4 w-4 text-[#FF2E7A]" />
                  <span>Story 9:16</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('post')}
                  className={`flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3 text-[13px] font-bold transition-all active:scale-[0.98] ${
                    format === 'post'
                      ? 'bg-white text-[#0A0A0A] shadow-sm dark:bg-[#2A1F31] dark:text-white'
                      : 'text-[#665961] hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Square className="h-4 w-4 text-[#FF2E7A]" />
                  <span>Post 1:1</span>
                </button>
              </div>
            </div>

            {/* Quiet unboxed metadata line */}
            <div className="mt-4 flex items-center gap-2.5 text-[12.5px] text-[#665961] dark:text-zinc-400">
              <span
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.isDark
                    ? 'rgba(255,255,255,0.22)'
                    : 'rgba(10,10,10,0.14)',
                }}
                className="h-4 w-4 shrink-0 rounded-full border"
              />
              <span className="truncate">
                <strong className="font-semibold text-[#0A0A0A] dark:text-white">
                  {theme.label}
                </strong>
                {story.isAudio ? ' · Vocal' : ''} · {summary.length} / 180 car.
                {format === 'post' ? ' · QR inclus' : ''}
              </span>
            </div>
          </div>

          {/* Image-First Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={rendering || busyAction !== null}
              onClick={() => void handleWhatsAppImage()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#16A34A] px-5 py-3 text-[14px] font-extrabold text-white shadow-[0_10px_24px_-10px_rgba(22,163,74,0.65)] transition-transform hover:bg-[#15803D] active:scale-[0.98] disabled:opacity-60"
            >
              {busyAction === 'whatsapp' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MessageCircle className="h-4 w-4" />
              )}
              <span>Partager sur WhatsApp</span>
            </button>

            <button
              type="button"
              disabled={rendering || busyAction !== null}
              onClick={() => void handleNativeShare()}
              className="bg-pink-gradient shadow-pink-btn flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[14px] font-extrabold text-white transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60"
            >
              {busyAction === 'share' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
              <span>Partager l’image</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={rendering || busyAction !== null}
                onClick={() => void handleDownload()}
                className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-3.5 py-2.5 text-[13px] font-bold text-white transition-transform hover:opacity-90 active:scale-[0.98] disabled:opacity-60 dark:bg-white dark:text-[#0A0A0A]"
              >
                {busyAction === 'download' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>Télécharger</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#EEDCE5] bg-white px-3.5 py-2.5 text-[13px] font-bold text-[#0A0A0A] transition-colors hover:border-[#FF2E7A] active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span>Copié !</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copier lien</span>
                  </>
                )}
              </button>
            </div>

            <p className="pt-0.5 text-center text-[11.5px] leading-snug text-[#7A6B73] dark:text-zinc-400">
              WhatsApp reçoit directement l’image PNG, sans texte ajouté.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
