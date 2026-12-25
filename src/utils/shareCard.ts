import QRCode from 'qrcode';
import { LanguageCode, Story } from '../types';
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
  /** Enhanced visual styling tokens for the illustrated cards */
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  badgeIcon: string;
  ctaGradStart: string;
  ctaGradEnd: string;
  ctaArrowBg: string;
  ctaArrowColor: string;
  ctaBorder?: string;
  linkColor: string;
  linkAccent: string;
  logoColor: string;
  logoDot: string;
  dotsColor: string;
  avatarBg: string;
  avatarText: string;
  cardText: string;
  cardMuted: string;
  cardSubtle: string;
  cardHighlight: string;
  cardHighlightMode: 'underline' | 'marker' | 'none';
  cardHeartColor: string;
  quoteStyle: 'guillemets' | 'curly' | 'cjk' | 'none';
  cardIsLight: boolean;
}

export interface ShareLocaleStrings {
  lang: LanguageCode;
  isRtl: boolean;
  anonymous: string;
  vocal: string;
  replyCta: string;
  emptyFallback: string;
  confessionPrefix: string;
  vocalPrefix: string;
  metaJustNow: string;
  themes: Record<ShareCardThemeKey, string>;
  // Modal UI strings
  modalBadge: string;
  modalTitle: string;
  modalFormat: string;
  modalStoryLabel: string;
  modalPostLabel: string;
  modalCharsUnit: string;
  modalQrIncluded: string;
  modalWhatsApp: string;
  modalShareImage: string;
  modalDownload: string;
  modalCopyLink: string;
  modalCopied: string;
  modalClose: string;
  modalFootnote: string;
  modalPreviewAlt: string;
  notifyDownloadedTitle: string;
  notifyDownloadedSub: string;
  notifyShareFallbackSub: string;
  notifyWaCopiedTitle: string;
  notifyWaCopiedSub: string;
  notifyWaDownloadedTitle: string;
  notifyWaDownloadedSub: string;
  notifyLinkCopiedTitle: string;
}

const SHARE_STRINGS: Record<LanguageCode, ShareLocaleStrings> = {
  FR: {
    lang: 'FR',
    isRtl: false,
    anonymous: 'anonyme',
    vocal: 'vocal',
    replyCta: 'Réponds anonymement',
    emptyFallback: 'Une confession anonyme.',
    confessionPrefix: 'CONFESSION',
    vocalPrefix: 'VOCAL',
    metaJustNow: "à l'instant",
    themes: {
      amour: 'Amour',
      tristesse: 'Tristesse',
      famille: 'Famille',
      drole: 'Drôle',
      colere: 'Colère',
      secret: 'Secret',
      ecole_travail: 'Travail',
      autre: 'Autre',
    },
    modalBadge: 'Carte prête à poster',
    modalTitle: 'Partager en image',
    modalFormat: 'Format',
    modalStoryLabel: 'Story 9:16',
    modalPostLabel: 'Post 1:1',
    modalCharsUnit: 'car.',
    modalQrIncluded: 'QR inclus',
    modalWhatsApp: 'Partager sur WhatsApp',
    modalShareImage: "Partager l'image",
    modalDownload: 'Télécharger',
    modalCopyLink: 'Copier lien',
    modalCopied: 'Copié !',
    modalClose: 'Fermer',
    modalFootnote: "WhatsApp reçoit directement l'image PNG, sans texte ajouté.",
    modalPreviewAlt: 'Aperçu de la carte',
    notifyDownloadedTitle: 'Image téléchargée !',
    notifyDownloadedSub: 'PNG haute qualité',
    notifyShareFallbackSub: 'Partage-la directement depuis ta galerie',
    notifyWaCopiedTitle: 'Image copiée pour WhatsApp !',
    notifyWaCopiedSub: 'Colle-la directement dans ta discussion (Ctrl+V)',
    notifyWaDownloadedTitle: 'Image téléchargée pour WhatsApp !',
    notifyWaDownloadedSub: 'Ajoute cette image PNG dans ta discussion WhatsApp',
    notifyLinkCopiedTitle: 'Lien copié !',
  },
  EN: {
    lang: 'EN',
    isRtl: false,
    anonymous: 'anonymous',
    vocal: 'voice',
    replyCta: 'Reply anonymously',
    emptyFallback: 'An anonymous confession.',
    confessionPrefix: 'CONFESSION',
    vocalPrefix: 'VOICE',
    metaJustNow: 'just now',
    themes: {
      amour: 'Love',
      tristesse: 'Sad',
      famille: 'Family',
      drole: 'Funny',
      colere: 'Anger',
      secret: 'Secret',
      ecole_travail: 'Work',
      autre: 'Story',
    },
    modalBadge: 'Ready to post',
    modalTitle: 'Share as image',
    modalFormat: 'Format',
    modalStoryLabel: 'Story 9:16',
    modalPostLabel: 'Post 1:1',
    modalCharsUnit: 'chars',
    modalQrIncluded: 'QR included',
    modalWhatsApp: 'Share on WhatsApp',
    modalShareImage: 'Share image',
    modalDownload: 'Download',
    modalCopyLink: 'Copy link',
    modalCopied: 'Copied!',
    modalClose: 'Close',
    modalFootnote: 'WhatsApp receives the PNG image directly with no extra text.',
    modalPreviewAlt: 'Card preview',
    notifyDownloadedTitle: 'Image downloaded!',
    notifyDownloadedSub: 'High-quality PNG',
    notifyShareFallbackSub: 'Share it directly from your gallery',
    notifyWaCopiedTitle: 'Image copied for WhatsApp!',
    notifyWaCopiedSub: 'Paste it right into your chat (Ctrl+V)',
    notifyWaDownloadedTitle: 'Image downloaded for WhatsApp!',
    notifyWaDownloadedSub: 'Attach this PNG image in your WhatsApp chat',
    notifyLinkCopiedTitle: 'Link copied!',
  },
  ES: {
    lang: 'ES',
    isRtl: false,
    anonymous: 'anónimo',
    vocal: 'audio',
    replyCta: 'Responde anónimamente',
    emptyFallback: 'Una confesión anónima.',
    confessionPrefix: 'CONFESIÓN',
    vocalPrefix: 'AUDIO',
    metaJustNow: 'ahora',
    themes: {
      amour: 'Amor',
      tristesse: 'Tristeza',
      famille: 'Familia',
      drole: 'Humor',
      colere: 'Rabia',
      secret: 'Secreto',
      ecole_travail: 'Trabajo',
      autre: 'Otro',
    },
    modalBadge: 'Tarjeta lista para subir',
    modalTitle: 'Compartir como imagen',
    modalFormat: 'Formato',
    modalStoryLabel: 'Historia 9:16',
    modalPostLabel: 'Post 1:1',
    modalCharsUnit: 'car.',
    modalQrIncluded: 'QR incluido',
    modalWhatsApp: 'Compartir en WhatsApp',
    modalShareImage: 'Compartir imagen',
    modalDownload: 'Descargar',
    modalCopyLink: 'Copiar enlace',
    modalCopied: '¡Copiado!',
    modalClose: 'Cerrar',
    modalFootnote: 'WhatsApp recibe directamente la imagen PNG, sin texto extra.',
    modalPreviewAlt: 'Vista previa de la tarjeta',
    notifyDownloadedTitle: '¡Imagen descargada!',
    notifyDownloadedSub: 'PNG de alta calidad',
    notifyShareFallbackSub: 'Compártela directamente desde tu galería',
    notifyWaCopiedTitle: '¡Imagen copiada para WhatsApp!',
    notifyWaCopiedSub: 'Pégala directamente en tu chat (Ctrl+V)',
    notifyWaDownloadedTitle: '¡Imagen descargada para WhatsApp!',
    notifyWaDownloadedSub: 'Adjunta esta imagen PNG en tu chat de WhatsApp',
    notifyLinkCopiedTitle: '¡Enlace copiado!',
  },
  PT: {
    lang: 'PT',
    isRtl: false,
    anonymous: 'anônimo',
    vocal: 'áudio',
    replyCta: 'Responda anonimamente',
    emptyFallback: 'Uma confissão anônima.',
    confessionPrefix: 'CONFISSÃO',
    vocalPrefix: 'ÁUDIO',
    metaJustNow: 'agora',
    themes: {
      amour: 'Amor',
      tristesse: 'Tristeza',
      famille: 'Família',
      drole: 'Humor',
      colere: 'Raiva',
      secret: 'Segredo',
      ecole_travail: 'Trabalho',
      autre: 'Outro',
    },
    modalBadge: 'Cartão pronto para postar',
    modalTitle: 'Compartilhar em imagem',
    modalFormat: 'Formato',
    modalStoryLabel: 'Story 9:16',
    modalPostLabel: 'Post 1:1',
    modalCharsUnit: 'car.',
    modalQrIncluded: 'QR incluído',
    modalWhatsApp: 'Compartilhar no WhatsApp',
    modalShareImage: 'Compartilhar imagem',
    modalDownload: 'Baixar',
    modalCopyLink: 'Copiar link',
    modalCopied: 'Copiado!',
    modalClose: 'Fechar',
    modalFootnote: 'O WhatsApp recebe diretamente a imagem PNG, sem texto extra.',
    modalPreviewAlt: 'Prévia do cartão',
    notifyDownloadedTitle: 'Imagem baixada!',
    notifyDownloadedSub: 'PNG em alta qualidade',
    notifyShareFallbackSub: 'Compartilhe direto da sua galeria',
    notifyWaCopiedTitle: 'Imagem copiada para o WhatsApp!',
    notifyWaCopiedSub: 'Cole diretamente na sua conversa (Ctrl+V)',
    notifyWaDownloadedTitle: 'Imagem baixada para o WhatsApp!',
    notifyWaDownloadedSub: 'Anexe esta imagem PNG na sua conversa',
    notifyLinkCopiedTitle: 'Link copiado!',
  },
  AR: {
    lang: 'AR',
    isRtl: true,
    anonymous: 'مجهول',
    vocal: 'صوتي',
    replyCta: 'رد بشكل مجهول',
    emptyFallback: 'اعتراف مجهول.',
    confessionPrefix: 'اعتراف',
    vocalPrefix: 'تسجيل',
    metaJustNow: 'الآن',
    themes: {
      amour: 'حب',
      tristesse: 'حزن',
      famille: 'عائلة',
      drole: 'مضحك',
      colere: 'غضب',
      secret: 'سر',
      ecole_travail: 'عمل',
      autre: 'قصة',
    },
    modalBadge: 'بطاقة جاهزة للنشر',
    modalTitle: 'مشاركة كصورة',
    modalFormat: 'المقاس',
    modalStoryLabel: 'ستوري 9:16',
    modalPostLabel: 'منشور 1:1',
    modalCharsUnit: 'حرف',
    modalQrIncluded: 'رمز QR',
    modalWhatsApp: 'مشاركة على واتساب',
    modalShareImage: 'مشاركة الصورة',
    modalDownload: 'تحميل',
    modalCopyLink: 'نسخ الرابط',
    modalCopied: 'تم النسخ!',
    modalClose: 'إغلاق',
    modalFootnote: 'يستقبل واتساب صورة PNG مباشرة بدون نص إضافي.',
    modalPreviewAlt: 'معاينة البطاقة',
    notifyDownloadedTitle: 'تم تحميل الصورة!',
    notifyDownloadedSub: 'PNG عالية الجودة',
    notifyShareFallbackSub: 'شاركها مباشرة من معرض الصور',
    notifyWaCopiedTitle: 'تم نسخ الصورة لواتساب!',
    notifyWaCopiedSub: 'الصقها مباشرة في المحادثة (Ctrl+V)',
    notifyWaDownloadedTitle: 'تم تحميل الصورة لواتساب!',
    notifyWaDownloadedSub: 'أرفق هذه الصورة داخل المحادثة',
    notifyLinkCopiedTitle: 'تم نسخ الرابط!',
  },
  ZH: {
    lang: 'ZH',
    isRtl: false,
    anonymous: '匿名',
    vocal: '语音',
    replyCta: '匿名回复',
    emptyFallback: '一段匿名倾诉。',
    confessionPrefix: '倾诉',
    vocalPrefix: '语音',
    metaJustNow: '刚刚',
    themes: {
      amour: '爱情',
      tristesse: '难过',
      famille: '家庭',
      drole: '搞笑',
      colere: '愤怒',
      secret: '秘密',
      ecole_travail: '职场',
      autre: '故事',
    },
    modalBadge: '图片已就绪',
    modalTitle: '分享图片卡片',
    modalFormat: '尺寸',
    modalStoryLabel: '快拍 9:16',
    modalPostLabel: '动态 1:1',
    modalCharsUnit: '字',
    modalQrIncluded: '含二维码',
    modalWhatsApp: '分享至 WhatsApp',
    modalShareImage: '分享图片',
    modalDownload: '下载图片',
    modalCopyLink: '复制链接',
    modalCopied: '已复制！',
    modalClose: '关闭',
    modalFootnote: 'WhatsApp 将直接收到高清 PNG 图片，不附带多余文字。',
    modalPreviewAlt: '卡片预览',
    notifyDownloadedTitle: '图片已下载！',
    notifyDownloadedSub: '高清 PNG 格式',
    notifyShareFallbackSub: '可直接从相册分享给好友',
    notifyWaCopiedTitle: '已复制图片！',
    notifyWaCopiedSub: '直接在聊天框粘贴即可 (Ctrl+V)',
    notifyWaDownloadedTitle: '已为 WhatsApp 下载图片！',
    notifyWaDownloadedSub: '请在聊天中发送这张 PNG 图片',
    notifyLinkCopiedTitle: '链接已复制！',
  },
};

