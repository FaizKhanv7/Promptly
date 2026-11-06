import { useEffect, useState } from 'react';
import { ArrowRight, GraduationCap, UserRound } from 'lucide-react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AVATAR_COLORS, useProfile, type Profile } from '../context/ProfileContext';
import { useAuth } from '../context/AuthContext';

export default function ProfileSettings() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const intentParam = searchParams.get('intent');
  const { user, isConfigured } = useAuth();
  const { profile, loading, error: loadError, refreshProfile, updateProfile } = useProfile();
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [role, setRole] = useState<Profile['role']>('student'); // 'teacher' here means "request teacher access"
  const isVerifiedTeacher = profile?.role === 'teacher' && profile.teacher_verified === true;
  const teacherPending = !isVerifiedTeacher && (profile?.teacher_requested === true || profile?.role === 'teacher');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (profile) {
      setAvatarColor(profile.avatar_color);
      setRole(profile.role === 'teacher' || profile.teacher_requested ? 'teacher' : 'student');
    }
  }, [profile, user, intentParam]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus('saving');
    setMessage('');
    // The username is chosen once on /username and can't be edited here.
    const result = await updateProfile({ avatar_color: avatarColor, ...(isVerifiedTeacher ? {} : { teacher_requested: role === 'teacher' }) });
    if (result.error) {
      setStatus('error');
      setMessage(result.error);
      return;
    }
    window.sessionStorage.removeItem('promptly:auth-intent');
    navigate('/portal', { replace: true });
  };

  if (!isConfigured || !user) return <Navigate to="/login" replace />;
  if (!loading && !loadError && !profile?.username) return <Navigate to="/username" replace />;

  if (loading) return <section className="min-h-screen bg-[#FAF8F5]" />;
  if (loadError) return <section className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-6 text-[#241C18]"><div className="max-w-md rounded-2xl bg-white p-8 text-center"><p>We couldn’t load your profile. {loadError}</p><button type="button" onClick={refreshProfile} className="mt-5 rounded-full bg-[#241814] px-5 py-2.5 text-sm text-white">Try again</button></div></section>;

  return (
    <section className="min-h-screen bg-[#FAF8F5] px-6 pt-28 pb-20 text-[#241C18]">
      <form onSubmit={save} className="mx-auto max-w-xl rounded-3xl border border-[#E5E7EB] bg-white p-7 sm:p-9 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#DEFBE9] text-[#235C38]"><UserRound className="h-5 w-5" /></span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#317F4F]">Account settings</p>
          <h1 className="mt-1 text-2xl font-light">Your profile</h1>
          </div>
        </div>

        <div className="mt-7">
          <p className="text-sm font-medium text-[#4D4037]">Username</p>
          <p className="mt-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-sm text-[#241C18]" data-testid="profile-username">{profile?.username}</p>
          <p className="mt-2 text-xs leading-5 text-[#75675A]">This is the name shown across Promptly.</p>
        </div>
        <div className="mt-5">
          <p className="text-sm font-medium text-[#4D4037]">Email</p>
          <p className="mt-2 break-all rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-sm text-[#75675A]">{user.email}</p>
          <p className="mt-2 text-xs leading-5 text-[#75675A]">Used only to sign in. It’s private and never shown to other people.</p>
        </div>

        <fieldset className="mt-6">
          <legend className="text-sm font-medium text-[#4D4037]">I’m using Promptly as a…</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {([
              ['student', 'Student', 'Join classes, complete assigned work, and view your class leaderboard.'],
              ['teacher', isVerifiedTeacher ? 'Teacher' : 'Request teacher access', isVerifiedTeacher ? 'Create classrooms, assign work, and view only your enrolled students’ progress.' : 'An administrator verifies teachers before they can create classrooms. You keep student access until then.'],
            ] as const).map(([value, label, detail]) => (
              <label key={value} className={`cursor-pointer rounded-2xl border p-4 transition ${role === value ? 'border-[#317F4F] bg-[#F4FAF6]' : 'border-[#E5E7EB]'}`}>
                <input className="sr-only" type="radio" name="role" checked={role === value} disabled={isVerifiedTeacher} onChange={() => setRole(value)} />
                <span className="flex items-center gap-2 text-sm font-semibold"><GraduationCap className="h-4 w-4 text-[#317F4F]" />{label}</span>
                <span className="mt-1.5 block text-xs leading-relaxed text-[#75675A]">{detail}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {teacherPending && role === 'teacher' && <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">Teacher access requested — pending verification. Until an administrator approves your account you can use Promptly as a student.</p>}

        <div className="mt-6">
          <p className="text-sm font-medium text-[#4D4037]">Avatar color</p>
          <div className="mt-2 flex gap-2">
            {AVATAR_COLORS.map((color, index) => <button key={`${color}-${index}`} type="button" aria-label={`Use ${color}`} onClick={() => setAvatarColor(color)} className={`h-7 w-7 rounded-full border-2 ${avatarColor === color ? 'border-[#241C18]' : 'border-transparent'}`} style={{ backgroundColor: color }} />)}
          </div>
        </div>

        {status === 'error' && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{message}</p>}
        <button disabled={status === 'saving'} className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
          {status === 'saving' ? 'Saving…' : 'Save and continue'} <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
