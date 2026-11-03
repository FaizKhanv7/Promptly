import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ResetPassword() {
  const navigate = useNavigate();
  const { user, loading, updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    setError('');
    const result = await updatePassword(password);
    setBusy(false);
    if (result.error) setError(result.error);
    else navigate('/portal', { replace: true });
  };

  return <section className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 text-[#241C18]"><div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-lg">
    <img src="/edupip.png" alt="" className="h-11 w-11 rounded-xl" /><h1 className="mt-5 text-3xl font-light">Set a new password</h1>
    {loading ? <p className="mt-5 text-sm text-[#615448]">Verifying your reset link…</p> : !user ? <p className="mt-5 text-sm text-[#615448]">This reset link is invalid or expired. <Link to="/login" className="font-medium text-[#317F4F] underline">Request another link</Link>.</p> : <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">New password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-[#D1D5DB] px-4 py-3 outline-none focus:border-[#317F4F]" /></label>
      <label className="block text-sm font-medium">Confirm password<input required minLength={8} type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className="mt-2 w-full rounded-xl border border-[#D1D5DB] px-4 py-3 outline-none focus:border-[#317F4F]" /></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-full bg-[#241814] px-5 py-3 text-sm font-medium text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save password'}</button>
    </form>}
  </div></section>;
}
