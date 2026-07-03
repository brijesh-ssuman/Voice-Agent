import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { session, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate, session]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 text-white">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(37,184,245,0.25),_transparent_34%),radial-gradient(circle_at_bottom_right,_rgba(255,209,102,0.16),_transparent_28%),linear-gradient(180deg,_#07111f_0%,_#0c1729_100%)] px-4 text-white">
      <div className="absolute inset-0 opacity-50 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:64px_64px]" />
      <section className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/10 bg-ink-900/80 p-8 shadow-glow backdrop-blur-xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-sun-400 text-2xl font-bold text-white shadow-glow">
            A
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">AI Voice Agent</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Secure Google sign-in for the voice operations dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            setSubmitting(true);
            try {
              await signIn();
            } finally {
              setSubmitting(false);
            }
          }}
          className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-ink-950 transition hover:scale-[1.01] hover:bg-slate-100 disabled:opacity-70"
          disabled={submitting}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
            <svg viewBox="0 0 48 48" aria-hidden="true" className="h-4 w-4">
              <path fill="#FFC107" d="M43.6 20.5h-1.6V20H24v8h11.3C33.6 32.9 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.7 1.1 7.8 3l5.7-5.7C33.8 6.2 29.2 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.4 18.9 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C33.8 6.2 29.2 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.1 0 9.8-2 13.3-5.2l-6.1-5c-2 1.5-4.5 2.4-7.2 2.4-5.1 0-9.5-3.1-11.3-7.4l-6.6 5.1C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5h-1.6V20H24v8h11.3c-1 2.7-2.9 4.9-5.2 6.2l.1-.1 6.1 5C35.9 37.7 40 32 40 24c0-1.2-.1-2.3-.4-3.5z" />
            </svg>
          </span>
          {submitting ? 'Redirecting to Google...' : 'Sign in with Google'}
        </button>
      </section>
    </main>
  );
}