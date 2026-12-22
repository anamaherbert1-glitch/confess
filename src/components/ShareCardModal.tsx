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
  const [busyAction, setBusyAction] = useState<'download' | 'share' | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

  // Render EXACT high-res PNG onto offscreen/hidden canvas and show it in preview
  useEffect(() => {
    if (!story) return;
    let cancelled = false;
    setRendering(true);

    const canvas = canvasRef.current || document.createElement('canvas');
    canvasRef.current = canvas;

    renderShareCardToCanvas(canvas, story, format)
      .then((dataUrl) => {
        if (!cancelled) {
          setPreviewUrl(dataUrl);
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

  const downloadPngFromCanvas = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await canvasToPngBlob(canvas);
    const url = blob ? URL.createObjectURL(blob) : previewUrl;
    if (!url) return;

    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    if (blob) {
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    if (onShared) onShared(story);
    onNotify('Image téléchargée !', `${format === 'story' ? 'Story 1080×1920' : 'Post 1080×1080'} • PNG haute qualité`, 'pink');
  };

  const handleDownload = async () => {
    setBusyAction('download');
    try {
      await downloadPngFromCanvas();
    } finally {
      setBusyAction(null);
    }
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusyAction('share');
    try {
      const blob = await canvasToPngBlob(canvas);
      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (blob && typeof File !== 'undefined' && nav.share) {
        const file = new File([blob], fileName, { type: 'image/png' });
        const payload: ShareData = {
          files: [file],
          title: 'confess.',
          text: `${summary}\n\n${displayLink}`,
          url: shareUrl,
        };

        if (!nav.canShare || nav.canShare({ files: [file] })) {
          try {
            await nav.share(payload);
            if (onShared) onShared(story);
            return;
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') {
              return;
            }
          }
        }
      }

      // Fallback when native share isn't available: download the PNG
      await downloadPngFromCanvas();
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

  const whatsappText = encodeURIComponent(
    `« ${summary} »\n\nRéponds anonymement : ${shareUrl}`
  );
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Partager en image"
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0A0A0A]/75 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-fade-up flex max-h-[92dvh] w-full max-w-[920px] flex-col overflow-hidden rounded-t-[26px] bg-white text-[#0A0A0A] shadow-2xl sm:rounded-[26px] md:grid md:grid-cols-[1fr_340px] dark:bg-[#141018] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Exact Canvas Preview */}
        <div className="relative flex min-h-[220px] shrink-0 flex-col items-center justify-center bg-[#F6F0F3] p-4 sm:min-h-[300px] sm:p-6 dark:bg-[#0D0A11]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] shadow-sm transition-transform hover:scale-105 active:scale-95 md:hidden dark:bg-white/10 dark:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div
            className={`relative flex items-center justify-center overflow-hidden rounded-[18px] shadow-[0_24px_60px_-20px_rgba(10,10,10,0.35)] transition-all duration-300 ${
              format === 'story'
                ? 'aspect-[9/16] max-h-[38dvh] sm:max-h-[48dvh] md:max-h-[76vh]'
                : 'aspect-square max-h-[36dvh] w-full max-w-[340px] sm:max-w-[440px] md:max-h-[68vh]'
            }`}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                loading="lazy"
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

          <p className="mt-2.5 text-[11px] font-semibold text-[#7A6B73] sm:mt-3 sm:text-[11.5px] dark:text-zinc-400">
            {format === 'story' ? '1080 × 1920 px · Story' : '1080 × 1080 px · Post avec QR code'} ·{' '}
            {theme.label}
          </p>
        </div>

        {/* Right: Controls & Share Actions */}
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:gap-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
                  Carte prête à poster
                </p>
                <h2 className="mt-1 font-display text-[22px] font-extrabold leading-tight text-[#0A0A0A] dark:text-white">
                  Partager cette histoire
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
              <p className="mb-2 text-[12px] font-bold text-[#5C5157] dark:text-zinc-300">
                Format
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormat('story')}
                  className={`flex items-center justify-center gap-2 rounded-[14px] border-2 px-3 py-2.5 text-[13px] font-bold transition-all ${
                    format === 'story'
                      ? 'border-[#FF2E7A] bg-[#FFF0F6] text-[#0A0A0A] dark:bg-[#3A1427] dark:text-white'
                      : 'border-[#EFE0E8] bg-white text-[#5C5157] hover:border-[#FF8BB4] dark:border-white/10 dark:bg-white/5 dark:text-zinc-300'
                  }`}
                >
                  <Smartphone className="h-4 w-4 text-[#FF2E7A]" />
                  <span>Story</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('post')}
                  className={`flex items-center justify-center gap-2 rounded-[14px] border-2 px-3 py-2.5 text-[13px] font-bold transition-all ${
                    format === 'post'
                      ? 'border-[#FF2E7A] bg-[#FFF0F6] text-[#0A0A0A] dark:bg-[#3A1427] dark:text-white'
                      : 'border-[#EFE0E8] bg-white text-[#5C5157] hover:border-[#FF8BB4] dark:border-white/10 dark:bg-white/5 dark:text-zinc-300'
                  }`}
                >
                  <Square className="h-4 w-4 text-[#FF2E7A]" />
                  <span>Post</span>
                </button>
              </div>
            </div>

            {/* Auto-style indicator */}
            <div className="mt-4 flex items-center gap-2.5 rounded-[14px] bg-[#FAF3F6] px-3.5 py-2.5 text-[12.5px] dark:bg-white/5">
              <span
                style={{ backgroundColor: theme.bg, borderColor: theme.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(10,10,10,0.12)' }}
                className="h-5 w-5 shrink-0 rounded-full border"
              />
              <span className="text-[#4E4449] dark:text-zinc-300">
                Style auto : <strong className="text-[#0A0A0A] dark:text-white">{theme.label}</strong>
                {story.isAudio ? ' · Vocal' : ''}
              </span>
            </div>

            <p className="mt-3 text-[12px] leading-relaxed text-[#7A6B73] dark:text-zinc-400">
              {summary.length} / 180 caractères ·{' '}
              {story.isAnonymous ? 'Confession anonyme' : story.author}
              {format === 'post' ? ' · QR code discret inclus' : ''}
            </p>
          </div>

          {/* 4 Required Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={rendering || busyAction !== null}
              onClick={() => void handleNativeShare()}
              className="bg-pink-gradient shadow-pink-btn flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-extrabold text-white transition-transform hover:scale-[1.01] active:scale-95 disabled:opacity-60"
            >
              {busyAction === 'share' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
              <span>Partager</span>
            </button>

            <button
              type="button"
              disabled={rendering || busyAction !== null}
              onClick={() => void handleDownload()}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-3 text-[14px] font-bold text-white transition-transform hover:scale-[1.01] active:scale-95 disabled:opacity-60 dark:bg-white dark:text-[#0A0A0A]"
            >
              {busyAction === 'download' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Télécharger l’image</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShared && onShared(story)}
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#DCEFE2] bg-[#EFFBF3] px-3.5 py-2.5 text-[13px] font-bold text-[#146C38] transition-colors hover:bg-[#DFF6E7] dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#EFE0E8] bg-white px-3.5 py-2.5 text-[13px] font-bold text-[#0A0A0A] transition-colors hover:border-[#FF2E7A] dark:border-white/15 dark:bg-white/5 dark:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span>Copié !</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copier le lien</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
