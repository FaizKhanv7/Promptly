import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

export type Profile = {
  id: string;
  display_name: string;
  avatar_color: string;
  bio: string;
  created_at: string;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  last_active_at?: string | null;
  role: 'student' | 'teacher';
  /** Set only by an administrator; role = 'teacher' grants nothing without it. */
  teacher_verified?: boolean;
  /** Pending request for teacher access; the user may set this, it grants nothing. */
  teacher_requested?: boolean;
};

export const AVATAR_COLORS = ['#46EA85', '#87F2B0', '#87F2B0', '#a78bfa', '#f472b6', '#fb923c', '#21E66C', '#facc15'];

type ProfileContextValue = {
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => void;
  needsSetup: boolean; // signed in, Supabase configured, but no profile row yet
  createProfile: (displayName: string, avatarColor: string, role?: Profile['role']) => Promise<{ error: string | null }>;
  updateProfile: (patch: Partial<Pick<Profile, 'display_name' | 'avatar_color' | 'bio' | 'teacher_requested'>>) => Promise<{ error: string | null }>;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!supabase || !user) {
      setProfile(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setError(error.message);
          setLoading(false);
          return;
        }
        setProfile((data as Profile | null) ?? null);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, revision]);

  const createProfile = async (displayName: string, avatarColor: string, role: Profile['role'] = 'student') => {
    if (!supabase || !user) return { error: 'Sign-in is not configured for this deployment.' };

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        display_name: displayName.trim(),
        avatar_color: avatarColor,
        // The database rejects any other role from a client; teachers are verified by an administrator.
        role: 'student',
        teacher_requested: role === 'teacher',
      })
      .select()
      .single();

    if (error) {
      const message = error.code === '23505' ? 'That username is already taken.' : error.message;
      return { error: message };
    }

    setProfile(data as Profile);
    return { error: null };
  };

  const updateProfile: ProfileContextValue['updateProfile'] = async (patch) => {
    if (!supabase || !user) return { error: 'Sign-in is not configured for this deployment.' };

    const { data, error } = await supabase.from('profiles').update(patch).eq('id', user.id).select().single();

    if (error) {
      const message = error.code === '23505' ? 'That username is already taken.' : error.message;
      return { error: message };
    }

    setProfile(data as Profile);
    return { error: null };
  };

  const value: ProfileContextValue = {
    profile,
    loading,
    error,
    refreshProfile: () => setRevision((value) => value + 1),
    needsSetup: !!user && !!supabase && !loading && !error && !profile,
    createProfile,
    updateProfile,
  };

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used within a ProfileProvider');
  return ctx;
}
