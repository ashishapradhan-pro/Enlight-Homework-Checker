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

export type RankTierName = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface RankTierDefinition {
  name: RankTierName;
  min: number;
  max: number | null;
  rangeLabel: string;
}

export const RANK_TIERS: RankTierDefinition[] = [
  { name: 'Beginner', min: 0, max: 2500, rangeLabel: '0–2,500 pts' },
  { name: 'Intermediate', min: 2501, max: 5000, rangeLabel: '2,501–5,000 pts' },
  { name: 'Advanced', min: 5001, max: 10000, rangeLabel: '5,001–10,000 pts' },
  { name: 'Expert', min: 10001, max: null, rangeLabel: '10,001+ pts' },
];

export function getRankTier(points: number): {
  current: RankTierDefinition;
  next: RankTierDefinition | null;
  progressPct: number;
} {
  const safePts = Math.max(0, points);
  if (safePts >= 10001) {
    return { current: RANK_TIERS[3], next: null, progressPct: 100 };
  }
  if (safePts >= 5001) {
    const pct = Math.min(100, Math.max(2, Math.round(((safePts - 5000) / 5001) * 100)));
    return { current: RANK_TIERS[2], next: RANK_TIERS[3], progressPct: pct };
  }
  if (safePts >= 2501) {
    const pct = Math.min(100, Math.max(2, Math.round(((safePts - 2500) / 2501) * 100)));
    return { current: RANK_TIERS[1], next: RANK_TIERS[2], progressPct: pct };
  }
  const pct =
    safePts === 0
      ? 0
      : Math.min(100, Math.max(2, Math.round((safePts / 2501) * 100)));
  return { current: RANK_TIERS[0], next: RANK_TIERS[1], progressPct: pct };
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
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
