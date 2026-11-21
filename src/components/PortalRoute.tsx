import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { loadAuthReturn, saveAuthReturn } from '../lib/authReturn';

export default function PortalRoute({ children, teacher = false, landing = false }: { children?: ReactNode; teacher?: boolean; landing?: boolean }) {
  const { user, loading: authLoading, isConfigured } = useAuth();
  const { profile, loading: profileLoading, error: profileError, refreshProfile } = useProfile();
  const location = useLocation();
  const next = landing ? loadAuthReturn() : undefined;

  useEffect(() => {
    if (next && user && !authLoading && !profileLoading && !profileError) saveAuthReturn(undefined);
  }, [next, user, authLoading, profileLoading, profileError]);

  if (authLoading || (user && profileLoading)) {
    return <div role="status" className="flex min-h-screen items-center justify-center bg-[#FFFFFF] text-sm text-[#615448]">Loading your account…</div>;
  }
  if (!isConfigured || !user) return <Navigate to="/login" replace state={{ from: landing ? undefined : location.pathname + location.search + location.hash }} />;
  if (profileError) return <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FFFFFF] px-6 text-center text-[#241C18]"><p>We couldn’t load your profile. {profileError}</p><button onClick={refreshProfile} className="rounded-full bg-[#241814] px-5 py-2.5 text-sm text-white">Try again</button></div>;
  if (!profile?.username) return <Navigate to={`/username${location.search}`} replace state={{ from: next }} />;

  const isTeacher = profile.role === 'teacher' && profile.teacher_verified === true;
  if (landing) return <Navigate to={next ?? (isTeacher ? '/teacher' : '/student')} replace />;
  if (teacher && !isTeacher) return <Navigate to="/student" replace />;
  if (!teacher && isTeacher) return <Navigate to="/teacher" replace />;
  return <>{children}</>;
}
