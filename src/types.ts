export type LanguageCode = 'FR' | 'EN' | 'ES' | 'PT' | 'AR' | 'ZH';

export type CategoryId =
  | 'tout'
  | 'drole'
  | 'triste'
  | 'amour'
  | 'famille'
  | 'secrets'
  | 'nuit'
  | 'argent'
  | 'travail';

export type StoryCategory = Exclude<CategoryId, 'tout'>;

export type ReactionType = 'love' | 'laugh' | 'sad' | 'hug';

export interface StoryComment {
  id: string;
  author: string;
  authorId?: string;
  avatarGradient: string;
  text: string;
  createdAtLabel: string;
  likes: number;
}

export interface Story {
  id: string;
  title: string;
  text: string;
  lang: LanguageCode;
  category: StoryCategory;
  author: string;
  isAnonymous: boolean;
  avatarGradient: string;
  createdAtMinutesAgo: number;
  createdAtLabel: string;
  readTimeMinutes: number;
  views: number;
  isAudio: boolean;
  audioDurationSec?: number;
  audioUrl?: string;
  waveform?: number[];
  reactions: {
    love: number;
    laugh: number;
    sad: number;
    hug: number;
  };
  meTooCount: number;
  comments: StoryComment[];
  commentsCount?: number;
  reportsCount?: number;
  isHidden?: boolean;
  detectedCategory?: string;
  categorie?: string;
  langue?: 'fr' | 'en' | 'es' | 'pt' | 'ar' | 'zh';
  subCategory?: string;
  sousCategorie?: string;
  emotion?: string;
  intensite?: number;
  confiance?: number;
  tags?: string[];
  transcription?: string;
  authorId?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
  moderatedBy?: string;
  deviceId?: string;
  deviceLabel?: string;
  locationLabel?: string;
  countryCode?: string;
  isFromFirestore?: boolean;
  isUserCreated?: boolean;
}

export interface UserProfile {
  pseudo: string;
  avatarGradient: string;
  likedReactions: Record<string, Partial<Record<ReactionType, boolean>>>;
  meTooIds: string[];
  myStoryIds: string[];
  readStoryIds: string[];
  reportedIds: string[];
  likedCommentIds: string[];
}

export interface ToastItem {
  id: string;
  message: string;
  subtext?: string;
  tone?: 'pink' | 'dark' | 'success';
}

