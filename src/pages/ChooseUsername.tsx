import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Loader2, UserRound, X } from 'lucide-react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { USERNAME_MAX, USERNAME_MIN, validateUsername } from '../lib/username';

type Availability = 'idle' | 'checking' | 'available' | 'taken' | 'unknown';

// First-sign-in (and existing-account) username setup. Shown by the route
// guards whenever the signed-in account has no saved username; once saved it is
// never shown again. The database, not this screen, is the authority on format
// and uniqueness (see supabase/migrations/202611040001_usernames.sql).
export default function ChooseUsername() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading, isConfigured } = useAuth();
  const { profile, loading: profileLoading, error: loadError, refreshProfile, claimUsername, checkUsername } = useProfile();

  const [username, setUsername] = useState('');
  const [touched, setTouched] = useState(false);
  const [availability, setAvailability] = useState<Availability>('idle');
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const submitting = useRef(false);
  const checkId = useRef(0);
  const prefilled = useRef(false);

  const intent = searchParams.get('intent') ?? user?.user_metadata?.intended_role ?? window.sessionStorage.getItem('promptly:auth-intent');
  const requestingTeacher = intent === 'teacher' && profile?.role !== 'teacher';

  // Offer the name typed on the sign-up form, if it already fits the rules.
  // Never derive one from the email address.
  useEffect(() => {
    if (prefilled.current || !user) return;
    prefilled.current = true;
    const suggested = user.user_metadata?.display_name;
    if (typeof suggested === 'string' && validateUsername(suggested) === null) setUsername(suggested.trim());
  }, [user]);

  const problem = validateUsername(username);
  // The context recreates its functions every render; keep the latest in a ref
  // so the debounced check below only reruns when the typed name changes.
  const checkRef = useRef(checkUsername);
  checkRef.current = checkUsername;

  // Debounced availability check. Responses that arrive out of order are ignored.
  useEffect(() => {
    setServerError('');
    if (problem) {
      checkId.current++; // drop any check still in flight
      setAvailability('idle');
      return;
    }
    setAvailability('checking');
    const id = ++checkId.current;
    const timer = window.setTimeout(async () => {
      const free = await checkRef.current(username);
      if (id !== checkId.current) return;
      setAvailability(free === null ? 'unknown' : free ? 'available' : 'taken');
    }, 400);
    return () => window.clearTimeout(timer);
  }, [username, problem]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting.current) return;
    setTouched(true);
    if (problem) return;
    if (availability === 'taken') return;
    submitting.current = true;
    setSaving(true);
    setServerError('');
    const result = await claimUsername(username, requestingTeacher ? 'teacher' : 'student');
    if (result.error) {
      setServerError(result.error);
      if (result.error.includes('already taken')) setAvailability('taken');
      setSaving(false);
      submitting.current = false;
      return;
    }
    window.sessionStorage.removeItem('promptly:auth-intent');
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from.startsWith('/') && !from.startsWith('//') && from !== '/username' ? from : '/portal', { replace: true });
  };

  if (!isConfigured) return <Navigate to="/login" replace />;
  if (authLoading || (user && profileLoading)) return <section role="status" aria-label="Loading" className="min-h-screen bg-[#FAF8F5]" />;
  if (!user) return <Navigate to="/login" replace />;
  if (loadError) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-6 text-[#241C18]">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center">
          <p>We couldn’t load your profile. {loadError}</p>
          <button type="button" onClick={refreshProfile} className="mt-5 rounded-full bg-[#241814] px-5 py-2.5 text-sm text-white">Try again</button>
        </div>
      </section>
    );
  }
  // Already has one (returning user, or just saved): never show this screen.
  if (profile?.username && !saving) return <Navigate to="/portal" replace />;

  const showProblem = touched || username.length > 0;
  const message = problem && showProblem
    ? { tone: 'error' as const, text: problem }
    : serverError
      ? { tone: 'error' as const, text: serverError }
      : availability === 'taken'
        ? { tone: 'error' as const, text: 'That username is already taken. Try another one.' }
        : availability === 'available'
          ? { tone: 'ok' as const, text: `${username.trim()} is available.` }
          : availability === 'checking'
            ? { tone: 'muted' as const, text: 'Checking availability…' }
            : null;
  const invalid = message?.tone === 'error';
  const blocked = saving || !!problem || availability === 'taken';

  return (
    <section className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 sm:px-6 py-24 text-[#241C18]">
      <form onSubmit={submit} noValidate className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-9 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#DEFBE9] text-[#235C38]"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#317F4F]">Welcome to Promptly</p>
            <h1 className="mt-1 text-2xl font-light">Choose your username</h1>
          </div>
        </div>
        <p className="mt-5 text-sm leading-6 text-[#75675A]">
          This is the name shown across your learning space instead of your email address. Pick something you’re happy to see on a leaderboard.
        </p>

        <label htmlFor="username" className="mt-6 block text-sm font-medium text-[#4D4037]">Username</label>
        <div className="relative mt-2">
          <input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            onBlur={() => setTouched(true)}
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={USERNAME_MAX + 10}
            disabled={saving}
            aria-invalid={invalid}
            aria-describedby="username-hint username-status"
            placeholder="e.g. neon_learner"
            className="profile-username-input block w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-3 pr-10 text-sm text-[#241C18] outline-none focus:border-[#317F4F] focus-visible:ring-2 focus-visible:ring-[#67B986]/40"
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center" aria-hidden="true">
            {availability === 'checking' && !problem && <Loader2 className="h-4 w-4 animate-spin text-[#8C7C6D]" />}
            {availability === 'available' && !problem && <Check className="h-4 w-4 text-[#1F8549]" />}
            {(availability === 'taken' || (problem && showProblem)) && <X className="h-4 w-4 text-[#B42318]" />}
          </span>
        </div>
        <p id="username-hint" className="mt-2 text-xs leading-5 text-[#75675A]">
          {USERNAME_MIN}–{USERNAME_MAX} characters: letters, numbers and underscores. Capitalization doesn’t make a name unique.
        </p>
        <p
          id="username-status"
          role={invalid ? 'alert' : 'status'}
          aria-live="polite"
          className={`mt-2 min-h-[1.25rem] text-xs ${message?.tone === 'error' ? 'text-[#B42318]' : message?.tone === 'ok' ? 'text-[#1F8549]' : 'text-[#75675A]'}`}
        >
          {message?.text}
        </p>

        {requestingTeacher && (
          <div className="mt-4 rounded-2xl border border-[#D4E8DC] bg-[#F4FAF6] p-4 text-sm text-[#235C38]">
            You’re requesting teacher access. An administrator must approve it; you can learn as a student while you wait.
          </div>
        )}

        <button
          type="submit"
          disabled={blocked}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#241814] px-5 py-3 text-sm font-medium text-white transition-opacity hover:bg-[#382721] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#67B986] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save and continue'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