export function normalizeShareLang(lang?: string | null): LanguageCode {
  const code = String(lang || '').trim().toUpperCase();
  if (code === 'FR' || code === 'EN' || code === 'ES' || code === 'PT' || code === 'AR' || code === 'ZH') {
    return code;
  }
  return 'FR';
}

export function getShareUiStrings(lang?: string | null): ShareLocaleStrings {
  return SHARE_STRINGS[normalizeShareLang(lang)];
}

export function getShareThemeLabel(key: ShareCardThemeKey, lang?: string | null): string {
  return getShareUiStrings(lang).themes[key];
}

export const SHARE_CARD_THEMES: Record<ShareCardThemeKey, ShareCardTheme> = {
  tristesse: {
    key: 'tristesse',
    label: 'Tristesse',
    bg: '#0E1A36',
    bgStart: '#030816',
    bgMid: '#13244A',
    bgEnd: '#070F22',
    glowA: 'rgba(130, 178, 255, 0.34)',
    glowB: 'rgba(205, 224, 255, 0.55)',
    cardBg: 'rgba(186, 206, 238, 0.48)',
    cardBorder: 'rgba(218, 232, 255, 0.58)',
    cardShadow: 'rgba(2, 8, 28, 0.52)',
    text: '#F7FAFF',
    muted: 'rgba(226, 238, 255, 0.85)',
    subtle: 'rgba(208, 224, 255, 0.65)',
    divider: 'rgba(255, 255, 255, 0.16)',
    buttonBg: '#2563EB',
    buttonText: '#FFFFFF',
    accent: '#60A5FA',
    accentSoft: 'rgba(96, 165, 250, 0.22)',
    quoteMark: '#3B6FD4',
    playerBg: 'rgba(255, 255, 255, 0.34)',
    waveInactive: 'rgba(15, 27, 61, 0.22)',
    waveActive: '#1E54C8',
    qrBg: '#FFFFFF',
    qrFg: '#0C152B',
    isDark: true,
    badgeBg: 'rgba(10, 20, 46, 0.68)',
    badgeBorder: 'rgba(186, 212, 255, 0.55)',
    badgeText: '#F0F6FF',
    badgeIcon: '#BFD8FF',
    ctaGradStart: '#1D59D6',
    ctaGradEnd: '#4A89FF',
    ctaArrowBg: '#FFFFFF',
    ctaArrowColor: '#1E5BD7',
    linkColor: 'rgba(235, 243, 255, 0.92)',
    linkAccent: '#8B9EFF',
    logoColor: '#FFFFFF',
    logoDot: '#FF2E7A',
    dotsColor: 'rgba(232, 242, 255, 0.8)',
    avatarBg: 'rgba(116, 146, 194, 0.72)',
    avatarText: '#FFFFFF',
    cardText: '#111E3F',
    cardMuted: 'rgba(17, 30, 63, 0.74)',
    cardSubtle: 'rgba(17, 30, 63, 0.6)',
    cardHighlight: 'rgba(59, 111, 212, 0.45)',
    cardHighlightMode: 'underline',
    cardHeartColor: '#1A2D5C',
    quoteStyle: 'none',
    cardIsLight: true,
  },
  famille: {
    key: 'famille',
    label: 'Famille',
    bg: '#FFD8BD',
    bgStart: '#FFF2E6',
    bgMid: '#FFD6B8',
    bgEnd: '#FFB385',
    glowA: 'rgba(255, 130, 82, 0.34)',
    glowB: 'rgba(255, 255, 255, 0.85)',
    cardBg: 'rgba(255, 248, 242, 0.78)',
    cardBorder: 'rgba(255, 255, 255, 0.88)',
    cardShadow: 'rgba(172, 78, 36, 0.16)',
    text: '#2B160C',
    muted: 'rgba(43, 22, 12, 0.68)',
    subtle: 'rgba(43, 22, 12, 0.5)',
    divider: 'rgba(232, 114, 68, 0.14)',
    buttonBg: '#FFFFFF',
    buttonText: '#E26230',
    accent: '#E26230',
    accentSoft: 'rgba(244, 114, 66, 0.16)',
    quoteMark: 'rgba(244, 114, 66, 0.4)',
    playerBg: 'rgba(255, 255, 255, 0.62)',
    waveInactive: 'rgba(234, 120, 74, 0.36)',
    waveActive: '#EE6742',
    qrBg: '#FFFFFF',
    qrFg: '#2B160C',
    isDark: false,
    badgeBg: 'rgba(255, 250, 245, 0.92)',
    badgeBorder: 'rgba(235, 134, 88, 0.55)',
    badgeText: '#D65C2E',
    badgeIcon: '#E86E3E',
    ctaGradStart: '#FFFFFF',
    ctaGradEnd: '#FFF7F2',
    ctaArrowBg: '#EB6D3B',
    ctaArrowColor: '#FFFFFF',
    ctaBorder: 'rgba(255, 255, 255, 0.95)',
    linkColor: 'rgba(58, 28, 14, 0.82)',
    linkAccent: '#C94E22',
    logoColor: '#190F0B',
    logoDot: '#F07167',
    dotsColor: '#2B160C',
    avatarBg: 'rgba(255, 200, 168, 0.9)',
    avatarText: '#FFFFFF',
    cardText: '#3A1E11',
    cardMuted: 'rgba(58, 30, 17, 0.72)',
    cardSubtle: 'rgba(58, 30, 17, 0.56)',
    cardHighlight: 'rgba(244, 130, 78, 0.28)',
    cardHighlightMode: 'none',
    cardHeartColor: '#D65C2E',
    quoteStyle: 'guillemets',
    cardIsLight: true,
  },
  drole: {
    key: 'drole',
    label: 'Drôle',
    bg: '#FFD60A',
    bgStart: '#FFE124',
    bgMid: '#FFD400',
    bgEnd: '#FFC700',
    glowA: 'rgba(255, 245, 160, 0.55)',
    glowB: 'rgba(255, 195, 0, 0.35)',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(18, 18, 18, 0.14)',
    cardShadow: 'rgba(40, 28, 0, 0.22)',
    text: '#111111',
    muted: 'rgba(17, 17, 17, 0.78)',
    subtle: 'rgba(17, 17, 17, 0.56)',
    divider: 'rgba(17, 17, 17, 0.1)',
    buttonBg: '#0B0B0B',
    buttonText: '#FFFFFF',
    accent: '#D97706',
    accentSoft: 'rgba(255, 214, 10, 0.35)',
    quoteMark: '#FF5B6B',
    playerBg: '#FFF7CC',
    waveInactive: 'rgba(17, 17, 17, 0.18)',
    waveActive: '#111111',
    qrBg: '#FFFFFF',
    qrFg: '#111111',
    isDark: false,
    badgeBg: '#FFFFFF',
    badgeBorder: '#1A1A1A',
    badgeText: '#111111',
    badgeIcon: '#111111',
    ctaGradStart: '#141414',
    ctaGradEnd: '#050505',
    ctaArrowBg: 'transparent',
    ctaArrowColor: '#FFFFFF',
    ctaBorder: 'rgba(255, 255, 255, 0.12)',
    linkColor: '#141414',
    linkAccent: '#FF2E7A',
    logoColor: '#0A0A0A',
    logoDot: '#FF2E7A',
    dotsColor: '#FFFFFF',
    avatarBg: '#FFE26A',
    avatarText: '#FFFFFF',
    cardText: '#111111',
    cardMuted: 'rgba(17, 17, 17, 0.72)',
    cardSubtle: 'rgba(17, 17, 17, 0.56)',
    cardHighlight: '#FFE44D',
    cardHighlightMode: 'marker',
    cardHeartColor: '#111111',
    quoteStyle: 'none',
    cardIsLight: true,
  },
  amour: {
    key: 'amour',
    label: 'Amour',
    bg: '#FFC4DC',
    bgStart: '#FFE5F0',
    bgMid: '#FFBDDA',
    bgEnd: '#F892BF',
    glowA: 'rgba(255, 46, 122, 0.32)',
    glowB: 'rgba(255, 255, 255, 0.85)',
    cardBg: 'rgba(255, 248, 252, 0.82)',
    cardBorder: 'rgba(255, 255, 255, 0.92)',
    cardShadow: 'rgba(165, 20, 82, 0.2)',
    text: '#2B0D1A',
    muted: 'rgba(43, 13, 26, 0.68)',
    subtle: 'rgba(43, 13, 26, 0.5)',
    divider: 'rgba(255, 46, 122, 0.14)',
    buttonBg: '#F0266F',
    buttonText: '#FFFFFF',
    accent: '#F0266F',
    accentSoft: 'rgba(240, 38, 111, 0.14)',
    quoteMark: 'rgba(240, 38, 111, 0.42)',
    playerBg: 'rgba(255, 255, 255, 0.68)',
    waveInactive: 'rgba(240, 38, 111, 0.25)',
    waveActive: '#F0266F',
    qrBg: '#FFFFFF',
    qrFg: '#2B0D1A',
    isDark: false,
    badgeBg: 'rgba(255, 250, 252, 0.94)',
    badgeBorder: 'rgba(240, 38, 111, 0.45)',
    badgeText: '#D81B60',
    badgeIcon: '#F0266F',
    ctaGradStart: '#F0266F',
    ctaGradEnd: '#FF5D9E',
    ctaArrowBg: '#FFFFFF',
    ctaArrowColor: '#E11D64',
    linkColor: 'rgba(56, 14, 34, 0.86)',
    linkAccent: '#C8165A',
    logoColor: '#1E0913',
    logoDot: '#FF2E7A',
    dotsColor: '#2B0D1A',
    avatarBg: 'rgba(255, 166, 204, 0.92)',
    avatarText: '#FFFFFF',
    cardText: '#2A0C19',
    cardMuted: 'rgba(42, 12, 25, 0.72)',
    cardSubtle: 'rgba(42, 12, 25, 0.56)',
    cardHighlight: 'rgba(240, 38, 111, 0.34)',
    cardHighlightMode: 'underline',
    cardHeartColor: '#E11D64',
    quoteStyle: 'guillemets',
    cardIsLight: true,
  },
  secret: {
    key: 'secret',
    label: 'Secret',
    bg: '#1B0E36',
    bgStart: '#0D061F',
    bgMid: '#24124A',
    bgEnd: '#120826',
    glowA: 'rgba(192, 132, 252, 0.36)',
    glowB: 'rgba(255, 46, 122, 0.22)',
    cardBg: 'rgba(44, 24, 82, 0.58)',
    cardBorder: 'rgba(216, 180, 254, 0.38)',
    cardShadow: 'rgba(4, 2, 16, 0.55)',
    text: '#FAF6FF',
    muted: 'rgba(235, 224, 255, 0.84)',
    subtle: 'rgba(216, 198, 250, 0.62)',
    divider: 'rgba(255, 255, 255, 0.14)',
    buttonBg: '#FFFFFF',
    buttonText: '#211044',
    accent: '#C084FC',
    accentSoft: 'rgba(192, 132, 252, 0.22)',
    quoteMark: 'rgba(216, 180, 254, 0.45)',
    playerBg: 'rgba(255, 255, 255, 0.1)',
    waveInactive: 'rgba(255, 255, 255, 0.26)',
    waveActive: '#C084FC',
    qrBg: '#FFFFFF',
    qrFg: '#1E0E3B',
    isDark: true,
    badgeBg: 'rgba(24, 12, 52, 0.72)',
    badgeBorder: 'rgba(216, 180, 254, 0.5)',
    badgeText: '#F3E8FF',
    badgeIcon: '#D8B4FE',
    ctaGradStart: '#7C3AED',
    ctaGradEnd: '#C026D3',
    ctaArrowBg: '#FFFFFF',
    ctaArrowColor: '#6D28D9',
    linkColor: 'rgba(243, 232, 255, 0.9)',
    linkAccent: '#D8B4FE',
    logoColor: '#FFFFFF',
    logoDot: '#FF2E7A',
    dotsColor: 'rgba(235, 224, 255, 0.8)',
    avatarBg: 'rgba(168, 120, 240, 0.55)',
    avatarText: '#FFFFFF',
    cardText: '#FAF5FF',
    cardMuted: 'rgba(235, 224, 255, 0.8)',
    cardSubtle: 'rgba(216, 198, 250, 0.65)',
    cardHighlight: 'rgba(192, 132, 252, 0.55)',
    cardHighlightMode: 'underline',
    cardHeartColor: '#E9D5FF',
    quoteStyle: 'curly',
    cardIsLight: false,
  },
  colere: {
    key: 'colere',
    label: 'Colère',
    bg: '#FCA5A5',
    bgStart: '#FEE2E2',
    bgMid: '#F87171',
    bgEnd: '#991B1B',
    glowA: 'rgba(220, 38, 38, 0.35)',
    glowB: 'rgba(255, 240, 235, 0.75)',
    cardBg: 'rgba(255, 250, 248, 0.9)',
    cardBorder: 'rgba(255, 255, 255, 0.92)',
    cardShadow: 'rgba(100, 12, 12, 0.28)',
    text: '#230808',
    muted: 'rgba(35, 8, 8, 0.72)',
    subtle: 'rgba(35, 8, 8, 0.54)',
    divider: 'rgba(185, 28, 28, 0.14)',
    buttonBg: '#7F1D1D',
    buttonText: '#FFFFFF',
    accent: '#DC2626',
    accentSoft: 'rgba(220, 38, 38, 0.14)',
    quoteMark: 'rgba(220, 38, 38, 0.35)',
    playerBg: 'rgba(255, 240, 240, 0.8)',
    waveInactive: 'rgba(185, 28, 28, 0.22)',
    waveActive: '#DC2626',
    qrBg: '#FFFFFF',
    qrFg: '#230808',
    isDark: false,
    badgeBg: 'rgba(255, 250, 248, 0.94)',
    badgeBorder: 'rgba(185, 28, 28, 0.45)',
    badgeText: '#991B1B',
    badgeIcon: '#DC2626',
    ctaGradStart: '#7F1D1D',
    ctaGradEnd: '#DC2626',
    ctaArrowBg: '#FFFFFF',
    ctaArrowColor: '#991B1B',
    linkColor: 'rgba(255, 245, 245, 0.94)',
    linkAccent: '#FDE68A',
    logoColor: '#1E0808',
    logoDot: '#DC2626',
    dotsColor: '#FFFFFF',
    avatarBg: 'rgba(252, 165, 165, 0.9)',
    avatarText: '#FFFFFF',
    cardText: '#260A0A',
    cardMuted: 'rgba(38, 10, 10, 0.74)',
    cardSubtle: 'rgba(38, 10, 10, 0.56)',
    cardHighlight: 'rgba(220, 38, 38, 0.34)',
    cardHighlightMode: 'underline',
    cardHeartColor: '#991B1B',
    quoteStyle: 'none',
    cardIsLight: true,
  },
  ecole_travail: {
    key: 'ecole_travail',
    label: 'Travail',
    bg: '#B8EAD0',
    bgStart: '#E8FBF1',
    bgMid: '#B5E8CC',
    bgEnd: '#77C99E',
    glowA: 'rgba(16, 148, 92, 0.26)',
    glowB: 'rgba(255, 255, 255, 0.85)',
    cardBg: 'rgba(255, 255, 255, 0.88)',
    cardBorder: 'rgba(255, 255, 255, 0.95)',
    cardShadow: 'rgba(10, 74, 44, 0.16)',
    text: '#092417',
    muted: 'rgba(9, 36, 23, 0.68)',
    subtle: 'rgba(9, 36, 23, 0.52)',
    divider: 'rgba(16, 128, 72, 0.14)',
    buttonBg: '#0B5D38',
    buttonText: '#FFFFFF',
    accent: '#0E7A48',
    accentSoft: 'rgba(14, 122, 72, 0.14)',
    quoteMark: 'rgba(14, 122, 72, 0.36)',
    playerBg: 'rgba(235, 252, 243, 0.8)',
    waveInactive: 'rgba(14, 122, 72, 0.22)',
    waveActive: '#0E7A48',
    qrBg: '#FFFFFF',
    qrFg: '#092417',
    isDark: false,
    badgeBg: 'rgba(255, 255, 255, 0.94)',
    badgeBorder: 'rgba(14, 122, 72, 0.45)',
    badgeText: '#0A5E37',
    badgeIcon: '#0E7A48',
    ctaGradStart: '#0A5E37',
    ctaGradEnd: '#16A364',
    ctaArrowBg: '#FFFFFF',
    ctaArrowColor: '#0A5E37',
    linkColor: 'rgba(10, 40, 26, 0.86)',
    linkAccent: '#0A5E37',
    logoColor: '#0A2217',
    logoDot: '#FF2E7A',
    dotsColor: '#0A2217',
    avatarBg: 'rgba(134, 214, 174, 0.9)',
    avatarText: '#FFFFFF',
    cardText: '#0D261A',
    cardMuted: 'rgba(13, 38, 26, 0.72)',
    cardSubtle: 'rgba(13, 38, 26, 0.56)',
    cardHighlight: 'rgba(22, 163, 100, 0.32)',
    cardHighlightMode: 'underline',
    cardHeartColor: '#0E7A48',
    quoteStyle: 'guillemets',
    cardIsLight: true,
  },
  autre: {
    key: 'autre',
    label: 'Autre',
    bg: '#EEDCE8',
    bgStart: '#F9F0F6',
    bgMid: '#E9D2E6',
    bgEnd: '#D4B9E0',
    glowA: 'rgba(255, 46, 122, 0.18)',
    glowB: 'rgba(255, 255, 255, 0.88)',
    cardBg: 'rgba(255, 255, 255, 0.86)',
    cardBorder: 'rgba(255, 255, 255, 0.95)',
    cardShadow: 'rgba(60, 24, 62, 0.16)',
    text: '#160D1A',
    muted: 'rgba(22, 13, 26, 0.68)',
    subtle: 'rgba(22, 13, 26, 0.5)',
    divider: 'rgba(22, 13, 26, 0.1)',
    buttonBg: '#160D1A',
    buttonText: '#FFFFFF',
    accent: '#E11D64',
    accentSoft: 'rgba(255, 46, 122, 0.12)',
    quoteMark: 'rgba(255, 46, 122, 0.35)',
    playerBg: 'rgba(250, 242, 248, 0.85)',
    waveInactive: 'rgba(22, 13, 26, 0.18)',
    waveActive: '#FF2E7A',
    qrBg: '#FFFFFF',
    qrFg: '#160D1A',
    isDark: false,
    badgeBg: 'rgba(255, 255, 255, 0.94)',
    badgeBorder: 'rgba(22, 13, 26, 0.25)',
    badgeText: '#1D1024',
    badgeIcon: '#FF2E7A',
    ctaGradStart: '#1D1024',
    ctaGradEnd: '#351D42',
    ctaArrowBg: '#FF2E7A',
    ctaArrowColor: '#FFFFFF',
    linkColor: 'rgba(28, 16, 36, 0.85)',
    linkAccent: '#D81B60',
    logoColor: '#160D1A',
    logoDot: '#FF2E7A',
    dotsColor: '#160D1A',
    avatarBg: 'rgba(226, 180, 214, 0.9)',
    avatarText: '#FFFFFF',
    cardText: '#1B1022',
    cardMuted: 'rgba(27, 16, 34, 0.72)',
    cardSubtle: 'rgba(27, 16, 34, 0.56)',
    cardHighlight: 'rgba(255, 46, 122, 0.3)',
    cardHighlightMode: 'underline',
    cardHeartColor: '#E11D64',
    quoteStyle: 'curly',
    cardIsLight: true,
  },
};

