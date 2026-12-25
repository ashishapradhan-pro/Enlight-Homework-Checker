import { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Trash2,
} from 'lucide-react';
import type {
  AssignmentType,
  CheckResult,
  FeedbackIssue,
  GradeLevel,
  IssueCategory,
} from '../types/homework';
import { computeTextStats } from '../utils/highlights';
import { AnnotatedText } from './AnnotatedText';
import { DiffCompare } from './DiffCompare';

export type DeskTab = 'write' | 'review' | 'compare';

const GRADE_LEVELS: GradeLevel[] = [
  'Elementary (Grades 3–5)',
  'Middle School (Grades 6–8)',
  'High School (Grades 9–12)',
  'College & Beyond',
];

const ASSIGNMENT_TYPES: AssignmentType[] = [
  'General',
  'Essay',
  'Short Answer',
  'Book Report',
  'Creative Story',
  'Lab Reflection',
];

interface ManuscriptPaneProps {
  title: string;
  onTitleChange: (val: string) => void;
  gradeLevel: GradeLevel;
  onGradeLevelChange: (val: GradeLevel) => void;
  assignmentType: AssignmentType;
  onAssignmentTypeChange: (val: AssignmentType) => void;
  text: string;
  onTextChange: (val: string) => void;
  originalCheckedText: string;
  result: CheckResult | null;
  issues: FeedbackIssue[];
  deskTab: DeskTab;
  onDeskTabChange: (tab: DeskTab) => void;
  activeFilter: 'all' | IssueCategory;
  selectedIssueId: string | null;
  onSelectIssue: (id: string) => void;
  onCheck: () => void;
  onClear: () => void;
  onLoadSample: () => void;
  onUseRevised: () => void;
  onUploadPhotos: (files: File[]) => Promise<void>;
  isChecking: boolean;
  isTranscribing: boolean;
  scanProgress: { done: number; total: number } | null;
  error: string | null;
}

