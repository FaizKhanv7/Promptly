import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { oauthFailureMessage } from '../lib/oauthFailure';

type Mode = 'sign-in' | 'sign-up' | 'forgot';

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s12-5.373 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-2.641-.21-5.236-.611-7.743z" />
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C42.022 35.026 44 30.038 44 24c0-2.641-.21-5.236-.611-7.743z" />
  </svg>
);

interface Testimonial {
  avatarSrc: string;
  name: string;
  handle: string;
  text: string;
}

const testimonials: Testimonial[] = [
  {
    avatarSrc: '/edupip.png',
    name: 'Maya R.',
    handle: '@mayalearns',
    text: 'Promptly made AI click for me. The lessons are short, visual, and actually stick.',
  },
  {
    avatarSrc: '/cheerpip.png',
    name: 'Jordan T.',
    handle: '@jordanteaches',
    text: 'I use it with my students every week. Tracking progress is effortless.',
  },
  {
    avatarSrc: '/jollypip.png',
    name: 'Sam K.',
    handle: '@sambuilds',
    text: 'Clean design, zero fluff. Exactly what a learning platform should feel like.',
  },
];

const TestimonialCard = ({ testimonial }: { testimonial: Testimonial }) => (
  <div className="flex w-64 items-start gap-3 rounded-3xl border border-white/20 bg-[#241C18]/45 p-5 backdrop-blur-xl">
    <img src={testimonial.avatarSrc} className="h-10 w-10 rounded-2xl object-cover" alt="" />
    <div className="text-sm leading-snug text-white">
      <p className="font-medium">{testimonial.name}</p>
      <p className="text-white/60">{testimonial.handle}</p>
      <p className="mt-1 text-white/85">{testimonial.text}</p>
    </div>
  </div>
);

const GlassInputWrapper = ({ children }: { children: ReactNode }) => (
  <div className="rounded-2xl border border-[#E5E7EB] bg-[#241C18]/5 backdrop-blur-sm transition-colors focus-within:border-[#317F4F]/70 focus-within:bg-[#317F4F]/10">
    {children}
  </div>
);