function hasCjk(text: string): boolean {
  return /[\u3000-\u9fff\uf900-\ufaff\u3040-\u30ff]/.test(text);
}

/** Build a clean summary (max 180 chars for Latin/Arabic, 120 for CJK) without cutting words. */
export function buildShareSummary(
  text: string,
  fallbackTitle?: string,
  lang?: string | null
): string {
  const strings = getShareUiStrings(lang);
  const clean = (text || fallbackTitle || '').replace(/\s+/g, ' ').trim();
  if (!clean) return strings.emptyFallback;

  const isCjk = hasCjk(clean) || normalizeShareLang(lang) === 'ZH';
  const maxLen = isCjk ? 110 : 180;
  if (clean.length <= maxLen) return clean;

  const limit = maxLen - 1;
  const slice = clean.slice(0, limit);

  if (isCjk) {
    const cjkStop = Math.max(
      slice.lastIndexOf('。'),
      slice.lastIndexOf('！'),
      slice.lastIndexOf('？'),
      slice.lastIndexOf('；')
    );
    if (cjkStop >= 28) return slice.slice(0, cjkStop + 1).trim();
    const cjkComma = Math.max(slice.lastIndexOf('，'), slice.lastIndexOf('、'));
    if (cjkComma >= 45) return `${slice.slice(0, cjkComma).trim()}…`;
    return `${slice.trim()}…`;
  }

  const sentenceMatch = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
    slice.lastIndexOf('؟ '),
    slice.lastIndexOf('… ')
  );
  if (sentenceMatch >= 55) return slice.slice(0, sentenceMatch + 1).trim();
  if (/[.!?؟…]$/.test(slice)) return slice.trim();

  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\u060C\s\-–—]+$/, '').trim()}…`;
}

/** Resolve the exact visual theme from the story's already-classified category/emotion. */
export function resolveShareCardTheme(story: Story): ShareCardTheme {
  const detected = (story.detectedCategory || '').toLowerCase();
  const emotion = (story.emotion || '').toLowerCase();

  if (emotion === 'colère' || emotion === 'colere') return SHARE_CARD_THEMES.colere;
  if (detected === 'amour') return SHARE_CARD_THEMES.amour;
  if (detected === 'famille') return SHARE_CARD_THEMES.famille;
  if (detected === 'drôle' || detected === 'drole') return SHARE_CARD_THEMES.drole;
  if (detected === 'triste' || detected === 'tristesse') return SHARE_CARD_THEMES.tristesse;
  if (detected === 'secret' || detected === 'secrets') return SHARE_CARD_THEMES.secret;
  if (detected === 'école' || detected === 'ecole' || detected === 'travail') {
    return SHARE_CARD_THEMES.ecole_travail;
  }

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

/** Canonical display link shown at the bottom of the card (`confess.website`). */
export function getShareDisplayLink(story: Story): string {
  if (story.isAudio) {
    return `confess.website/histoire/${story.id}`;
  }
  if (story.isAnonymous) {
    return 'confess.website';
  }
  const slug = slugifyPseudo(story.author || '');
  return slug ? `confess.website/${slug}` : 'confess.website';
}

/** Real shareable URL for clipboard, native share, and QR code. */
export function getShareActionUrl(story: Story): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://www.confess.website';
  return `${origin}/histoire/${story.id}`;
}

export function getShareAuthorLabel(story: Story, lang?: string | null): string {
  const strings = getShareUiStrings(lang ?? story.lang);
  return story.isAnonymous ? strings.anonymous : story.author || strings.anonymous;
}

function getStoryReactionTotal(story: Story): number {
  const r = story.reactions;
  const sum =
    (r?.love || 0) + (r?.laugh || 0) + (r?.sad || 0) + (r?.hug || 0) + (story.meTooCount || 0);
  return Math.max(0, Math.round(sum));
}

function formatCompactCount(count: number): string {
  if (count >= 10000) return `${(count / 1000).toFixed(0)}k`;
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(count);
}

// ── Deterministic PRNG for stable organic art ───────────────────────────────
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ── Canvas drawing primitives ───────────────────────────────────────────────

const FONT_STACK =
  '"Bricolage Grotesque", "Plus Jakarta Sans", "Noto Sans Arabic", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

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

function drawHeartPath(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.72);
  ctx.bezierCurveTo(-s * 1.0, s * 0.14, -s * 1.0, -s * 0.74, -s * 0.44, -s * 0.74);
  ctx.bezierCurveTo(-s * 0.12, -s * 0.74, 0, -s * 0.44, 0, -s * 0.3);
  ctx.bezierCurveTo(0, -s * 0.44, s * 0.12, -s * 0.74, s * 0.44, -s * 0.74);
  ctx.bezierCurveTo(s * 1.0, -s * 0.74, s * 1.0, s * 0.14, 0, s * 0.72);
  ctx.closePath();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  outline = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  const ir = r * 0.28;
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const mid = ang + Math.PI / 4;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    ctx.quadraticCurveTo(Math.cos(mid) * ir * 0.5, Math.sin(mid) * ir * 0.5, Math.cos(mid) * ir, Math.sin(mid) * ir);
  }
  ctx.closePath();
  if (outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.5, r * 0.12);
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawDoodleStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rotation: number,
  strokeColor: string,
  fillColor?: string,
  lineWidth = 4
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  const inner = r * 0.46;
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : inner;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawBrokenHeartDoodle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth = 3
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawHeartPath(ctx, size / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.16);
  ctx.lineTo(-size * 0.08, 0);
  ctx.lineTo(size * 0.07, size * 0.1);
  ctx.lineTo(-size * 0.04, size * 0.28);
  ctx.stroke();
  ctx.restore();
}

function drawHouseHeartDoodle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth = 3.5
) {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Roof
  ctx.beginPath();
  ctx.moveTo(-s * 0.92, -s * 0.08);
  ctx.lineTo(0, -s * 0.85);
  ctx.lineTo(s * 0.92, -s * 0.08);
  ctx.stroke();
  // Walls
  ctx.beginPath();
  ctx.moveTo(-s * 0.68, -s * 0.12);
  ctx.lineTo(-s * 0.68, s * 0.78);
  ctx.lineTo(s * 0.68, s * 0.78);
  ctx.lineTo(s * 0.68, -s * 0.12);
  ctx.stroke();
  // Heart inside
  ctx.save();
  ctx.translate(0, s * 0.22);
  drawHeartPath(ctx, s * 0.34);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.38;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawFamilyDoodle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth = 3.5
) {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left parent
  ctx.beginPath();
  ctx.arc(-s * 0.62, -s * 0.45, s * 0.18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.86, s * 0.15);
  ctx.quadraticCurveTo(-s * 0.62, -s * 0.22, -s * 0.38, s * 0.12);
  ctx.moveTo(-s * 0.76, s * 0.15);
  ctx.lineTo(-s * 0.76, s * 0.78);
  ctx.moveTo(-s * 0.48, s * 0.15);
  ctx.lineTo(-s * 0.48, s * 0.78);
  ctx.stroke();

  // Child middle
  ctx.beginPath();
  ctx.arc(0, -s * 0.08, s * 0.13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.2);
  ctx.quadraticCurveTo(0, s * 0.05, s * 0.34, s * 0.2);
  ctx.moveTo(-s * 0.14, s * 0.32);
  ctx.lineTo(-s * 0.14, s * 0.78);
  ctx.moveTo(s * 0.14, s * 0.32);
  ctx.lineTo(s * 0.14, s * 0.78);
  ctx.stroke();

  // Right parent
  ctx.beginPath();
  ctx.arc(s * 0.62, -s * 0.45, s * 0.18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.38, s * 0.12);
  ctx.quadraticCurveTo(s * 0.62, -s * 0.22, s * 0.86, s * 0.15);
  ctx.moveTo(s * 0.48, s * 0.15);
  ctx.lineTo(s * 0.48, s * 0.78);
  ctx.moveTo(s * 0.76, s * 0.15);
  ctx.lineTo(s * 0.76, s * 0.78);
  ctx.stroke();

  ctx.restore();
}

function drawLaughSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // White die-cut sticker border + soft shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Yellow glossy face
  const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.3, radius * 0.1, 0, 0, radius);
  grad.addColorStop(0, '#FFF176');
  grad.addColorStop(0.7, '#FFD60A');
  grad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#141414';
  ctx.lineWidth = Math.max(4, radius * 0.08);
  ctx.stroke();

  // Happy squinted eyes > <
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(5, radius * 0.1);
  // Left >
  ctx.beginPath();
  ctx.moveTo(-radius * 0.56, -radius * 0.34);
  ctx.lineTo(-radius * 0.24, -radius * 0.16);
  ctx.lineTo(-radius * 0.56, -radius * 0.02);
  ctx.stroke();
  // Right <
  ctx.beginPath();
  ctx.moveTo(radius * 0.56, -radius * 0.34);
  ctx.lineTo(radius * 0.24, -radius * 0.16);
  ctx.lineTo(radius * 0.56, -radius * 0.02);
  ctx.stroke();

  // Big open laughing mouth
  ctx.fillStyle = '#2A1205';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.56, radius * 0.14);
  ctx.lineTo(radius * 0.56, radius * 0.14);
  ctx.quadraticCurveTo(radius * 0.48, radius * 0.72, 0, radius * 0.72);
  ctx.quadraticCurveTo(-radius * 0.48, radius * 0.72, -radius * 0.56, radius * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Teeth strip
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.48, radius * 0.18);
  ctx.lineTo(radius * 0.48, radius * 0.18);
  ctx.lineTo(radius * 0.44, radius * 0.34);
  ctx.lineTo(-radius * 0.44, radius * 0.34);
  ctx.closePath();
  ctx.fill();

  // Blue tears of joy!
  ctx.fillStyle = '#38BDF8';
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = Math.max(2.5, radius * 0.05);
  // Left tear
  ctx.save();
  ctx.translate(-radius * 0.84, radius * 0.06);
  ctx.rotate(-0.55);
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.24);
  ctx.quadraticCurveTo(radius * 0.2, radius * 0.08, 0, radius * 0.26);
  ctx.quadraticCurveTo(-radius * 0.2, radius * 0.08, 0, -radius * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Right tear
  ctx.save();
  ctx.translate(radius * 0.84, radius * 0.06);
  ctx.rotate(0.55);
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.24);
  ctx.quadraticCurveTo(radius * 0.2, radius * 0.08, 0, radius * 0.26);
  ctx.quadraticCurveTo(-radius * 0.2, radius * 0.08, 0, -radius * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawSmileDoodle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-radius * 0.32, -radius * 0.18, radius * 0.11, 0, Math.PI * 2);
  ctx.arc(radius * 0.32, -radius * 0.18, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, radius * 0.04, radius * 0.5, Math.PI * 0.16, Math.PI * 0.84);
  ctx.stroke();
  ctx.restore();
}

function drawCrescentDoodle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  fill = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI * 0.22, Math.PI * 1.78, false);
  ctx.quadraticCurveTo(-r * 0.12, 0, Math.cos(Math.PI * 0.22) * r, Math.sin(Math.PI * 0.22) * r);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.5, r * 0.13);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRainDrop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.65, -size * 0.1, size * 0.72, size * 0.72, 0, size);
  ctx.bezierCurveTo(-size * 0.72, size * 0.72, -size * 0.65, -size * 0.1, 0, -size);
  ctx.closePath();
  const g = ctx.createLinearGradient(-size * 0.4, -size * 0.5, size * 0.4, size);
  g.addColorStop(0, 'rgba(220, 238, 255, 0.92)');
  g.addColorStop(0.55, 'rgba(130, 175, 250, 0.45)');
  g.addColorStop(1, 'rgba(60, 110, 210, 0.65)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 240, 255, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.ellipse(-size * 0.18, -size * 0.1, size * 0.12, size * 0.24, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ── Rich Bespoke Illustrated Backgrounds (Reference-Faithful) ────────────────

function drawIllustratedBackground(
  ctx: CanvasRenderingContext2D,
  theme: ShareCardTheme,
  width: number,
  height: number,
  isStory: boolean,
  seedStr: string
) {
  const rand = mulberry32(hashString(`${theme.key}:${seedStr}`));

  // Base multi-stop gradient
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0, theme.bgStart);
  baseGrad.addColorStop(0.52, theme.bgMid);
  baseGrad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  if (theme.key === 'tristesse') {
    // Deep starry rainy midnight sky + glowing full moon + diagonal rain + horizon glow
    // Moon atmospheric halo top-right
    const moonX = width * 0.8;
    const moonY = isStory ? height * 0.095 : height * 0.12;
    const moonR = isStory ? 138 : 96;

    const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 4.4);
    halo.addColorStop(0, 'rgba(218, 232, 255, 0.72)');
    halo.addColorStop(0.28, 'rgba(130, 165, 235, 0.36)');
    halo.addColorStop(0.65, 'rgba(56, 86, 160, 0.12)');
    halo.addColorStop(1, 'rgba(8, 16, 40, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    // Horizon city/rain reflection glow near bottom
    const horizon = ctx.createRadialGradient(width * 0.52, height * 0.96, 30, width * 0.52, height * 0.96, width * 0.95);
    horizon.addColorStop(0, 'rgba(92, 134, 232, 0.42)');
    horizon.addColorStop(0.5, 'rgba(42, 72, 152, 0.2)');
    horizon.addColorStop(1, 'rgba(4, 10, 26, 0)');
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, width, height);

    // Twinkling stars
    for (let i = 0; i < 65; i++) {
      const sx = rand() * width;
      const sy = rand() * height * 0.78;
      const sr = 0.8 + rand() * 2.4;
      ctx.fillStyle = `rgba(230, 242, 255, ${0.28 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing textured full moon
    ctx.save();
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.clip();
    const moonGrad = ctx.createRadialGradient(moonX - moonR * 0.25, moonY - moonR * 0.2, moonR * 0.1, moonX, moonY, moonR);
    moonGrad.addColorStop(0, '#FFFFFF');
    moonGrad.addColorStop(0.65, '#DCE7FA');
    moonGrad.addColorStop(1, '#9EB4DC');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);
    // Soft craters
    ctx.fillStyle = 'rgba(110, 134, 180, 0.26)';
    for (let c = 0; c < 14; c++) {
      const cx = moonX + (rand() - 0.5) * moonR * 1.6;
      const cy = moonY + (rand() - 0.5) * moonR * 1.6;
      const cr = moonR * (0.08 + rand() * 0.22);
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Soft moody drifting clouds
    ctx.save();
    ctx.fillStyle = 'rgba(20, 34, 72, 0.34)';
    for (let i = 0; i < 6; i++) {
      const cx = rand() * width;
      const cy = isStory ? height * (0.08 + rand() * 0.3) : height * (0.08 + rand() * 0.25);
      const cw = 260 + rand() * 280;
      const ch = 46 + rand() * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, (rand() - 0.5) * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Diagonal silver rain streaks
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 95; i++) {
      const rx = rand() * (width + 200) - 100;
      const ry = rand() * height;
      const len = 45 + rand() * 145;
      ctx.strokeStyle = `rgba(210, 228, 255, ${0.06 + rand() * 0.22})`;
      ctx.lineWidth = 1 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.22, ry + len);
      ctx.stroke();
    }
    ctx.restore();

    // Delicate white line-art doodles (hearts, broken heart, crescent, sparkles)
    ctx.save();
    ctx.strokeStyle = 'rgba(205, 226, 255, 0.36)';
    ctx.lineWidth = 2.8;
    ctx.save();
    ctx.translate(width * 0.12, isStory ? height * 0.26 : height * 0.22);
    ctx.rotate(-0.2);
    drawHeartPath(ctx, 26);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(width * 0.88, isStory ? height * 0.29 : height * 0.28);
    ctx.rotate(0.24);
    drawHeartPath(ctx, 20);
    ctx.stroke();
    ctx.restore();

    drawCrescentDoodle(ctx, width * 0.08, isStory ? height * 0.72 : height * 0.68, 22, 'rgba(212, 232, 255, 0.45)', false);
    drawBrokenHeartDoodle(ctx, width * 0.16, isStory ? height * 0.78 : height * 0.8, 72, 'rgba(182, 212, 255, 0.38)', 2.8);
    drawSparkle(ctx, width * 0.06, isStory ? height * 0.76 : height * 0.74, 12, 'rgba(220, 236, 255, 0.65)');
    drawSparkle(ctx, width * 0.91, isStory ? height * 0.68 : height * 0.62, 16, 'rgba(220, 236, 255, 0.55)');
    ctx.restore();

    // Water droplets clinging to glass edges
    const drops = [
      [0.06, 0.14, 10],
      [0.14, 0.19, 7],
      [0.86, 0.24, 9],
      [0.93, 0.34, 12],
      [0.07, 0.44, 11],
      [0.94, 0.52, 9],
      [0.09, 0.62, 8],
      [0.88, 0.75, 11],
      [0.94, 0.82, 7],
    ];
    for (const [fx, fy, s] of drops) {
      drawRainDrop(ctx, width * fx, height * fy, s * (isStory ? 1.2 : 0.9), 0.72);
    }

    // Bottom reflective blue bokeh bars
    for (let i = 0; i < 9; i++) {
      const bx = rand() * width;
      const by = height - rand() * (isStory ? 130 : 80);
      const bw = 60 + rand() * 140;
      const bh = 8 + rand() * 20;
      ctx.fillStyle = `rgba(140, 185, 255, ${0.08 + rand() * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(bx, by, bw, bh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme.key === 'famille') {
    // Warm creamy peach/apricot flowing organic waves + house & family line-art
    // Top-left soft flowing cream wave
    ctx.save();
    ctx.fillStyle = 'rgba(255, 238, 222, 0.92)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width * 0.58, 0);
    ctx.bezierCurveTo(width * 0.5, height * 0.12, width * 0.24, height * 0.18, 0, height * 0.26);
    ctx.closePath();
    ctx.fill();

    // Sweeping peach ribbon across upper middle
    ctx.fillStyle = 'rgba(255, 198, 160, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.18);
    ctx.bezierCurveTo(width * 0.28, height * 0.08, width * 0.65, height * 0.24, width, height * 0.14);
    ctx.lineTo(width, height * 0.34);
    ctx.bezierCurveTo(width * 0.72, height * 0.42, width * 0.32, height * 0.28, 0, height * 0.42);
    ctx.closePath();
    ctx.fill();

    // Deep coral warm bottom-left wave
    const botGrad = ctx.createLinearGradient(0, height * 0.65, width * 0.6, height);
    botGrad.addColorStop(0, '#FF9B71');
    botGrad.addColorStop(1, '#FFCCA8');
    ctx.fillStyle = botGrad;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.68);
    ctx.bezierCurveTo(width * 0.28, height * 0.74, width * 0.48, height * 0.88, width * 0.72, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Soft coral right wave
    const rightGrad = ctx.createLinearGradient(width * 0.65, height * 0.4, width, height * 0.82);
    rightGrad.addColorStop(0, 'rgba(255, 160, 118, 0.6)');
    rightGrad.addColorStop(1, 'rgba(255, 224, 198, 0.12)');
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(width, height * 0.42);
    ctx.bezierCurveTo(width * 0.74, height * 0.54, width * 0.78, height * 0.72, width, height * 0.84);
    ctx.closePath();
    ctx.fill();

    // Bottom cream accent swirl
    ctx.fillStyle = 'rgba(255, 246, 236, 0.65)';
    ctx.beginPath();
    ctx.moveTo(width * 0.24, height);
    ctx.bezierCurveTo(width * 0.48, height * 0.84, width * 0.78, height * 0.76, width, height * 0.88);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Delicate coral/orange house & family doodles
    drawHouseHeartDoodle(
      ctx,
      width * 0.73,
      isStory ? height * 0.145 : height * 0.155,
      isStory ? 116 : 82,
      'rgba(232, 116, 72, 0.5)',
      3.5
    );
    drawFamilyDoodle(
      ctx,
      width * 0.86,
      isStory ? height * 0.22 : height * 0.23,
      isStory ? 126 : 88,
      'rgba(232, 116, 72, 0.48)',
      3.2
    );

    // Floating hearts & warm sparkles
    const doodleHearts: Array<[number, number, number, number]> = [
      [0.84, 0.12, 18, 0.2],
      [0.64, 0.2, 14, -0.25],
      [0.12, 0.76, 18, -0.2],
      [0.9, 0.82, 22, 0.18],
    ];
    for (const [fx, fy, s, rot] of doodleHearts) {
      ctx.save();
      ctx.translate(width * fx, height * fy);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(232, 116, 72, 0.48)';
      ctx.lineWidth = 2.8;
      drawHeartPath(ctx, s);
      ctx.stroke();
      ctx.restore();
    }
    drawSparkle(ctx, width * 0.1, height * 0.27, isStory ? 28 : 20, 'rgba(255, 255, 255, 0.88)');
    drawSparkle(ctx, width * 0.18, height * 0.31, isStory ? 14 : 11, 'rgba(255, 130, 82, 0.55)');
    drawSparkle(ctx, width * 0.88, height * 0.7, isStory ? 24 : 18, 'rgba(255, 255, 255, 0.8)');
  } else if (theme.key === 'drole') {
    // Bold yellow comic backdrop with jet-black organic corner blobs + playful doodles
    ctx.save();
    ctx.fillStyle = '#0A0A0A';
    // Top-right organic black blob (houses white ••• dots!)
    ctx.beginPath();
    ctx.moveTo(width * 0.54, 0);
    ctx.bezierCurveTo(width * 0.56, height * 0.06, width * 0.72, height * 0.05, width * 0.8, height * 0.1);
    ctx.bezierCurveTo(width * 0.88, height * 0.14, width * 0.94, height * 0.18, width, height * 0.22);
    ctx.lineTo(width, 0);
    ctx.closePath();
    ctx.fill();

    // Bottom-left organic black blob
    ctx.beginPath();
    ctx.moveTo(0, height * 0.82);
    ctx.bezierCurveTo(width * 0.1, height * 0.84, width * 0.15, height * 0.9, width * 0.25, height * 0.92);
    ctx.bezierCurveTo(width * 0.36, height * 0.94, width * 0.44, height * 0.97, width * 0.52, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Comic dot clusters
    ctx.save();
    ctx.fillStyle = '#111111';
    const dotGroups: Array<[number, number]> = [
      [0.06, 0.22],
      [0.92, 0.62],
      [0.14, 0.88],
      [0.86, 0.92],
    ];
    for (const [gx, gy] of dotGroups) {
      for (let d = 0; d < 7; d++) {
        const dx = width * gx + (rand() - 0.5) * 48;
        const dy = height * gy + (rand() - 0.5) * 48;
        ctx.beginPath();
        ctx.arc(dx, dy, 3 + rand() * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Playful outlined & white-filled stars + sparkles
    drawDoodleStar(ctx, width * 0.14, isStory ? height * 0.15 : height * 0.16, isStory ? 44 : 32, -0.25, '#111111', '#FFFFFF', 4.5);
    drawDoodleStar(ctx, width * 0.08, isStory ? height * 0.28 : height * 0.28, isStory ? 26 : 19, 0.2, '#111111', '#FFFFFF', 3.5);
    drawDoodleStar(ctx, width * 0.91, isStory ? height * 0.37 : height * 0.37, isStory ? 34 : 25, 0.3, '#111111', '#FFFFFF', 4);
    drawDoodleStar(ctx, width * 0.12, isStory ? height * 0.91 : height * 0.91, isStory ? 22 : 16, 0.18, '#FFFFFF', undefined, 3.5);
    drawSparkle(ctx, width * 0.58, isStory ? height * 0.105 : height * 0.11, isStory ? 24 : 18, '#111111', true);
    drawSparkle(ctx, width * 0.72, isStory ? height * 0.13 : height * 0.13, isStory ? 26 : 20, '#FFFFFF', false);
    drawSparkle(ctx, width * 0.07, isStory ? height * 0.62 : height * 0.6, isStory ? 18 : 14, '#111111', true);
    drawSparkle(ctx, width * 0.95, isStory ? height * 0.88 : height * 0.88, isStory ? 18 : 14, '#111111', true);

    // Small outlined heart doodle top-right edge
    ctx.save();
    ctx.translate(width * 0.94, isStory ? height * 0.16 : height * 0.17);
    ctx.rotate(0.28);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 4;
    drawHeartPath(ctx, 18);
    ctx.stroke();
    ctx.restore();

    // Cheerful little comic smile doodle on right edge
    drawSmileDoodle(ctx, width * 0.91, isStory ? height * 0.56 : height * 0.54, isStory ? 44 : 32, 0.22, '#111111');
  } else if (theme.key === 'amour') {
    // Dreamy rose-blush organic waves + soft bokeh + floating hearts
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width * 0.65, 0);
    ctx.bezierCurveTo(width * 0.48, height * 0.18, width * 0.25, height * 0.12, 0, height * 0.32);
    ctx.closePath();
    ctx.fill();

    const waveG = ctx.createLinearGradient(0, height * 0.6, width, height);
    waveG.addColorStop(0, 'rgba(255, 86, 152, 0.42)');
    waveG.addColorStop(1, 'rgba(240, 38, 111, 0.55)');
    ctx.fillStyle = waveG;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.72);
    ctx.bezierCurveTo(width * 0.35, height * 0.62, width * 0.68, height * 0.84, width, height * 0.68);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Soft glowing bokeh circles
    for (let i = 0; i < 14; i++) {
      const bx = rand() * width;
      const by = rand() * height;
      const br = 30 + rand() * 95;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.08 + rand() * 0.16})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating heart line-art doodles
    const hearts: Array<[number, number, number, number, boolean]> = [
      [0.84, 0.14, 34, 0.24, false],
      [0.14, 0.22, 24, -0.2, true],
      [0.9, 0.3, 20, 0.15, false],
      [0.1, 0.76, 30, -0.24, false],
      [0.88, 0.79, 26, 0.2, true],
    ];
    for (const [fx, fy, s, rot, fill] of hearts) {
      ctx.save();
      ctx.translate(width * fx, height * fy);
      ctx.rotate(rot);
      drawHeartPath(ctx, s);
      if (fill) {
        ctx.fillStyle = 'rgba(240, 38, 111, 0.26)';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(225, 29, 100, 0.42)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }
    drawSparkle(ctx, width * 0.18, height * 0.12, 22, 'rgba(255, 255, 255, 0.9)');
    drawSparkle(ctx, width * 0.84, height * 0.68, 24, 'rgba(255, 255, 255, 0.82)');
    ctx.restore();
  } else if (theme.key === 'secret') {
    // Deep violet aurora night sky + constellations + glowing crescent + keyhole/sparkle doodles
    const aur1 = ctx.createRadialGradient(width * 0.22, height * 0.18, 20, width * 0.22, height * 0.18, width * 0.78);
    aur1.addColorStop(0, 'rgba(192, 132, 252, 0.46)');
    aur1.addColorStop(0.55, 'rgba(124, 58, 237, 0.18)');
    aur1.addColorStop(1, 'rgba(13, 6, 31, 0)');
    ctx.fillStyle = aur1;
    ctx.fillRect(0, 0, width, height);

    const aur2 = ctx.createRadialGradient(width * 0.85, height * 0.78, 20, width * 0.85, height * 0.78, width * 0.78);
    aur2.addColorStop(0, 'rgba(255, 46, 122, 0.32)');
    aur2.addColorStop(0.6, 'rgba(147, 51, 234, 0.16)');
    aur2.addColorStop(1, 'rgba(13, 6, 31, 0)');
    ctx.fillStyle = aur2;
    ctx.fillRect(0, 0, width, height);

    // Stars & constellation lines
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 68; i++) {
      const sx = rand() * width;
      const sy = rand() * height;
      const sr = 1 + rand() * 2.5;
      ctx.fillStyle = `rgba(243, 232, 255, ${0.25 + rand() * 0.68})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      if (i < 8) pts.push([sx, sy]);
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    }
    ctx.stroke();
    ctx.restore();

    drawCrescentDoodle(ctx, width * 0.84, isStory ? height * 0.13 : height * 0.14, isStory ? 62 : 44, 'rgba(243, 232, 255, 0.86)', true);
    drawSparkle(ctx, width * 0.14, isStory ? height * 0.18 : height * 0.18, 22, 'rgba(233, 213, 255, 0.78)');
    drawSparkle(ctx, width * 0.88, isStory ? height * 0.74 : height * 0.74, 24, 'rgba(244, 114, 182, 0.65)');
    drawSparkle(ctx, width * 0.1, isStory ? height * 0.72 : height * 0.72, 18, 'rgba(216, 180, 254, 0.65)');

    // Minimal lock outline doodle
    ctx.save();
    ctx.translate(width * 0.12, isStory ? height * 0.82 : height * 0.82);
    ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.36)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -18, -8, 36, 32, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -8, 12, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  } else if (theme.key === 'colere') {
    // Dramatic crimson layered diagonal waves + subtle burst rays
    ctx.save();
    ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
    ctx.beginPath();
    ctx.moveTo(width * 0.45, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, height * 0.36);
    ctx.bezierCurveTo(width * 0.78, height * 0.25, width * 0.62, height * 0.14, width * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(69, 10, 10, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.74);
    ctx.bezierCurveTo(width * 0.32, height * 0.68, width * 0.68, height * 0.84, width, height * 0.72);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Lightning doodles
    ctx.strokeStyle = 'rgba(255, 235, 220, 0.58)';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const bolts: Array<[number, number, number]> = [
      [0.86, 0.15, 0.15],
      [0.12, 0.22, -0.25],
      [0.9, 0.78, 0.2],
    ];
    for (const [fx, fy, rot] of bolts) {
      ctx.save();
      ctx.translate(width * fx, height * fy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(6, -34);
      ctx.lineTo(-14, 2);
      ctx.lineTo(4, 2);
      ctx.lineTo(-8, 34);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (theme.key === 'ecole_travail') {
    // Fresh sage/mint organic waves + very subtle notebook grid + book & sparkle doodles
    ctx.save();
    ctx.strokeStyle = 'rgba(14, 122, 72, 0.08)';
    ctx.lineWidth = 1.5;
    const step = 64;
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width * 0.62, 0);
    ctx.bezierCurveTo(width * 0.48, height * 0.16, width * 0.2, height * 0.18, 0, height * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(16, 148, 92, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.72);
    ctx.bezierCurveTo(width * 0.3, height * 0.64, width * 0.7, height * 0.82, width, height * 0.7);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    drawSparkle(ctx, width * 0.86, isStory ? height * 0.14 : height * 0.15, 24, 'rgba(255, 255, 255, 0.9)');
    drawDoodleStar(ctx, width * 0.12, isStory ? height * 0.2 : height * 0.2, 24, -0.2, 'rgba(14, 122, 72, 0.42)', '#FFFFFF', 3);
    drawSparkle(ctx, width * 0.14, isStory ? height * 0.78 : height * 0.78, 22, 'rgba(14, 122, 72, 0.35)');
    drawDoodleStar(ctx, width * 0.89, isStory ? height * 0.76 : height * 0.76, 22, 0.22, 'rgba(14, 122, 72, 0.42)', undefined, 3);
    ctx.restore();
  } else {
    // Soft blush-lavender organic flowing waves + subtle bokeh + sparkles
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width * 0.6, 0);
    ctx.bezierCurveTo(width * 0.42, height * 0.16, width * 0.22, height * 0.18, 0, height * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(212, 174, 224, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.72);
    ctx.bezierCurveTo(width * 0.32, height * 0.62, width * 0.68, height * 0.84, width, height * 0.72);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    drawSparkle(ctx, width * 0.86, isStory ? height * 0.14 : height * 0.15, 26, 'rgba(255, 46, 122, 0.32)');
    drawSparkle(ctx, width * 0.12, isStory ? height * 0.24 : height * 0.24, 20, 'rgba(255, 255, 255, 0.9)');
    drawSparkle(ctx, width * 0.88, isStory ? height * 0.76 : height * 0.76, 20, 'rgba(255, 255, 255, 0.85)');
    ctx.restore();
  }

  // Subtle film grain across the backdrop for tactile editorial polish
  const grainTile = getGrainPatternCanvas();
  if (grainTile) {
    const pattern = ctx.createPattern(grainTile, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = theme.isDark ? 0.38 : 0.24;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }
}

/** Crisp vector category icons inside the top capsule badge. */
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
  ctx.lineWidth = Math.max(2.6, size * 0.095);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (key === 'amour') {
    drawHeartPath(ctx, s * 0.88);
    ctx.fill();
  } else if (key === 'tristesse') {
    // Cloud with tiny rain drops
    ctx.beginPath();
    ctx.moveTo(-s * 0.56, s * 0.12);
    ctx.arc(-s * 0.36, -s * 0.08, s * 0.3, Math.PI * 0.65, Math.PI * 1.85);
    ctx.arc(0, -s * 0.26, s * 0.34, Math.PI * 1.0, Math.PI * 1.98);
    ctx.arc(s * 0.38, -s * 0.06, s * 0.26, Math.PI * 1.2, Math.PI * 0.38);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.26, s * 0.34);
    ctx.lineTo(-s * 0.34, s * 0.56);
    ctx.moveTo(s * 0.04, s * 0.38);
    ctx.lineTo(-s * 0.04, s * 0.6);
    ctx.moveTo(s * 0.34, s * 0.34);
    ctx.lineTo(s * 0.26, s * 0.56);
    ctx.stroke();
  } else if (key === 'famille') {
    drawHouseHeartDoodle(ctx, 0, 0, size * 0.94, color, Math.max(2.5, size * 0.085));
  } else if (key === 'drole') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-s * 0.26, -s * 0.18, s * 0.12, 0, Math.PI * 2);
    ctx.arc(s * 0.26, -s * 0.18, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.4, size * 0.09);
    ctx.beginPath();
    ctx.arc(0, s * 0.04, s * 0.38, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
  } else if (key === 'colere') {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.8);
    ctx.bezierCurveTo(-s * 0.74, s * 0.74, -s * 0.8, -s * 0.08, -s * 0.18, -s * 0.58);
    ctx.quadraticCurveTo(-s * 0.02, -s * 0.76, 0, -s * 0.84);
    ctx.quadraticCurveTo(s * 0.18, -s * 0.42, s * 0.36, -s * 0.24);
    ctx.quadraticCurveTo(s * 0.74, s * 0.14, s * 0.52, s * 0.58);
    ctx.quadraticCurveTo(s * 0.34, s * 0.8, 0, s * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'secret') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.82, 0);
    ctx.quadraticCurveTo(0, -s * 0.68, s * 0.82, 0);
    ctx.quadraticCurveTo(0, s * 0.68, -s * 0.82, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2);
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

function drawHeadphonesIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -s * 0.06, s * 0.72, Math.PI, 0, false);
  ctx.stroke();
  drawRoundedRect(ctx, -s * 0.88, -s * 0.02, s * 0.42, s * 0.72, s * 0.2);
  ctx.fill();
  drawRoundedRect(ctx, s * 0.46, -s * 0.02, s * 0.42, s * 0.72, s * 0.2);
  ctx.fill();
  ctx.restore();
}

function drawLinkChainIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 4);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2.6, size * 0.11);
  ctx.lineCap = 'round';
  drawRoundedRect(ctx, -s * 0.88, -s * 0.34, s * 0.82, s * 0.68, s * 0.34);
  ctx.stroke();
  drawRoundedRect(ctx, s * 0.06, -s * 0.34, s * 0.82, s * 0.68, s * 0.34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, 0);
  ctx.lineTo(s * 0.28, 0);
  ctx.stroke();
  ctx.restore();
}

function drawArrowIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  pointLeft = false
) {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  if (pointLeft) ctx.scale(-1, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3.2, size * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.68, 0);
  ctx.lineTo(s * 0.64, 0);
  ctx.moveTo(s * 0.16, -s * 0.5);
  ctx.lineTo(s * 0.68, 0);
  ctx.lineTo(s * 0.16, s * 0.5);
  ctx.stroke();
  ctx.restore();
}

// ── Multi-script Text Wrapping (Latin, Arabic RTL, Chinese CJK) ─────────────

const CJK_NO_START = /^[。，！？；：、）》」』】…,.!?;:)]/;

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    // Character-level wrapping for Chinese / Japanese / mixed CJK without spaces
    if (hasCjk(trimmed)) {
      const chars = Array.from(trimmed);
      let current = '';
      for (const ch of chars) {
        const candidate = current + ch;
        if (ctx.measureText(candidate).width > maxWidth && current) {
          if (CJK_NO_START.test(ch)) {
            lines.push(candidate);
            current = '';
          } else {
            lines.push(current);
            current = ch;
          }
        } else {
          current = candidate;
        }
      }
      if (current) lines.push(current);
      continue;
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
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

  // Balance trailing single-word orphan line on space-separated text
  if (lines.length >= 2 && !hasCjk(text)) {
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

function fitSummaryLayout(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  isStory: boolean,
  isAudio: boolean,
  isCjk: boolean,
  isArabic: boolean
): { fontSize: number; lineHeight: number; lines: string[]; weight: number } {
  const weight = isCjk ? 700 : 800;
  const lineRatio = isArabic ? 1.46 : isCjk ? 1.38 : 1.24;

  const baseMax = isStory
    ? isAudio
      ? 48
      : text.length <= 45
        ? 68
        : text.length <= 90
          ? 58
          : text.length <= 135
            ? 50
            : 44
    : isAudio
      ? 38
      : text.length <= 45
        ? 54
        : text.length <= 90
          ? 46
          : text.length <= 135
            ? 40
            : 36;

  const startSize = isCjk ? Math.round(baseMax * 0.92) : baseMax;
  const minSize = isStory ? 30 : 25;

  for (let size = startSize; size >= minSize; size -= 2) {
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    const lines = wrapTextLines(ctx, text, maxWidth);
    const lineHeight = Math.round(size * lineRatio);
    if (lines.length * lineHeight <= maxHeight) {
      return { fontSize: size, lineHeight, lines, weight };
    }
  }

  ctx.font = `${weight} ${minSize}px ${FONT_STACK}`;
  const lines = wrapTextLines(ctx, text, maxWidth);
  const lineHeight = Math.round(minSize * lineRatio);
  const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
  const clamped = lines.slice(0, maxLines);
  if (lines.length > maxLines && clamped.length > 0) {
    clamped[clamped.length - 1] = `${clamped[clamped.length - 1].replace(/[.,;:\s…]+$/, '')}…`;
  }
  return { fontSize: minSize, lineHeight, lines: clamped, weight };
}

function fitTextSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSize: number,
  minFontSize: number,
  weight = 700
): number {
  for (let size = fontSize; size >= minFontSize; size -= 1) {
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
  }
  return minFontSize;
}

// ── Main Renderer ───────────────────────────────────────────────────────────

/**
 * Renders a richly illustrated, responsive, 6-language share card onto a Canvas.
 * Exact 1080×1920 (Story) or 1080×1080 (Post) high-resolution PNG output.
 */
export async function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  story: Story,
  format: ShareCardFormat,
  langOverride?: LanguageCode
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
  if (!ctx) throw new Error('Unable to create Canvas context.');

  const lang = normalizeShareLang(langOverride ?? story.lang ?? story.langue);
  const strings = getShareUiStrings(lang);
  const isRtl = strings.isRtl;
  const theme = resolveShareCardTheme(story);

  const summary = buildShareSummary(story.text, story.title, lang);
  const isCjk = hasCjk(summary) || lang === 'ZH';
  const isArabicText = isRtl || /[\u0600-\u06ff]/.test(summary);
  const authorLabel = getShareAuthorLabel(story, lang);
  const displayLink = getShareDisplayLink(story);
  const qrUrl = getShareActionUrl(story);
  const reactionCount = getStoryReactionTotal(story);

  // Format localized quote wrapping
  const displaySummary =
    theme.quoteStyle === 'guillemets' && !isCjk && !isRtl
      ? `« ${summary} »`
      : theme.quoteStyle === 'curly' && !isCjk && !isRtl
        ? `“${summary}”`
        : summary;

  // 1. Rich bespoke illustrated background
  drawIllustratedBackground(ctx, theme, width, height, isStory, `${story.id}-${lang}`);

  // 2. Top Bar: crisp `confess.` brand wordmark + decorative ••• dots
  const topBarY = isStory ? 132 : 76;
  const logoSize = isStory ? 58 : 44;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = `800 ${logoSize}px ${FONT_STACK}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const word = 'confess';
  const dot = '.';
  const wordW = ctx.measureText(word).width;
  const logoX = isStory ? 76 : 68;
  ctx.fillStyle = theme.logoColor;
  ctx.fillText(word, logoX, topBarY);
  ctx.fillStyle = theme.logoDot;
  ctx.fillText(dot, logoX + wordW, topBarY);

  // Subtle decorative three dots top-right
  const dotsX = width - (isStory ? 96 : 82);
  ctx.fillStyle = theme.dotsColor;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(dotsX + i * 20, topBarY, isStory ? 6 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Centered Bordered Capsule Badge (icon + localized prefix + category)
  const themeLabel = strings.themes[theme.key];
  const badgePrefix = story.isAudio ? strings.vocalPrefix : strings.confessionPrefix;
  const badgeText = isRtl || isCjk
    ? `${badgePrefix} · ${themeLabel}`
    : `${badgePrefix} ${themeLabel}`.toUpperCase();

  const badgeY = isStory ? 268 : 158;
  const badgeH = isStory ? 76 : 58;
  const badgeIconSize = isStory ? 34 : 26;
  const badgeFontSize = isStory ? 27 : 21;
  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const actualBadgeFont = fitTextSingleLine(ctx, badgeText, width - 260, badgeFontSize, 18, 800);
  ctx.font = `800 ${actualBadgeFont}px ${FONT_STACK}`;
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgePadX = isStory ? 36 : 26;
  const badgeGap = isStory ? 18 : 14;
  const badgeW = Math.min(width - 140, badgePadX * 2 + badgeIconSize + badgeGap + badgeTextW);
  const badgeX = (width - badgeW) / 2;

  ctx.shadowColor = theme.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.08)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = theme.badgeBg;
  drawRoundedRect(ctx, badgeX, badgeY - badgeH / 2, badgeW, badgeH, badgeH / 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.strokeStyle = theme.badgeBorder;
  ctx.lineWidth = theme.key === 'drole' ? 3.5 : 2.5;
  drawRoundedRect(ctx, badgeX, badgeY - badgeH / 2, badgeW, badgeH, badgeH / 2);
  ctx.stroke();

  const iconCenterX = isRtl
    ? badgeX + badgeW - badgePadX - badgeIconSize / 2
    : badgeX + badgePadX + badgeIconSize / 2;
  drawCategoryIcon(ctx, theme.key, iconCenterX, badgeY, badgeIconSize, theme.badgeIcon);

  ctx.fillStyle = theme.badgeText;
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  const badgeTextX = isRtl
    ? iconCenterX - badgeIconSize / 2 - badgeGap
    : iconCenterX + badgeIconSize / 2 + badgeGap;
  ctx.fillText(badgeText, badgeTextX, badgeY + 1);
  ctx.restore();

  // 4. Elevated Frosted Story Card geometry
  const sideMargin = isStory ? 76 : 68;
  const cardX = sideMargin;
  const cardW = width - sideMargin * 2;
  const cardPadX = isStory ? 62 : 52;
  const cardPadY = isStory ? 54 : 38;
  const cardRadius = isStory ? 52 : 42;

  const headerRowH = isStory ? 112 : 84;
  const audioBlockH = story.isAudio ? (isStory ? 236 : 158) : 0;
  const footerRowH = isStory ? 72 : 56;
  const contentGap = isStory ? 44 : 26;

  const cardTopMin = isStory ? 356 : 216;
  const cardBottomMax = isStory ? height - 386 : height - 228;
  const availSpan = cardBottomMax - cardTopMin;

  const maxTextH = Math.max(
    140,
    availSpan - cardPadY * 2 - headerRowH - audioBlockH - footerRowH - contentGap * (story.isAudio ? 2 : 1)
  );
  const textMaxW = cardW - cardPadX * 2;

  const layout = fitSummaryLayout(
    ctx,
    displaySummary,
    textMaxW,
    maxTextH,
    isStory,
    story.isAudio,
    isCjk,
    isArabicText
  );
  const textBlockH = layout.lines.length * layout.lineHeight;

  const naturalCardH =
    cardPadY * 2 +
    headerRowH +
    audioBlockH +
    textBlockH +
    footerRowH +
    contentGap * (story.isAudio ? 2 : 1);
  const minCardH = isStory ? 760 : 480;
  const cardH = Math.max(minCardH, Math.min(availSpan, naturalCardH));
  const cardY = Math.round(cardTopMin + (availSpan - cardH) / 2);

  // Outer card drop shadow + frosted fill
  ctx.save();
  ctx.shadowColor = theme.cardShadow;
  ctx.shadowBlur = isStory ? 76 : 52;
  ctx.shadowOffsetX = theme.key === 'drole' ? 10 : 0;
  ctx.shadowOffsetY = theme.key === 'drole' ? 14 : isStory ? 28 : 18;
  ctx.fillStyle = theme.cardBg;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fill();
  ctx.restore();

  // Frosted inner top sheen for translucent glass cards
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.clip();
  if (theme.key !== 'drole') {
    const sheen = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    if (theme.cardIsLight) {
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0.22)');
    } else {
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
    }
    ctx.fillStyle = sheen;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  }
  // Subtle themed corner doodle inside card matching reference
  if (theme.key === 'tristesse') {
    drawCrescentDoodle(
      ctx,
      isRtl ? cardX + 76 : cardX + cardW - 76,
      cardY + 76,
      36,
      'rgba(60, 108, 212, 0.55)',
      true
    );
    drawBrokenHeartDoodle(
      ctx,
      cardX + cardW * 0.28,
      cardY + cardH - 118,
      68,
      'rgba(32, 68, 160, 0.48)',
      2.6
    );
    drawRainDrop(ctx, cardX + cardW - 74, cardY + cardH * 0.42, 18, 0.6);
    drawRainDrop(ctx, cardX + cardW - 44, cardY + cardH * 0.49, 13, 0.5);
  } else if (theme.key === 'famille') {
    drawSparkle(ctx, cardX + cardW - 78, cardY + cardH - 72, 30, 'rgba(240, 118, 68, 0.46)');
    drawSparkle(ctx, cardX + cardW - 44, cardY + cardH - 102, 14, 'rgba(240, 118, 68, 0.36)');
  }
  ctx.restore();

  // Crisp card border
  ctx.save();
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = theme.key === 'drole' ? 3 : 2.5;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.stroke();
  ctx.restore();

  // 5. Card Header Row: `?` anonymous avatar + name + time/type + headphone icon
  const headerCenterY = cardY + cardPadY + headerRowH / 2;
  const avatarR = isStory ? 44 : 34;
  const avatarCx = isRtl
    ? cardX + cardW - cardPadX - avatarR
    : cardX + cardPadX + avatarR;

  ctx.save();
  ctx.fillStyle = theme.avatarBg;
  ctx.beginPath();
  ctx.arc(avatarCx, headerCenterY, avatarR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = `800 ${Math.round(avatarR * 1.1)}px ${FONT_STACK}`;
  ctx.fillStyle = theme.avatarText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const avatarGlyph = story.isAnonymous
    ? '?'
    : Array.from(authorLabel.trim())[0]?.toUpperCase() || '?';
  ctx.fillText(avatarGlyph, avatarCx, headerCenterY + 2);

  // Name & metadata
  const metaX = isRtl ? avatarCx - avatarR - 24 : avatarCx + avatarR + 24;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.fillStyle = theme.cardText;
  const nameSize = isStory ? 34 : 26;
  ctx.font = `800 ${nameSize}px ${FONT_STACK}`;
  ctx.fillText(authorLabel, metaX, headerCenterY - (isStory ? 14 : 11));

  const timeLabel = (story.createdAtLabel || strings.metaJustNow).trim();
  const typeMeta = story.isAudio ? strings.vocal : strings.anonymous;
  const subText = story.isAudio ? `${typeMeta} • ${timeLabel}` : `${timeLabel} • ${typeMeta}`;
  ctx.fillStyle = theme.cardSubtle;
  ctx.font = `600 ${isStory ? 24 : 19}px ${FONT_STACK}`;
  ctx.fillText(subText, metaX, headerCenterY + (isStory ? 22 : 17));

  if (story.isAudio) {
    const hpCx = isRtl ? cardX + cardPadX + 26 : cardX + cardW - cardPadX - 26;
    drawHeadphonesIcon(ctx, hpCx, headerCenterY, isStory ? 44 : 34, theme.accent);
  }
  ctx.restore();

  // 6. Optional Large Vocal Audio Player (matching middle reference card!)
  let curY = cardY + cardPadY + headerRowH + contentGap;
  if (story.isAudio) {
    const playerCy = curY + audioBlockH * 0.44;
    const playR = isStory ? 74 : 52;
    const playCx = cardX + cardPadX + playR + 4;

    // Big soft circular play button with shadow
    ctx.save();
    ctx.shadowColor = 'rgba(200, 88, 44, 0.2)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(playCx, playerCy, playR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Gradient triangle inside play circle
    ctx.save();
    const triG = ctx.createLinearGradient(playCx - 20, playerCy - 30, playCx + 30, playerCy + 30);
    triG.addColorStop(0, theme.accent);
    triG.addColorStop(1, theme.key === 'famille' ? '#FF9770' : theme.waveActive);
    ctx.fillStyle = triG;
    const tri = playR * 0.38;
    ctx.beginPath();
    ctx.moveTo(playCx - tri * 0.55, playerCy - tri);
    ctx.lineTo(playCx + tri * 1.15, playerCy);
    ctx.lineTo(playCx - tri * 0.55, playerCy + tri);
    ctx.closePath();
    ctx.fill();

    // Expressive tall waveform bars
    const waveStartX = playCx + playR + (isStory ? 42 : 28);
    const waveEndX = cardX + cardW - cardPadX;
    const waveW = Math.max(160, waveEndX - waveStartX);
    const barCount = 24;
    const rawBars =
      story.waveform && story.waveform.length >= 16
        ? story.waveform
        : makeWaveform(story.id, barCount);
    const bars: number[] = [];
    for (let i = 0; i < barCount; i++) {
      bars.push(rawBars[Math.floor((i / barCount) * rawBars.length)] ?? 0.4);
    }
    const barGap = isStory ? 11 : 8;
    const barW = Math.max(6, (waveW - (barCount - 1) * barGap) / barCount);
    const maxBarH = isStory ? 132 : 88;
    const playedCount = Math.floor(barCount * 0.38);

    for (let i = 0; i < barCount; i++) {
      const env = Math.sin((i / (barCount - 1)) * Math.PI) * 0.42 + 0.58;
      const amp = Math.max(0.18, Math.min(1, bars[i] * env));
      const bh = Math.round(amp * maxBarH);
      const bx = waveStartX + i * (barW + barGap);
      const by = playerCy - bh / 2;
      ctx.fillStyle = i < playedCount ? theme.waveActive : theme.waveInactive;
      drawRoundedRect(ctx, bx, by, barW, bh, barW / 2);
      ctx.fill();
    }

    // Progress scrub track + timestamps below waveform
    const durSec = Math.max(1, story.audioDurationSec || 24);
    const elapsedSec = Math.max(0, Math.round(durSec * 0.38));
    const trackY = playerCy + maxBarH / 2 + (isStory ? 34 : 24);
    const elapsedLabel = formatDuration(elapsedSec);
    const totalLabel = formatDuration(durSec);

    ctx.direction = 'ltr';
    ctx.font = `700 ${isStory ? 24 : 18}px ${FONT_STACK}`;
    ctx.fillStyle = theme.cardMuted;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(elapsedLabel, waveStartX, trackY);
    const eW = ctx.measureText(elapsedLabel).width;
    ctx.textAlign = 'right';
    ctx.fillText(totalLabel, waveEndX, trackY);
    const tW = ctx.measureText(totalLabel).width;

    const lineStart = waveStartX + eW + 18;
    const lineEnd = waveEndX - tW - 18;
    if (lineEnd > lineStart + 20) {
      const knobX = lineStart + (lineEnd - lineStart) * 0.38;
      ctx.strokeStyle = theme.waveInactive;
      ctx.lineWidth = isStory ? 6 : 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lineStart, trackY);
      ctx.lineTo(lineEnd, trackY);
      ctx.stroke();

      ctx.strokeStyle = theme.waveActive;
      ctx.beginPath();
      ctx.moveTo(lineStart, trackY);
      ctx.lineTo(knobX, trackY);
      ctx.stroke();

      ctx.fillStyle = theme.waveActive;
      ctx.beginPath();
      ctx.arc(knobX, trackY, isStory ? 10 : 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    curY += audioBlockH + contentGap;
  }

  // 7. Vertically centered expressive story quote (with highlight accent + RTL/CJK!)
  const footerTopY = cardY + cardH - cardPadY - footerRowH;
  const textAreaH = footerTopY - curY;
  const textStartY = curY + Math.max(0, (textAreaH - textBlockH) / 2);

  // Choose highlight line index (punchline / penultimate line looks best)
  const highlightIdx =
    layout.lines.length >= 3
      ? theme.cardHighlightMode === 'marker'
        ? Math.min(layout.lines.length - 2, Math.floor(layout.lines.length / 2))
        : layout.lines.length - 1
      : layout.lines.length - 1;

  ctx.save();
  ctx.direction = isArabicText ? 'rtl' : 'ltr';
  ctx.font = `${layout.weight} ${layout.fontSize}px ${FONT_STACK}`;
  ctx.textBaseline = 'top';

  const useCenterAlign = theme.key === 'drole' || theme.key === 'famille';
  ctx.textAlign = useCenterAlign ? 'center' : isArabicText ? 'right' : 'left';
  const anchorX = useCenterAlign
    ? width / 2
    : isArabicText
      ? cardX + cardW - cardPadX
      : cardX + cardPadX;

  // Draw highlighter marker or hand-drawn underline behind text first
  if (theme.cardHighlightMode !== 'none' && highlightIdx >= 0 && highlightIdx < layout.lines.length) {
    const hlText = layout.lines[highlightIdx];
    const hlW = Math.min(textMaxW, ctx.measureText(hlText).width);
    const hlY = textStartY + highlightIdx * layout.lineHeight;
    let hlLeft: number;
    if (useCenterAlign) {
      hlLeft = width / 2 - hlW / 2;
    } else if (isArabicText) {
      hlLeft = anchorX - hlW;
    } else {
      hlLeft = anchorX;
    }

    if (theme.cardHighlightMode === 'marker') {
      ctx.save();
      ctx.fillStyle = theme.cardHighlight;
      ctx.translate(hlLeft + hlW / 2, hlY + layout.fontSize * 0.56);
      ctx.rotate(-0.014);
      drawRoundedRect(
        ctx,
        -hlW / 2 - 18,
        -layout.fontSize * 0.44,
        hlW + 36,
        layout.fontSize * 0.96,
        14
      );
      ctx.fill();
      ctx.restore();
    } else if (theme.cardHighlightMode === 'underline') {
      ctx.save();
      ctx.strokeStyle = theme.cardHighlight;
      ctx.lineWidth = Math.max(8, layout.fontSize * 0.16);
      ctx.lineCap = 'round';
      const uY = hlY + layout.fontSize * (isArabicText ? 1.08 : 0.96);
      ctx.beginPath();
      ctx.moveTo(hlLeft + 2, uY + 3);
      ctx.quadraticCurveTo(hlLeft + hlW * 0.5, uY - 4, hlLeft + hlW - 2, uY + 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw quote lines cleanly
  ctx.fillStyle = theme.cardText;
  for (let i = 0; i < layout.lines.length; i++) {
    ctx.fillText(layout.lines[i], anchorX, textStartY + i * layout.lineHeight);
  }
  ctx.restore();

  // 8. Card Footer Row: Outlined Heart + Real Reaction Count + Decorative Quote Mark
  const footerCy = footerTopY + footerRowH / 2;
  ctx.save();
  if (reactionCount > 0) {
    const hSize = isStory ? 28 : 22;
    const hCx = isRtl ? cardX + cardW - cardPadX - hSize / 2 : cardX + cardPadX + hSize / 2;
    ctx.save();
    ctx.translate(hCx, footerCy);
    ctx.strokeStyle = theme.cardHeartColor;
    ctx.lineWidth = 3;
    drawHeartPath(ctx, hSize / 2);
    ctx.stroke();
    ctx.restore();

    ctx.direction = 'ltr';
    ctx.font = `700 ${isStory ? 28 : 22}px ${FONT_STACK}`;
    ctx.fillStyle = theme.cardMuted;
    ctx.textBaseline = 'middle';
    ctx.textAlign = isRtl ? 'right' : 'left';
    const countX = isRtl ? hCx - hSize / 2 - 14 : hCx + hSize / 2 + 14;
    ctx.fillText(formatCompactCount(reactionCount), countX, footerCy + 1);
  }

  // Subtle decorative closing quote mark on opposite corner
  ctx.font = `800 ${isStory ? 84 : 62}px Georgia, serif`;
  ctx.fillStyle = theme.quoteMark;
  ctx.textBaseline = 'middle';
  ctx.textAlign = isRtl ? 'left' : 'right';
  const qX = isRtl ? cardX + cardPadX : cardX + cardW - cardPadX;
  ctx.fillText('“', qX, footerCy + (isStory ? 12 : 8));
  ctx.restore();

  // 9. Floating Laugh Die-Cut Stickers on Drôle card (just like right reference!)
  if (theme.key === 'drole') {
    const topStickerR = isStory ? 54 : 38;
    drawLaughSticker(
      ctx,
      cardX + cardW - (isStory ? 16 : 8),
      cardY - (isStory ? 6 : 2),
      topStickerR,
      0.18
    );
    const botStickerR = isStory ? 76 : 52;
    drawLaughSticker(
      ctx,
      cardX + cardW - (isStory ? 22 : 12),
      cardY + cardH - (isStory ? 34 : 24),
      botStickerR,
      -0.16
    );
  }

  // 10. Bottom Action Zone: CTA Pill with Circular Arrow + Canonical Link (+ QR on Post)
  if (isStory) {
    const ctaText = strings.replyCta;
    const btnH = 114;
    const btnY = height - 308;
    const arrowR = 39;

    ctx.save();
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    const ctaFontSize = fitTextSingleLine(ctx, ctaText, 620, 35, 25, 800);
    ctx.font = `800 ${ctaFontSize}px ${FONT_STACK}`;
    const ctaTextW = ctx.measureText(ctaText).width;
    const btnW = Math.min(width - 140, Math.max(580, ctaTextW + 190));
    const btnX = (width - btnW) / 2;

    ctx.shadowColor = theme.isDark ? 'rgba(18, 60, 180, 0.5)' : 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 14;
    const ctaG = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY);
    ctaG.addColorStop(0, theme.ctaGradStart);
    ctaG.addColorStop(1, theme.ctaGradEnd);
    ctx.fillStyle = ctaG;
    drawRoundedRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    if (theme.ctaBorder) {
      ctx.strokeStyle = theme.ctaBorder;
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
      ctx.stroke();
    }

    // Circular arrow button inside pill
    const arrowCx = isRtl ? btnX + arrowR + 20 : btnX + btnW - arrowR - 20;
    const arrowCy = btnY + btnH / 2;
    ctx.beginPath();
    ctx.arc(arrowCx, arrowCy, arrowR, 0, Math.PI * 2);
    if (theme.ctaArrowBg === 'transparent') {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    } else {
      ctx.fillStyle = theme.ctaArrowBg;
      ctx.fill();
    }
    drawArrowIcon(ctx, arrowCx, arrowCy, 34, theme.ctaArrowColor, isRtl);

    ctx.fillStyle = theme.buttonText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textCenterX = isRtl
      ? (btnX + arrowR * 2 + 28 + btnX + btnW - 24) / 2
      : (btnX + 24 + btnX + btnW - arrowR * 2 - 28) / 2;
    ctx.fillText(ctaText, textCenterX, btnY + btnH / 2 + 1);
    ctx.restore();

    // Canonical link below CTA (`confess.website/...`) with chain icon
    const linkY = btnY + btnH + 62;
    const slashIdx = displayLink.indexOf('/');
    const basePart = slashIdx >= 0 ? displayLink.slice(0, slashIdx) : displayLink;
    const pathPart = slashIdx >= 0 ? displayLink.slice(slashIdx) : '';

    ctx.save();
    ctx.direction = 'ltr';
    const linkFont = fitTextSingleLine(ctx, displayLink, width - 220, 32, 22, 700);
    ctx.font = `700 ${linkFont}px ${FONT_STACK}`;
    const baseW = ctx.measureText(basePart).width;
    const pathW = pathPart ? ctx.measureText(pathPart).width : 0;
    const iconSize = 30;
    const iconGap = 14;
    const totalW = iconSize + iconGap + baseW + pathW;
    const startX = (width - totalW) / 2;

    drawLinkChainIcon(ctx, startX + iconSize / 2, linkY, iconSize, theme.linkColor);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.linkColor;
    ctx.fillText(basePart, startX + iconSize + iconGap, linkY + 1);
    if (pathPart) {
      ctx.fillStyle = theme.linkAccent;
      ctx.fillText(pathPart, startX + iconSize + iconGap + baseW, linkY + 1);
    }
    ctx.restore();
  } else {
    // Post 1080×1080: Left CTA pill + link, right crisp QR code box
    const footerCenterY = cardY + cardH + (height - (cardY + cardH)) / 2;
    const qrBoxSize = 136;
    const qrPad = 12;
    const qrSize = qrBoxSize - qrPad * 2;
    const btnMaxW = cardW - qrBoxSize - 36;
    const btnH = 88;
    const arrowR = 30;
    const btnX = isRtl ? cardX + cardW - btnMaxW : cardX;
    const btnY = Math.round(footerCenterY - btnH / 2 - 18);

    ctx.save();
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    const ctaText = strings.replyCta;
    const ctaFontSize = fitTextSingleLine(ctx, ctaText, btnMaxW - 120, 29, 20, 800);
    ctx.font = `800 ${ctaFontSize}px ${FONT_STACK}`;

    ctx.shadowColor = theme.isDark ? 'rgba(18, 60, 180, 0.48)' : 'rgba(0, 0, 0, 0.18)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    const ctaG = ctx.createLinearGradient(btnX, btnY, btnX + btnMaxW, btnY);
    ctaG.addColorStop(0, theme.ctaGradStart);
    ctaG.addColorStop(1, theme.ctaGradEnd);
    ctx.fillStyle = ctaG;
    drawRoundedRect(ctx, btnX, btnY, btnMaxW, btnH, btnH / 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    if (theme.ctaBorder) {
      ctx.strokeStyle = theme.ctaBorder;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, btnX, btnY, btnMaxW, btnH, btnH / 2);
      ctx.stroke();
    }

    const arrowCx = isRtl ? btnX + arrowR + 16 : btnX + btnMaxW - arrowR - 16;
    const arrowCy = btnY + btnH / 2;
    ctx.beginPath();
    ctx.arc(arrowCx, arrowCy, arrowR, 0, Math.PI * 2);
    if (theme.ctaArrowBg === 'transparent') {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = theme.ctaArrowBg;
      ctx.fill();
    }
    drawArrowIcon(ctx, arrowCx, arrowCy, 26, theme.ctaArrowColor, isRtl);

    ctx.fillStyle = theme.buttonText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textCenterX = isRtl
      ? (btnX + arrowR * 2 + 24 + btnX + btnMaxW - 20) / 2
      : (btnX + 20 + btnX + btnMaxW - arrowR * 2 - 24) / 2;
    ctx.fillText(ctaText, textCenterX, btnY + btnH / 2 + 1);

    // Link under CTA
    const linkY = btnY + btnH + 28;
    ctx.direction = 'ltr';
    const linkFont = fitTextSingleLine(ctx, displayLink, btnMaxW - 44, 24, 18, 700);
    ctx.font = `700 ${linkFont}px ${FONT_STACK}`;
    const slashIdx = displayLink.indexOf('/');
    const basePart = slashIdx >= 0 ? displayLink.slice(0, slashIdx) : displayLink;
    const pathPart = slashIdx >= 0 ? displayLink.slice(slashIdx) : '';
    const baseW = ctx.measureText(basePart).width;
    const pathW = pathPart ? ctx.measureText(pathPart).width : 0;
    const totalW = 24 + 10 + baseW + pathW;
    const startX = isRtl ? btnX + btnMaxW - totalW - 14 : btnX + 14;
    drawLinkChainIcon(ctx, startX + 12, linkY, 22, theme.linkColor);
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.linkColor;
    ctx.fillText(basePart, startX + 32, linkY + 1);
    if (pathPart) {
      ctx.fillStyle = theme.linkAccent;
      ctx.fillText(pathPart, startX + 32 + baseW, linkY + 1);
    }
    ctx.restore();

    // QR Code neatly aligned on opposite side
    try {
      const qrX = isRtl ? cardX : cardX + cardW - qrBoxSize;
      const qrY = Math.round(footerCenterY - qrBoxSize / 2);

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
      ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = theme.qrBg;
      drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 22);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 22);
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
