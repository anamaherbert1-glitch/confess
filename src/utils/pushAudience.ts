import { LanguageCode, StoryCategory } from '../types';

export interface FollowSubscriptionDoc {
  id: string;
  subscriberId: string;
  targetType: 'author' | 'story';
  targetId: string;
  authorId: string;
  authorName: string;
  storyId: string;
  storyTitle: string;
  category: StoryCategory;
  lang: LanguageCode;
  createdAtMs: number;
}

export interface PushDeviceDoc {
  id: string;
  uid: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  categories: StoryCategory[];
  lang: LanguageCode;
  userAgent?: string;
  deviceLabel?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AudienceProfileHint {
  uid: string;
  preferredCategories?: StoryCategory[];
}

export type PushTargetMode = 'all' | 'category' | 'followers';

export interface AudienceAnalysisInput {
  targetMode: PushTargetMode;
  selectedCategory?: StoryCategory;
  targetAuthorId?: string;
  targetStoryId?: string;
  targetParentStoryId?: string;
  pushDevices: PushDeviceDoc[];
  followSubscriptions: FollowSubscriptionDoc[];
  userProfiles?: AudienceProfileHint[];
}

export interface AudienceAnalysisResult {
  matchedDevices: PushDeviceDoc[];
  matchedSubscriberUids: string[];
  byPreferenceCount: number;
  byFollowingCount: number;
  totalUniqueUsers: number;
  totalWithDevicePush: number;
}

/**
 * Pure smart audience analyzer for Admin Push campaigns & sequel alerts.
 * - `all`: every subscribed push device.
 * - `category`: deduplicated union of:
 *   1. readers whose preferred categories include `selectedCategory` (device or user profile)
 *   2. readers who follow an author or story in `selectedCategory`.
 * - `followers`: readers subscribed to `targetAuthorId` or `targetParentStoryId` / `targetStoryId`.
 */
export function analyzePushAudience(input: AudienceAnalysisInput): AudienceAnalysisResult {
  const {
    targetMode,
    selectedCategory,
    targetAuthorId,
    targetStoryId,
    targetParentStoryId,
    pushDevices,
    followSubscriptions,
    userProfiles = [],
  } = input;

  const prefUids = new Set<string>();
  const followUids = new Set<string>();
  const matchedUids = new Set<string>();

  if (targetMode === 'all') {
    for (const dev of pushDevices) {
      if (dev.uid) {
        prefUids.add(dev.uid);
        matchedUids.add(dev.uid);
      }
    }
    return {
      matchedDevices: [...pushDevices],
      matchedSubscriberUids: Array.from(matchedUids),
      byPreferenceCount: prefUids.size,
      byFollowingCount: 0,
      totalUniqueUsers: matchedUids.size,
      totalWithDevicePush: pushDevices.length,
    };
  }

  if (targetMode === 'category' && selectedCategory) {
    // 1. Readers who have this category in their device push preferences
    for (const dev of pushDevices) {
      if (Array.isArray(dev.categories) && dev.categories.includes(selectedCategory)) {
        prefUids.add(dev.uid);
        matchedUids.add(dev.uid);
      }
    }

    // 2. Readers whose saved user profile includes this category preference
    for (const prof of userProfiles) {
      if (Array.isArray(prof.preferredCategories) && prof.preferredCategories.includes(selectedCategory)) {
        prefUids.add(prof.uid);
        matchedUids.add(prof.uid);
      }
    }

    // 3. Readers who follow an author/story in this category
    for (const sub of followSubscriptions) {
      if (sub.category === selectedCategory && sub.subscriberId) {
        followUids.add(sub.subscriberId);
        matchedUids.add(sub.subscriberId);
      }
    }

    const matchedDevices = pushDevices.filter((dev) => {
      if (matchedUids.has(dev.uid)) return true;
      return Array.isArray(dev.categories) && dev.categories.includes(selectedCategory);
    });

    return {
      matchedDevices,
      matchedSubscriberUids: Array.from(matchedUids),
      byPreferenceCount: prefUids.size,
      byFollowingCount: followUids.size,
      totalUniqueUsers: matchedUids.size,
      totalWithDevicePush: matchedDevices.length,
    };
  }

  if (targetMode === 'followers') {
    const cleanAuthor = (targetAuthorId || '').trim();
    const cleanStory = (targetStoryId || '').trim();
    const cleanParent = (targetParentStoryId || '').trim();

    for (const sub of followSubscriptions) {
      if (!sub.subscriberId) continue;
      const matchesAuthor = Boolean(cleanAuthor && sub.authorId === cleanAuthor);
      const matchesTargetAuthor = Boolean(cleanAuthor && sub.targetType === 'author' && sub.targetId === cleanAuthor);
      const matchesStory = Boolean(cleanStory && sub.storyId === cleanStory);
      const matchesParent = Boolean(cleanParent && (sub.storyId === cleanParent || sub.targetId === cleanParent));
      if (matchesAuthor || matchesTargetAuthor || matchesStory || matchesParent) {
        followUids.add(sub.subscriberId);
        matchedUids.add(sub.subscriberId);
      }
    }

    const matchedDevices = pushDevices.filter((dev) => matchedUids.has(dev.uid));

    return {
      matchedDevices,
      matchedSubscriberUids: Array.from(matchedUids),
      byPreferenceCount: 0,
      byFollowingCount: followUids.size,
      totalUniqueUsers: matchedUids.size,
      totalWithDevicePush: matchedDevices.length,
    };
  }

  return {
    matchedDevices: [],
    matchedSubscriberUids: [],
    byPreferenceCount: 0,
    byFollowingCount: 0,
    totalUniqueUsers: 0,
    totalWithDevicePush: 0,
  };
}

/**
 * Checks whether a published story alert matches a reader's current followed subscriptions.
 */
export function doesAlertMatchSubscriptions(
  alert: { authorId: string; storyId: string; parentStoryId?: string },
  subs: FollowSubscriptionDoc[]
): boolean {
  if (!subs.length) return false;
  return subs.some((s) => {
    if (alert.authorId && s.authorId === alert.authorId) return true;
    if (s.targetType === 'author' && alert.authorId && s.targetId === alert.authorId) return true;
    if (alert.parentStoryId && (s.storyId === alert.parentStoryId || s.targetId === alert.parentStoryId)) return true;
    return false;
  });
}

/**
 * Safely normalizes notification click URLs on the client side.
 */
export function sanitizeClientNotificationUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '/';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed.slice(0, 240);
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname === 'www.confess.website' || parsed.hostname === 'confess.website') {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`.slice(0, 240) || '/';
    }
  } catch {
    return '/';
  }
  return '/';
}
