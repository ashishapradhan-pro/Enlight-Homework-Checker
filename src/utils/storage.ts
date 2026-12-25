import type { AssignmentType, GradeLevel } from '../types/homework';

const LEGACY_HISTORY_KEY = 'markwell_history_v1';
const LEGACY_DRAFT_KEY = 'markwell_draft_v1';
const USER_DRAFT_PREFIX = 'enlight_draft_';

export interface SavedDraft {
  title: string;
  text: string;
  gradeLevel: GradeLevel;
  assignmentType: AssignmentType;
}

export function clearLegacyStorage(): void {
  try {
    localStorage.removeItem(LEGACY_HISTORY_KEY);
    localStorage.removeItem(LEGACY_DRAFT_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function loadUserDraft(uid: string): SavedDraft | null {
  try {
    const raw = localStorage.getItem(`${USER_DRAFT_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as SavedDraft;
  } catch {
    return null;
  }
}

export function saveUserDraft(uid: string, draft: SavedDraft): void {
  try {
    localStorage.setItem(`${USER_DRAFT_PREFIX}${uid}`, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}
