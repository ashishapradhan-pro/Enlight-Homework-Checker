export type IssueCategory = 'spelling' | 'grammar' | 'sentence';

export type GradeLevel =
  | 'Elementary (Grades 3–5)'
  | 'Middle School (Grades 6–8)'
  | 'High School (Grades 9–12)'
  | 'College & Beyond';

export type AssignmentType =
  | 'General'
  | 'Essay'
  | 'Short Answer'
  | 'Book Report'
  | 'Creative Story'
  | 'Lab Reflection';

export type IssueStatus = 'open' | 'applied' | 'dismissed';

export interface FeedbackIssue {
  id: string;
  category: IssueCategory;
  rule: string;
  original: string;
  suggestion: string;
  explanation: string;
  example: string;
  context: string;
  status: IssueStatus;
}

export interface CategoryScore {
  score: number;
  band: string;
  comment: string;
}

export interface SentenceMetrics {
  totalSentences: number;
  averageWordsPerSentence: number;
  shortCount: number;
  mediumCount: number;
  longCount: number;
  varietyNote: string;
}

export interface CheckResult {
  summary: string;
  overallBand: string;
  scores: {
    spelling: CategoryScore;
    grammar: CategoryScore;
    sentence: CategoryScore;
  };
  strengths: string[];
  revisionGoals: string[];
  sentenceMetrics: SentenceMetrics;
  issues: FeedbackIssue[];
  revisedText: string;
}

export interface HomeworkRecord {
  id: string;
  title: string;
  gradeLevel: GradeLevel;
  assignmentType: AssignmentType;
  originalText: string;
  currentText: string;
  result: CheckResult;
  checkedAt: string;
}

export interface SampleHomework {
  id: string;
  title: string;
  gradeLevel: GradeLevel;
  assignmentType: AssignmentType;
  focusSummary: string;
  text: string;
}

export interface ResolvedSpan {
  issueId: string;
  start: number;
  end: number;
  text: string;
  category: IssueCategory;
  status: IssueStatus;
}
