import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { oauthFailureMessage } from '../lib/oauthFailure';

type Mode = 'sign-in' | 'sign-up' | 'forgot';

export default function AccountLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, isConfigured, signInWithPassword, signUp, resetPassword, signInWithGoogle } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const [mode, setMode] = useState<Mode>('sign-in');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(() => (location.state as { authError?: string } | null)?.authError ?? oauthFailureMessage(location.search, location.hash) ?? '');

  useEffect(() => {
    if (!loading && user && !profileLoading) navigate(profile?.username ? '/portal' : '/username', { replace: true });
  }, [loading, user, profileLoading, profile, navigate]);

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    let cancelled = false;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => { if (!cancelled) setGoogleEnabled(settings?.external?.google === true); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const changeMode = (next: Mode) => {
    setMode(next);
    setError('');
    setMessage('');
    setPassword('');
    setConfirmPassword('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (mode === 'sign-up' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const result = await resetPassword(email.trim());
        if (result.error) setError(result.error);
        else setMessage('Check your email for a password reset link.');
      } else if (mode === 'sign-up') {
        window.sessionStorage.setItem('promptly:auth-intent', role);
        const result = await signUp(email.trim(), password, name.trim(), role);
        if (result.error) setError(result.error);
        else if (result.needsConfirmation) setMessage('If this is a new account, check your email to confirm it. If you used this email before, sign in with your existing password or use “Forgot password?”—signing up again does not change it.');
        else navigate('/portal', { replace: true });
      } else {
        const result = await signInWithPassword(email.trim(), password);
        if (result.error) setError(result.error);
        else navigate('/portal', { replace: true });
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    setError('');
    const result = await signInWithGoogle(role);
    if (result.error) { setError(result.error); setBusy(false); }
  };

  return <section className="flex min-h-screen items-center bg-[#FAF8F5] px-4 py-10 text-[#241C18] sm:px-8">
    <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-[#E5E7EB] bg-white shadow-[0_24px_80px_rgba(36,28,24,.08)] md:grid-cols-2">
      <div className="flex flex-col justify-between bg-[#F4FAF6] p-7 sm:p-10 md:min-h-[620px]">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#317F4F]"><ArrowLeft className="h-4 w-4" /> Back to Promptly</Link>
          <div className="mt-12 flex items-center gap-3"><img src="/edupip.png" alt="" className="h-12 w-12 rounded-xl object-contain" /><span className="text-sm font-semibold tracking-[.18em]">PROMPTLY</span></div>
          <p className="mt-10 text-xs font-semibold uppercase tracking-[.2em] text-[#317F4F]">Your learning space</p>
          <h1 className="mt-3 max-w-sm text-4xl font-light leading-tight sm:text-5xl">Learn with purpose.<br /><span className="font-semibold text-[#2C6D45]">Teach with insight.</span></h1>
          <p className="mt-5 max-w-sm text-sm leading-7 text-[#615448]">Create an account to save your progress and access your learning space from any device.</p>
        </div>
        <p className="mt-12 rounded-2xl border border-[#D4E8DC] bg-white/70 p-4 text-xs leading-5 text-[#615448]">Teacher access requires administrator approval. Selecting Teacher requests access; it never grants it automatically.</p>
      </div>
      <div className="flex items-center p-7 sm:p-10 md:p-12"><div className="mx-auto w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#317F4F]">Welcome</p>
        <h2 className="mt-2 text-3xl font-light">{mode === 'sign-up' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Sign in to Promptly'}</h2>
        <p className="mt-2 text-sm text-[#615448]">{mode === 'sign-up' ? 'Set up your account in a minute.' : mode === 'forgot' ? 'We’ll send a reset link to your email.' : 'Welcome back. Pick up where you left off.'}</p>
        {mode === 'sign-up' && <div className="mt-6 grid grid-cols-2 gap-3" aria-label="Account type">
          {([{ value: 'student', label: 'Student', Icon: BookOpen }, { value: 'teacher', label: 'Teacher', Icon: GraduationCap }] as const).map(({ value, label, Icon }) => <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)} className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${role === value ? 'border-[#317F4F] bg-[#F4FAF6] text-[#235C38]' : 'border-[#E5E7EB] text-[#615448]'}`}><Icon className="h-4 w-4" />{label}</button>)}
        </div>}
        {mode === 'sign-in' && <p className="mt-5 text-xs leading-5 text-[#75675A]">Your account opens the student or teacher portal automatically based on its verified access.</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'sign-up' && <label className="block text-sm font-medium text-[#4D4037]">Username<div className="mt-2 flex items-center gap-3 rounded-2xl border border-[#D1D5DB] px-4 py-3 focus-within:border-[#317F4F]"><UserRound className="h-4 w-4 text-[#317F4F]" /><input required maxLength={20} pattern="[A-Za-z0-9_]{3,20}" title="3–20 letters, numbers or underscores" autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} placeholder="Choose a username" className="w-full bg-transparent text-sm text-[#241C18] outline-none" /></div></label>}
          <label className="block text-sm font-medium text-[#4D4037]">Email address<div className="mt-2 flex items-center gap-3 rounded-2xl border border-[#D1D5DB] px-4 py-3 focus-within:border-[#317F4F]"><Mail className="h-4 w-4 text-[#317F4F]" /><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="w-full bg-transparent text-sm outline-none" /></div></label>
          {mode !== 'forgot' && <label className="block text-sm font-medium text-[#4D4037]">Password<div className="mt-2 flex items-center gap-3 rounded-2xl border border-[#D1D5DB] px-4 py-3 focus-within:border-[#317F4F]"><LockKeyhole className="h-4 w-4 text-[#317F4F]" /><input required type="password" minLength={8} autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'sign-up' ? 'At least 8 characters' : 'Your password'} className="w-full bg-transparent text-sm outline-none" /></div></label>}
          {mode === 'sign-up' && <label className="block text-sm font-medium text-[#4D4037]">Confirm password<div className="mt-2 rounded-2xl border border-[#D1D5DB] px-4 py-3 focus-within:border-[#317F4F]"><input required type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter it again" className="w-full bg-transparent text-sm outline-none" /></div></label>}
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl border border-[#D4E8DC] bg-[#F4FAF6] p-3 text-sm text-[#235C38]">{message}</p>}
          {message && mode === 'sign-up' && <button type="button" onClick={() => changeMode('forgot')} className="text-sm font-semibold text-[#317F4F] underline">Used this email before? Reset your password</button>}
          {!isConfigured && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Sign-in is not configured for this deployment.</p>}
          <button disabled={busy || !isConfigured} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#241814] px-5 py-3 text-sm font-medium text-white hover:bg-[#3D2C24] disabled:opacity-50">{busy ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}<ArrowRight className="h-4 w-4" /></button>
        </form>
        {mode !== 'forgot' && googleEnabled && <><div className="my-5 flex items-center gap-3 text-xs text-[#8C7C6D]"><span className="h-px flex-1 bg-[#E5E7EB]" />or<span className="h-px flex-1 bg-[#E5E7EB]" /></div><button type="button" disabled={busy || !isConfigured} onClick={() => void google()} className="flex w-full items-center justify-center gap-3 rounded-full border border-[#D1D5DB] px-5 py-3 text-sm font-medium hover:bg-[#F4FAF6] disabled:opacity-50"><span className="font-bold text-[#4285F4]">G</span> Continue with Google</button></>}
        <div className="mt-6 flex flex-wrap gap-3 text-sm text-[#615448]">{mode === 'sign-in' ? <><button onClick={() => changeMode('sign-up')} className="font-semibold text-[#317F4F]">Create an account</button><button onClick={() => changeMode('forgot')} className="ml-auto font-semibold text-[#317F4F]">Forgot password?</button></> : <button onClick={() => changeMode('sign-in')} className="font-semibold text-[#317F4F]">Back to sign in</button>}</div>
        {mode === 'sign-in' && <p className="mt-4 text-xs leading-5 text-[#75675A]">Previously used an email sign-in link? Use “Forgot password?” to set a password for this account.</p>}
      </div></div>
    </div>
  </section>;
}
