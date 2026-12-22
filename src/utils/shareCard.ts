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
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  glowA: string;
  glowB: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  text: string;
  muted: string;
  subtle: string;
  divider: string;
  buttonBg: string;
  buttonText: string;
  accent: string;
  accentSoft: string;
  quoteMark: string;
  playerBg: string;
  waveInactive: string;
  waveActive: string;
  qrBg: string;
  qrFg: string;
  isDark: boolean;
  /** Compatibility alias used in ShareCardModal color swatch */
  bg: string;
}

export const SHARE_CARD_THEMES: Record<ShareCardThemeKey, ShareCardTheme> = {
  amour: {
    key: 'amour',
    label: 'Amour',
    bg: '#FFDAE8',
    bgStart: '#FFC7DC',
    bgMid: '#FFE6F0',
    bgEnd: '#F8BDD6',
    glowA: 'rgba(255, 46, 122, 0.22)',
    glowB: 'rgba(255, 255, 255, 0.75)',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(255, 46, 122, 0.14)',
    cardShadow: 'rgba(130, 18, 62, 0.16)',
    text: '#120C10',
    muted: 'rgba(18, 12, 16, 0.58)',
    subtle: 'rgba(18, 12, 16, 0.42)',
    divider: 'rgba(18, 12, 16, 0.08)',
    buttonBg: '#120C10',
    buttonText: '#FFFFFF',
    accent: '#F0266F',
    accentSoft: 'rgba(240, 38, 111, 0.11)',
    quoteMark: 'rgba(240, 38, 111, 0.24)',
    playerBg: '#FFF4F8',
    waveInactive: 'rgba(18, 12, 16, 0.16)',
    waveActive: '#F0266F',
    qrBg: '#FFFFFF',
    qrFg: '#120C10',
    isDark: false,
  },
  tristesse: {
    key: 'tristesse',
    label: 'Tristesse',
    bg: '#0E1730',
    bgStart: '#081022',
    bgMid: '#132145',
    bgEnd: '#0A1328',
    glowA: 'rgba(124, 168, 255, 0.22)',
    glowB: 'rgba(72, 108, 200, 0.18)',
    cardBg: 'rgba(24, 36, 68, 0.94)',
    cardBorder: 'rgba(164, 198, 255, 0.18)',
    cardShadow: 'rgba(2, 6, 18, 0.48)',
    text: '#F7FAFF',
    muted: 'rgba(226, 236, 255, 0.72)',
    subtle: 'rgba(210, 224, 255, 0.5)',
    divider: 'rgba(255, 255, 255, 0.11)',
    buttonBg: '#FFFFFF',
    buttonText: '#0C152B',
    accent: '#8DB8FF',
    accentSoft: 'rgba(141, 184, 255, 0.16)',
    quoteMark: 'rgba(141, 184, 255, 0.3)',
    playerBg: 'rgba(255, 255, 255, 0.06)',
    waveInactive: 'rgba(255, 255, 255, 0.22)',
    waveActive: '#8DB8FF',
    qrBg: '#FFFFFF',
    qrFg: '#0C152B',
    isDark: true,
  },
  famille: {
    key: 'famille',
    label: 'Famille',
    bg: '#F8E8D0',
    bgStart: '#F2D8B5',
    bgMid: '#FCF1E2',
    bgEnd: '#EED0AD',
    glowA: 'rgba(204, 108, 54, 0.18)',
    glowB: 'rgba(255, 255, 255, 0.78)',
    cardBg: '#FFFDFA',
    cardBorder: 'rgba(194, 94, 46, 0.14)',
    cardShadow: 'rgba(92, 48, 20, 0.14)',
    text: '#19120D',
    muted: 'rgba(25, 18, 13, 0.6)',
    subtle: 'rgba(25, 18, 13, 0.44)',
    divider: 'rgba(25, 18, 13, 0.08)',
    buttonBg: '#19120D',
    buttonText: '#FFFFFF',
    accent: '#C25E2E',
    accentSoft: 'rgba(194, 94, 46, 0.11)',
    quoteMark: 'rgba(194, 94, 46, 0.24)',
    playerBg: '#FBF3E8',
    waveInactive: 'rgba(25, 18, 13, 0.16)',
    waveActive: '#C25E2E',
    qrBg: '#FFFFFF',
    qrFg: '#19120D',
    isDark: false,
  },
  drole: {
    key: 'drole',
    label: 'Drôle',
    bg: '#FCE5A2',
    bgStart: '#FCD977',
    bgMid: '#FFF2C7',
    bgEnd: '#F8D16B',
    glowA: 'rgba(245, 158, 11, 0.22)',
    glowB: 'rgba(255, 255, 255, 0.8)',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(199, 109, 0, 0.14)',
    cardShadow: 'rgba(120, 74, 0, 0.15)',
    text: '#151109',
    muted: 'rgba(21, 17, 9, 0.58)',
    subtle: 'rgba(21, 17, 9, 0.42)',
    divider: 'rgba(21, 17, 9, 0.08)',
    buttonBg: '#151109',
    buttonText: '#FFFFFF',
    accent: '#C76D00',
    accentSoft: 'rgba(199, 109, 0, 0.11)',
    quoteMark: 'rgba(199, 109, 0, 0.26)',
    playerBg: '#FFF8E3',
    waveInactive: 'rgba(21, 17, 9, 0.16)',
    waveActive: '#C76D00',
    qrBg: '#FFFFFF',
    qrFg: '#151109',
    isDark: false,
  },
  colere: {
    key: 'colere',
    label: 'Colère',
    bg: '#FBCACA',
    bgStart: '#F8B3B3',
    bgMid: '#FDE1E1',
    bgEnd: '#F4A6A6',
    glowA: 'rgba(220, 38, 38, 0.2)',
    glowB: 'rgba(255, 255, 255, 0.7)',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(206, 33, 33, 0.14)',
    cardShadow: 'rgba(120, 18, 18, 0.16)',
    text: '#170B0B',
    muted: 'rgba(23, 11, 11, 0.6)',
    subtle: 'rgba(23, 11, 11, 0.44)',
    divider: 'rgba(23, 11, 11, 0.08)',
    buttonBg: '#170B0B',
    buttonText: '#FFFFFF',
    accent: '#CE2121',
    accentSoft: 'rgba(206, 33, 33, 0.11)',
    quoteMark: 'rgba(206, 33, 33, 0.24)',
    playerBg: '#FFF3F3',
    waveInactive: 'rgba(23, 11, 11, 0.16)',
    waveActive: '#CE2121',
    qrBg: '#FFFFFF',
    qrFg: '#170B0B',
    isDark: false,
  },
  secret: {
    key: 'secret',
    label: 'Secret',
    bg: '#1A0F2E',
    bgStart: '#120822',
    bgMid: '#261447',
    bgEnd: '#10061E',
    glowA: 'rgba(192, 132, 252, 0.26)',
    glowB: 'rgba(255, 46, 122, 0.14)',
    cardBg: 'rgba(34, 19, 60, 0.94)',
    cardBorder: 'rgba(208, 162, 255, 0.2)',
    cardShadow: 'rgba(6, 2, 14, 0.52)',
    text: '#FAF7FF',
    muted: 'rgba(235, 224, 255, 0.72)',
    subtle: 'rgba(220, 205, 250, 0.5)',
    divider: 'rgba(255, 255, 255, 0.11)',
    buttonBg: '#FFFFFF',
    buttonText: '#1A0E30',
    accent: '#C792FF',
    accentSoft: 'rgba(199, 146, 255, 0.16)',
    quoteMark: 'rgba(199, 146, 255, 0.3)',
    playerBg: 'rgba(255, 255, 255, 0.06)',
    waveInactive: 'rgba(255, 255, 255, 0.22)',
    waveActive: '#C792FF',
    qrBg: '#FFFFFF',
    qrFg: '#1A0E30',
    isDark: true,
  },
  ecole_travail: {
    key: 'ecole_travail',
    label: 'École / Travail',
    bg: '#CCEBD9',
    bgStart: '#B5E0C7',
    bgMid: '#E7F6ED',
    bgEnd: '#AFDBBF',
    glowA: 'rgba(21, 128, 61, 0.16)',
    glowB: 'rgba(255, 255, 255, 0.78)',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(19, 117, 59, 0.14)',
    cardShadow: 'rgba(12, 68, 36, 0.14)',
    text: '#0C1610',
    muted: 'rgba(12, 22, 16, 0.58)',
    subtle: 'rgba(12, 22, 16, 0.42)',
    divider: 'rgba(12, 22, 16, 0.08)',
    buttonBg: '#0C1610',
    buttonText: '#FFFFFF',
    accent: '#13753B',
    accentSoft: 'rgba(19, 117, 59, 0.11)',
    quoteMark: 'rgba(19, 117, 59, 0.24)',
    playerBg: '#F1FAF4',
    waveInactive: 'rgba(12, 22, 16, 0.16)',
    waveActive: '#13753B',
    qrBg: '#FFFFFF',
    qrFg: '#0C1610',
    isDark: false,
  },
  autre: {
    key: 'autre',
    label: 'Autre',
    bg: '#F4E8EE',
    bgStart: '#F2DDE8',
    bgMid: '#FAF5F8',
    bgEnd: '#EED6E2',
    glowA: 'rgba(255, 46, 122, 0.14)',
    glowB: 'rgba(255, 255, 255, 0.85)',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(13, 10, 12, 0.08)',
    cardShadow: 'rgba(18, 12, 16, 0.12)',
    text: '#0E0A0C',
    muted: 'rgba(14, 10, 12, 0.56)',
    subtle: 'rgba(14, 10, 12, 0.42)',
    divider: 'rgba(14, 10, 12, 0.08)',
    buttonBg: '#0E0A0C',
    buttonText: '#FFFFFF',
    accent: '#FF2E7A',
    accentSoft: 'rgba(255, 46, 122, 0.1)',
    quoteMark: 'rgba(255, 46, 122, 0.24)',
    playerBg: '#FAF2F6',
    waveInactive: 'rgba(14, 10, 12, 0.15)',
    waveActive: '#FF2E7A',
    qrBg: '#FFFFFF',
    qrFg: '#0E0A0C',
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

/** Real shareable URL for clipboard, native share, and QR code. */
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

let cachedGrainCanvas: HTMLCanvasElement | null = null;
function getGrainPatternCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const tile = document.createElement('canvas');
  tile.width = 160;
  tile.height = 160;
  const gctx = tile.getContext('2d');
  if (!gctx) return null;
  const img = gctx.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() > 0.5 ? 255 : 0;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = Math.floor(Math.random() * 14);
  }
  gctx.putImageData(img, 0, 0);
  cachedGrainCanvas = tile;
  return tile;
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
  ctx.lineWidth = Math.max(2.6, size * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (key === 'amour') {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.72);
    ctx.bezierCurveTo(-s * 0.95, s * 0.12, -s * 0.95, -s * 0.72, -s * 0.42, -s * 0.72);
    ctx.bezierCurveTo(-s * 0.12, -s * 0.72, 0, -s * 0.45, 0, -s * 0.32);
    ctx.bezierCurveTo(0, -s * 0.45, s * 0.12, -s * 0.72, s * 0.42, -s * 0.72);
    ctx.bezierCurveTo(s * 0.95, -s * 0.72, s * 0.95, s * 0.12, 0, s * 0.72);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'tristesse') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.68, Math.PI * 0.2, Math.PI * 1.65, false);
    ctx.quadraticCurveTo(-s * 0.08, -s * 0.12, s * 0.56, s * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'famille') {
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
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-s * 0.25, -s * 0.18, s * 0.085, 0, Math.PI * 2);
    ctx.arc(s * 0.25, -s * 0.18, s * 0.085, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, s * 0.02, s * 0.36, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
  } else if (key === 'colere') {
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

  // Balance trailing single-word orphan line if safe
  if (lines.length >= 2) {
    const last = lines[lines.length - 1];
    const prev = lines[lines.length - 2];
    const lastWords = last.split(' ');
    const prevWords = prev.split(' ');
    if (lastWords.length === 1 && last.length <= 7 && prevWords.length >= 3) {
      const moved = prevWords[prevWords.length - 1];
      const newLast = `${moved} ${last}`;
      const newPrev = prevWords.slice(0, -1).join(' ');
      if (ctx.measureText(newLast).width <= maxWidth) {
        lines[lines.length - 2] = newPrev;
        lines[lines.length - 1] = newLast;
      }
    }
  }

  return lines;
}

