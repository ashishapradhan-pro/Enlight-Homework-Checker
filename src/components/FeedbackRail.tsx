import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  CheckResult,
  FeedbackIssue,
  IssueCategory,
} from '../types/homework';

interface FeedbackRailProps {
  result: CheckResult | null;
  issues: FeedbackIssue[];
  isChecking: boolean;
  activeFilter: 'all' | IssueCategory;
  onFilterChange: (filter: 'all' | IssueCategory) => void;
  selectedIssueId: string | null;
  onSelectIssue: (id: string) => void;
  onApplyIssue: (id: string) => void;
  onDismissIssue: (id: string) => void;
  onUndoDismiss: (id: string) => void;
  onApplyAll: () => void;
  onLoadSample: () => void;
}

const CATEGORY_META: Record<
  IssueCategory,
  { label: string; textColor: string; barColor: string }
> = {
  spelling: {
    label: 'Spelling',
    textColor: 'text-[#BE123C]',
    barColor: 'bg-[#BE123C]',
  },
  grammar: {
    label: 'Grammar',
    textColor: 'text-[#B45309]',
    barColor: 'bg-[#B45309]',
  },
  sentence: {
    label: 'Sentence construction',
    textColor: 'text-[#4338CA]',
    barColor: 'bg-[#4338CA]',
  },
};

