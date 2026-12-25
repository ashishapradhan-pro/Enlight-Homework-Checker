import type { FeedbackIssue, ResolvedSpan } from '../types/homework';

/**
 * Matches each feedback issue's `original` phrase to a non-overlapping
 * character range inside `text`. Uses `context` to disambiguate duplicates.
 */
export function resolveIssueSpans(
  text: string,
  issues: FeedbackIssue[]
): ResolvedSpan[] {
  const spans: ResolvedSpan[] = [];
  const occupied: Array<{ start: number; end: number }> = [];

  const isOverlapping = (start: number, end: number) =>
    occupied.some((range) => start < range.end && end > range.start);

  const findCandidates = (needle: string): number[] => {
    if (!needle) return [];
    const indices: number[] = [];
    let from = 0;
    while (from <= text.length - needle.length) {
      const idx = text.indexOf(needle, from);
      if (idx === -1) break;
      indices.push(idx);
      from = idx + 1;
    }
    return indices;
  };

  for (const issue of issues) {
    if (issue.status === 'dismissed') continue;

    const target =
      issue.status === 'applied' ? issue.suggestion : issue.original;
    const rawNeedle = target.trim();
    if (!rawNeedle) continue;

    let candidates = findCandidates(target);
    if (candidates.length === 0) {
      candidates = findCandidates(rawNeedle);
    }

    if (candidates.length === 0) continue;

    let chosenStart = -1;
    let chosenLength = target.length;
    if (text.indexOf(target) === -1) {
      chosenLength = rawNeedle.length;
    }

    // Prefer a match inside the provided context snippet
    if (issue.context && candidates.length > 1) {
      const ctxIdx = text.indexOf(issue.context);
      if (ctxIdx !== -1) {
        const ctxEnd = ctxIdx + issue.context.length;
        const insideContext = candidates.find(
          (pos) =>
            pos >= ctxIdx &&
            pos + chosenLength <= ctxEnd &&
            !isOverlapping(pos, pos + chosenLength)
        );
        if (insideContext !== undefined) {
          chosenStart = insideContext;
        }
      }
    }

    // Otherwise pick the first non-overlapping match
    if (chosenStart === -1) {
      const free = candidates.find(
        (pos) => !isOverlapping(pos, pos + chosenLength)
      );
      if (free !== undefined) {
        chosenStart = free;
      }
    }

    if (chosenStart === -1) continue;

    occupied.push({ start: chosenStart, end: chosenStart + chosenLength });
    spans.push({
      issueId: issue.id,
      start: chosenStart,
      end: chosenStart + chosenLength,
      text: text.slice(chosenStart, chosenStart + chosenLength),
      category: issue.category,
      status: issue.status,
    });
  }

  return spans.sort((a, b) => a.start - b.start);
}

/**
 * Replaces the matched occurrence of an issue's original text with its suggestion.
 */
export function applySingleFix(text: string, issue: FeedbackIssue): string {
  if (!issue.original) return text;

  const findExactIndex = (): { index: number; length: number } | null => {
    const candidates: number[] = [];
    let from = 0;
    while (from <= text.length - issue.original.length) {
      const idx = text.indexOf(issue.original, from);
      if (idx === -1) break;
      candidates.push(idx);
      from = idx + 1;
    }

    if (candidates.length === 0) {
      const trimmed = issue.original.trim();
      const idx = text.indexOf(trimmed);
      if (idx === -1) return null;
      return { index: idx, length: trimmed.length };
    }

    if (candidates.length === 1 || !issue.context) {
      return { index: candidates[0], length: issue.original.length };
    }

    const ctxIdx = text.indexOf(issue.context);
    if (ctxIdx !== -1) {
      const ctxEnd = ctxIdx + issue.context.length;
      const inCtx = candidates.find(
        (c) => c >= ctxIdx && c + issue.original.length <= ctxEnd
      );
      if (inCtx !== undefined) {
        return { index: inCtx, length: issue.original.length };
      }
    }

    return { index: candidates[0], length: issue.original.length };
  };

  const match = findExactIndex();
  if (!match) return text;

  return (
    text.slice(0, match.index) +
    issue.suggestion +
    text.slice(match.index + match.length)
  );
}

/**
 * Computes basic live writing stats for the editor footer.
 */
export function computeTextStats(text: string) {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      characters: 0,
      sentences: 0,
      paragraphs: 0,
      readingMinutes: 0,
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const characters = text.length;
  const sentences = trimmed
    .split(/[.!?]+(?:\s+|$)/)
    .map((s) => s.trim())
    .filter(Boolean).length;
  const paragraphs = trimmed
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(words / 200));

  return {
    words,
    characters,
    sentences: Math.max(1, sentences),
    paragraphs,
    readingMinutes,
  };
}

export interface DiffToken {
  type: 'equal' | 'removed' | 'added';
  value: string;
}

/**
 * Simple word-level LCS diff so students can compare original vs revised drafts cleanly.
 */
export function computeWordDiff(original: string, revised: string): DiffToken[] {
  const tokenize = (s: string) => s.split(/(\s+)/).filter((t) => t.length > 0);
  const a = tokenize(original);
  const b = tokenize(revised);

  // Guard against extremely large inputs in LCS table
  if (a.length * b.length > 350_000) {
    return [
      { type: 'removed', value: original },
      { type: 'added', value: revised },
    ];
  }

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      tokens.push({ type: 'equal', value: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      tokens.push({ type: 'removed', value: a[i] });
      i++;
    } else {
      tokens.push({ type: 'added', value: b[j] });
      j++;
    }
  }

  while (i < m) {
    tokens.push({ type: 'removed', value: a[i] });
    i++;
  }
  while (j < n) {
    tokens.push({ type: 'added', value: b[j] });
    j++;
  }

  // Merge adjacent tokens of the same type for clean rendering
  const merged: DiffToken[] = [];
  for (const token of tokens) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === token.type) {
      prev.value += token.value;
    } else {
      merged.push({ ...token });
    }
  }

  return merged;
}
