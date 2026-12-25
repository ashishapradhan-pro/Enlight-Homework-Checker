import { useEffect, useRef, useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';

export type AppView = 'editor' | 'examples' | 'history' | 'leaderboard';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onPrimaryAction: () => void;
  isChecking: boolean;
  canCheck: boolean;
  historyCount: number;
  user: User | null;
  authReady: boolean;
  onOpenSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activeView,
  onNavigate,
  onPrimaryAction,
  isChecking,
  canCheck,
  historyCount,
  user,
  authReady,
  onOpenSignIn,
  onSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'editor', label: 'Editor' },
    { id: 'examples', label: 'Examples' },
    {
      id: 'history',
      label: historyCount > 0 ? `History (${historyCount})` : 'History',
    },
    { id: 'leaderboard', label: 'Leaderboard' },
  ];

  const userInitial = (
    user?.displayName?.[0] ||
    user?.email?.[0] ||
    'S'
  ).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E5EC] bg-[#FFFFFF]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#editor"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('editor');
          }}
          className="flex items-center gap-2.5 sm:gap-3 font-display text-[19px] sm:text-[21px] font-semibold tracking-tight text-[#141922] whitespace-nowrap shrink-0"
        >
          <img
            src="/assets/aistudio/ENLIGHT_logo_500_X_500_c36d7e1c.png"
            alt="Enlight logo"
            className="h-9 w-9 rounded-full object-contain shrink-0"
          />
          <span className="hidden md:inline">Enlight Homework Checker</span>
          <span className="md:hidden">Enlight</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-4 sm:gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#141922] font-semibold'
                    : 'text-[#5A6475] hover:text-[#141922]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#1D4ED8]"
                  />
                )}
              </button>
            );
          })}

          {authReady && !user && (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="py-1 text-[#1D4ED8] hover:text-[#1E40AF] hover:underline whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Sign in
            </button>
          )}

          {authReady && user && (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[#CBD5E1] bg-[#F1F5F9] text-xs font-semibold text-[#141922] hover:border-[#1D4ED8] cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  userInitial
                )}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E2E5EC] bg-white p-2 shadow-lg"
                >
                  <div className="border-b border-[#ECEFF4] px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-[#141922]">
                      {user.displayName || 'Student'}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#BE123C] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            disabled={activeView === 'editor' && (isChecking || !canCheck)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-3.5 sm:px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#64748B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeView === 'editor' && isChecking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span className="hidden sm:inline">Checking…</span>
              </>
            ) : activeView === 'editor' ? (
              <>
                <span className="hidden sm:inline">Check Homework</span>
                <span className="sm:hidden">Check</span>
              </>
            ) : (
              'Open Editor'
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