/** Auto-fit font size so summary fills the card elegantly without ever overflowing. */
function fitSummaryLayout(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  isStory: boolean
): { fontSize: number; lineHeight: number; lines: string[] } {
  const startSize = isStory
    ? text.length <= 45
      ? 78
      : text.length <= 85
        ? 68
        : text.length <= 130
          ? 58
          : 50
    : text.length <= 45
      ? 60
      : text.length <= 85
        ? 52
        : text.length <= 130
          ? 46
          : 40;

  const minSize = isStory ? 34 : 28;

  for (let size = startSize; size >= minSize; size -= 2) {
    ctx.font = `800 ${size}px ${FONT_STACK}`;
    const lines = wrapTextLines(ctx, text, maxWidth);
    const lineHeight = Math.round(size * 1.26);
    if (lines.length * lineHeight <= maxHeight) {
      return { fontSize: size, lineHeight, lines };
    }
  }

  ctx.font = `800 ${minSize}px ${FONT_STACK}`;
  return {
    fontSize: minSize,
    lineHeight: Math.round(minSize * 1.26),
    lines: wrapTextLines(ctx, text, maxWidth),
  };
}

/**
 * Renders an elevated editorial NGL-style share card directly onto a Canvas.
 * Exact 1080×1920 (Story) or 1080×1080 (Post) high-resolution output.
 * Both the preview modal and WhatsApp/download PNG share this exact output.
 */
