import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { setActiveStorageUser } from '../lib/accountStorage';
import { keepIfSameUser } from '../lib/sessionIdentity';

function authMessage(error: { code?: string; message: string } | null) {
  if (!error) return null;
  switch (error.code) {
    case 'over_email_send_rate_limit':
      return 'Supabase has reached its test email limit (2 per hour for this project). Wait before requesting another link, or set up custom SMTP in Supabase Authentication.';
    case 'email_address_not_authorized':
      return 'This project can only email team members right now. The site owner needs to set up email delivery.';
    case 'email_not_confirmed':
      return 'Please confirm your email before signing in. Check your inbox and spam folder.';
    case 'invalid_credentials':
      return 'We couldn’t sign you in. If you used this email before, choose “Forgot password?” to set or reset its password.';
    case 'weak_password':
      return 'Please choose a stronger password.';
    default:
      return error.message;
  }
}

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  signInWithPassword: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, displayName: string, intent: 'student' | 'teacher') => Promise<{ error: string | null; needsConfirmation: boolean }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: (intent: 'student' | 'teacher') => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const SESSION_RESTORE_TIMEOUT_MS = 3500;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    // Restoring a stored session refreshes its token over the network. When
    // the auth server is slow or unreachable that retries for ~25 s, and the
    // whole site stayed blank meanwhile. After a short wait, render as a guest;
    // a session that arrives later still signs the visitor in.
    const giveUp = window.setTimeout(() => setLoading(false), SESSION_RESTORE_TIMEOUT_MS);

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Failed to restore session', error);
      setActiveStorageUser(data.session?.user.id ?? null);
      setSession(data.session ?? null);
    }).catch(() => {
      setActiveStorageUser(null);
    }).finally(() => {
      window.clearTimeout(giveUp);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setActiveStorageUser(newSession?.user.id ?? null);
      // Supabase re-emits SIGNED_IN / TOKEN_REFRESHED every time a browser tab
      // regains focus (and on each silent token refresh), each with a brand-new
      // session object. Replacing state with it handed every consumer a new
      // `user` identity, which re-ran the profile fetch, flipped RequireAccount
      // to its "Loading your account…" screen and unmounted the whole page
      // (that is what reset games and sent people back to the article step
      // after switching tabs). Keep the existing object while it is still the
      // same account at the same revision.
      setSession((prev) => keepIfSameUser(prev, newSession));
    });

    return () => {
      window.clearTimeout(giveUp);
      listener.subscription.unsubscribe();
    };
  }, []);

  const unavailable = 'Sign-in is not configured for this deployment.';
  const signInWithPassword: AuthContextValue['signInWithPassword'] = async (email, password) => {
    if (!supabase) return { error: unavailable };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: authMessage(error) };
  };
  const signUp: AuthContextValue['signUp'] = async (email, password, displayName, intent) => {
    if (!supabase) return { error: unavailable, needsConfirmation: false };
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        emailRedirectTo: `${window.location.origin}/portal`,
        data: { display_name: displayName.trim(), intended_role: intent },
      },
    });
    return { error: authMessage(error), needsConfirmation: !error && !data.session };
  };
  const resetPassword: AuthContextValue['resetPassword'] = async (email) => {
    if (!supabase) return { error: unavailable };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error: authMessage(error) };
  };
  const updatePassword: AuthContextValue['updatePassword'] = async (password) => {
    if (!supabase) return { error: unavailable };
    const { error } = await supabase.auth.updateUser({ password });
    return { error: error?.message ?? null };
  };
  const signInWithGoogle: AuthContextValue['signInWithGoogle'] = async (intent) => {
    if (!supabase) return { error: unavailable };
    // This is an onboarding preference only. Teacher authorization stays in the database.
    window.sessionStorage.setItem('promptly:auth-intent', intent);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/portal` },
    });
    if (error) window.sessionStorage.removeItem('promptly:auth-intent');
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    window.sessionStorage.removeItem('promptly:auth-intent');
  };

  const value: AuthContextValue = {
    user: session?.user ?? null,
    loading,
    isConfigured: supabase !== null,
    signInWithPassword,
    signUp,
    resetPassword,
    updatePassword,
    signInWithGoogle,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
