import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { PollChoice } from '../utils/whatWouldYouDo';

export interface StoryPollCounts {
  countA: number;
  countB: number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function fetchStoryPollCounts(storyId: string): Promise<StoryPollCounts | null> {
  if (!VALID_ID_RE.test(storyId)) return null;
  try {
    const snap = await getDoc(doc(db, 'storyPolls', storyId));
    if (!snap.exists()) return { countA: 0, countB: 0 };
    const data = snap.data() as Partial<StoryPollCounts>;
    return {
      countA: typeof data.countA === 'number' && data.countA >= 0 ? Math.floor(data.countA) : 0,
      countB: typeof data.countB === 'number' && data.countB >= 0 ? Math.floor(data.countB) : 0,
    };
  } catch {
    return null;
  }
}

export async function castStoryPollVoteInFirestore(
  storyId: string,
  choice: PollChoice
): Promise<StoryPollCounts | null> {
  const user = auth.currentUser;
  if (!user || !VALID_ID_RE.test(storyId)) return null;

  const pollRef = doc(db, 'storyPolls', storyId);
  const voteRef = doc(db, 'storyPolls', storyId, 'votes', user.uid);

  try {
    const existingVote = await getDoc(voteRef);
    const pollSnap = await getDoc(pollRef);

    if (existingVote.exists()) {
      if (pollSnap.exists()) {
        const d = pollSnap.data() as Partial<StoryPollCounts>;
        return {
          countA: typeof d.countA === 'number' ? Math.max(0, Math.floor(d.countA)) : 0,
          countB: typeof d.countB === 'number' ? Math.max(0, Math.floor(d.countB)) : 0,
        };
      }
      return null;
    }

    const prevA =
      pollSnap.exists() && typeof pollSnap.data().countA === 'number'
        ? Math.max(0, Math.floor(pollSnap.data().countA))
        : 0;
    const prevB =
      pollSnap.exists() && typeof pollSnap.data().countB === 'number'
        ? Math.max(0, Math.floor(pollSnap.data().countB))
        : 0;

    const nextCounts: StoryPollCounts = {
      countA: choice === 'A' ? prevA + 1 : prevA,
      countB: choice === 'B' ? prevB + 1 : prevB,
    };

    const batch = writeBatch(db);
    if (pollSnap.exists()) {
      batch.update(pollRef, {
        countA: nextCounts.countA,
        countB: nextCounts.countB,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(pollRef, {
        countA: nextCounts.countA,
        countB: nextCounts.countB,
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(voteRef, {
      userId: user.uid,
      choice,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return nextCounts;
  } catch {
    return null;
  }
}