export async function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  story: Story,
  format: ShareCardFormat
): Promise<string> {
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

  // 1. Rich multi-stop diagonal background gradient + soft ambient halos + film grain
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.bgStart);
  bgGrad.addColorStop(0.52, theme.bgMid);
  bgGrad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const glowTop = ctx.createRadialGradient(
    width * 0.2,
    height * 0.14,
    20,
    width * 0.2,
    height * 0.14,
    isStory ? 700 : 520
  );
  glowTop.addColorStop(0, theme.glowB);
  glowTop.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, width, height);

  const glowBot = ctx.createRadialGradient(
    width * 0.84,
    height * 0.86,
    20,
    width * 0.84,
    height * 0.86,
    isStory ? 720 : 540
  );
  glowBot.addColorStop(0, theme.glowA);
  glowBot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glowBot;
  ctx.fillRect(0, 0, width, height);

  const grainTile = getGrainPatternCanvas();
  if (grainTile) {
    const pattern = ctx.createPattern(grainTile, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = theme.isDark ? 0.55 : 0.4;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // 2. Top center: refined `confess.` brand wordmark
  const logoY = isStory ? 195 : 88;
  ctx.save();
  ctx.font = `800 ${isStory ? 54 : 42}px ${FONT_STACK}`;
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

  // 3. Elevated Editorial Center Card geometry
  const sideMargin = isStory ? 84 : 76;
  const cardX = sideMargin;
  const cardW = width - sideMargin * 2;
  const cardPadX = isStory ? 76 : 68;
  const cardRadius = isStory ? 58 : 48;

  const headerH = isStory ? 116 : 92;
  const footerH = isStory ? 98 : 76;
  const playerBlockH = story.isAudio ? (isStory ? 124 : 98) : 0;
  const playerGap = story.isAudio ? (isStory ? 44 : 28) : 0;
  const quoteH = isStory ? 66 : 46;

  // Measure summary to size the floating card harmoniously around the message
  const minCardH = isStory ? 680 : 500;
  const maxCardH = isStory ? 1110 : 620;
  const maxTextH = Math.max(
    180,
    maxCardH - headerH - footerH - playerBlockH - playerGap - quoteH - (isStory ? 120 : 88)
  );
  const textMaxW = cardW - cardPadX * 2;
  const layout = fitSummaryLayout(ctx, summary, textMaxW, maxTextH, isStory);
  const textBlockH = layout.lines.length * layout.lineHeight;

  const naturalCardH =
    headerH +
    quoteH +
    textBlockH +
    playerGap +
    playerBlockH +
    footerH +
    (isStory ? 118 : 84);
  const cardH = Math.max(minCardH, Math.min(maxCardH, naturalCardH));

  const cardTopMin = isStory ? 285 : 150;
  const cardBottomMax = isStory ? height - 390 : height - 252;
  const cardY = Math.round(cardTopMin + (cardBottomMax - cardTopMin - cardH) / 2);

  // Soft layered card shadow
  ctx.save();
  ctx.shadowColor = theme.cardShadow;
  ctx.shadowBlur = isStory ? 90 : 64;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = isStory ? 34 : 24;
  ctx.fillStyle = theme.cardBg;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fill();
  ctx.restore();

  // Crisp subtle hairline border on card
  ctx.save();
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.stroke();
  ctx.restore();

  // 4. Card Header: Category Icon + clean unboxed label (no heavy pill box)
  const headerCenterY = cardY + (isStory ? 78 : 62);
  const iconR = isStory ? 30 : 25;
  const iconSize = isStory ? 32 : 26;
  const labelText = story.isAudio ? `${theme.label}  ·  Vocal` : theme.label;

  ctx.save();
  ctx.font = `700 ${isStory ? 28 : 23}px ${FONT_STACK}`;
  const labelW = ctx.measureText(labelText).width;
  const groupGap = 18;
  const groupW = iconR * 2 + groupGap + labelW;
  const groupStartX = (width - groupW) / 2;

  ctx.fillStyle = theme.accentSoft;
  ctx.beginPath();
  ctx.arc(groupStartX + iconR, headerCenterY, iconR, 0, Math.PI * 2);
  ctx.fill();

  drawCategoryIcon(ctx, theme.key, groupStartX + iconR, headerCenterY, iconSize, theme.accent);

  ctx.fillStyle = theme.accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, groupStartX + iconR * 2 + groupGap, headerCenterY + 1);
  ctx.restore();

  // Subtle top hairline divider inside card
  const topDividerY = cardY + headerH + (isStory ? 18 : 12);
  ctx.save();
  ctx.strokeStyle = theme.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + cardPadX, topDividerY);
  ctx.lineTo(cardX + cardW - cardPadX, topDividerY);
  ctx.stroke();
  ctx.restore();

  // 5. Card Body: centered decorative quote mark + bold summary + optional horizontal audio bar
  const bodyTop = topDividerY + (isStory ? 28 : 20);
  const botDividerY = cardY + cardH - footerH;
  const bodyH = botDividerY - bodyTop;
  const contentH = quoteH + textBlockH + playerGap + playerBlockH;
  let curY = bodyTop + Math.max(8, (bodyH - contentH) / 2);

  // Elegant subtle open quote mark
  ctx.save();
  ctx.font = `800 ${isStory ? 118 : 88}px Georgia, serif`;
  ctx.fillStyle = theme.quoteMark;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('“', width / 2, curY - (isStory ? 22 : 16));
  ctx.restore();
  curY += quoteH;

  // Main confession text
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

  // Sleek Horizontal Vocal Player Strip (for audio stories)
  if (story.isAudio) {
    curY += playerGap;
    const playerW = Math.min(textMaxW, isStory ? 680 : 620);
    const playerH = playerBlockH;
    const playerX = (width - playerW) / 2;
    const playerY = curY;

    ctx.save();
    ctx.fillStyle = theme.playerBg;
    drawRoundedRect(ctx, playerX, playerY, playerW, playerH, playerH / 2);
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, playerX, playerY, playerW, playerH, playerH / 2);
    ctx.stroke();

    // Round play button on left
    const playR = isStory ? 38 : 31;
    const playCx = playerX + (playerH / 2);
    const playCy = playerY + playerH / 2;
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(playCx, playCy, playR, 0, Math.PI * 2);
    ctx.fill();

    const tri = playR * 0.36;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(playCx - tri * 0.55, playCy - tri);
    ctx.lineTo(playCx + tri * 1.15, playCy);
    ctx.lineTo(playCx - tri * 0.55, playCy + tri);
    ctx.closePath();
    ctx.fill();

    // Duration on right
    const durText = formatDuration(story.audioDurationSec || 42);
    ctx.font = `700 ${isStory ? 28 : 23}px ${FONT_STACK}`;
    ctx.fillStyle = theme.muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const durRightX = playerX + playerW - (isStory ? 36 : 28);
    ctx.fillText(durText, durRightX, playCy + 1);
    const durW = ctx.measureText(durText).width;

    // Waveform centered in middle area
    const waveStartX = playCx + playR + (isStory ? 28 : 22);
    const waveEndX = durRightX - durW - (isStory ? 28 : 22);
    const waveSpan = Math.max(120, waveEndX - waveStartX);
    const bars = (story.waveform && story.waveform.length >= 16
      ? story.waveform
      : makeWaveform(story.id, 30)
    ).slice(0, 30);
    const barGap = isStory ? 7 : 6;
    const barW = Math.max(4, (waveSpan - (bars.length - 1) * barGap) / bars.length);
    const maxBarH = isStory ? 52 : 42;

    for (let i = 0; i < bars.length; i++) {
      const amp = Math.max(0.2, Math.min(1, bars[i]));
      const bh = Math.round(amp * maxBarH);
      const bx = waveStartX + i * (barW + barGap);
      const by = playCy - bh / 2;
      ctx.fillStyle = i < Math.floor(bars.length * 0.44) ? theme.waveActive : theme.waveInactive;
      drawRoundedRect(ctx, bx, by, barW, bh, barW / 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Card Footer: Subtle hairline + anonymous / pseudo signature
  ctx.save();
  ctx.strokeStyle = theme.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + cardPadX, botDividerY);
  ctx.lineTo(cardX + cardW - cardPadX, botDividerY);
  ctx.stroke();

  ctx.font = `600 ${isStory ? 26 : 22}px ${FONT_STACK}`;
  ctx.fillStyle = theme.subtle;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(authorLabel, width / 2, botDividerY + footerH / 2);
  ctx.restore();

  // 7. Bottom Action Zone (below card)
  if (isStory) {
    // Story 1080×1920: Centered rounded CTA pill + link beneath
    const btnW = 540;
    const btnH = 104;
    const btnX = (width - btnW) / 2;
    const btnY = height - 304;

    ctx.save();
    ctx.shadowColor = theme.cardShadow;
    ctx.shadowBlur = 38;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = theme.buttonBg;
    drawRoundedRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.font = `700 33px ${FONT_STACK}`;
    ctx.fillStyle = theme.buttonText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Réponds anonymement', width / 2, btnY + btnH / 2 + 1);
    ctx.restore();

    const linkY = btnY + btnH + 46;
    ctx.save();
    const linkFontSize = displayLink.length > 28 ? 25 : 30;
    ctx.font = `700 ${linkFontSize}px ${FONT_STACK}`;
    ctx.fillStyle = theme.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayLink, width / 2, linkY);
    ctx.restore();
  } else {
    // Post 1080×1080: Balanced left CTA+link / right crisp QR frame
    const footerCenterY = cardY + cardH + (height - (cardY + cardH)) / 2;
    const btnW = 468;
    const btnH = 84;
    const btnX = cardX;
    const btnY = Math.round(footerCenterY - btnH / 2 - 18);

    ctx.save();
    ctx.shadowColor = theme.cardShadow;
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = theme.buttonBg;
    drawRoundedRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.font = `700 28px ${FONT_STACK}`;
    ctx.fillStyle = theme.buttonText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Réponds anonymement', btnX + btnW / 2, btnY + btnH / 2 + 1);

    const linkFontSize = displayLink.length > 28 ? 21 : 25;
    ctx.font = `700 ${linkFontSize}px ${FONT_STACK}`;
    ctx.fillStyle = theme.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(displayLink, btnX + 18, btnY + btnH + 18);
    ctx.restore();

    // QR Code neatly aligned to right edge of card
    try {
      const qrSize = 112;
      const qrPad = 12;
      const boxSize = qrSize + qrPad * 2;
      const qrX = cardX + cardW - boxSize;
      const qrY = Math.round(footerCenterY - boxSize / 2);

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
      ctx.shadowColor = theme.cardShadow;
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = theme.qrBg;
      drawRoundedRect(ctx, qrX, qrY, boxSize, boxSize, 22);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, qrX, qrY, boxSize, boxSize, 22);
      ctx.stroke();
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
