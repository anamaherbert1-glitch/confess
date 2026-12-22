import QRCode from 'qrcode';
import { Story } from '../types';
import { formatDuration, makeWaveform } from './audio';
import { classifyConfession } from './classifier';

export type ShareCardFormat = 'story' | 'post';

export type ShareCardThemeKey =
  | 'amour'
  | 'tristesse'
  | 'famille'
  | 'drole'
  | 'colere'
  | 'secret'
  | 'ecole_travail'
  | 'autre';

export interface ShareCardTheme {
  key: ShareCardThemeKey;
  label: string;
  bg: string;
  text: string;
  muted: string;
  buttonBg: string;
  buttonText: string;
  accent: string;
  waveInactive: string;
  waveActive: string;
  qrBg: string;
  qrFg: string;
  iconBg: string;
  isDark: boolean;
}

export const SHARE_CARD_THEMES: Record<ShareCardThemeKey, ShareCardTheme> = {
  amour: {
    key: 'amour',
    label: 'Amour',
    bg: '#FFE4EE',
    text: '#0A0A0A',
    muted: 'rgba(10, 10, 10, 0.56)',
    buttonBg: '#0A0A0A',
    buttonText: '#FFFFFF',
    accent: '#FF2E7A',
    waveInactive: 'rgba(10, 10, 10, 0.16)',
    waveActive: '#FF2E7A',
    qrBg: '#FFFFFF',
    qrFg: '#0A0A0A',
    iconBg: 'rgba(255, 46, 122, 0.12)',
    isDark: false,
  },
  tristesse: {
    key: 'tristesse',
    label: 'Tristesse',
    bg: '#0F172A',
    text: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.62)',
    buttonBg: '#FFFFFF',
    buttonText: '#0F172A',
    accent: '#8CB4FF',
    waveInactive: 'rgba(255, 255, 255, 0.2)',
    waveActive: '#8CB4FF',
    qrBg: '#FFFFFF',
    qrFg: '#0F172A',
    iconBg: 'rgba(140, 180, 255, 0.16)',
    isDark: true,
  },
  famille: {
    key: 'famille',
    label: 'Famille',
    bg: '#FDF6E9',
    text: '#0A0A0A',
    muted: 'rgba(10, 10, 10, 0.56)',
    buttonBg: '#0A0A0A',
    buttonText: '#FFFFFF',
    accent: '#C96A3A',
    waveInactive: 'rgba(10, 10, 10, 0.15)',
    waveActive: '#C96A3A',
    qrBg: '#FFFFFF',
    qrFg: '#0A0A0A',
    iconBg: 'rgba(201, 106, 58, 0.12)',
    isDark: false,
  },
  drole: {
    key: 'drole',
    label: 'Drôle',
    bg: '#FEF3C7',
    text: '#0A0A0A',
    muted: 'rgba(10, 10, 10, 0.56)',
    buttonBg: '#0A0A0A',
    buttonText: '#FFFFFF',
    accent: '#D97706',
    waveInactive: 'rgba(10, 10, 10, 0.15)',
    waveActive: '#D97706',
    qrBg: '#FFFFFF',
    qrFg: '#0A0A0A',
    iconBg: 'rgba(217, 119, 6, 0.13)',
    isDark: false,
  },
  colere: {
    key: 'colere',
    label: 'Colère',
    bg: '#FEE2E2',
    text: '#0A0A0A',
    muted: 'rgba(10, 10, 10, 0.58)',
    buttonBg: '#0A0A0A',
    buttonText: '#FFFFFF',
    accent: '#DC2626',
    waveInactive: 'rgba(10, 10, 10, 0.16)',
    waveActive: '#DC2626',
    qrBg: '#FFFFFF',
    qrFg: '#0A0A0A',
    iconBg: 'rgba(220, 38, 38, 0.12)',
    isDark: false,
  },
  secret: {
    key: 'secret',
    label: 'Secret',
    bg: '#1A102B',
    text: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.62)',
    buttonBg: '#FFFFFF',
    buttonText: '#1A102B',
    accent: '#C084FC',
    waveInactive: 'rgba(255, 255, 255, 0.2)',
    waveActive: '#C084FC',
    qrBg: '#FFFFFF',
    qrFg: '#1A102B',
    iconBg: 'rgba(192, 132, 252, 0.16)',
    isDark: true,
  },
  ecole_travail: {
    key: 'ecole_travail',
    label: 'École / Travail',
    bg: '#E2F6EA',
    text: '#0A0A0A',
    muted: 'rgba(10, 10, 10, 0.56)',
    buttonBg: '#0A0A0A',
    buttonText: '#FFFFFF',
    accent: '#15803D',
    waveInactive: 'rgba(10, 10, 10, 0.15)',
    waveActive: '#15803D',
    qrBg: '#FFFFFF',
    qrFg: '#0A0A0A',
    iconBg: 'rgba(21, 128, 61, 0.12)',
    isDark: false,
  },
  autre: {
    key: 'autre',
    label: 'Autre',
    bg: '#FFFFFF',
    text: '#0A0A0A',
    muted: 'rgba(10, 10, 10, 0.52)',
    buttonBg: '#0A0A0A',
    buttonText: '#FFFFFF',
    accent: '#FF2E7A',
    waveInactive: 'rgba(10, 10, 10, 0.14)',
    waveActive: '#FF2E7A',
    qrBg: '#FFFFFF',
    qrFg: '#0A0A0A',
    iconBg: 'rgba(255, 46, 122, 0.1)',
    isDark: false,
  },
};