export function ManuscriptPane({
  title,
  onTitleChange,
  gradeLevel,
  onGradeLevelChange,
  assignmentType,
  onAssignmentTypeChange,
  text,
  onTextChange,
  originalCheckedText,
  result,
  issues,
  deskTab,
  onDeskTabChange,
  activeFilter,
  selectedIssueId,
  onSelectIssue,
  onCheck,
  onClear,
  onLoadSample,
  onUseRevised,
  onUploadPhotos,
  isChecking,
  isTranscribing,
  scanProgress,
  error,
}: ManuscriptPaneProps) {
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const txtInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const stats = computeTextStats(text);
  const hasResult = result !== null;

  const handleCopy = async () => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownload = () => {
    if (!text.trim()) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (title.trim() || 'homework')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.download = `${safeName || 'homework'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTxtFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      onTextChange(content.slice(0, 20000));
      if (!title.trim()) {
        onTitleChange(file.name.replace(/\.(txt|md)$/i, ''));
      }
    } finally {
      e.target.value = '';
    }
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    try {
      await onUploadPhotos(files);
    } finally {
      e.target.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isTranscribing) return;
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      ['image/png', 'image/jpeg', 'image/webp'].includes(f.type)
    );
    if (files.length > 0) {
      await onUploadPhotos(files);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && text.trim() && !isChecking) {
      e.preventDefault();
      onCheck();
    }
  };

  return (
    <section
      aria-label="Homework editor"
      className="flex flex-col rounded-xl border border-[#E2E5EC] bg-white"
    >
      {/* Top Document Metadata Strip */}
      <div className="flex flex-col gap-4 border-b border-[#ECEFF4] px-5 pt-5 pb-4 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Untitled assignment"
            aria-label="Assignment title"
            className="min-w-0 flex-1 bg-transparent font-display text-2xl font-semibold tracking-tight text-[#141922] placeholder:text-[#94A3B8] focus:outline-none"
          />

          <div className="flex items-center gap-1 rounded-lg bg-[#F1F3F7] p-1">
            {(
              [
                { id: 'write', label: 'Write', disabled: false },
                { id: 'review', label: 'Annotated', disabled: !hasResult },
                { id: 'compare', label: 'Compare', disabled: !hasResult },
              ] as Array<{ id: DeskTab; label: string; disabled: boolean }>
            ).map((tab) => {
              const isActive = deskTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  disabled={tab.disabled}
                  onClick={() => onDeskTabChange(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                    isActive
                      ? 'bg-white text-[#141922] shadow-xs'
                      : 'text-[#5A6475] hover:text-[#141922]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5A6475]">
            <label className="inline-flex items-center gap-2">
              <span className="font-medium text-[#475569]">Level</span>
              <select
                value={gradeLevel}
                onChange={(e) => onGradeLevelChange(e.target.value as GradeLevel)}
                className="rounded-md border border-[#E2E5EC] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#141922] hover:border-[#CBD5E1] cursor-pointer"
              >
                {GRADE_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2">
              <span className="font-medium text-[#475569]">Type</span>
              <select
                value={assignmentType}
                onChange={(e) =>
                  onAssignmentTypeChange(e.target.value as AssignmentType)
                }
                className="rounded-md border border-[#E2E5EC] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#141922] hover:border-[#CBD5E1] cursor-pointer"
              >
                {ASSIGNMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#475569]">
            <input
              ref={txtInputRef}
              type="file"
              accept=".txt,.md,text/plain"
              className="hidden"
              onChange={handleTxtFile}
            />
            <button
              type="button"
              onClick={() => txtInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Import .txt
            </button>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={handlePhotoFile}
            />
            <button
              type="button"
              disabled={isTranscribing}
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isTranscribing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isTranscribing
                ? scanProgress && scanProgress.total > 1
                  ? `Reading ${scanProgress.done}/${scanProgress.total}…`
                  : 'Reading photo…'
                : 'Scan photos'}
            </button>
          </div>
        </div>
      </div>

      {/* Inline Error Banner */}
      {error && (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239] sm:mx-7"
        >
          {error}
        </div>
      )}

      {/* Main Writing Surface */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDragging) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => void handleDrop(e)}
        className={`min-h-[420px] flex-1 px-5 py-6 sm:px-7 transition-colors ${
          isDragging ? 'bg-[#EFF6FF]/60 ring-2 ring-inset ring-[#1D4ED8]/40' : ''
        }`}
      >
        {deskTab === 'write' && (
          <div className="flex h-full flex-col">
            {isTranscribing && scanProgress && (
              <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-medium text-[#1E3A8A]">
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  {scanProgress.total > 1
                    ? `Reading ${scanProgress.total} photos in parallel (${scanProgress.done} of ${scanProgress.total} done)…`
                    : 'Reading your photo…'}
                </span>
              </div>
            )}
            <textarea
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              placeholder="Paste or type your homework here — or drop up to 6 photos of handwritten pages to scan them instantly."
              aria-label="Homework text"
              rows={13}
              className="paper-textarea w-full flex-1 resize-y bg-transparent font-display text-[19px] leading-[1.82] text-[#1A202C] focus:outline-none"
            />
            {!text.trim() && (
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#64748B]">
                <span>Want to see how feedback looks first?</span>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline cursor-pointer"
                >
                  Load a sample paragraph
                </button>
              </div>
            )}
          </div>
        )}

        {deskTab === 'review' && hasResult && (
          <AnnotatedText
            text={text}
            issues={issues}
            activeFilter={activeFilter}
            selectedIssueId={selectedIssueId}
            onSelectIssue={onSelectIssue}
          />
        )}

        {deskTab === 'compare' && hasResult && (
          <DiffCompare
            originalText={originalCheckedText}
            revisedText={result.revisedText}
            onUseRevised={onUseRevised}
          />
        )}
      </div>

      {/* Footer Metrics & Utilities */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#ECEFF4] bg-[#FAFBFD] px-5 py-3 text-xs text-[#5A6475] rounded-b-xl sm:px-7">
        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
          <span>
            {stats.words} {stats.words === 1 ? 'word' : 'words'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {stats.sentences} {stats.sentences === 1 ? 'sentence' : 'sentences'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{stats.readingMinutes} min read</span>
          {deskTab === 'write' && text.trim() && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden font-sans text-[#64748B] sm:inline">
                Press Ctrl/Cmd + Enter to check
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!text.trim()}
            className="inline-flex items-center gap-1.5 font-medium text-[#475569] hover:text-[#141922] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!text.trim()}
            className="inline-flex items-center gap-1.5 font-medium text-[#475569] hover:text-[#141922] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={!text.trim() && !title.trim()}
            className="inline-flex items-center gap-1.5 font-medium text-[#64748B] hover:text-[#BE123C] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>
    </section>
  );
}
