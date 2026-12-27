import { AVATAR_GRADIENTS, LanguageCode, Story, StoryCategory } from '../types';

export interface CompactSeedStory {
  id: string;
  title: string;
  text: string;
  lang: LanguageCode;
  category: StoryCategory;
  author?: string;
  isAnonymous?: boolean;
  gradIdx: number;
  createdAtMinutesAgo: number;
  createdAtLabel: string;
  readTimeMinutes?: number;
  views: number;
  isAudio?: boolean;
  audioDurationSec?: number;
  reactions: { love: number; laugh: number; sad: number; hug: number };
  meTooCount: number;
  comments?: Array<{ author: string; text: string; createdAtLabel: string; likes: number }>;
}

export function hydrateSeedStories(items: CompactSeedStory[]): Story[] {
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    text: item.text,
    lang: item.lang,
    category: item.category,
    author: item.author ?? (item.lang === 'EN' ? 'Anonymous' : item.lang === 'ES' ? 'Anónimo' : item.lang === 'PT' ? 'Anônimo' : item.lang === 'AR' ? 'مجهول' : item.lang === 'ZH' ? '匿名' : 'Anonyme'),
    isAnonymous: item.isAnonymous ?? true,
    avatarGradient: AVATAR_GRADIENTS[item.gradIdx % AVATAR_GRADIENTS.length],
    createdAtMinutesAgo: item.createdAtMinutesAgo,
    createdAtLabel: item.createdAtLabel,
    readTimeMinutes: item.readTimeMinutes ?? Math.max(1, Math.min(3, Math.round(item.text.split(/\s+/).length / 65))),
    views: item.views,
    isAudio: false,
    audioDurationSec: undefined,
    waveform: undefined,
    reactions: item.reactions,
    meTooCount: item.meTooCount,
    comments: (item.comments ?? []).map((c, idx) => ({
      id: `${item.id}-c${idx + 1}`,
      author: c.author,
      avatarGradient: AVATAR_GRADIENTS[(item.gradIdx + idx + 1) % AVATAR_GRADIENTS.length],
      text: c.text,
      createdAtLabel: c.createdAtLabel,
      likes: c.likes,
    })),
  }));
}
