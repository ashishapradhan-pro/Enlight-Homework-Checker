import { useMemo, useState } from 'react';
import { Award, Check, Crown, Loader2, Pencil, RefreshCw, Trophy, X } from 'lucide-react';
import type { GradeLevel } from '../types/homework';
import {
  getInitials,
  getRankTier,
  RANK_TIERS,
  type LeaderboardEntry,
} from '../utils/leaderboard';

type SortKey = 'points' | 'score' | 'checks';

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

const AVATAR_STYLES = [
  'bg-[#4A5D16] ring-[#D9BC4E] text-white',
  'bg-[#3A7D78] ring-[#9AB7B5] text-white',
  'bg-[#6D35A0] ring-[#B89AD6] text-white',
  'bg-[#3E5C21] ring-[#B4C89E] text-white',
];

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

function formatMetric(entry: LeaderboardEntry, sortBy: SortKey): string {
  if (sortBy === 'score') {
    return `${Math.round(entry.averageScore * 10)}%`;
  }
  if (sortBy === 'checks') {
    return `${entry.checksCompleted} ${entry.checksCompleted === 1 ? 'check' : 'checks'}`;
  }
  return `${entry.totalScorePoints.toLocaleString()} pts`;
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

  const ranked = useMemo(() => {
    const filtered =
      gradeFilter === 'all'
        ? entries
        : entries.filter((e) => e.gradeLevel === gradeFilter);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'score') {
        return b.averageScore - a.averageScore || b.totalScorePoints - a.totalScorePoints;
      }
      if (sortBy === 'checks') {
        return b.checksCompleted - a.checksCompleted || b.totalScorePoints - a.totalScorePoints;
      }
      return b.totalScorePoints - a.totalScorePoints || b.averageScore - a.averageScore;
    });
  }, [entries, gradeFilter, sortBy]);

  const myEntry = useMemo(
    () => (currentUserId ? entries.find((e) => e.userId === currentUserId) ?? null : null),
    [entries, currentUserId]
  );

  const myRank = useMemo(() => {
    if (!currentUserId) return null;
    const idx = ranked.findIndex((e) => e.userId === currentUserId);
    return idx >= 0 ? idx + 1 : null;
  }, [ranked, currentUserId]);

  const topThree = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  const myPoints = myEntry?.totalScorePoints ?? 0;
  const myTier = getRankTier(myPoints);
  const myAvgPct = myEntry ? Math.round(myEntry.averageScore * 10) : 0;

  const standingHeadline = useMemo(() => {
    if (!myRank || ranked.length === 0) return 'Unranked';
    const pct = Math.max(1, Math.ceil((myRank / ranked.length) * 100));
    return `Top ${pct}%`;
  }, [myRank, ranked.length]);

  const motivationText = useMemo(() => {
    if (!myRank || !myEntry) {
      return 'Check your first homework assignment to join the leaderboard and start earning points.';
    }
    if (myRank === 1) {
      return 'You are leading the board. Keep checking homework to stay at #1.';
    }
    const ahead = ranked[myRank - 2];
    if (ahead && sortBy === 'points') {
      const gap = Math.max(1, ahead.totalScorePoints - myEntry.totalScorePoints + 1);
      return `Earn ${gap.toLocaleString()} more pts to pass ${ahead.displayName} for #${myRank - 1}.`;
    }
    return `You are ranked #${myRank} of ${ranked.length}. Keep practicing to climb higher.`;
  }, [myRank, myEntry, ranked, sortBy]);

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
      <div className="mx-auto max-w-[1160px] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EFE2B8] bg-gradient-to-r from-[#FBF4DC] via-[#FCF8EB] to-[#FEFCF5] px-6 py-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9D186] text-[#2A2310] shrink-0">
              <Trophy className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#8A6D1F]">Leaderboard</p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141922]">
                Ranks
              </h1>
              <p className="text-sm text-[#5A6475]">
                Live standings updated whenever a student checks homework.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E5EC] bg-white p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FBF4DC] text-[#8A6D1F]">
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
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#141F35] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1E2E4E] cursor-pointer"
            >
              Sign in with Gmail or email
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Visual podium order: #2 (left), #1 (center), #3 (right)
  const podiumSlots: Array<{
    rank: number;
    entry: LeaderboardEntry;
    pedestalClass: string;
    avatarSize: string;
    avatarTone: string;
  }> = [];

  if (topThree[1]) {
    podiumSlots.push({
      rank: 2,
      entry: topThree[1],
      pedestalClass: 'h-20 bg-gradient-to-b from-[#EDF0F5] to-[#DFE5EE] border-[#D4DCE6]',
      avatarSize: 'h-16 w-16 text-lg',
      avatarTone: AVATAR_STYLES[1],
    });
  }
  if (topThree[0]) {
    podiumSlots.push({
      rank: 1,
      entry: topThree[0],
      pedestalClass: 'h-28 bg-gradient-to-b from-[#F5E3A1] to-[#E9CD70] border-[#DFC05A]',
      avatarSize: 'h-20 w-20 text-xl',
      avatarTone: AVATAR_STYLES[0],
    });
  }
  if (topThree[2]) {
    podiumSlots.push({
      rank: 3,
      entry: topThree[2],
      pedestalClass: 'h-16 bg-gradient-to-b from-[#F2DFC9] to-[#E6C8A8] border-[#DAB996]',
      avatarSize: 'h-15 w-15 text-base',
      avatarTone: AVATAR_STYLES[2],
    });
  }

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      {/* Warm Gold Leaderboard Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EFE2B8] bg-gradient-to-r from-[#FBF4DC] via-[#FCF8EB] to-[#FEFCF5] px-6 py-5">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9D186] text-[#2A2310] shrink-0">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#8A6D1F]">Leaderboard</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141922]">
              Ranks
            </h1>
            <p className="text-sm text-[#5A6475]">
              Live standings updated whenever a student checks homework.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCDFE6] bg-white px-3.5 text-xs font-semibold text-[#141922] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Refresh
        </button>
      </div>

      {/* Tabs & Count Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center rounded-lg border border-[#E2E5EC] bg-white p-1">
          {(
            [
              { id: 'points', label: 'Points' },
              { id: 'score', label: 'Score' },
              { id: 'checks', label: 'Checks' },
            ] as Array<{ id: SortKey; label: string }>
          ).map((tab) => {
            const active = sortBy === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSortBy(tab.id)}
                className={`rounded-md px-4 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#141F35] text-white'
                    : 'text-[#5A6475] hover:text-[#141922]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#5A6475]">
          <label className="inline-flex items-center gap-2">
            <span className="font-medium text-[#475569]">Grade</span>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value as 'all' | GradeLevel)}
              className="rounded-md border border-[#E2E5EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141922] cursor-pointer"
            >
              {GRADE_FILTERS.map((level) => (
                <option key={level} value={level}>
                  {level === 'all' ? 'All grades' : level}
                </option>
              ))}
            </select>
          </label>

          <span className="font-mono tabular-nums text-[#64748B]">
            {ranked.length} {ranked.length === 1 ? 'student' : 'students'} ranked
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239]"
        >
          {error}
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Sidebar Column */}
        <div className="space-y-4 lg:col-span-4">
          {/* Dark Navy Your Standing Card */}
          <div className="rounded-xl bg-gradient-to-br from-[#131F36] to-[#1A2947] p-6 text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#E5C96E]">Your standing</p>
                <p className="mt-1 font-display text-3xl font-semibold tracking-tight">
                  {standingHeadline}
                </p>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  {myRank
                    ? `You are #${myRank} of ${ranked.length} ${ranked.length === 1 ? 'student' : 'students'}.`
                    : 'Submit a check to earn your rank.'}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#4A5D16] text-sm font-semibold text-white ring-2 ring-[#C7AE56]">
                {getInitials(myEntry?.displayName || 'Student')}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
              <div>
                <p className="font-mono text-xl font-medium tabular-nums">
                  {myPoints.toLocaleString()}
                </p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">points</p>
              </div>
              <div>
                <p className="text-lg font-semibold leading-7">
                  {myTier.current.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">level</p>
              </div>
              <div>
                <p className="font-mono text-xl font-medium tabular-nums">
                  {myAvgPct}%
                </p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">avg score</p>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#CBD5E1]">
                  {myTier.next ? (
                    <>
                      Next:{' '}
                      <span className="font-semibold text-[#E5C96E]">
                        {myTier.next.name}
                      </span>{' '}
                      at {myTier.next.min.toLocaleString()} pts
                    </>
                  ) : (
                    <span className="font-semibold text-[#E5C96E]">
                      Highest tier reached
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums text-[#94A3B8]">
                  {myTier.progressPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#D8B243]"
                  style={{ width: `${myTier.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Motivation & Display Name Card */}
          <div className="rounded-xl border border-[#E2E5EC] bg-white p-5 space-y-3">
            <p className="text-sm leading-relaxed text-[#334155]">
              {motivationText}
            </p>

            {myEntry && (
              <div className="border-t border-[#ECEFF4] pt-3">
                {editingName ? (
                  <form
                    onSubmit={(e) => void handleSaveName(e)}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      aria-label="Leaderboard display name"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      maxLength={60}
                      required
                      className="h-8 min-w-0 flex-1 rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#141922] focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="inline-flex h-8 items-center gap-1 rounded-md bg-[#141F35] px-2.5 text-xs font-semibold text-white hover:bg-[#1E2E4E] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingName(false)}
                      aria-label="Cancel rename"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F3F7] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="truncate">
                      Shown as <span className="font-semibold text-[#141922]">{myEntry.displayName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={startEditing}
                      className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      Edit name
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* How Points Work & Rank Tiers Card */}
          <div className="rounded-xl border border-[#E2E5EC] bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#141922]">
              How points work
            </h2>

            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#475569]">Spelling accuracy</dt>
                <dd className="font-mono tabular-nums font-medium text-[#141922]">
                  1–10 pts
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#475569]">Grammar &amp; punctuation</dt>
                <dd className="font-mono tabular-nums font-medium text-[#141922]">
                  1–10 pts
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#475569]">Sentence construction</dt>
                <dd className="font-mono tabular-nums font-medium text-[#141922]">
                  1–10 pts
                </dd>
              </div>
            </dl>

            <div className="border-t border-[#ECEFF4] pt-4">
              <dl className="space-y-2 text-xs">
                {RANK_TIERS.map((tier) => {
                  const isCurrentTier = myTier.current.name === tier.name;
                  return (
                    <div
                      key={tier.name}
                      className={`flex items-center justify-between gap-2 ${
                        isCurrentTier ? 'font-semibold text-[#141922]' : 'text-[#5A6475]'
                      }`}
                    >
                      <dt>{tier.name}</dt>
                      <dd className="font-mono tabular-nums">{tier.rangeLabel}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        </div>

        {/* Right Column: Top Students Podium & List */}
        <div className="lg:col-span-8">
          <section className="overflow-hidden rounded-xl border border-[#E2E5EC] bg-white">
            <div className="flex items-center justify-between border-b border-[#ECEFF4] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#141922]">
                Top Students
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#64748B]">
                Top {ranked.length} of {ranked.length}
              </span>
            </div>

            {isLoading && entries.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#5A6475]">
                Loading student rankings…
              </div>
            ) : ranked.length === 0 ? (
              <div className="p-12 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569]">
                  <Award className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="font-display text-xl font-semibold text-[#141922]">
                  {gradeFilter === 'all'
                    ? 'Be the first on the leaderboard'
                    : 'No students ranked in this grade yet'}
                </p>
                <p className="mx-auto max-w-md text-sm text-[#5A6475]">
                  Check a piece of homework while signed in to earn your first rubric points and take the #1 pedestal.
                </p>
                <div>
                  <button
                    type="button"
                    onClick={onStartChecking}
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-[#141F35] px-5 text-sm font-semibold text-white hover:bg-[#1E2E4E] cursor-pointer"
                  >
                    Check homework now
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Podium Area */}
                <div className="bg-gradient-to-b from-white via-[#FEFCF6] to-[#FCF7E8]/60 px-4 pt-8 pb-0 sm:px-8">
                  <div className="mx-auto flex max-w-[600px] items-end justify-center gap-3 sm:gap-5">
                    {podiumSlots.map((slot) => {
                      const tier = getRankTier(slot.entry.totalScorePoints);
                      const isMe = slot.entry.userId === currentUserId;
                      return (
                        <div
                          key={slot.entry.userId}
                          className="flex min-w-0 flex-1 flex-col items-center text-center"
                        >
                          {slot.rank === 1 && (
                            <Crown
                              className="mb-1.5 h-5 w-5 fill-[#D4A72C] text-[#B88C14]"
                              aria-hidden="true"
                            />
                          )}

                          <div
                            className={`flex items-center justify-center rounded-full font-semibold ring-[3px] shadow-xs ${slot.avatarSize} ${slot.avatarTone}`}
                          >
                            {getInitials(slot.entry.displayName)}
                          </div>

                          <p className="mt-2.5 w-full truncate text-sm font-semibold text-[#141922]">
                            {slot.entry.displayName}
                          </p>
                          {isMe && (
                            <p className="text-[11px] font-medium text-[#8A6D1F]">
                              You
                            </p>
                          )}
                          <p className="text-[11px] text-[#64748B]">
                            {tier.current.name}
                          </p>
                          <p className="mt-0.5 mb-3 font-mono text-xs font-semibold tabular-nums text-[#141922]">
                            {formatMetric(slot.entry, sortBy)}
                          </p>

                          <div
                            className={`flex w-full items-center justify-center rounded-t-xl border border-b-0 ${slot.pedestalClass}`}
                          >
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white font-mono text-xs font-semibold tabular-nums text-[#141922] shadow-xs">
                              {slot.rank}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Remaining Ranked Students (#4+) */}
                {rest.length > 0 && (
                  <div className="divide-y divide-[#ECEFF4] border-t border-[#ECEFF4] bg-white">
                    {rest.map((entry, idx) => {
                      const rank = idx + 4;
                      const tier = getRankTier(entry.totalScorePoints);
                      const isMe = entry.userId === currentUserId;
                      return (
                        <div
                          key={entry.userId}
                          className={`flex items-center justify-between gap-4 px-5 py-4 sm:px-6 ${
                            isMe ? 'bg-[#FBF7EA]' : 'hover:bg-[#FAFBFD]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span className="w-5 font-mono text-xs font-medium tabular-nums text-[#64748B]">
                              {rank}
                            </span>
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#3E5C21] text-xs font-semibold text-white">
                              {getInitials(entry.displayName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#141922]">
                                {entry.displayName}
                                {isMe && (
                                  <span className="ml-1.5 text-xs font-medium text-[#8A6D1F]">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-xs text-[#64748B]">
                                {tier.current.name} · {SHORT_GRADE[entry.gradeLevel] || entry.gradeLevel} · {Math.round(entry.averageScore * 10)}% avg
                              </p>
                            </div>
                          </div>

                          <span className="font-mono text-sm font-semibold tabular-nums text-[#141922] whitespace-nowrap shrink-0">
                            {formatMetric(entry, sortBy)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
