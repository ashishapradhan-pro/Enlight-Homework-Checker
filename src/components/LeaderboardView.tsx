import { useMemo, useState } from 'react';
import { Award, Check, Loader2, Pencil, Trophy, X } from 'lucide-react';
import type { GradeLevel } from '../types/homework';
import type { LeaderboardEntry } from '../utils/leaderboard';

type SortKey = 'points' | 'average' | 'checks' | 'best';

const GRADE_FILTERS: Array<'all' | GradeLevel> = [
  'all',
  'Elementary (Grades 3–5)',
  'Middle School (Grades 6–8)',
  'High School (Grades 9–12)',
  'College & Beyond',
];

const SHORT_GRADE: Record<GradeLevel, string> = {
  'Elementary (Grades 3–5)': 'Elementary',
  'Middle School (Grades 6–8)': 'Middle School',
  'High School (Grades 9–12)': 'High School',
  'College & Beyond': 'College',
};

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  currentUserId: string | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onOpenSignIn: () => void;
  onStartChecking: () => void;
  onRenameSelf: (newName: string) => Promise<void>;
}

export function LeaderboardView({
  entries,
  currentUserId,
  isLoading,
  error,
  onRefresh,
  onOpenSignIn,
  onStartChecking,
  onRenameSelf,
}: LeaderboardViewProps) {
  const [sortBy, setSortBy] = useState<SortKey>('points');
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [savingName, setSavingName] = useState(false);

  const myEntry = useMemo(
    () => (currentUserId ? entries.find((e) => e.userId === currentUserId) ?? null : null),
    [entries, currentUserId]
  );

  const ranked = useMemo(() => {
    const filtered =
      gradeFilter === 'all'
        ? entries
        : entries.filter((e) => e.gradeLevel === gradeFilter);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'average') {
        return b.averageScore - a.averageScore || b.checksCompleted - a.checksCompleted;
      }
      if (sortBy === 'checks') {
        return b.checksCompleted - a.checksCompleted || b.totalScorePoints - a.totalScorePoints;
      }
      if (sortBy === 'best') {
        return b.bestScore - a.bestScore || b.averageScore - a.averageScore;
      }
      return b.totalScorePoints - a.totalScorePoints || b.averageScore - a.averageScore;
    });
  }, [entries, gradeFilter, sortBy]);

  const myRank = useMemo(() => {
    if (!currentUserId) return null;
    const idx = ranked.findIndex((e) => e.userId === currentUserId);
    return idx >= 0 ? idx + 1 : null;
  }, [ranked, currentUserId]);

  const totalChecks = useMemo(
    () => entries.reduce((sum, e) => sum + e.checksCompleted, 0),
    [entries]
  );
  const totalWords = useMemo(
    () => entries.reduce((sum, e) => sum + e.totalWordsChecked, 0),
    [entries]
  );

  const startEditing = () => {
    if (!myEntry) return;
    setNameDraft(myEntry.displayName);
    setEditingName(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    setSavingName(true);
    try {
      await onRenameSelf(nameDraft.trim().slice(0, 60));
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  };

  if (!currentUserId) {
    return (
      <div className="mx-auto max-w-[1160px] space-y-8">
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141922] text-balance">
            Student leaderboard
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5A6475]">
            Track total points, average writing scores, and homework streaks across Enlight students.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E5EC] bg-white p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#141922]">
            Sign in to view the leaderboard
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#5A6475]">
            Sign in with Gmail or email to see student rankings and earn points every time you check an assignment. Email addresses are never shown publicly.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#1D4ED8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
            >
              Sign in with Gmail or email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1160px] space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141922] text-balance">
            Student leaderboard
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5A6475]">
            Every checked assignment earns up to 30 rubric points across spelling, grammar, and sentence construction.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#141922] hover:bg-[#F8FAFC] disabled:opacity-50 cursor-pointer"
        >
          {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          Refresh
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Your rank</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141922]">
            {myRank ? `#${myRank}` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Your points</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#1D4ED8]">
            {myEntry ? myEntry.totalScorePoints : 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Total checks</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141922]">
            {totalChecks}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Words reviewed</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141922]">
            {totalWords.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Personal Display Name Row */}
      {myEntry && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E5EC] bg-white px-5 py-3.5 text-sm">
          {editingName ? (
            <form
              onSubmit={(e) => void handleSaveName(e)}
              className="flex flex-wrap items-center gap-2"
            >
              <label htmlFor="lb-display-name" className="text-xs font-medium text-[#475569]">
                Display name
              </label>
              <input
                id="lb-display-name"
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={60}
                required
                className="h-8 rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#141922] focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingName}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-[#1D4ED8] px-3 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#64748B] hover:bg-[#F1F3F7] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6475]">
              <span>Appearing on the leaderboard as</span>
              <span className="font-semibold text-[#141922]">{myEntry.displayName}</span>
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                Edit name
              </button>
            </div>
          )}

          <span className="text-xs text-[#64748B] font-mono tabular-nums">
            Avg {myEntry.averageScore.toFixed(1)}/10 · Best {myEntry.bestScore.toFixed(1)}/10 · {myEntry.checksCompleted} {myEntry.checksCompleted === 1 ? 'check' : 'checks'}
          </span>
        </div>
      )}

      {/* Sort & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EAECEF] p-1">
          {(
            [
              { id: 'points', label: 'Total points' },
              { id: 'average', label: 'Top average' },
              { id: 'checks', label: 'Most checked' },
              { id: 'best', label: 'Best score' },
            ] as Array<{ id: SortKey; label: string }>
          ).map((tab) => {
            const active = sortBy === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSortBy(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

        <label className="inline-flex items-center gap-2 text-xs text-[#5A6475]">
          <span className="font-medium text-[#475569]">Grade</span>
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value as 'all' | GradeLevel)}
            className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141922] cursor-pointer"
          >
            {GRADE_FILTERS.map((level) => (
              <option key={level} value={level}>
                {level === 'all' ? 'All grades' : level}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239]"
        >
          {error}
        </div>
      )}

      {/* Rankings Table */}
      {isLoading && entries.length === 0 ? (
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-10 text-center text-sm text-[#5A6475]">
          Loading student rankings…
        </div>
      ) : ranked.length === 0 ? (
        <div className="rounded-xl border border-[#E2E5EC] bg-white p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569]">
            <Award className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="font-display text-xl font-semibold text-[#141922]">
            {gradeFilter === 'all'
              ? 'Be the first on the leaderboard'
              : 'No students ranked in this grade yet'}
          </p>
          <p className="mx-auto max-w-md text-sm text-[#5A6475]">
            Check a piece of homework while signed in to earn your first rubric points and appear on the board.
          </p>
          <div>
            <button
              type="button"
              onClick={onStartChecking}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#1D4ED8] px-5 text-sm font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              Check homework now
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2E5EC] bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECEFF4] bg-[#FAFBFD] text-xs font-semibold text-[#5A6475]">
                <th className="py-3.5 pl-6 pr-3 w-16">Rank</th>
                <th className="py-3.5 px-3">Student</th>
                <th className="py-3.5 px-3">Grade</th>
                <th className="py-3.5 px-3 text-right">Points</th>
                <th className="py-3.5 px-3 text-right">Average</th>
                <th className="py-3.5 px-3 text-right">Best</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Checks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF4]">
              {ranked.map((entry, idx) => {
                const rank = idx + 1;
                const isMe = entry.userId === currentUserId;
                return (
                  <tr
                    key={entry.userId}
                    className={isMe ? 'bg-[#F0F6FF]' : 'hover:bg-[#FAFBFD]'}
                  >
                    <td className="py-4 pl-6 pr-3 font-mono font-medium tabular-nums text-[#141922]">
                      {rank}
                    </td>
                    <td className="py-4 px-3">
                      <span className="font-semibold text-[#141922]">
                        {entry.displayName}
                      </span>
                      {isMe && (
                        <span className="ml-2 text-xs font-medium text-[#1D4ED8]">
                          (You)
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-3 text-xs text-[#5A6475]">
                      {SHORT_GRADE[entry.gradeLevel] || entry.gradeLevel}
                    </td>
                    <td className="py-4 px-3 text-right font-mono font-medium tabular-nums text-[#1D4ED8]">
                      {entry.totalScorePoints}
                    </td>
                    <td className="py-4 px-3 text-right font-mono tabular-nums text-[#141922]">
                      {entry.averageScore.toFixed(1)}/10
                    </td>
                    <td className="py-4 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {entry.bestScore.toFixed(1)}/10
                    </td>
                    <td className="py-4 pl-3 pr-6 text-right font-mono tabular-nums text-[#475569]">
                      {entry.checksCompleted}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
