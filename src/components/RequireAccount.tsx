import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { oauthFailureMessage } from '../lib/oauthFailure';
import { isJudgeMode } from '../lib/judgeMode';

export default function RequireAccount({ judges = true }: { judges?: boolean }) {
  const { user, loading: authLoading, isConfigured } = useAuth();
  const { profile, loading: profileLoading, error: profileError, refreshProfile } = useProfile();
  const location = useLocation();
  const outletContext = useOutletContext();

  if (judges && isJudgeMode()) return <Outlet context={outletContext} />;

  // Only block on the very first load. Once a profile is on screen, background
  // refreshes must never replace the page with a spinner (that unmounts it).
  if (authLoading || (user && profileLoading && !profile)) {
    return <div role="status" className="flex min-h-screen items-center justify-center bg-[#FFFFFF] text-sm text-[#615448]">Loading your account…</div>;
  }
  const from = location.pathname + location.search + location.hash;
  if (!isConfigured || !user) return <Navigate to="/login" replace state={{ from, authError: oauthFailureMessage(location.search, location.hash) }} />;
  if (profileError) return <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FFFFFF] px-6 text-center text-[#241C18]"><p>We couldn’t load your profile. {profileError}</p><button onClick={refreshProfile} className="rounded-full bg-[#241814] px-5 py-2.5 text-sm text-white">Try again</button></div>;
  // No profile yet, or an existing account that never chose a username.
  if (!profile?.username) return <Navigate to="/username" replace state={{ from }} />;
  return <Outlet context={outletContext} />;
}