const inputCls = 'w-full bg-transparent p-4 text-sm rounded-2xl focus:outline-none placeholder:text-[#A89A8C]';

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
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(() => (location.state as { authError?: string } | null)?.authError ?? oauthFailureMessage(location.search, location.hash) ?? '');

  useEffect(() => {
    if (!loading && user && !profileLoading) navigate(profile ? '/portal' : '/profile', { replace: true });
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
    setShowPassword(false);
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

  const titles: Record<Mode, ReactNode> = {
    'sign-in': <span className="font-light tracking-tighter">Welcome</span>,
    'sign-up': <span className="font-light tracking-tighter">Create account</span>,
    forgot: <span className="font-light tracking-tighter">Reset password</span>,
  };
  const descriptions: Record<Mode, string> = {
    'sign-in': 'Access your account and continue your journey with Promptly',
    'sign-up': 'Set up your account in a minute and start learning',
    forgot: 'Enter your email and we’ll send you a reset link',
  };
  const ctas: Record<Mode, string> = {
    'sign-in': 'Sign In',
    'sign-up': 'Create Account',
    forgot: 'Send Reset Link',
  };

  return (
    <div className="flex h-[100dvh] w-[100dvw] flex-col bg-[#FAF8F5] text-[#241C18] md:flex-row">
      {/* Left column: form */}
      <section className="flex flex-1 items-center justify-center overflow-y-auto p-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-[#8C7C6D] transition-colors hover:text-[#241C18]">
            <ArrowLeft className="h-4 w-4" /> Back to Promptly
          </Link>

          <div className="flex flex-col gap-6">
            <div>
              <h1 className="text-4xl font-semibold leading-tight md:text-5xl">{titles[mode]}</h1>
              <p className="mt-2 text-[#615448]">{descriptions[mode]}</p>
            </div>

            {mode === 'sign-up' && (
              <div className="grid grid-cols-2 gap-3" aria-label="Account type">
                {([{ value: 'student', label: 'Student', Icon: BookOpen }, { value: 'teacher', label: 'Teacher', Icon: GraduationCap }] as const).map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={role === value}
                    onClick={() => setRole(value)}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium transition-colors ${
                      role === value
                        ? 'border-[#317F4F] bg-[#317F4F]/10 text-[#235C38]'
                        : 'border-[#E5E7EB] bg-white/60 text-[#615448] hover:border-[#317F4F]/50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />{label}
                  </button>
                ))}
              </div>
            )}

            <form className="space-y-5" onSubmit={submit}>
              {mode === 'sign-up' && (
                <div>
                  <label className="text-sm font-medium text-[#615448]">Username</label>
                  <GlassInputWrapper>
                    <div className="flex items-center gap-3 p-4">
                      <UserRound className="h-4 w-4 shrink-0 text-[#317F4F]" />
                      <input required maxLength={48} autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} placeholder="Choose a username" className="w-full bg-transparent text-sm focus:outline-none placeholder:text-[#A89A8C]" />
                    </div>
                  </GlassInputWrapper>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-[#615448]">Email Address</label>
                <GlassInputWrapper>
                  <div className="flex items-center gap-3 p-4">
                    <Mail className="h-4 w-4 shrink-0 text-[#317F4F]" />
                    <input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email address" className="w-full bg-transparent text-sm focus:outline-none placeholder:text-[#A89A8C]" />
                  </div>
                </GlassInputWrapper>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <label className="text-sm font-medium text-[#615448]">Password</label>
                  <GlassInputWrapper>
                    <div className="relative">
                      <div className="flex items-center gap-3 p-4 pr-12">
                        <LockKeyhole className="h-4 w-4 shrink-0 text-[#317F4F]" />
                        <input
                          required type={showPassword ? 'text' : 'password'} minLength={8}
                          autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                          value={password} onChange={e => setPassword(e.target.value)}
                          placeholder={mode === 'sign-up' ? 'At least 8 characters' : 'Enter your password'}
                          className="w-full bg-transparent text-sm focus:outline-none placeholder:text-[#A89A8C]"
                        />
                      </div>
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-3 flex items-center" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                        {showPassword ? <EyeOff className="h-5 w-5 text-[#8C7C6D] transition-colors hover:text-[#241C18]" /> : <Eye className="h-5 w-5 text-[#8C7C6D] transition-colors hover:text-[#241C18]" />}
                      </button>
                    </div>
                  </GlassInputWrapper>
                </div>
              )}

              {mode === 'sign-up' && (
                <div>
                  <label className="text-sm font-medium text-[#615448]">Confirm Password</label>
                  <GlassInputWrapper>
                    <input required type={showPassword ? 'text' : 'password'} minLength={8} autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter it again" className={inputCls} />
                  </GlassInputWrapper>
                </div>
              )}

              {mode !== 'forgot' && (
                <div className="flex items-center justify-between text-sm">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" className="h-4 w-4 accent-[#317F4F]" />
                    <span className="text-[#241C18]/90">Keep me signed in</span>
                  </label>
                  <button type="button" onClick={() => changeMode('forgot')} className="text-[#317F4F] transition-colors hover:underline">
                    Forgot password?
                  </button>
                </div>
              )}

              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              {message && <p role="status" className="rounded-xl border border-[#D4E8DC] bg-[#F4FAF6] p-3 text-sm text-[#235C38]">{message}</p>}
              {message && mode === 'sign-up' && (
                <button type="button" onClick={() => changeMode('forgot')} className="text-sm font-semibold text-[#317F4F] underline">
                  Used this email before? Reset your password
                </button>
              )}
              {!isConfigured && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Sign-in is not configured for this deployment.</p>}

              <button
                type="submit" disabled={busy || !isConfigured}
                className="w-full rounded-2xl bg-[#241814] py-4 font-medium text-white transition-colors hover:bg-[#3D2C24] disabled:opacity-50"
              >
                {busy ? 'Please wait…' : ctas[mode]}
              </button>
            </form>

            {mode !== 'forgot' && googleEnabled && (
              <>
                <div className="relative flex items-center justify-center">
                  <span className="w-full border-t border-[#E5E7EB]"></span>
                  <span className="absolute bg-[#FAF8F5] px-4 text-sm text-[#615448]">Or continue with</span>
                </div>

                <button
                  type="button" disabled={busy || !isConfigured} onClick={() => void google()}
                  className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#E5E7EB] py-4 transition-colors hover:bg-[#F4FAF6] disabled:opacity-50"
                >
                  <GoogleIcon />
                  Continue with Google
                </button>
              </>
            )}

            <p className="text-center text-sm text-[#615448]">
              {mode === 'sign-in' && <>New to our platform? <button type="button" onClick={() => changeMode('sign-up')} className="text-[#317F4F] hover:underline transition-colors">Create Account</button></>}
              {mode === 'sign-up' && <>Already have an account? <button type="button" onClick={() => changeMode('sign-in')} className="text-[#317F4F] hover:underline transition-colors">Sign In</button></>}
              {mode === 'forgot' && <button type="button" onClick={() => changeMode('sign-in')} className="text-[#317F4F] hover:underline transition-colors">Back to sign in</button>}
            </p>
          </div>
        </div>
      </section>

      {/* Right column: hero image + testimonials */}
      <section className="relative hidden flex-1 md:block">
        <div
          className="absolute inset-4 rounded-3xl bg-cover bg-center"
          style={{ backgroundImage: 'url(/head.png)' }}
        />
        <div className="absolute bottom-8 left-1/2 flex w-full -translate-x-1/2 justify-center gap-4 px-8">
          <TestimonialCard testimonial={testimonials[0]} />
          <div className="hidden xl:block"><TestimonialCard testimonial={testimonials[1]} /></div>
          <div className="hidden 2xl:block"><TestimonialCard testimonial={testimonials[2]} /></div>
        </div>
      </section>
    </div>
  );
}
