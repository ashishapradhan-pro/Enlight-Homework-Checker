/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { AuthScreen } from './components/AuthScreen';
import { ExamplesView } from './components/ExamplesView';
import { FeedbackRail } from './components/FeedbackRail';
import { Header, type AppView } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { LeaderboardView } from './components/LeaderboardView';
import { ManuscriptPane, type DeskTab } from './components/ManuscriptPane';
import { useAuth } from './contexts/AuthContext';
import { SAMPLE_HOMEWORK } from './data/samples';
import type {
  AssignmentType,
  CheckResult,
  FeedbackIssue,
  GradeLevel,
  HomeworkRecord,
  IssueCategory,
  SampleHomework,
} from './types/homework';
import {
  deleteUserHomework,
  fetchUserHomeworks,
  saveUserHomework,
  updateUserHomework,
} from './utils/firestoreHistory';
import { applySingleFix } from './utils/highlights';
import { compressPhotoForOcr } from './utils/imageCompress';
import {
  fetchLeaderboard,
  recordLeaderboardCheck,
  updateLeaderboardDisplayName,
  type LeaderboardEntry,
} from './utils/leaderboard';
import {
  clearLegacyStorage,
  loadUserDraft,
  saveUserDraft,
} from './utils/storage';

const DEFAULT_GRADE: GradeLevel = 'Middle School (Grades 6–8)';
const DEFAULT_TYPE: AssignmentType = 'Essay';

async function postJsonWithRetry(
  url: string,
  payload: unknown,
  retries = 1
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 50000);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type') || '';
      let data: Record<string, unknown> = {};
      if (contentType.includes('application/json')) {
        data = (await response.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
      } else {
        const rawText = (await response.text().catch(() => '')).trim();
        if (!response.ok) {
          if (response.status === 504 || response.status === 408) {
            data = {
              error: `The server timed out (HTTP ${response.status}). Please try again.`,
            };
          } else if (response.status === 404) {
            data = {
              error: `API route not found (HTTP 404) at ${url}. Please make sure the latest build is deployed.`,
            };
          } else {
            const snippet = rawText
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 120);
            data = {
              error: snippet
                ? `Server error (HTTP ${response.status}): ${snippet}`
                : `Server error (HTTP ${response.status}). Please try again.`,
            };
          }
        }
      }

      // Retry once on transient gateway/server timeouts
      if (
        !response.ok &&
        (response.status === 502 ||
          response.status === 503 ||
          response.status === 504) &&
        attempt < retries
      ) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }

      return { ok: response.ok, status: response.status, data };
    } catch (err) {
      window.clearTimeout(timeoutId);
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
    }
  }

  if (lastError instanceof DOMException && lastError.name === 'AbortError') {
    throw new Error(
      'The request took too long to finish. Please try again with a slightly shorter draft.'
    );
  }
  throw new Error(
    'Could not connect to the feedback server. Please check your internet connection and try again.'
  );
}

