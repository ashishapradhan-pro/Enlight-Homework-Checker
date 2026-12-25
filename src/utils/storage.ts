import type { AssignmentType, GradeLevel, HomeworkRecord } from '../types/homework';

const HISTORY_KEY = 'markwell_history_v1';
const DRAFT_KEY = 'markwell_draft_v1';
const MAX_HISTORY_ITEMS = 30;

export interface SavedDraft {
  title: string;
  text: string;
  gradeLevel: GradeLevel;
  assignmentType: AssignmentType;
}

export function loadHistory(): HomeworkRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: HomeworkRecord[]): void {
  try {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(records.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDraft(): SavedDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedDraft;
  } catch {
    return null;
  }
}

export function saveDraft(draft: SavedDraft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}
