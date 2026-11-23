import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, UserRound } from 'lucide-react';

// The shared TSA judge account. VITE_ values are compiled into the public
// site, so this must be a dedicated judge-only account; see .env.example.
const JUDGE_EMAIL = (import.meta.env.VITE_JUDGE_EMAIL as string | undefined)?.trim() ?? '';
const JUDGE_PASSWORD = (import.meta.env.VITE_JUDGE_PASSWORD as string | undefined) ?? '';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { saveAuthReturn } from '../lib/authReturn';
import { oauthFailureMessage } from '../lib/oauthFailure';
import JudgeAccess from '../components/JudgeAccess';

type Mode = 'sign-in' | 'sign-up' | 'forgot';

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" viewBox="0 0 48 48">
    <path fill="#3EEA80" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <path fill="#6F635B" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#188F46" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#136E37" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C42.022 35.026 44 30.038 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </svg>
);

function InputField({
  label,
  icon: Icon,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  minLength,
  maxLength,
  pattern,
  title,
  rightElement,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  title?: string;
  rightElement?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-widest text-[#136E37]">{label}</span>
      <div className="mt-2 flex items-center gap-3 rounded-2xl border border-[#DCD4CE] bg-white px-4 py-3.5 transition-colors focus-within:border-[#136E37] focus-within:ring-2 focus-within:ring-[#136E37]/10">
        <Icon className="h-4 w-4 shrink-0 text-[#136E37]" />
        <input
          required={required}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          title={title}
          className="w-full bg-transparent text-sm text-[#241C18] placeholder:text-[#A39384] outline-none"
        />
        {rightElement}
      </div>
    </label>
  );
}

export default function AccountLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, isConfigured, signInWithPassword, signUp, resetPassword, signInWithGoogle } = useAuth();
  const teacherSignup = new URLSearchParams(location.search).get('role') === 'teacher';
  const [mode, setMode] = useState<Mode>(teacherSignup ? 'sign-up' : 'sign-in');
  const [role, setRole] = useState<'student' | 'teacher'>(teacherSignup ? 'teacher' : 'student');
  const from = (location.state as { from?: string } | null)?.from;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(() =>
    (location.state as { authError?: string } | null)?.authError ??
    oauthFailureMessage(location.search, location.hash) ??
    ''
  );

  useEffect(() => {
    if (!loading && user) {
      if (from) saveAuthReturn(from);
      navigate('/portal', { replace: true });
    }
  }, [loading, user, from, navigate]);

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    let canceled = false;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (!canceled) setGoogleEnabled(s?.external?.google === true); })
      .catch(() => {});
    return () => { canceled = true; };
  }, []);

  const changeMode = (next: Mode) => {
    setMode(next);
    setError('');
    setMessage('');
    setPassword('');
    setConfirmPassword('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (mode === 'sign-up' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    if (mode !== 'forgot') saveAuthReturn(from);
    try {
      if (mode === 'forgot') {
        const result = await resetPassword(email.trim());
        if (result.error) setError(result.error);
        else setMessage('Check your email for a password reset link.');
      } else if (mode === 'sign-up') {
        window.sessionStorage.setItem('promptly:auth-intent', role);
        const result = await signUp(email.trim(), password, name.trim(), role);
        if (result.error) setError(result.error);
        else if (result.needsConfirmation)
          setMessage('If this is a new account, check your email to confirm it. If you used this email before, sign in with your existing password or use "Forgot password?"—signing up again does not change it.');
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
    saveAuthReturn(from);
    const result = await signInWithGoogle(role);
    if (result.error) { setError(result.error); setBusy(false); }
  };

  const headings: Record<Mode, string> = {
    'sign-in': 'Welcome back.',
    'sign-up': 'Create your account.',
    'forgot': 'Reset your password.',
  };

  const subheadings: Record<Mode, string> = {
    'sign-in': 'Pick up where you left off.',
    'sign-up': 'Set up your account in a minute.',
    'forgot': 'We\'ll send a reset link to your email.',
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-[#FFFFFF]">

      {/* ── Left: form ─────────────────────────────────────────────────── */}
      <section className="flex flex-1 items-center justify-center px-6 py-16 md:px-12 lg:px-16">
        <div className="w-full max-w-md">

          {/* Logo */}
          <Link to="/" className="mb-10 flex items-center gap-2.5 group w-fit">
            <img src="/edupip.png" alt="" className="h-8 w-8 rounded-lg object-contain" />
            <span className="text-xs font-bold tracking-[.22em] text-[#241C18] group-hover:text-[#136E37] transition-colors">PROMPTLY</span>
          </Link>

          {/* Heading */}
          <h1 className="text-4xl font-light tracking-tight text-[#241C18]">{headings[mode]}</h1>
          <p className="mt-2 text-sm text-[#6F635B]">{subheadings[mode]}</p>

          {/* Role picker (sign-up only) */}
          {mode === 'sign-up' && (
            <div className="mt-7 grid grid-cols-2 gap-3">
              {([
                { value: 'student', label: 'Student', Icon: BookOpen },
                { value: 'teacher', label: 'Teacher', Icon: GraduationCap },
              ] as const).map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={role === value}
                  onClick={() => setRole(value)}
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium transition-colors ${
                    role === value
                      ? 'border-[#136E37] bg-[#EEF5E9] text-[#136E37]'
                      : 'border-[#DCD4CE] bg-white text-[#6F635B] hover:border-[#136E37]/40'
                  }`}
                >
                  <Icon className="h-4 w-4" />{label}
                </button>
              ))}
            </div>
          )}

          {/* TSA judges: one click fills in the shared judge account. */}
          {mode === 'sign-in' && JUDGE_EMAIL && JUDGE_PASSWORD && (
            <button
              type="button"
              onClick={() => {
                setEmail(JUDGE_EMAIL);
                setPassword(JUDGE_PASSWORD);
                setError('');
                setMessage('Judge account filled in. Select Sign in to continue.');
                window.setTimeout(() => document.getElementById('account-submit')?.focus(), 0);
              }}
              className="judge-pass group mt-7 flex w-full items-center gap-4 rounded-2xl border border-[#BBF7D2] bg-[#F0FDF5] p-4 text-left transition-colors hover:border-[#1FB85A]"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#136E37]">For TSA judges</span>
                <span className="mt-0.5 block font-semibold text-[#241C18]">Judge account</span>
                <span className="block text-xs text-[#5B4F45]">A shared account is ready for you. Click to fill in the sign-in form.</span>
              </span>
              <span className="text-sm font-semibold text-[#136E37] group-hover:translate-x-0.5 transition-transform" aria-hidden="true">Autofill →</span>
            </button>
          )}

          {/* Form */}
          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === 'sign-up' && (
              <InputField
                label="Username"
                icon={UserRound}
                type="text"
                value={name}
                onChange={setName}
                placeholder="Choose a username"
                autoComplete="nickname"
                required
                maxLength={20}
                pattern="[A-Za-z0-9_]{3,20}"
                title="3–20 letters, numbers or underscores"
              />
            )}

            <InputField
              label="Email address"
              icon={Mail}
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            {mode !== 'forgot' && (
              <InputField
                label="Password"
                icon={LockKeyhole}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={setPassword}
                placeholder={mode === 'sign-up' ? 'At least 8 characters' : 'Your password'}
                autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                required
                minLength={8}
                rightElement={
                  <button type="button" onClick={() => setShowPassword((p) => !p)} className="text-[#A39384] hover:text-[#136E37] transition-colors">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />
            )}

            {mode === 'sign-up' && (
              <InputField
                label="Confirm password"
                icon={LockKeyhole}
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Enter it again"
                autoComplete="new-password"
                required
                minLength={8}
                rightElement={
                  <button type="button" onClick={() => setShowConfirm((p) => !p)} className="text-[#A39384] hover:text-[#136E37] transition-colors">
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />
            )}

            {/* Forgot password link (sign-in only) */}
            {mode === 'sign-in' && (
              <div className="flex justify-end">
                <button type="button" onClick={() => changeMode('forgot')} className="text-xs font-medium text-[#136E37] hover:underline">
                  Forgot password?
                </button>
              </div>
            )}

            {/* Feedback */}
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>
            )}
            {message && (
              <p role="status" className="rounded-xl border border-[#84F1AE] bg-[#EEF5E9] p-3 text-sm text-[#136E37]">{message}</p>
            )}
            {message && mode === 'sign-up' && (
              <button type="button" onClick={() => changeMode('forgot')} className="text-sm font-semibold text-[#136E37] underline">
                Used this email before? Reset your password
              </button>
            )}
            {!isConfigured && (
              <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Sign-in is not configured for this deployment.
              </p>
            )}

            {/* Primary submit */}
            <button
              id="account-submit"
              type="submit"
              disabled={busy || !isConfigured}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#241814] px-5 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#3D2C24] disabled:opacity-50"
            >
              {busy ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Google + divider */}
          {mode !== 'forgot' && (googleEnabled || true) && (
            <>
              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#DCD4CE]" />
                <span className="text-xs text-[#7D6F62]">or continue with</span>
                <span className="h-px flex-1 bg-[#DCD4CE]" />
              </div>
              <button
                type="button"
                disabled={busy || !isConfigured}
                onClick={() => void google()}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#DCD4CE] bg-white px-5 py-4 text-sm font-medium text-[#241C18] transition-colors hover:bg-[#FFFFFF] hover:border-[#136E37]/40 disabled:opacity-50"
              >
                <GoogleIcon />
                Sign in with Google
              </button>
            </>
          )}

          {/* Mode switcher */}
          <div className="mt-8 text-center text-sm text-[#6F635B]">
            {mode === 'sign-in' && (
              <>Don't have an account?{' '}
                <button onClick={() => changeMode('sign-up')} className="font-semibold text-[#136E37] hover:underline">
                  Sign up
                </button>
              </>
            )}
            {mode === 'sign-up' && (
              <>Already have an account?{' '}
                <button onClick={() => changeMode('sign-in')} className="font-semibold text-[#136E37] hover:underline">
                  Sign in
                </button>
              </>
            )}
            {mode === 'forgot' && (
              <button onClick={() => changeMode('sign-in')} className="font-semibold text-[#136E37] hover:underline">
                Back to sign in
              </button>
            )}
          </div>

          {mode === 'sign-in' && (
            <p className="mt-4 text-center text-xs text-[#7D6F62]">
              Previously used an email sign-in link? Use "Forgot password?" to set a password.
            </p>
          )}
          {mode === 'sign-up' && (
            <p className="mt-4 text-center text-xs text-[#7D6F62]">
              Teacher access requires administrator approval.
            </p>
          )}
          <div className="mt-8 flex justify-center border-t border-[#EEF1EF] pt-6">
            <JudgeAccess />
          </div>
        </div>
      </section>

      {/* ── Right: hero image ──────────────────────────────────────────── */}
      <section className="hidden md:block relative flex-1 p-5">
        <div
          className="absolute inset-5 rounded-3xl bg-cover bg-center shadow-[0_20px_60px_rgba(36,28,24,.18)]"
          style={{ backgroundImage: 'url(/signin.png)' }}
        />
      </section>
    </div>
  );
}