export function FeedbackRail({
  result,
  issues,
  isChecking,
  activeFilter,
  onFilterChange,
  selectedIssueId,
  onSelectIssue,
  onApplyIssue,
  onDismissIssue,
  onUndoDismiss,
  onApplyAll,
  onLoadSample,
}: FeedbackRailProps) {
  const [expandedExamples, setExpandedExamples] = useState<Record<string, boolean>>({});
  const [showStructure, setShowStructure] = useState(false);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!selectedIssueId) return;
    const node = cardRefs.current[selectedIssueId];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedIssueId]);

  const toggleExample = (id: string) => {
    setExpandedExamples((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (isChecking) {
    return (
      <aside
        aria-label="Feedback panel"
        className="flex flex-col gap-5 rounded-xl border border-[#E2E5EC] bg-white p-6"
      >
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-[#141922]">
            Reviewing your draft
          </h2>
          <p className="text-sm text-[#5A6475]">
            Reading carefully for spelling, grammar, and sentence flow…
          </p>
        </div>

        <div className="space-y-3 pt-2" aria-hidden="true">
          <div className="h-3 w-full animate-pulse rounded bg-[#ECEFF4]" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-[#ECEFF4]" />
          <div className="h-3 w-4/6 animate-pulse rounded bg-[#ECEFF4]" />
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-[#ECEFF4] pt-5" aria-hidden="true">
          <div className="space-y-2">
            <div className="h-2.5 w-14 animate-pulse rounded bg-[#ECEFF4]" />
            <div className="h-6 w-10 animate-pulse rounded bg-[#ECEFF4]" />
          </div>
          <div className="space-y-2">
            <div className="h-2.5 w-14 animate-pulse rounded bg-[#ECEFF4]" />
            <div className="h-6 w-10 animate-pulse rounded bg-[#ECEFF4]" />
          </div>
          <div className="space-y-2">
            <div className="h-2.5 w-14 animate-pulse rounded bg-[#ECEFF4]" />
            <div className="h-6 w-10 animate-pulse rounded bg-[#ECEFF4]" />
          </div>
        </div>

        <div className="space-y-3 border-t border-[#ECEFF4] pt-5" aria-hidden="true">
          <div className="h-24 w-full animate-pulse rounded-lg bg-[#F4F6F9]" />
          <div className="h-24 w-full animate-pulse rounded-lg bg-[#F4F6F9]" />
        </div>
      </aside>
    );
  }

  if (!result) {
    return (
      <aside
        aria-label="Feedback guide"
        className="flex flex-col gap-6 rounded-xl border border-[#E2E5EC] bg-white p-6"
      >
        <div className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#141922]">
            Teacher feedback will appear here
          </h2>
          <p className="text-sm leading-relaxed text-[#5A6475]">
            Paste your homework on the left, pick your grade level, and click Check Homework to get clear line-by-line notes you can apply with one click.
          </p>
        </div>

        <div className="divide-y divide-[#ECEFF4] border-y border-[#ECEFF4]">
          <div className="py-4">
            <p className="text-sm font-semibold text-[#141922]">
              <span className="mark-spelling mr-2 font-medium text-[#881337]">Spelling</span>
              Typos &amp; homophones
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6475]">
              Catches misspelled words and tricky look-alikes such as their/there or affect/effect.
            </p>
          </div>
          <div className="py-4">
            <p className="text-sm font-semibold text-[#141922]">
              <span className="mark-grammar mr-2 font-medium text-[#92400E]">Grammar</span>
              Rules &amp; punctuation
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6475]">
              Checks subject-verb agreement, verb tense shifts, apostrophes, and comma usage.
            </p>
          </div>
          <div className="py-4">
            <p className="text-sm font-semibold text-[#141922]">
              <span className="mark-sentence mr-2 font-medium text-[#3730A3]">Sentence</span>
              Flow &amp; construction
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6475]">
              Spots run-ons, fragments, comma splices, passive phrasing, and awkward structure.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 text-sm font-semibold text-[#141922] transition-colors hover:bg-[#F1F5F9] cursor-pointer"
          >
            Try a sample homework paragraph
          </button>
          <p className="text-center text-xs text-[#64748B]">
            Your drafts and checked homework stay saved privately to your account.
          </p>
        </div>
      </aside>
    );
  }

  const openIssues = issues.filter((i) => i.status === 'open');
  const counts = {
    all: issues.filter((i) => i.status !== 'dismissed').length,
    spelling: issues.filter((i) => i.category === 'spelling' && i.status !== 'dismissed').length,
    grammar: issues.filter((i) => i.category === 'grammar' && i.status !== 'dismissed').length,
    sentence: issues.filter((i) => i.category === 'sentence' && i.status !== 'dismissed').length,
  };

  const filteredIssues =
    activeFilter === 'all'
      ? issues
      : issues.filter((issue) => issue.category === activeFilter);

  const scoreItems: Array<{
    key: IssueCategory;
    label: string;
    score: number;
    band: string;
    comment: string;
  }> = [
    { key: 'spelling', label: 'Spelling', ...result.scores.spelling },
    { key: 'grammar', label: 'Grammar', ...result.scores.grammar },
    { key: 'sentence', label: 'Sentence', ...result.scores.sentence },
  ];

  const avgScore = (
    (result.scores.spelling.score +
      result.scores.grammar.score +
      result.scores.sentence.score) /
    3
  ).toFixed(1);

  return (
    <aside
      aria-label="Homework feedback"
      className="flex flex-col gap-5 rounded-xl border border-[#E2E5EC] bg-white p-5 sm:p-6"
    >
      {/* Teacher Summary */}
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#141922]">
            {result.overallBand}
          </h2>
          <span className="font-mono text-sm font-medium tabular-nums text-[#1D4ED8]">
            {avgScore}/10
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#3B4454]">
          {result.summary}
        </p>
      </div>

      {/* Rubric Breakdown */}
      <div className="grid grid-cols-3 gap-4 border-y border-[#ECEFF4] py-4">
        {scoreItems.map((item) => {
          const meta = CATEGORY_META[item.key];
          const pct = Math.max(10, Math.min(100, item.score * 10));
          return (
            <div key={item.key} className="space-y-1.5" title={item.comment}>
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-xs font-medium text-[#475569]">
                  {item.label}
                </span>
                <span className="font-mono text-xs font-medium tabular-nums text-[#141922]">
                  {item.score}/10
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFF4]">
                <div
                  className={`h-full rounded-full ${meta.barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#64748B]">{item.band}</p>
            </div>
          );
        })}
      </div>

      {/* Strengths */}
      {result.strengths.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#141922]">
            What you did well
          </h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#475569]">
            {result.strengths.map((strength, idx) => (
              <li key={idx} className="flex gap-2">
                <Check
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Sentence Structure Toggle */}
      <div className="border-y border-[#ECEFF4] py-3">
        <button
          type="button"
          onClick={() => setShowStructure((prev) => !prev)}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#141922] cursor-pointer"
        >
          <span>Sentence structure &amp; next-draft goals</span>
          {showStructure ? (
            <ChevronUp className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          )}
        </button>

        {showStructure && (
          <div className="mt-3 space-y-3 text-xs text-[#475569]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-[#141922]">
              <span>{result.sentenceMetrics.totalSentences} sentences</span>
              <span aria-hidden="true">·</span>
              <span>
                avg {result.sentenceMetrics.averageWordsPerSentence.toFixed(1)} words
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {result.sentenceMetrics.shortCount}S /{' '}
                {result.sentenceMetrics.mediumCount}M /{' '}
                {result.sentenceMetrics.longCount}L
              </span>
            </div>
            {result.sentenceMetrics.varietyNote && (
              <p className="leading-relaxed">{result.sentenceMetrics.varietyNote}</p>
            )}
            {result.revisionGoals.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="font-semibold text-[#141922]">Goals for next time</p>
                <ol className="list-decimal space-y-1 pl-4 leading-relaxed">
                  {result.revisionGoals.map((goal, idx) => (
                    <li key={idx}>{goal}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Issue Filter Bar & Apply All */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F3F7] p-1">
            {(
              [
                { id: 'all', label: `All ${counts.all}` },
                { id: 'spelling', label: `Spelling ${counts.spelling}` },
                { id: 'grammar', label: `Grammar ${counts.grammar}` },
                { id: 'sentence', label: `Sentence ${counts.sentence}` },
              ] as Array<{ id: 'all' | IssueCategory; label: string }>
            ).map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFilterChange(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#141922] shadow-xs'
                      : 'text-[#5A6475] hover:text-[#141922]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {openIssues.length > 1 && (
            <button
              type="button"
              onClick={onApplyAll}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Apply all ({openIssues.length})
            </button>
          )}
        </div>

        {/* Feedback Cards */}
        {filteredIssues.length === 0 ? (
          <div className="rounded-lg border border-[#ECEFF4] bg-[#FAFBFD] p-5 text-center text-sm text-[#5A6475]">
            {issues.length === 0
              ? 'No spelling, grammar, or sentence issues found. Great work!'
              : 'No suggestions in this category.'}
          </div>
        ) : (
          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {filteredIssues.map((issue, idx) => {
              const meta = CATEGORY_META[issue.category];
              const isSelected = selectedIssueId === issue.id;
              const isExpanded = Boolean(expandedExamples[issue.id]);

              return (
                <div
                  key={issue.id}
                  ref={(el) => {
                    cardRefs.current[issue.id] = el;
                  }}
                  onClick={() => onSelectIssue(issue.id)}
                  className={`rounded-lg border p-4 transition-colors cursor-pointer ${
                    issue.status === 'dismissed'
                      ? 'border-[#ECEFF4] bg-[#FAFBFD] opacity-65'
                      : issue.status === 'applied'
                        ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                        : isSelected
                          ? 'border-[#1D4ED8] bg-[#F8FAFF]'
                          : 'border-[#E2E5EC] bg-white hover:border-[#CBD5E1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`font-semibold ${meta.textColor}`}>
                        {meta.label}
                      </span>
                      <span aria-hidden="true" className="text-[#94A3B8]">
                        ·
                      </span>
                      <span className="truncate text-[#5A6475]">{issue.rule}</span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#94A3B8] shrink-0">
                      #{idx + 1}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-baseline gap-2 text-sm leading-snug">
                    <span
                      className={`rounded-sm bg-[#FFF1F2] px-1.5 py-0.5 text-[#9F1239] ${
                        issue.status === 'applied' ? 'line-through opacity-75' : 'line-through'
                      }`}
                    >
                      {issue.original}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
                      aria-hidden="true"
                    />
                    <span className="rounded-sm bg-[#ECFDF5] px-1.5 py-0.5 font-medium text-[#065F46]">
                      {issue.suggestion}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                    {issue.explanation}
                  </p>

                  {issue.example && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExample(issue.id);
                        }}
                        className="text-[11px] font-medium text-[#4338CA] hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Hide example' : 'Show example'}
                      </button>
                      {isExpanded && (
                        <p className="mt-1.5 rounded-md bg-[#F6F7FA] px-3 py-2 text-xs italic text-[#334155]">
                          “{issue.example}”
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-3 pt-1">
                    {issue.status === 'open' && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplyIssue(issue.id);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Apply fix
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDismissIssue(issue.id);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#64748B] hover:bg-[#F1F3F7] hover:text-[#141922] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Ignore
                        </button>
                      </>
                    )}

                    {issue.status === 'applied' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Applied to draft
                      </span>
                    )}

                    {issue.status === 'dismissed' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUndoDismiss(issue.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#141922] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Restore
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