/** Build a clean summary (max 180 chars) without cutting any word in half. */
export function buildShareSummary(text: string, fallbackTitle?: string): string {
  const clean = (text || fallbackTitle || '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return 'Une confession anonyme.';
  if (clean.length <= 180) return clean;

  const limit = 179; // leave room for '…'
  const slice = clean.slice(0, limit);

  // Prefer ending cleanly on a complete sentence inside [55, 180]
  const sentenceMatch = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
    slice.lastIndexOf('… ')
  );
  if (sentenceMatch >= 55) {
    return slice.slice(0, sentenceMatch + 1).trim();
  }

  // Also check sentence end right at the edge
  if (/[.!?…]$/.test(slice)) {
    return slice.trim();
  }

  // Otherwise cut strictly at the last word boundary
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\s\-–—]+$/, '').trim()}…`;
}

/** Resolve the exact visual theme from the story's already-classified category/emotion. */
export function resolveShareCardTheme(story: Story): ShareCardTheme {
  const detected = (story.detectedCategory || '').toLowerCase();
  const emotion = (story.emotion || '').toLowerCase();

  // Explicit emotion 'colère' takes priority for the Colère theme
  if (emotion === 'colère' || emotion === 'colere') {
    return SHARE_CARD_THEMES.colere;
  }

  if (detected === 'amour') return SHARE_CARD_THEMES.amour;
  if (detected === 'famille') return SHARE_CARD_THEMES.famille;
  if (detected === 'drôle' || detected === 'drole') return SHARE_CARD_THEMES.drole;
  if (detected === 'triste' || detected === 'tristesse') return SHARE_CARD_THEMES.tristesse;
  if (detected === 'secret' || detected === 'secrets') return SHARE_CARD_THEMES.secret;
  if (detected === 'école' || detected === 'ecole' || detected === 'travail') {
    return SHARE_CARD_THEMES.ecole_travail;
  }

  // Fallback to existing story.category
  switch (story.category) {
    case 'amour':
      return SHARE_CARD_THEMES.amour;
    case 'triste':
      return SHARE_CARD_THEMES.tristesse;
    case 'famille':
      return SHARE_CARD_THEMES.famille;
    case 'drole':
      return SHARE_CARD_THEMES.drole;
    case 'secrets':
    case 'nuit':
      return SHARE_CARD_THEMES.secret;
    case 'travail':
      return SHARE_CARD_THEMES.ecole_travail;
    default: {
      // One last local offline classification pass if no stored tag exists
      const cls = classifyConfession(story.title, story.text);
      if (cls.emotion === 'colère') return SHARE_CARD_THEMES.colere;
      if (cls.category === 'Amour') return SHARE_CARD_THEMES.amour;
      if (cls.category === 'Famille') return SHARE_CARD_THEMES.famille;
      if (cls.category === 'Drôle') return SHARE_CARD_THEMES.drole;
      if (cls.category === 'Triste') return SHARE_CARD_THEMES.tristesse;
      if (cls.category === 'Secret') return SHARE_CARD_THEMES.secret;
      if (cls.category === 'École' || cls.category === 'Travail') {
        return SHARE_CARD_THEMES.ecole_travail;
      }
      return SHARE_CARD_THEMES.autre;
    }
  }
}

export function slugifyPseudo(pseudo: string): string {
  return pseudo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]+/g, '')
    .slice(0, 28);
}

/**
 * Display link shown at bottom of card:
 * - Vocal story -> confess.site/histoire/ID
 * - Anonymous -> confess.site
 * - Named story -> confess.site/pseudo
 */
export function getShareDisplayLink(story: Story): string {
  if (story.isAudio) {
    return `confess.site/histoire/${story.id}`;
  }
  if (story.isAnonymous) {
    return 'confess.site';
  }
  const slug = slugifyPseudo(story.author || '');
  return slug ? `confess.site/${slug}` : 'confess.site';
}

/** Real shareable URL for clipboard, WhatsApp, native share, and QR code. */
export function getShareActionUrl(story: Story): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://confess.site';
  return `${origin}/histoire/${story.id}`;
}

export function getShareAuthorLabel(story: Story): string {
  return story.isAnonymous ? 'Confession anonyme' : story.author || 'Confession anonyme';
}

// ── Canvas drawing helpers ──────────────────────────────────────────────────

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Clean minimal vector icons drawn crisply at any size. */
function drawCategoryIcon(
  ctx: CanvasRenderingContext2D,
  key: ShareCardThemeKey,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 2;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.085);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (key === 'amour') {
    // Heart
    ctx.beginPath();
    ctx.moveTo(0, s * 0.72);
    ctx.bezierCurveTo(-s * 0.95, s * 0.12, -s * 0.95, -s * 0.72, -s * 0.42, -s * 0.72);
    ctx.bezierCurveTo(-s * 0.12, -s * 0.72, 0, -s * 0.45, 0, -s * 0.32);
    ctx.bezierCurveTo(0, -s * 0.45, s * 0.12, -s * 0.72, s * 0.42, -s * 0.72);
    ctx.bezierCurveTo(s * 0.95, -s * 0.72, s * 0.95, s * 0.12, 0, s * 0.72);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'tristesse') {
    // Crescent moon
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.68, Math.PI * 0.2, Math.PI * 1.65, false);
    ctx.quadraticCurveTo(-s * 0.08, -s * 0.12, s * 0.56, s * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'famille') {
    // House outline with small heart inside
    ctx.beginPath();
    ctx.moveTo(-s * 0.76, -s * 0.04);
    ctx.lineTo(0, -s * 0.72);
    ctx.lineTo(s * 0.76, -s * 0.04);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-s * 0.58, -s * 0.1);
    ctx.lineTo(-s * 0.58, s * 0.66);
    ctx.lineTo(s * 0.58, s * 0.66);
    ctx.lineTo(s * 0.58, -s * 0.1);
    ctx.stroke();

    // Small heart inside
    ctx.save();
    ctx.translate(0, s * 0.22);
    const hs = s * 0.34;
    ctx.beginPath();
    ctx.moveTo(0, hs * 0.7);
    ctx.bezierCurveTo(-hs * 1.0, hs * 0.1, -hs * 1.0, -hs * 0.7, -hs * 0.45, -hs * 0.7);
    ctx.bezierCurveTo(-hs * 0.12, -hs * 0.7, 0, -hs * 0.42, 0, -hs * 0.3);
    ctx.bezierCurveTo(0, -hs * 0.42, hs * 0.12, -hs * 0.7, hs * 0.45, -hs * 0.7);
    ctx.bezierCurveTo(hs * 1.0, -hs * 0.7, hs * 1.0, hs * 0.1, 0, hs * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (key === 'drole') {
    // Smiling face
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // Eyes
    ctx.beginPath();
    ctx.arc(-s * 0.25, -s * 0.18, s * 0.08, 0, Math.PI * 2);
    ctx.arc(s * 0.25, -s * 0.18, s * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Smile arc
    ctx.beginPath();
    ctx.arc(0, s * 0.02, s * 0.36, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
  } else if (key === 'colere') {
    // Flame
    ctx.beginPath();
    ctx.moveTo(0, s * 0.76);
    ctx.bezierCurveTo(-s * 0.72, s * 0.72, -s * 0.78, -s * 0.08, -s * 0.18, -s * 0.56);
    ctx.quadraticCurveTo(-s * 0.02, -s * 0.74, 0, -s * 0.82);
    ctx.quadraticCurveTo(s * 0.18, -s * 0.42, s * 0.34, -s * 0.24);
    ctx.quadraticCurveTo(s * 0.72, s * 0.14, s * 0.5, s * 0.56);
    ctx.quadraticCurveTo(s * 0.32, s * 0.76, 0, s * 0.76);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'secret') {
    // Eye with slash
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, 0);
    ctx.quadraticCurveTo(0, -s * 0.66, s * 0.8, 0);
    ctx.quadraticCurveTo(0, s * 0.66, -s * 0.8, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-s * 0.66, s * 0.62);
    ctx.lineTo(s * 0.66, -s * 0.62);
    ctx.stroke();
  } else if (key === 'ecole_travail') {
    // Open book
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.46);
    ctx.quadraticCurveTo(-s * 0.36, -s * 0.62, -s * 0.74, -s * 0.42);
    ctx.lineTo(-s * 0.74, s * 0.54);
    ctx.quadraticCurveTo(-s * 0.36, s * 0.36, 0, s * 0.58);
    ctx.quadraticCurveTo(s * 0.36, s * 0.36, s * 0.74, s * 0.54);
    ctx.lineTo(s * 0.74, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.36, -s * 0.62, 0, -s * 0.46);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -s * 0.46);
    ctx.lineTo(0, s * 0.58);
    ctx.stroke();
  } else {
    // Speech bubble (Autre)
    ctx.beginPath();
    ctx.moveTo(-s * 0.48, -s * 0.6);
    ctx.lineTo(s * 0.48, -s * 0.6);
    ctx.quadraticCurveTo(s * 0.76, -s * 0.6, s * 0.76, -s * 0.3);
    ctx.lineTo(s * 0.76, s * 0.16);
    ctx.quadraticCurveTo(s * 0.76, s * 0.46, s * 0.48, s * 0.46);
    ctx.lineTo(-s * 0.1, s * 0.46);
    ctx.lineTo(-s * 0.46, s * 0.72);
    ctx.lineTo(-s * 0.4, s * 0.46);
    ctx.lineTo(-s * 0.48, s * 0.46);
    ctx.quadraticCurveTo(-s * 0.76, s * 0.46, -s * 0.76, s * 0.16);
    ctx.lineTo(-s * 0.76, -s * 0.3);
    ctx.quadraticCurveTo(-s * 0.76, -s * 0.6, -s * 0.48, -s * 0.6);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

const FONT_STACK =
  '"Bricolage Grotesque", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

/** Wrap text respecting grapheme clusters / emojis and word boundaries. */
function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = words[0];

    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        // Handle exceptionally long single token safely
        if (ctx.measureText(words[i]).width > maxWidth) {
          let chunk = '';
          for (const ch of Array.from(words[i])) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = words[i];
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

/** Auto-fit font size so summary fits cleanly without ever overflowing. */
function fitSummaryLayout(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  isStory: boolean
): { fontSize: number; lineHeight: number; lines: string[] } {
  const startSize = isStory
    ? text.length <= 55
      ? 92
      : text.length <= 100
        ? 78
        : text.length <= 145
          ? 66
          : 58
    : text.length <= 55
      ? 72
      : text.length <= 100
        ? 60
        : text.length <= 145
          ? 52
          : 46;

  const minSize = isStory ? 38 : 32;

  for (let size = startSize; size >= minSize; size -= 2) {
    ctx.font = `800 ${size}px ${FONT_STACK}`;
    const lines = wrapTextLines(ctx, text, maxWidth);
    const lineHeight = Math.round(size * 1.24);
    const totalHeight = lines.length * lineHeight;
    if (totalHeight <= maxHeight) {
      return { fontSize: size, lineHeight, lines };
    }
  }

  ctx.font = `800 ${minSize}px ${FONT_STACK}`;
  return {
    fontSize: minSize,
    lineHeight: Math.round(minSize * 1.24),
    lines: wrapTextLines(ctx, text, maxWidth),
  };
}

/**
 * Renders the complete NGL-style share card directly onto a Canvas.
 * Exact 1080×1920 (Story) or 1080×1080 (Post) high-resolution output.
 * Both the preview modal and downloaded PNG use this exact output.
 */
export async function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  story: Story,
  format: ShareCardFormat
): Promise<string> {
  // Ensure webfont is loaded before measuring/drawing text
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly with system fallback font
    }
  }

  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Impossible de créer le contexte Canvas.');

  const theme = resolveShareCardTheme(story);
  const summary = buildShareSummary(story.text, story.title);
  const authorLabel = getShareAuthorLabel(story);
  const displayLink = getShareDisplayLink(story);
  const qrUrl = getShareActionUrl(story);

  // 1. Clean solid minimal background (lots of empty space, no stickers or borders)
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Very subtle tonal radial glow behind center text to feel premium yet pure
  const glow = ctx.createRadialGradient(
    width / 2,
    height * 0.45,
    40,
    width / 2,
    height * 0.45,
    isStory ? 620 : 500
  );
  glow.addColorStop(0, theme.isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.5)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 2. Top center: small `confess.` logo
  const logoY = isStory ? 150 : 92;
  ctx.save();
  ctx.font = `800 ${isStory ? 44 : 36}px ${FONT_STACK}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const word = 'confess';
  const dot = '.';
  const wordW = ctx.measureText(word).width;
  const dotW = ctx.measureText(dot).width;
  const startLogoX = (width - (wordW + dotW)) / 2;
  ctx.fillStyle = theme.text;
  ctx.fillText(word, startLogoX, logoY);
  ctx.fillStyle = '#FF2E7A';
  ctx.fillText(dot, startLogoX + wordW, logoY);
  ctx.restore();

  // 3. Calculate vertical safe area for center stack
  const bottomAreaTop = isStory ? height - 360 : height - 235;
  const centerTop = isStory ? 290 : 185;
  const availableCenterH = bottomAreaTop - centerTop;
  const textMaxW = isStory ? 840 : 820;

  const iconSize = isStory ? 54 : 44;
  const iconCircleR = isStory ? 54 : 44;
  const iconGap = isStory ? 54 : 36;
  const authorGap = isStory ? 42 : 28;
  const audioBlockH = story.isAudio ? (isStory ? 185 : 138) : 0;
  const audioGap = story.isAudio ? (isStory ? 56 : 36) : 0;

  const maxTextH = Math.max(
    180,
    availableCenterH - (iconCircleR * 2 + iconGap + authorGap + 28 + audioBlockH + audioGap)
  );

  const layout = fitSummaryLayout(ctx, summary, textMaxW, maxTextH, isStory);
  const textBlockH = layout.lines.length * layout.lineHeight;
  const totalStackH =
    iconCircleR * 2 +
    iconGap +
    textBlockH +
    audioGap +
    audioBlockH +
    authorGap +
    30;

  let curY = centerTop + Math.max(0, (availableCenterH - totalStackH) / 2);

  // 4. Center: single small category icon inside a soft subtle circle
  const iconCenterY = curY + iconCircleR;
  ctx.save();
  ctx.fillStyle = theme.iconBg;
  ctx.beginPath();
  ctx.arc(width / 2, iconCenterY, iconCircleR, 0, Math.PI * 2);
  ctx.fill();
  drawCategoryIcon(ctx, theme.key, width / 2, iconCenterY, iconSize, theme.accent);
  ctx.restore();

  curY += iconCircleR * 2 + iconGap;

  // 5. Center: bold centered summary text
  ctx.save();
  ctx.font = `800 ${layout.fontSize}px ${FONT_STACK}`;
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i < layout.lines.length; i++) {
    ctx.fillText(layout.lines[i], width / 2, curY + i * layout.lineHeight);
  }
  ctx.restore();

  curY += textBlockH;

  // 6. Optional Vocal Block (round play button + simple discreet waveform + duration)
  if (story.isAudio) {
    curY += audioGap;
    const playR = isStory ? 44 : 34;
    const playCy = curY + playR;

    // Round play button centered
    ctx.save();
    ctx.fillStyle = theme.buttonBg;
    ctx.beginPath();
    ctx.arc(width / 2, playCy, playR, 0, Math.PI * 2);
    ctx.fill();

    // Play triangle
    const tri = playR * 0.36;
    ctx.fillStyle = theme.buttonText;
    ctx.beginPath();
    ctx.moveTo(width / 2 - tri * 0.65, playCy - tri);
    ctx.lineTo(width / 2 + tri * 1.15, playCy);
    ctx.lineTo(width / 2 - tri * 0.65, playCy + tri);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Simple discreet waveform centered under play button
    const waveY = playCy + playR + (isStory ? 34 : 24);
    const bars = (story.waveform && story.waveform.length >= 16
      ? story.waveform
      : makeWaveform(story.id, 32)
    ).slice(0, 32);
    const barW = isStory ? 6 : 5;
    const barGap = isStory ? 8 : 7;
    const totalWaveW = bars.length * barW + (bars.length - 1) * barGap;
    const waveStartX = (width - totalWaveW) / 2;
    const maxBarH = isStory ? 44 : 34;

    ctx.save();
    for (let i = 0; i < bars.length; i++) {
      const amp = Math.max(0.18, Math.min(1, bars[i]));
      const bh = Math.round(amp * maxBarH);
      const bx = waveStartX + i * (barW + barGap);
      const by = waveY - bh / 2;
      ctx.fillStyle = i < Math.floor(bars.length * 0.42) ? theme.waveActive : theme.waveInactive;
      drawRoundedRect(ctx, bx, by, barW, bh, barW / 2);
      ctx.fill();
    }
    ctx.restore();

    // Duration label (e.g. 0:42)
    const durY = waveY + maxBarH / 2 + (isStory ? 28 : 22);
    ctx.save();
    ctx.font = `700 ${isStory ? 26 : 22}px ${FONT_STACK}`;
    ctx.fillStyle = theme.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatDuration(story.audioDurationSec || 42), width / 2, durY);
    ctx.restore();

    curY += audioBlockH;
  }

  // Subtle anonymity label (never exposes real name if anonymous)
  curY += authorGap;
  ctx.save();
  ctx.font = `600 ${isStory ? 24 : 20}px ${FONT_STACK}`;
  ctx.fillStyle = theme.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(authorLabel, width / 2, curY);
  ctx.restore();

  // 7. Bottom: rounded button "Réponds anonymement" + link beneath it
  const btnW = isStory ? 480 : 400;
  const btnH = isStory ? 92 : 76;
  const btnX = (width - btnW) / 2;
  const btnY = isStory ? height - 290 : height - 196;

  ctx.save();
  ctx.fillStyle = theme.buttonBg;
  drawRoundedRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
  ctx.fill();

  ctx.font = `700 ${isStory ? 31 : 26}px ${FONT_STACK}`;
  ctx.fillStyle = theme.buttonText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Réponds anonymement', width / 2, btnY + btnH / 2 + 1);
  ctx.restore();

  // Link beneath button
  const linkY = btnY + btnH + (isStory ? 40 : 30);
  ctx.save();
  const linkFontSize = displayLink.length > 28 ? (isStory ? 24 : 20) : isStory ? 28 : 23;
  ctx.font = `600 ${linkFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = theme.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayLink, width / 2, linkY);
  ctx.restore();

  // 8. Post format ONLY: small discreet QR code bottom-right
  if (!isStory) {
    try {
      const qrSize = 104;
      const qrPad = 8;
      const boxSize = qrSize + qrPad * 2;
      const qrX = width - boxSize - 44;
      const qrY = height - boxSize - 44;

      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, qrUrl, {
        width: qrSize,
        margin: 0,
        errorCorrectionLevel: 'M',
        color: {
          dark: theme.qrFg,
          light: theme.qrBg,
        },
      });

      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = theme.qrBg;
      drawRoundedRect(ctx, qrX, qrY, boxSize, boxSize, 16);
      ctx.fill();
      ctx.drawImage(qrCanvas, qrX + qrPad, qrY + qrPad, qrSize, qrSize);
      ctx.restore();
    } catch {
      // Gracefully skip QR code if canvas encoding fails
    }
  }

  return canvas.toDataURL('image/png', 1.0);
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}