export default function App() {
  const { user, authReady, resendVerification, signOut } = useAuth();

  const [activeView, setActiveView] = useState<AppView>('editor');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);

  const [title, setTitle] = useState<string>('');
  const [text, setText] = useState<string>('');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(DEFAULT_GRADE);
  const [assignmentType, setAssignmentType] = useState<AssignmentType>(DEFAULT_TYPE);

  const [originalCheckedText, setOriginalCheckedText] = useState<string>('');
  const [result, setResult] = useState<CheckResult | null>(null);
  const [issues, setIssues] = useState<FeedbackIssue[]>([]);
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);

  const [deskTab, setDeskTab] = useState<DeskTab>('write');
  const [activeFilter, setActiveFilter] = useState<'all' | IssueCategory>('all');
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  const [isChecking, setIsChecking] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [scanProgress, setScanProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [history, setHistory] = useState<HomeworkRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    if (!user) {
      setLeaderboard([]);
      setLeaderboardError(null);
      return;
    }
    setIsLoadingLeaderboard(true);
    setLeaderboardError(null);
    try {
      const entries = await fetchLeaderboard();
      setLeaderboard(entries);
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
      setLeaderboardError('Could not load leaderboard rankings right now.');
    } finally {
      setIsLoadingLeaderboard(false);
    }
  }, [user]);

  useEffect(() => {
    if (activeView === 'leaderboard' && authReady && user) {
      void loadLeaderboard();
    }
  }, [activeView, authReady, user, loadLeaderboard]);

  // Remove any old unauthenticated global draft/history keys from localStorage once
  useEffect(() => {
    clearLegacyStorage();
  }, []);

  // Save draft strictly scoped to the currently signed-in user's UID
  useEffect(() => {
    if (!authReady || !user) return;
    saveUserDraft(user.uid, { title, text, gradeLevel, assignmentType });
  }, [authReady, user, title, text, gradeLevel, assignmentType]);

  // Load user-scoped draft and Firestore history on sign-in; clear everything on sign-out
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setTitle('');
      setText('');
      setGradeLevel(DEFAULT_GRADE);
      setAssignmentType(DEFAULT_TYPE);
      setOriginalCheckedText('');
      setResult(null);
      setIssues([]);
      setActiveRecordId(null);
      setSelectedIssueId(null);
      setActiveFilter('all');
      setDeskTab('write');
      setError(null);
      setHistory([]);
      setLeaderboard([]);
      setVerificationSent(false);
      setActiveView('editor');
      return;
    }

    const userDraft = loadUserDraft(user.uid);
    if (userDraft) {
      setTitle(userDraft.title);
      setText(userDraft.text);
      setGradeLevel(userDraft.gradeLevel);
      setAssignmentType(userDraft.assignmentType);
    }

    let cancelled = false;
    setIsLoadingHistory(true);
    fetchUserHomeworks(user.uid)
      .then((remoteRecords) => {
        if (!cancelled) {
          setHistory(remoteRecords);
        }
      })
      .catch((err) => {
        console.error('Failed to load cloud history:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingHistory(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Keep active history entry synced when user applies or ignores notes
  const syncActiveHistory = useCallback(
    (updatedText: string, updatedIssues: FeedbackIssue[], recordId: string | null) => {
      if (!recordId) return;

      let updatedTitle = title.trim() || 'Untitled assignment';
      let updatedResult: (CheckResult & { issues: FeedbackIssue[] }) | null = null;

      setHistory((prev) =>
        prev.map((rec) => {
          if (rec.id !== recordId) return rec;
          updatedTitle = rec.title || updatedTitle;
          updatedResult = { ...rec.result, issues: updatedIssues };
          return {
            ...rec,
            currentText: updatedText,
            result: updatedResult,
          };
        })
      );

      if (user && updatedResult) {
        void updateUserHomework(user.uid, recordId, {
          title: updatedTitle,
          currentText: updatedText,
          result: updatedResult,
        }).catch((err) => {
          console.error('Failed to update homework in Firestore:', err);
        });
      }
    },
    [title, user]
  );

  const runCheck = useCallback(
    async (override?: {
      text: string;
      title: string;
      gradeLevel: GradeLevel;
      assignmentType: AssignmentType;
    }) => {
      const targetText = (override?.text ?? text).trim();
      const targetTitle = (override?.title ?? title).trim() || 'Untitled assignment';
      const targetGrade = override?.gradeLevel ?? gradeLevel;
      const targetType = override?.assignmentType ?? assignmentType;

      if (!targetText) {
        setError('Please enter or paste some homework before checking.');
        return;
      }

      setError(null);
      setIsChecking(true);
      setSelectedIssueId(null);
      setActiveFilter('all');

      try {
        const { ok, data } = await postJsonWithRetry('/api/check', {
          text: targetText,
          title: targetTitle,
          gradeLevel: targetGrade,
          assignmentType: targetType,
        });

        if (!ok) {
          throw new Error(
            String(data.error || 'Could not check your homework. Please try again.')
          );
        }

        const checkedResult = data as unknown as CheckResult;
        const normalizedIssues: FeedbackIssue[] = Array.isArray(checkedResult.issues)
          ? checkedResult.issues.map((item) => ({
              ...item,
              status: item.status || 'open',
            }))
          : [];

        const recordId = `hw-${Date.now()}`;
        const newRecord: HomeworkRecord = {
          id: recordId,
          title: targetTitle,
          gradeLevel: targetGrade,
          assignmentType: targetType,
          originalText: targetText,
          currentText: targetText,
          result: { ...checkedResult, issues: normalizedIssues },
          checkedAt: new Date().toISOString(),
        };

        setOriginalCheckedText(targetText);
        setText(targetText);
        setResult({ ...checkedResult, issues: normalizedIssues });
        setIssues(normalizedIssues);
        setActiveRecordId(recordId);
        setDeskTab('review');
        setHistory((prev) => [newRecord, ...prev]);

        if (user) {
          void saveUserHomework(user.uid, newRecord).catch((err) => {
            console.error('Failed to save homework to Firestore:', err);
          });
          void recordLeaderboardCheck(user, targetGrade, targetText, {
            ...checkedResult,
            issues: normalizedIssues,
          })
            .then(() => {
              if (activeView === 'leaderboard') {
                void loadLeaderboard();
              }
            })
            .catch((err) => {
              console.error('Failed to update leaderboard:', err);
            });
        }

        if (normalizedIssues.length > 0) {
          setSelectedIssueId(normalizedIssues[0].id);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Something went wrong while checking your homework.'
        );
      } finally {
        setIsChecking(false);
      }
    },
    [text, title, gradeLevel, assignmentType, user, activeView, loadLeaderboard]
  );

  const handleLoadSample = useCallback(
    (sample?: SampleHomework, autoCheck = false) => {
      const chosen = sample ?? SAMPLE_HOMEWORK[1];
      setActiveView('editor');
      setTitle(chosen.title);
      setGradeLevel(chosen.gradeLevel);
      setAssignmentType(chosen.assignmentType);
      setText(chosen.text);
      setOriginalCheckedText('');
      setResult(null);
      setIssues([]);
      setActiveRecordId(null);
      setSelectedIssueId(null);
      setError(null);
      setDeskTab('write');

      if (autoCheck) {
        void runCheck({
          text: chosen.text,
          title: chosen.title,
          gradeLevel: chosen.gradeLevel,
          assignmentType: chosen.assignmentType,
        });
      }
    },
    [runCheck]
  );

  const handleClear = () => {
    setTitle('');
    setText('');
    setOriginalCheckedText('');
    setResult(null);
    setIssues([]);
    setActiveRecordId(null);
    setSelectedIssueId(null);
    setActiveFilter('all');
    setError(null);
    setDeskTab('write');
  };

  const handleTextChange = (newText: string) => {
    setText(newText);
    if (error) setError(null);
  };

  const handleApplyIssue = (issueId: string) => {
    const issue = issues.find((i) => i.id === issueId);
    if (!issue || issue.status === 'applied') return;

    const updatedText = applySingleFix(text, issue);
    const updatedIssues = issues.map((item) =>
      item.id === issueId ? { ...item, status: 'applied' as const } : item
    );

    setText(updatedText);
    setIssues(updatedIssues);
    if (result) {
      setResult({ ...result, issues: updatedIssues });
    }
    syncActiveHistory(updatedText, updatedIssues, activeRecordId);
  };

  const handleApplyAll = () => {
    let nextText = text;
    const updatedIssues = issues.map((issue) => {
      if (issue.status !== 'open') return issue;
      const patched = applySingleFix(nextText, issue);
      if (patched !== nextText) {
        nextText = patched;
        return { ...issue, status: 'applied' as const };
      }
      return issue;
    });

    setText(nextText);
    setIssues(updatedIssues);
    if (result) {
      setResult({ ...result, issues: updatedIssues });
    }
    syncActiveHistory(nextText, updatedIssues, activeRecordId);
  };

  const handleDismissIssue = (issueId: string) => {
    const updatedIssues = issues.map((item) =>
      item.id === issueId ? { ...item, status: 'dismissed' as const } : item
    );
    setIssues(updatedIssues);
    if (result) {
      setResult({ ...result, issues: updatedIssues });
    }
    syncActiveHistory(text, updatedIssues, activeRecordId);
  };

  const handleUndoDismiss = (issueId: string) => {
    const updatedIssues = issues.map((item) =>
      item.id === issueId ? { ...item, status: 'open' as const } : item
    );
    setIssues(updatedIssues);
    if (result) {
      setResult({ ...result, issues: updatedIssues });
    }
    syncActiveHistory(text, updatedIssues, activeRecordId);
  };

  const handleUseRevised = () => {
    if (!result) return;
    const updatedIssues = issues.map((item) =>
      item.status === 'open' ? { ...item, status: 'applied' as const } : item
    );
    setText(result.revisedText);
    setIssues(updatedIssues);
    setResult({ ...result, issues: updatedIssues });
    setDeskTab('write');
    syncActiveHistory(result.revisedText, updatedIssues, activeRecordId);
  };

  const handleUploadPhotos = async (incomingFiles: File[]) => {
    const allowed = new Set(['image/png', 'image/jpeg', 'image/webp']);
    const validFiles = incomingFiles.filter((f) => allowed.has(f.type));
    if (validFiles.length === 0) {
      setError('Please select PNG, JPG, or WebP homework photos.');
      return;
    }

    const MAX_PHOTOS = 6;
    const batch = validFiles.slice(0, MAX_PHOTOS);
    if (validFiles.length > MAX_PHOTOS) {
      setError(`Scanning the first ${MAX_PHOTOS} photos at a time for speed.`);
    } else {
      setError(null);
    }

    setIsTranscribing(true);
    setScanProgress({ done: 0, total: batch.length });
    setDeskTab('write');

    try {
      let completed = 0;
      const results = await Promise.all(
        batch.map(async (file, index) => {
          const compressed = await compressPhotoForOcr(file);
          const { ok, data } = await postJsonWithRetry('/api/transcribe', {
            imageBase64: compressed.base64,
            mimeType: compressed.mimeType,
          });
          if (!ok) {
            throw new Error(
              String(data.error || `Could not read text from photo ${index + 1}.`)
            );
          }
          completed += 1;
          setScanProgress({ done: completed, total: batch.length });
          return String(data.text || '').trim();
        })
      );

      const combinedPages = results.filter(Boolean).join('\n\n');
      if (!combinedPages) {
        throw new Error('Could not find readable text in the selected photos.');
      }

      setText((prev) => {
        const trimmedPrev = prev.trim();
        const next = trimmedPrev
          ? `${trimmedPrev}\n\n${combinedPages}`
          : combinedPages;
        return next.slice(0, 20000);
      });
      setResult(null);
      setIssues([]);
      setOriginalCheckedText('');

      if (!title.trim()) {
        setTitle(
          batch.length > 1
            ? `Scanned homework (${batch.length} pages)`
            : batch[0].name.replace(/\.[^.]+$/, '') || 'Scanned homework'
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not transcribe those photos. Please try clearer images.'
      );
    } finally {
      setIsTranscribing(false);
      setScanProgress(null);
    }
  };

  const handleOpenRecord = (record: HomeworkRecord) => {
    setTitle(record.title);
    setGradeLevel(record.gradeLevel);
    setAssignmentType(record.assignmentType);
    setOriginalCheckedText(record.originalText);
    setText(record.currentText);
    setResult(record.result);
    setIssues(record.result.issues);
    setActiveRecordId(record.id);
    setActiveFilter('all');
    setSelectedIssueId(record.result.issues[0]?.id ?? null);
    setDeskTab('review');
    setError(null);
    setActiveView('editor');
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeRecordId === id) {
      setActiveRecordId(null);
    }
    if (user) {
      void deleteUserHomework(user.uid, id).catch((err) => {
        console.error('Failed to delete homework from Firestore:', err);
      });
    }
  };

  const handleClearAllHistory = () => {
    const toDelete = history.map((item) => item.id);
    setHistory([]);
    setActiveRecordId(null);
    if (user) {
      for (const id of toDelete) {
        void deleteUserHomework(user.uid, id).catch((err) => {
          console.error('Failed to delete homework from Firestore:', err);
        });
      }
    }
  };

  const handlePrimaryHeaderAction = () => {
    if (activeView === 'editor') {
      void runCheck();
    } else {
      setActiveView('editor');
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setVerificationSent(true);
    } catch {
      // Ignore transient rate limit errors
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7FA]">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/assets/aistudio/ENLIGHT_logo_500_X_500_c36d7e1c.png"
            alt="Enlight logo"
            className="h-12 w-12 rounded-full object-contain"
          />
          <p className="text-xs font-medium text-[#64748B]">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-[#F6F7FA] text-[#141922] flex flex-col">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        onPrimaryAction={handlePrimaryHeaderAction}
        isChecking={isChecking}
        canCheck={Boolean(text.trim())}
        historyCount={history.length}
        user={user}
        authReady={authReady}
        onOpenSignIn={() => setAuthModalOpen(true)}
        onSignOut={() => void signOut()}
      />

      {user && !user.emailVerified && user.providerData.some((p) => p.providerId === 'password') && (
        <div className="border-b border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-center text-xs text-[#92400E]">
          {verificationSent ? (
            <span>Verification link sent to {user.email}. Check your inbox.</span>
          ) : (
            <span>
              Please verify your email address ({user.email}).{' '}
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                className="font-semibold underline hover:text-[#78350F] cursor-pointer"
              >
                Resend verification link
              </button>
            </span>
          )}
        </div>
      )}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {activeView === 'editor' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="max-w-2xl space-y-1">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141922] text-balance">
                  Homework review desk
                </h1>
                <p className="text-sm text-[#5A6475]">
                  Clear feedback on spelling, grammar, and sentence construction — written to help you learn, not just fix typos.
                </p>
              </div>
              {result && (
                <p className="text-xs text-[#64748B] tabular-nums">
                  {issues.filter((i) => i.status === 'open').length} open{' '}
                  {issues.filter((i) => i.status === 'open').length === 1
                    ? 'suggestion'
                    : 'suggestions'}{' '}
                  · {issues.filter((i) => i.status === 'applied').length} applied
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 xl:col-span-8">
                <ManuscriptPane
                  title={title}
                  onTitleChange={setTitle}
                  gradeLevel={gradeLevel}
                  onGradeLevelChange={setGradeLevel}
                  assignmentType={assignmentType}
                  onAssignmentTypeChange={setAssignmentType}
                  text={text}
                  onTextChange={handleTextChange}
                  originalCheckedText={originalCheckedText}
                  result={result}
                  issues={issues}
                  deskTab={deskTab}
                  onDeskTabChange={setDeskTab}
                  activeFilter={activeFilter}
                  selectedIssueId={selectedIssueId}
                  onSelectIssue={setSelectedIssueId}
                  onCheck={() => void runCheck()}
                  onClear={handleClear}
                  onLoadSample={() => handleLoadSample(SAMPLE_HOMEWORK[1], false)}
                  onUseRevised={handleUseRevised}
                  onUploadPhotos={handleUploadPhotos}
                  isChecking={isChecking}
                  isTranscribing={isTranscribing}
                  scanProgress={scanProgress}
                  error={error}
                />
              </div>

              <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
                <FeedbackRail
                  result={result}
                  issues={issues}
                  isChecking={isChecking}
                  activeFilter={activeFilter}
                  onFilterChange={setActiveFilter}
                  selectedIssueId={selectedIssueId}
                  onSelectIssue={(id) => {
                    setSelectedIssueId(id);
                    if (deskTab === 'write' && result) {
                      setDeskTab('review');
                    }
                  }}
                  onApplyIssue={handleApplyIssue}
                  onDismissIssue={handleDismissIssue}
                  onUndoDismiss={handleUndoDismiss}
                  onApplyAll={handleApplyAll}
                  onLoadSample={() => handleLoadSample(SAMPLE_HOMEWORK[1], true)}
                />
              </div>
            </div>
          </div>
        )}

        {activeView === 'examples' && (
          <ExamplesView onSelectSample={handleLoadSample} />
        )}

        {activeView === 'history' && (
          <HistoryView
            records={history}
            onOpenRecord={handleOpenRecord}
            onDeleteRecord={handleDeleteRecord}
            onClearAll={handleClearAllHistory}
            onStartNew={() => {
              handleClear();
              setActiveView('editor');
            }}
            signedInEmail={user?.email ?? null}
            onOpenSignIn={() => setAuthModalOpen(true)}
            isLoading={isLoadingHistory}
          />
        )}

        {activeView === 'leaderboard' && (
          <LeaderboardView
            entries={leaderboard}
            currentUserId={user?.uid ?? null}
            isLoading={isLoadingLeaderboard}
            error={leaderboardError}
            onRefresh={() => void loadLeaderboard()}
            onOpenSignIn={() => setAuthModalOpen(true)}
            onStartChecking={() => setActiveView('editor')}
            onRenameSelf={async (newName) => {
              if (!user) return;
              await updateLeaderboardDisplayName(user.uid, newName);
              setLeaderboard((prev) =>
                prev.map((entry) =>
                  entry.userId === user.uid
                    ? { ...entry, displayName: newName }
                    : entry
                )
              );
            }}
          />
        )}
      </main>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
