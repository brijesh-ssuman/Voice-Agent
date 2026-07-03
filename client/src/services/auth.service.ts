import { createClient, type Session } from '@supabase/supabase-js';

const supabase = createClient(import.meta.env.SUPABASE_URL, import.meta.env.SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface ClientSessionUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
}

export interface ClientSession {
  session: Session | null;
  user: ClientSessionUser | null;
}

export function getSupabaseClient() {
  return supabase;
}

export async function getClientSession(): Promise<ClientSession> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;

  return {
    session,
    user: session?.user
      ? {
          id: session.user.id,
          email: session.user.email ?? null,
          fullName:
            session.user.user_metadata?.['full_name'] ?? session.user.user_metadata?.['name'] ?? null,
          avatarUrl: session.user.user_metadata?.['avatar_url'] ?? null,
        }
      : null,
  };
}

export async function signInWithGoogle() {
  const redirectTo = `${import.meta.env.APP_BASE_URL}/dashboard`;
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
    },
  });
}

export async function signOut() {
  return supabase.auth.signOut();
}

export function onAuthStateChange(callback: (session: Session | null) => void) {
  return supabase.auth.onAuthStateChange((_event, session) => callback(session));
}