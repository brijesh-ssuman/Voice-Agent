/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getClientSession, onAuthStateChange, signInWithGoogle, signOut } from '../services/auth.service';

interface AuthContextValue {
  session: Session | null;
  user: {
    id: string;
    email: string | null;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
  accessToken: string | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void getClientSession().then(({ session: initialSession }) => {
      if (mounted) {
        setSession(initialSession);
        setLoading(false);
      }
    });

    const { data } = onAuthStateChange((nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const supabaseUser = session?.user ?? null;

    return {
      session,
      user: supabaseUser
        ? {
            id: supabaseUser.id,
            email: supabaseUser.email ?? null,
            fullName:
              supabaseUser.user_metadata?.['full_name'] ?? supabaseUser.user_metadata?.['name'] ?? null,
            avatarUrl: supabaseUser.user_metadata?.['avatar_url'] ?? null,
          }
        : null,
      accessToken: session?.access_token ?? null,
      loading,
      signIn: async () => {
        await signInWithGoogle();
      },
      signOut: async () => {
        await signOut();
      },
    };
  }, [loading, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}