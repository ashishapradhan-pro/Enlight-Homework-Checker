import {
  collection,
  deleteDoc,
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
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { CheckResult, FeedbackIssue, HomeworkRecord } from '../types/homework';

const MAX_RECORDS = 50;

export async function syncUserProfile(user: User): Promise<void> {
  if (!user.email) return;

  const profilePath = `users/${user.uid}/profile`;
  const ref = doc(db, 'users', user.uid, 'profile', 'info');
  const rawProvider = user.providerData[0]?.providerId;
  const provider: 'google.com' | 'password' | 'other' =
    rawProvider === 'google.com'
      ? 'google.com'
      : rawProvider === 'password'
        ? 'password'
        : 'other';

  const safeDisplayName = (user.displayName || '').trim().slice(0, 100);
  const safeEmail = user.email.trim().slice(0, 254);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        email: safeEmail,
        displayName: safeDisplayName,
        provider,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        provider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${profilePath}/info`
    );
  }
}

export async function fetchUserHomeworks(uid: string): Promise<HomeworkRecord[]> {
  const path = `users/${uid}/homeworks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'homeworks'),
      where('ownerId', '==', uid),
      orderBy('checkedAt', 'desc'),
      limit(MAX_RECORDS)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        title: String(data.title || 'Untitled assignment'),
        gradeLevel: data.gradeLevel,
        assignmentType: data.assignmentType,
        originalText: String(data.originalText || ''),
        currentText: String(data.currentText || ''),
        result: data.result as CheckResult,
        checkedAt: String(data.checkedAt || new Date().toISOString()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserHomework(
  uid: string,
  record: HomeworkRecord
): Promise<void> {
  const docPath = `users/${uid}/homeworks/${record.id}`;
  try {
    const ref = doc(db, 'users', uid, 'homeworks', record.id);
    await setDoc(ref, {
      ownerId: uid,
      title: (record.title.trim() || 'Untitled assignment').slice(0, 140),
      gradeLevel: record.gradeLevel,
      assignmentType: record.assignmentType,
      originalText: record.originalText.slice(0, 20000),
      currentText: record.currentText.slice(0, 25000),
      result: record.result,
      checkedAt: record.checkedAt.slice(0, 64),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateUserHomework(
  uid: string,
  recordId: string,
  updates: {
    title: string;
    currentText: string;
    result: CheckResult & { issues: FeedbackIssue[] };
  }
): Promise<void> {
  const docPath = `users/${uid}/homeworks/${recordId}`;
  try {
    const ref = doc(db, 'users', uid, 'homeworks', recordId);
    await updateDoc(ref, {
      title: (updates.title.trim() || 'Untitled assignment').slice(0, 140),
      currentText: updates.currentText.slice(0, 25000),
      result: updates.result,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserHomework(
  uid: string,
  recordId: string
): Promise<void> {
  const docPath = `users/${uid}/homeworks/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'homeworks', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
