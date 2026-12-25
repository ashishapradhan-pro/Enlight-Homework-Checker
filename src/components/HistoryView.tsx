import { ArrowUpRight, Trash2 } from 'lucide-react';
import type { HomeworkRecord } from '../types/homework';

interface HistoryViewProps {
  records: HomeworkRecord[];
  onOpenRecord: (record: HomeworkRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onStartNew: () => void;
  signedInEmail: string | null;
  onOpenSignIn: () => void;
  isLoading: boolean;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function HistoryView({
  records,
  onOpenRecord,
  onDeleteRecord,
  onClearAll,
  onStartNew,
  signedInEmail,
  onOpenSignIn,
  isLoading,
}: HistoryViewProps) {
  return (
    <div className="mx-auto max-w-[1160px] space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141922] text-balance">
            Saved homework checks
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5A6475]">
            {signedInEmail ? (
              <>Synced to {signedInEmail}.</>
            ) : (
              <>
                Saved locally in this browser.{' '}
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Sign in with Gmail or email
                </button>{' '}
                to sync across devices.
              </>
            )}
          </p>
        </div>

        {records.length > 0 && !isLoading && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-[#64748B] hover:text-[#BE123C] hover:underline cursor-pointer"
          >
            Clear all history
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-10 text-center text-sm text-[#5A6475]">
          Loading saved homework checks…
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-10 text-center space-y-4">
          <p className="font-display text-xl font-semibold text-[#141922]">
            No checked assignments yet
          </p>
          <p className="mx-auto max-w-md text-sm text-[#5A6475]">
            Every time you check a piece of homework, your draft and feedback report will automatically appear here for easy review.
          </p>
          <div>
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#1D4ED8] px-5 text-sm font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              Check your first assignment
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E2E5EC] bg-white">
          <div className="divide-y divide-[#ECEFF4]">
            {records.map((record) => {
              const avg = (
                (record.result.scores.spelling.score +
                  record.result.scores.grammar.score +
                  record.result.scores.sentence.score) /
                3
              ).toFixed(1);
              const openCount = record.result.issues.filter(
                (i) => i.status === 'open'
              ).length;

              return (
                <div
                  key={record.id}
                  className="flex flex-col gap-4 p-5 transition-colors hover:bg-[#FAFBFD] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
                      <span>{record.gradeLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{record.assignmentType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDate(record.checkedAt)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenRecord(record)}
                      className="text-left font-display text-lg font-semibold text-[#141922] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                    >
                      {record.title || 'Untitled assignment'}
                    </button>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#475569]">
                      <span>Overall {avg}/10</span>
                      <span aria-hidden="true">·</span>
                      <span>Spelling {record.result.scores.spelling.score}</span>
                      <span aria-hidden="true">·</span>
                      <span>Grammar {record.result.scores.grammar.score}</span>
                      <span aria-hidden="true">·</span>
                      <span>Sentence {record.result.scores.sentence.score}</span>
                      {openCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans text-[#64748B]">
                            {openCount} open {openCount === 1 ? 'note' : 'notes'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenRecord(record)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#141922] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record.id)}
                      aria-label={`Delete ${record.title || 'untitled assignment'}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#FFF1F2] hover:text-[#BE123C] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
