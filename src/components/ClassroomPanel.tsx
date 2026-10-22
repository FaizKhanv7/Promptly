import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, ClipboardCheck, Crown, Loader2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEMO_ASSIGNMENTS, DEMO_CLASSROOM, DEMO_STUDENTS, type DemoAssignment } from '../data/classroomDemo';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import {
  getClassroomLeaderboard,
  getStudentClassrooms,
  joinClassroom,
  type Classroom,
  type ClassroomAssignment,
  type ClassroomStudent,
} from '../lib/classrooms';

type Tab = 'work' | 'leaderboard';

function formatDue(date: string | null) {
  if (!date) return 'No due date';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(date));
}

function assignmentHref(assignment: ClassroomAssignment | DemoAssignment) {
  return assignment.module_id ? `/modules/${assignment.module_id}` : '/pro';
}

// `variant="pro"` is the dark Professional-mode look (the Pro dashboard);
// the default is the white Standard theme.
export default function ClassroomPanel({ variant = 'standard' }: { variant?: 'standard' | 'pro' }) {
  const pro = variant === 'pro';
  const { user, isConfigured } = useAuth();
  const { profile } = useProfile();
  const [tab, setTab] = useState<Tab>('work');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [assignments, setAssignments] = useState<ClassroomAssignment[]>([]);
  const [leaderboard, setLeaderboard] = useState<ClassroomStudent[]>([]);
  const [selectedClassroomId, setSelectedClassroomId] = useState('');
  const [code, setCode] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'joining' | 'error'>('loading');
  const [message, setMessage] = useState('');

  const usingDemo = !isConfigured || !user || profile?.role !== 'student';
  const demoLeaderboard = useMemo(() => [...DEMO_STUDENTS].sort((a, b) => b.xp - a.xp), []);

  const refresh = async () => {
    if (!user || usingDemo) {
      setState('ready');
      return;
    }
    setState('loading');
    try {
      const result = await getStudentClassrooms(user.id);
      setClassrooms(result.classrooms);
      setAssignments(result.assignments);
      const selectedId = result.classrooms.some((classroom) => classroom.id === selectedClassroomId)
        ? selectedClassroomId
        : result.classrooms[0]?.id ?? '';
      setSelectedClassroomId(selectedId);
      if (selectedId) setLeaderboard(await getClassroomLeaderboard(selectedId));
      setState('ready');
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'Unable to load your classes.');
    }
  };

  useEffect(() => {
    void refresh();
    // The authenticated user and role are the inputs that determine class scope.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, profile?.role]);

  const join = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    if (usingDemo) {
      if (normalized === DEMO_CLASSROOM.join_code) {
        setMessage('Presentation class joined in this browser. Configure Supabase Auth to save real classroom membership.');
        setCode('');
        setState('ready');
      } else {
        setState('error');
        setMessage('Use DEMO42 in presentation preview, or sign in with a Supabase student profile to join a real class.');
      }
      return;
    }
    setState('joining');
    setMessage('');
    try {
      await joinClassroom(normalized);
      setCode('');
      setMessage('You joined the class. Your assigned work is ready below.');
      await refresh();
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'That join code did not work.');
    }
  };

  const selectClassroom = async (classroomId: string) => {
    setSelectedClassroomId(classroomId);
    if (usingDemo) return;
    try {
      setLeaderboard(await getClassroomLeaderboard(classroomId));
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'Unable to load that class leaderboard.');
    }
  };

  const visibleClassrooms = usingDemo ? [DEMO_CLASSROOM] : classrooms;
  const visibleAssignments = usingDemo ? DEMO_ASSIGNMENTS : assignments;
  const visibleLeaderboard = usingDemo ? demoLeaderboard : leaderboard;

  return (
    <section className="mt-12 rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-sky-300">Classroom</p>
          <h2 className="mt-1 text-2xl font-light text-white">Your assigned learning</h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-white/50">
            Join with your teacher’s code to see due dates and your private class leaderboard.
          </p>
        </div>
        {profile?.role === 'teacher' && profile.teacher_verified ? (
          <Link to="/teacher" className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium ${pro ? 'bg-sky-300 text-[#04140a]' : 'keep-white bg-[#241814] text-white'}`}>
            Open teacher dashboard <Crown className="h-4 w-4" />
          </Link>
        ) : (
          <form onSubmit={join} className="flex w-full max-w-sm gap-2">
            <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} maxLength={8} placeholder="Join code" className={`min-w-0 flex-1 rounded-xl border border-white/15 bg-[#06160d] px-3 py-2.5 text-sm uppercase tracking-[.16em] text-white outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-white/30 ${pro ? 'focus:border-sky-300' : 'focus:border-emerald-400'}`} />
            <button disabled={state === 'joining'} className={`rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-50 ${pro ? 'bg-white text-[#07140b]' : 'keep-white bg-[#241814] text-white'}`}>Join</button>
          </form>
        )}
      </div>

      {message && <p className={`mt-4 rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${state === 'error' ? (pro ? 'border-red-400/30 bg-red-400/10 text-red-200' : 'border-red-300 bg-red-50 text-red-700') : (pro ? 'border-sky-300/20 bg-sky-300/5 text-sky-100' : 'border-emerald-300/50 bg-emerald-50 text-emerald-800')}`}>{message}</p>}

      <div className={`mt-6 flex gap-1 rounded-xl p-1 ${pro ? 'bg-white/[0.04]' : 'bg-black/[0.04]'}`}>
        {([['work', 'Assigned work', ClipboardCheck], ['leaderboard', 'Class leaderboard', Users]] as const).map(([value, label, Icon]) => (
          <button key={value} type="button" onClick={() => setTab(value)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${tab === value ? 'bg-white text-[#07140b] shadow-sm' : 'text-white/50 hover:text-white'}`}>
            <Icon className="h-3.5 w-3.5" />{label}
          </button>
        ))}
      </div>

      {state === 'loading' && !usingDemo ? <div className="flex items-center gap-2 py-10 text-sm text-white/50"><Loader2 className="h-4 w-4 animate-spin" />Loading classrooms…</div> : (
        <div className="mt-5">
          {tab === 'work' && (
            <div className="grid gap-3 lg:grid-cols-[0.72fr_1.28fr]">
              <div className={`rounded-2xl border border-white/10 p-4 ${pro ? 'bg-[#06160d]/70' : 'bg-white'}`}>
                <p className="text-xs uppercase tracking-widest text-white/35">Your classes</p>
                {visibleClassrooms.length ? visibleClassrooms.map((classroom) => (
                  <button key={classroom.id} type="button" onClick={() => void selectClassroom(classroom.id)} className={`mt-3 w-full rounded-xl p-3 text-left transition ${selectedClassroomId === classroom.id || (usingDemo && classroom.id === DEMO_CLASSROOM.id) ? (pro ? 'bg-sky-300/[0.11] ring-1 ring-sky-300/25' : 'bg-emerald-50 ring-1 ring-emerald-300/60') : (pro ? 'bg-white/[0.045] hover:bg-white/[0.08]' : 'bg-black/[0.03] hover:bg-black/[0.06]')}`}>
                    <p className="text-sm font-medium text-white">{classroom.name}</p>
                    <p className="mt-1 text-xs text-white/40">Joined classroom · {usingDemo ? 'presentation data' : 'syncing privately'}</p>
                  </button>
                )) : <p className="mt-3 text-sm text-white/45">No classes yet. Enter your teacher’s join code above.</p>}
              </div>
              <div className={`rounded-2xl border border-white/10 p-4 ${pro ? 'bg-[#06160d]/70' : 'bg-white'}`}>
                <p className="text-xs uppercase tracking-widest text-white/35">Due next</p>
                {visibleAssignments.length ? <div className={`mt-2 divide-y ${pro ? 'divide-white/10' : 'divide-black/10'}`}>{visibleAssignments.map((assignment) => (
                  <Link key={assignment.id} to={assignmentHref(assignment)} className={`flex items-center gap-3 py-3 transition ${pro ? 'hover:bg-white/[0.035]' : 'hover:bg-black/[0.03]'}`}>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${pro ? 'bg-sky-300/10 text-sky-200' : 'bg-emerald-100 text-emerald-700'}`}><CalendarDays className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm text-white">{assignment.title}</span><span className="mt-0.5 block text-xs text-white/40">{assignment.module_id ? 'Module' : 'Professional lab'}</span></span>
                    <span className={`text-xs font-medium ${pro ? 'text-sky-200' : 'text-emerald-700'}`}>Due {formatDue(assignment.due_date)}</span>
                  </Link>
                ))}</div> : <p className="mt-3 text-sm text-white/45">No assigned work yet.</p>}
              </div>
            </div>
          )}
          {tab === 'leaderboard' && (
            <div className={`overflow-hidden rounded-2xl border border-white/10 ${pro ? 'bg-[#06160d]/70' : 'bg-white'}`}>
              <div className="grid grid-cols-[2.1rem_1fr_auto_auto] gap-3 border-b border-white/10 px-4 py-3 text-[11px] uppercase tracking-widest text-white/35"><span>#</span><span>Learner</span><span>XP</span><span>Done</span></div>
              {visibleLeaderboard.slice(0, 10).map((learner, index) => <div key={learner.id} className="grid grid-cols-[2.1rem_1fr_auto_auto] items-center gap-3 px-4 py-3 text-sm"><span className={index < 3 ? (pro ? 'text-amber-200' : 'text-amber-600') : 'text-white/40'}>{index + 1}</span><span className="truncate text-white/85">{learner.displayName}</span><span className={pro ? 'text-sky-200' : 'text-emerald-700'}>{learner.xp}</span><span className="flex items-center gap-1 text-white/50"><CheckCircle2 className="h-3.5 w-3.5" />{learner.completion}%</span></div>)}
              {visibleLeaderboard.length === 0 && <p className="p-5 text-sm text-white/45">Your classmates will appear here after they join.</p>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
