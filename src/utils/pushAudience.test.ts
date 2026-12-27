import { describe, expect, it } from 'vitest';
import {
  analyzePushAudience,
  doesAlertMatchSubscriptions,
  FollowSubscriptionDoc,
  PushDeviceDoc,
  sanitizeClientNotificationUrl,
} from './pushAudience';

const sampleDevices: PushDeviceDoc[] = [
  {
    id: 'dev-1',
    uid: 'user-a',
    endpoint: 'https://fcm.googleapis.com/fcm/send/a',
    keys: { p256dh: 'p256dh-aaaaaaaa', auth: 'auth-aaaa' },
    categories: ['amour', 'secrets'],
    lang: 'FR',
    createdAtMs: 1,
    updatedAtMs: 1,
  },
  {
    id: 'dev-2',
    uid: 'user-b',
    endpoint: 'https://fcm.googleapis.com/fcm/send/b',
    keys: { p256dh: 'p256dh-bbbbbbbb', auth: 'auth-bbbb' },
    categories: ['travail'],
    lang: 'FR',
    createdAtMs: 1,
    updatedAtMs: 1,
  },
  {
    id: 'dev-3',
    uid: 'user-c',
    endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/c',
    keys: { p256dh: 'p256dh-cccccccc', auth: 'auth-cccc' },
    categories: ['amour'],
    lang: 'EN',
    createdAtMs: 1,
    updatedAtMs: 1,
  },
];

const sampleSubs: FollowSubscriptionDoc[] = [
  {
    id: 'user-b__author-1',
    subscriberId: 'user-b',
    targetType: 'author',
    targetId: 'author-1',
    authorId: 'author-1',
    authorName: 'Étoile',
    storyId: 'story-1',
    storyTitle: 'Mon premier secret',
    category: 'amour',
    lang: 'FR',
    createdAtMs: 1,
  },
  {
    id: 'user-a__author-1',
    subscriberId: 'user-a',
    targetType: 'author',
    targetId: 'author-1',
    authorId: 'author-1',
    authorName: 'Étoile',
    storyId: 'story-1',
    storyTitle: 'Mon premier secret',
    category: 'amour',
    lang: 'FR',
    createdAtMs: 1,
  },
  {
    id: 'user-d__story-9',
    subscriberId: 'user-d',
    targetType: 'story',
    targetId: 'story-9',
    authorId: 'author-9',
    authorName: 'Lune',
    storyId: 'story-9',
    storyTitle: 'Suite bientôt',
    category: 'nuit',
    lang: 'FR',
    createdAtMs: 1,
  },
];

describe('pushAudience', () => {
  it('targets all push devices when mode is all', () => {
    const result = analyzePushAudience({
      targetMode: 'all',
      pushDevices: sampleDevices,
      followSubscriptions: sampleSubs,
    });
    expect(result.totalWithDevicePush).toBe(3);
    expect(result.totalUniqueUsers).toBe(3);
    expect(result.matchedDevices.map((d) => d.id)).toEqual(['dev-1', 'dev-2', 'dev-3']);
  });

  it('combines category preferences and category followers without duplicates', () => {
    const result = analyzePushAudience({
      targetMode: 'category',
      selectedCategory: 'amour',
      pushDevices: sampleDevices,
      followSubscriptions: sampleSubs,
      userProfiles: [{ uid: 'user-e', preferredCategories: ['amour'] }],
    });
    expect(result.byPreferenceCount).toBe(3);
    expect(result.byFollowingCount).toBe(2);
    expect(result.totalUniqueUsers).toBe(4);
    expect(result.totalWithDevicePush).toBe(3);
  });

  it('targets followers of an author or parent sequel story', () => {
    const byAuthor = analyzePushAudience({
      targetMode: 'followers',
      targetAuthorId: 'author-1',
      pushDevices: sampleDevices,
      followSubscriptions: sampleSubs,
    });
    expect(byAuthor.byFollowingCount).toBe(2);
    expect(byAuthor.totalWithDevicePush).toBe(2);

    const byParent = analyzePushAudience({
      targetMode: 'followers',
      targetAuthorId: 'other-author',
      targetParentStoryId: 'story-9',
      pushDevices: sampleDevices,
      followSubscriptions: sampleSubs,
    });
    expect(byParent.byFollowingCount).toBe(1);
    expect(byParent.matchedSubscriberUids).toEqual(['user-d']);
  });

  it('matches author and parent story follows on incoming alerts', () => {
    expect(
      doesAlertMatchSubscriptions({ authorId: 'author-1', storyId: 'story-2' }, sampleSubs)
    ).toBe(true);
    expect(
      doesAlertMatchSubscriptions(
        { authorId: 'unknown', storyId: 'story-10', parentStoryId: 'story-9' },
        sampleSubs
      )
    ).toBe(true);
    expect(
      doesAlertMatchSubscriptions({ authorId: 'stranger', storyId: 'story-99' }, sampleSubs)
    ).toBe(false);
  });

  it('blocks unsafe external or javascript notification URLs', () => {
    expect(sanitizeClientNotificationUrl('/histoire/abc-123')).toBe('/histoire/abc-123');
    expect(sanitizeClientNotificationUrl('https://www.confess.website/tendances')).toBe('/tendances');
    expect(sanitizeClientNotificationUrl('https://evil.example/phish')).toBe('/');
    expect(sanitizeClientNotificationUrl('javascript:alert(1)')).toBe('/');
    expect(sanitizeClientNotificationUrl('//evil.example')).toBe('/');
  });
});
