import { useState } from 'react';
import { Loader2, Mail } from 'lucide-react';
import { formatAuthError, useAuth } from '../contexts/AuthContext';

type AuthMode = 'signin' | 'signup' | 'reset';

export function AuthScreen() {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, sendResetEmail } =
    useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'google' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setBusy('google');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy('email');
    try {
      if (mode === 'signin') {
        await signInWithEmail(trimmedEmail, password);
      } else if (mode === 'signup') {
        await signUpWithEmail(trimmedEmail, password, displayName);
      } else {
        await sendResetEmail(trimmedEmail);
        setNotice(
          `Password reset link sent to ${trimmedEmail}. Please check your inbox.`
        );
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  return (
    <div className="min-h-screen bg-[#F6F7FA] text-[#141922] flex flex-col">
      <header className="border-b border-[#E2E5EC] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/ENLIGHT_logo_500_X_500_c36d7e1c.png"
              alt="Enlight logo"
              className="h-9 w-9 rounded-full object-contain shrink-0"
            />
            <span className="font-display text-[19px] sm:text-[21px] font-semibold tracking-tight text-[#141922] whitespace-nowrap shrink-0">
              Enlight Homework Checker
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Product Overview */}
          <div className="space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141922] text-balance leading-[1.15]">
                Clear homework feedback that helps students write better
              </h1>
              <p className="text-[15px] leading-relaxed text-[#5A6475] max-w-lg">
                Sign in to type, import, or scan a photo of your homework for instant line-by-line notes on spelling, grammar, and sentence construction — with saved history and live class rankings.
              </p>
            </div>

            <div className="divide-y divide-[#E2E5EC] border-y border-[#E2E5EC]">
              <div className="py-3.5">
                <p className="text-sm font-semibold text-[#141922]">
                  <span className="mark-spelling mr-2 font-medium text-[#881337]">Spelling</span>
                  Typos &amp; homophones
                </p>
                <p className="mt-1 text-xs text-[#5A6475]">
                  Spots misspellings and commonly confused words tailored to your grade level.
                </p>
              </div>
              <div className="py-3.5">
                <p className="text-sm font-semibold text-[#141922]">
                  <span className="mark-grammar mr-2 font-medium text-[#92400E]">Grammar</span>
                  Agreements &amp; punctuation
                </p>
                <p className="mt-1 text-xs text-[#5A6475]">
                  Explains verb tense, subject-verb agreement, apostrophes, and comma rules clearly.
                </p>
              </div>
              <div className="py-3.5">
                <p className="text-sm font-semibold text-[#141922]">
                  <span className="mark-sentence mr-2 font-medium text-[#3730A3]">Sentence</span>
                  Flow &amp; construction
                </p>
                <p className="mt-1 text-xs text-[#5A6475]">
                  Highlights run-ons, fragments, and awkward phrasing with one-click fixes.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Sign-in Card */}
          <div className="lg:col-span-6">
            <div className="mx-auto w-full max-w-[440px] rounded-xl border border-[#E2E5EC] bg-white p-6 shadow-xs sm:p-7">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/ENLIGHT_logo_500_X_500_c36d7e1c.png"
                  alt="Enlight logo"
                  className="h-10 w-10 rounded-full object-contain shrink-0"
                />
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#141922]">
                    {mode === 'signin'
                      ? 'Sign in to continue'
                      : mode === 'signup'
                        ? 'Create student account'
                        : 'Reset your password'}
                  </h2>
                  <p className="text-xs text-[#5A6475]">
                    Your drafts and history stay private to your account
                  </p>
                </div>
              </div>

              {mode !== 'reset' && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleGoogle()}
                    disabled={busy !== null}
                    className="mt-6 flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#141922] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                  >
                    {busy === 'google' ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                    ) : (
                      <svg
                        className="h-4 w-4 shrink-0"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                    )}
                    <span>Continue with Google (Gmail)</span>
                  </button>

                  <div className="my-5 flex items-center gap-3 text-xs text-[#64748B]">
                    <span className="h-px flex-1 bg-[#E2E5EC]" />
                    <span>or use email</span>
                    <span className="h-px flex-1 bg-[#E2E5EC]" />
                  </div>

                  <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-[#F1F3F7] p-1">
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'signin'
                          ? 'bg-white text-[#141922] shadow-xs'
                          : 'text-[#5A6475] hover:text-[#141922]'
                      }`}
                    >
                      Email sign in
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'signup'
                          ? 'bg-white text-[#141922] shadow-xs'
                          : 'text-[#5A6475] hover:text-[#141922]'
                      }`}
                    >
                      Create account
                    </button>
                  </div>
                </>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#9F1239]"
                >
                  {error}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="mb-4 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-xs leading-relaxed text-[#166534]"
                >
                  {notice}
                </div>
              )}

              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-name"
                      className="block text-xs font-medium text-[#334155]"
                    >
                      Full name (optional)
                    </label>
                    <input
                      id="login-name"
                      type="text"
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Maya Lin"
                      maxLength={100}
                      className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#141922] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-[#334155]"
                  >
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@school.edu"
                    maxLength={254}
                    className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#141922] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                {mode !== 'reset' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-[#334155]"
                      >
                        Password
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => switchMode('reset')}
                          className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      id="login-password"
                      type="password"
                      required
                      autoComplete={
                        mode === 'signup' ? 'new-password' : 'current-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'signup'
                          ? 'At least 6 characters'
                          : 'Enter your password'
                      }
                      minLength={6}
                      className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#141922] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy !== null}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#141F35] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1E2E4E] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {busy === 'email' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {mode === 'signin'
                      ? 'Sign in with email'
                      : mode === 'signup'
                        ? 'Create account'
                        : 'Send reset link'}
                  </span>
                </button>
              </form>

              {mode === 'reset' && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