export interface ActuArticle {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  author: string;
  storyId: string;
  storyTitle?: string;
  storyCategory?: string;
  lang: LanguageCode;
  isPublished: boolean;
  createdBy: string;
  publishedAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type AppRoute =
  | { page: 'home'; lang?: LanguageCode; category?: StoryCategory }
  | { page: 'tendances' }
  | { page: 'vocal' }
  | { page: 'communaute' }
  | { page: 'actus' }
  | { page: 'actu'; slug: string }
  | { page: 'profil' }
  | { page: 'histoire'; id: string; slug?: string }
  | { page: 'admin' }
  | { page: 'regles' }
  | { page: 'confidentialite' }
  | { page: 'conditions' }
  | { page: 'a-propos' }
  | { page: 'contact' }
  | { page: 'not-found'; path: string };

export const HEADER_LANGUAGES: LanguageCode[] = ['FR', 'EN', 'ES', 'PT'];
export const ALL_LANGUAGES: LanguageCode[] = ['FR', 'EN', 'ES', 'PT', 'AR', 'ZH'];

export const LANGUAGE_META: Record<
  LanguageCode,
  {
    code: LanguageCode;
    name: string;
    flag: string;
    storyCountDisplay: string;
    unitLabel: string;
    dir?: 'rtl' | 'ltr';
  }
> = {
  FR: { code: 'FR', name: 'Français', flag: '🇫🇷', storyCountDisplay: '48 210', unitLabel: 'histoires' },
  EN: { code: 'EN', name: 'English', flag: '🇬🇧', storyCountDisplay: '32 190', unitLabel: 'stories' },
  ES: { code: 'ES', name: 'Español', flag: '🇪🇸', storyCountDisplay: '21 480', unitLabel: 'historias' },
  PT: { code: 'PT', name: 'Português', flag: '🇧🇷', storyCountDisplay: '14 302', unitLabel: 'histórias' },
  AR: { code: 'AR', name: 'العربية', flag: '🌙', storyCountDisplay: '7 840', unitLabel: 'قصص', dir: 'rtl' },
  ZH: { code: 'ZH', name: '中文', flag: '🏮', storyCountDisplay: '4 451', unitLabel: '故事' },
};

export const CATEGORIES: Array<{
  id: CategoryId;
  label: string;
  emoji?: string;
  badgeText: string;
  badgeClasses: string;
  darkBadgeClasses: string;
}> = [
  {
    id: 'tout',
    label: 'Tout',
    badgeText: 'TOUT',
    badgeClasses: 'bg-[#0A0A0A] text-white',
    darkBadgeClasses: 'dark:bg-white dark:text-[#0A0A0A]',
  },
  {
    id: 'drole',
    label: 'Drôle',
    emoji: '😂',
    badgeText: 'DRÔLE',
    badgeClasses: 'bg-[#f97316] text-white',
    darkBadgeClasses: 'dark:bg-[#f97316] dark:text-white',
  },
  {
    id: 'triste',
    label: 'Triste',
    emoji: '💔',
    badgeText: 'TRISTE',
    badgeClasses: 'bg-[#8b5cf6] text-white',
    darkBadgeClasses: 'dark:bg-[#8b5cf6] dark:text-white',
  },
  {
    id: 'amour',
    label: 'Amour',
    emoji: '❤️',
    badgeText: 'AMOUR',
    badgeClasses: 'bg-[#FF2E7A] text-white',
    darkBadgeClasses: 'dark:bg-[#FF2E7A] dark:text-white',
  },
  {
    id: 'famille',
    label: 'Famille',
    emoji: '👨‍👩‍👧',
    badgeText: 'FAMILLE',
    badgeClasses: 'bg-[#3b82f6] text-white',
    darkBadgeClasses: 'dark:bg-[#3b82f6] dark:text-white',
  },
  {
    id: 'secrets',
    label: 'Secrets',
    emoji: '😳',
    badgeText: 'SECRETS',
    badgeClasses: 'bg-[#14b8a6] text-white',
    darkBadgeClasses: 'dark:bg-[#14b8a6] dark:text-white',
  },
  {
    id: 'nuit',
    label: 'Nuit',
    emoji: '🌙',
    badgeText: 'NUIT',
    badgeClasses: 'bg-[#4f46e5] text-white',
    darkBadgeClasses: 'dark:bg-[#4f46e5] dark:text-white',
  },
  {
    id: 'argent',
    label: 'Argent',
    emoji: '💸',
    badgeText: 'ARGENT',
    badgeClasses: 'bg-[#16a34a] text-white',
    darkBadgeClasses: 'dark:bg-[#16a34a] dark:text-white',
  },
  {
    id: 'travail',
    label: 'Travail',
    emoji: '💼',
    badgeText: 'TRAVAIL',
    badgeClasses: 'bg-[#64748b] text-white',
    darkBadgeClasses: 'dark:bg-[#64748b] dark:text-white',
  },
];

export const CATEGORY_MAP = CATEGORIES.reduce(
  (acc, item) => {
    if (item.id !== 'tout') {
      acc[item.id] = item;
    }
    return acc;
  },
  {} as Record<StoryCategory, (typeof CATEGORIES)[number]>
);

export const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #FF2E7A 0%, #FFB1CE 100%)',
  'linear-gradient(135deg, #FF6B9D 0%, #8B5CF6 100%)',
  'linear-gradient(135deg, #EC4899 0%, #F97316 100%)',
  'linear-gradient(135deg, #6366F1 0%, #EC4899 100%)',
  'linear-gradient(135deg, #F43F5E 0%, #A855F7 100%)',
  'linear-gradient(135deg, #0EA5E9 0%, #8B5CF6 100%)',
];
