import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { CheckResult, GradeLevel } from '../types/homework';
import { computeTextStats } from './highlights';

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  gradeLevel: GradeLevel;
  checksCompleted: number;
  totalWordsChecked: number;
  totalScorePoints: number;
  averageScore: number;
  bestScore: number;
}

const LEADERBOARD_COLLECTION = 'leaderboard';

/**
 * Derives a safe public display name without exposing a student's email address.
 */
export function derivePublicName(user: User): string {
  const fromProfile = (user.displayName || '').trim();
  if (fromProfile) return fromProfile.slice(0, 60);
  const emailPrefix = (user.email || '').split('@')[0] || '';
  const cleaned = emailPrefix.replace(/[._-]+/g, ' ').trim();
  if (!cleaned) return 'Student';
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1, 20))
    .join(' ')
    .slice(0, 40);
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const q = query(
      collection(db, LEADERBOARD_COLLECTION),
      where('totalScorePoints', '>=', 3),
      orderBy('totalScorePoints', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        userId: docSnap.id,
        displayName: String(data.displayName || 'Student'),
        gradeLevel: data.gradeLevel as GradeLevel,
        checksCompleted: Number(data.checksCompleted) || 1,
        totalWordsChecked: Number(data.totalWordsChecked) || 0,
        totalScorePoints: Number(data.totalScorePoints) || 3,
        averageScore: Number(data.averageScore) || 1,
        bestScore: Number(data.bestScore) || 1,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
  }
}

export async function recordLeaderboardCheck(
  user: User,
  gradeLevel: GradeLevel,
  checkedText: string,
  result: CheckResult
): Promise<void> {
  const uid = user.uid;
  const docPath = `${LEADERBOARD_COLLECTION}/${uid}`;
  const ref = doc(db, LEADERBOARD_COLLECTION, uid);

  const clampPoint = (n: number) => Math.max(1, Math.min(10, Math.round(n)));
  const points =
    clampPoint(result.scores.spelling.score) +
    clampPoint(result.scores.grammar.score) +
    clampPoint(result.scores.sentence.score);
  const checkAvg = Math.round((points / 3) * 10) / 10;
  const words = Math.max(1, computeTextStats(checkedText).words);
  const fallbackName = derivePublicName(user);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        userId: uid,
        displayName: fallbackName,
        gradeLevel,
        checksCompleted: 1,
        totalWordsChecked: Math.min(words, 5000000),
        totalScorePoints: points,
        averageScore: checkAvg,
        bestScore: checkAvg,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = existingSnap.data();
      const nextChecks = Math.min(10000, (Number(prev.checksCompleted) || 0) + 1);
      const nextWords = Math.min(
        5000000,
        (Number(prev.totalWordsChecked) || 0) + words
      );
      const nextPoints = Math.min(
        300000,
        (Number(prev.totalScorePoints) || 0) + points
      );
      const nextAvg = Math.max(
        1,
        Math.min(10, Math.round((nextPoints / (nextChecks * 3)) * 10) / 10)
      );
      const prevBest = Number(prev.bestScore) || 1;
      const nextBest = Math.max(prevBest, checkAvg);
      const keepName = String(prev.displayName || '').trim() || fallbackName;

      await updateDoc(ref, {
        displayName: keepName.slice(0, 60),
        gradeLevel,
        checksCompleted: nextChecks,
        totalWordsChecked: nextWords,
        totalScorePoints: nextPoints,
        averageScore: nextAvg,
        bestScore: nextBest,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function updateLeaderboardDisplayName(
  uid: string,
  newName: string
): Promise<void> {
  const safeName = newName.trim().slice(0, 60);
  if (!safeName) return;
  const docPath = `${LEADERBOARD_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, LEADERBOARD_COLLECTION, uid), {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}
