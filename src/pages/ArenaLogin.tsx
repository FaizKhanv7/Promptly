import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { saveArenaSession } from '../lib/arenaSession';

export default function ArenaLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [message, setMessage] = useState('');
  // The hard-coded classroom account unlocks Arena requests only. It is not a
  // Supabase Auth session, so landing on the dashboard avoids implying that it
  // also grants a Companion or teacher identity.
  const destination = (location.state as { from?: string } | null)?.from || '/dashboard';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) {
      setStatus('error');
      setMessage('Supabase is not configured for this deployment yet.');
      return;
    }
    setStatus('sending');
    setMessage('');
    const { data, error } = await supabase.functions.invoke('arena-login', { body: { username, password } });
    if (error || !data?.token || !data?.expiresAt) {
      setStatus('error');
      setMessage(data?.error ?? error?.message ?? 'We could not sign you in. Please check your credentials and try again.');
      return;
    }
    saveArenaSession({ token: data.token, username: data.username ?? username, expiresAt: data.expiresAt });
    navigate(destination, { replace: true });
  };

  return (
    <section className="min-h-screen bg-[#FAF8F5] pt-24 sm:pt-28 pb-16 px-4 sm:px-6 md:px-8 flex items-center justify-center">
      <div className="mx-auto grid max-w-4xl w-full overflow-hidden rounded-[2rem] border border-[#E5E7EB] bg-white shadow-xl md:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col justify-between bg-[#F4FAF6] border-b md:border-b-0 md:border-r border-[#E5E7EB] p-8 sm:p-10">
          <div>
            <button
              type="button"
              onClick={() => navigate(destination)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#317F4F] hover:text-[#1E5633] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <div className="mt-10 sm:mt-12">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#DEFBE9] text-[#235C38] shadow-xs">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[.2em] text-[#317F4F]">
                Red Team Arena
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-light text-[#241C18] leading-tight">
                Practice safely.<br />
                <span className="font-semibold text-[#2C6D45]">Think critically.</span>
              </h1>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#615448]">
                Your classroom access pass unlocks live Groq rounds. Sign in to your Promptly account for lessons and tutorials.
              </p>
            </div>
          </div>
          <div className="mt-8 rounded-2xl border border-[#D4E8DC] bg-white/70 p-3.5 text-xs leading-relaxed text-[#615448]">
            This is a classroom access gate, not a public account. Repeated failed sign-ins are temporarily locked.
          </div>
        </div>

        <div className="flex items-center p-8 sm:p-12">
          <form onSubmit={submit} className="w-full max-w-sm mx-auto">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#317F4F]">
              Arena access
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-light text-[#241C18]">
              Sign in to go live
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#615448]">
              Use the username and password supplied by your instructor.
            </p>

            <label className="mt-6 block text-xs font-medium text-[#615448]">
              Username
              <div className="mt-2 flex items-center gap-2.5 rounded-2xl border border-[#D1D5DB] bg-[#F9F9F8] px-3.5 py-3 transition-all duration-200 focus-within:border-[#317F4F] focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(49,127,79,0.15)]">
                <UserRound className="h-4 w-4 text-[#317F4F] shrink-0" />
                <input
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Enter username"
                  className="w-full bg-transparent text-sm text-[#241C18] placeholder:text-[#9C8E80] outline-none"
                />
              </div>
            </label>

            <label className="mt-4 block text-xs font-medium text-[#615448]">
              Password
              <div className="mt-2 flex items-center gap-2.5 rounded-2xl border border-[#D1D5DB] bg-[#F9F9F8] px-3.5 py-3 transition-all duration-200 focus-within:border-[#317F4F] focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(49,127,79,0.15)]">
                <LockKeyhole className="h-4 w-4 text-[#317F4F] shrink-0" />
                <input
                  required
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-transparent text-sm text-[#241C18] placeholder:text-[#9C8E80] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-[#8C7C6D] hover:text-[#241C18] transition-colors p-0.5"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {status === 'error' && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700">
                {message}
              </p>
            )}

            <button
              disabled={status === 'sending'}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-[#241814] py-3 text-sm font-medium text-white transition hover:bg-[#3D2C24] disabled:opacity-50 shadow-sm"
            >
              <KeyRound className="h-4 w-4" />
              {status === 'sending' ? 'Checking access…' : 'Enter live arena'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
