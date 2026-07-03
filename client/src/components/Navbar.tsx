import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface NavbarProps {
  onNavigateDashboard?: () => void;
}

export function Navbar({ onNavigateDashboard }: NavbarProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-white/8 bg-ink-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onNavigateDashboard} className="text-left">
          <div className="text-xs uppercase tracking-[0.35em] text-accent-400">Voice Agent</div>
          <div className="mt-1 text-lg font-semibold text-white">Khandelwal Motors </div>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 transition hover:border-white/20 hover:bg-white/10"
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName ?? 'User avatar'} className="h-8 w-8 rounded-full object-cover" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-500/20 text-xs font-semibold text-accent-300">
                {(user?.fullName ?? user?.email ?? 'U').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="hidden text-left sm:block">
              <div className="font-medium text-white">{user?.fullName ?? 'Signed in user'}</div>
              {/* <div className="text-xs text-slate-400">Google OAuth</div> */}
            </div>
          </button>

          {open ? (
            <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-white/10 bg-ink-900 p-2 shadow-glow">
              <div className="px-3 py-2 text-xs text-slate-400">{user?.email ?? 'No email available'}</div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/history');
                }}
                className="w-full rounded-xl bg-white/5 px-3 py-2 text-left text-sm text-white transition hover:bg-white/10 mb-2"
              >
                Conversation History
              </button>
              <button
                type="button"
                onClick={async () => {
                  setOpen(false);
                  await signOut();
                }}
                className="w-full rounded-xl bg-white/5 px-3 py-2 text-left text-sm text-white transition hover:bg-white/10"
              >
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}