import { useMemo } from 'react';
import type { FeedbackIssue, IssueCategory } from '../types/homework';
import { resolveIssueSpans } from '../utils/highlights';

interface AnnotatedTextProps {
  text: string;
  issues: FeedbackIssue[];
  activeFilter: 'all' | IssueCategory;
  selectedIssueId: string | null;
  onSelectIssue: (issueId: string) => void;
}

const CATEGORY_CLASS: Record<IssueCategory, { base: string; active: string; label: string }> = {
  spelling: {
    base: 'mark-spelling',
    active: 'mark-spelling-active',
    label: 'Spelling',
  },
  grammar: {
    base: 'mark-grammar',
    active: 'mark-grammar-active',
    label: 'Grammar',
  },
  sentence: {
    base: 'mark-sentence',
    active: 'mark-sentence-active',
    label: 'Sentence construction',
  },
};

export function AnnotatedText({
  text,
  issues,
  activeFilter,
  selectedIssueId,
  onSelectIssue,
}: AnnotatedTextProps) {
  const visibleIssues = useMemo(() => {
    if (activeFilter === 'all') return issues;
    return issues.filter((issue) => issue.category === activeFilter);
  }, [issues, activeFilter]);

  const spans = useMemo(
    () => resolveIssueSpans(text, visibleIssues),
    [text, visibleIssues]
  );

  const segments = useMemo(() => {
    const parts: Array<
      | { type: 'text'; value: string; key: string }
      | {
          type: 'span';
          issueId: string;
          value: string;
          category: IssueCategory;
          status: 'open' | 'applied' | 'dismissed';
          key: string;
        }
    > = [];

    let cursor = 0;
    for (const span of spans) {
      if (span.start > cursor) {
        parts.push({
          type: 'text',
          value: text.slice(cursor, span.start),
          key: `t-${cursor}`,
        });
      }
      parts.push({
        type: 'span',
        issueId: span.issueId,
        value: text.slice(span.start, span.end),
        category: span.category,
        status: span.status,
        key: `s-${span.issueId}`,
      });
      cursor = span.end;
    }

    if (cursor < text.length) {
      parts.push({
        type: 'text',
        value: text.slice(cursor),
        key: `t-${cursor}-end`,
      });
    }

    return parts;
  }, [text, spans]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#ECEFF4] pb-3 text-xs text-[#5A6475]">
        <span className="inline-flex items-center gap-1.5">
          <span className="mark-spelling font-medium text-[#881337]">abc</span>
          Spelling
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="mark-grammar font-medium text-[#92400E]">abc</span>
          Grammar
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="mark-sentence font-medium text-[#3730A3]">abc</span>
          Sentence construction
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="mark-applied font-medium">abc</span>
          Applied fix
        </span>
      </div>

      <div className="whitespace-pre-wrap font-display text-[19px] leading-[1.82] text-[#1A202C]">
        {segments.map((segment) => {
          if (segment.type === 'text') {
            return <span key={segment.key}>{segment.value}</span>;
          }

          if (segment.status === 'applied') {
            return (
              <mark
                key={segment.key}
                className="mark-applied cursor-pointer"
                onClick={() => onSelectIssue(segment.issueId)}
                title="Applied suggestion — click to view note"
              >
                {segment.value}
              </mark>
            );
          }

          const style = CATEGORY_CLASS[segment.category];
          const isSelected = selectedIssueId === segment.issueId;

          return (
            <button
              key={segment.key}
              type="button"
              onClick={() => onSelectIssue(segment.issueId)}
              aria-label={`${style.label} feedback on "${segment.value}"`}
              aria-pressed={isSelected}
              className={`inline cursor-pointer rounded-sm text-left font-inherit leading-inherit text-inherit ${
                style.base
              } ${isSelected ? `${style.active} ring-2 ring-[#1D4ED8]/40` : ''}`}
            >
              {segment.value}
            </button>
          );
        })}
      </div>
    </div>
  );
}
