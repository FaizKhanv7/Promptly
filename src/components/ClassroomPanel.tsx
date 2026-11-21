import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { MODULES, STEP_ORDER, stepId } from '../data/modules';
import {
  CLASSROOM_LABS,
  getClassroomLeaderboard,
  getStudentClassrooms,
  joinClassroom,
  type ClassroomStudent,
} from '../lib/classrooms';

const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const tabs = [
  { id: 'work', label: 'Assigned work', Icon: ClipboardCheck },
  { id: 'leaderboard', label: 'Class leaderboard', Icon: Users },
] as const;
type Tab = (typeof tabs)[number]['id'];
type Classes = Awaited<ReturnType<typeof getStudentClassrooms>>;

export default function ClassroomPanel({ initialCode = '' }: { initialCode?: string }) {
  const { user } = useAuth();
  const userId = user?.id;
  const { completedSteps } = useProgress();
  const [tab, setTab] = useState<Tab>('work');
  const [data, setData] = useState<Classes | null>(null);
  const [activeId, setActiveId] = useState('');
  const [code, setCode] = useState(initialCode.slice(0, 8));
  const [joining, setJoining] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [ranking, setRanking] = useState<{ id: string; students?: ClassroomStudent[]; error?: boolean } | null>(null);
  const active = data?.classrooms.find((room) => room.id === activeId) ?? data?.classrooms[0];
  const classroomId = active?.id;

  useEffect(() => {
    if (!userId) return;
    let canceled = false;
    getStudentClassrooms(userId)
      .then((result) => { if (!canceled) setData(result); })
      .catch(() => { if (!canceled) setError('Your classes could not load. Try refreshing.'); });
    return () => { canceled = true; };
  }, [userId, reload]);

  useEffect(() => {
    if (tab !== 'leaderboard' || !classroomId) return;
    let canceled = false;
    getClassroomLeaderboard(classroomId)
      .then((students) => { if (!canceled) setRanking({ id: classroomId, students }); })
      .catch(() => { if (!canceled) setRanking({ id: classroomId, error: true }); });
    return () => { canceled = true; };
  }, [classroomId, tab, reload]);

  const join = async (event: FormEvent) => {
    event.preventDefault();
    if (!userId || joining || !code.trim()) return;
    setJoining(true);
    setError('');
    setJoinMessage('');
    try {
      const id = await joinClassroom(code);
      setActiveId(id);
      setCode('');
      setTab('work');
      setJoinMessage('Class joined. Your assignments are below.');
      setReload((n) => n + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to join this class.');
    } finally {
      setJoining(false);
    }
  };

  const assignments = data?.assignments.filter((item) => item.classroom_id === classroomId) ?? [];
  const shownRanking = ranking?.id === classroomId ? ranking : null;

  return (
    <section className="mt-5 rounded-3xl border border-[#E3E8E4] bg-[#F6F7F6] p-5 sm:p-6" aria-label="Your classrooms">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-lg">
          <h3 className="text-lg font-semibold text-[#241C18]">Your assigned learning</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#5B4F45]">Enter a code from your teacher to join a class and see your work.</p>
        </div>
        <form onSubmit={join} className="w-full max-w-xs">
          <label htmlFor="classroom-code" className="text-sm font-semibold text-[#241C18]">Class join code</label>
          <div className="mt-2 flex gap-2">
            <input id="classroom-code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} maxLength={8} autoComplete="off" spellCheck={false} className="min-w-0 flex-1 rounded-xl border border-[#DDE5DF] bg-white px-3 py-2.5 text-sm font-semibold tracking-widest text-[#241C18]" />
            <button type="submit" disabled={joining || !code.trim()} className="keep-white rounded-xl bg-[#241814] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24] disabled:opacity-40">{joining ? 'Joining…' : 'Join'}</button>
          </div>
        </form>
      </div>
      {joinMessage && <p role="status" className="mt-3 text-sm font-medium text-[#136E37]">{joinMessage}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-[#A12721]">{error} {!data && <button type="button" onClick={() => { setError(''); setReload((n) => n + 1); }} className="font-semibold underline">Retry</button>}</p>}

      {!data && !error && <p className="mt-5 text-sm text-[#5B4F45]" role="status">Loading classrooms…</p>}
      {data && !active && <p className="mt-5 rounded-xl bg-white p-4 text-sm text-[#5B4F45]">Once you join a classroom, your assignments will appear here.</p>}
      {data && active && (
        <div className="mt-5 rounded-2xl border border-[#E3E8E4] bg-white p-4 sm:p-5">
          <label className="block max-w-sm text-sm font-semibold text-[#241C18]">
            Classroom
            <select value={active.id} onChange={(event) => setActiveId(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#DFE5DF] px-3 py-2 text-sm font-normal">
              {data.classrooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
            </select>
          </label>
          <div className="mt-5 flex flex-wrap gap-1 border-b border-[#E3E8E4] pb-2" role="group" aria-label="Classroom views">
            {tabs.map(({ id, label, Icon }) => (
              <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${tab === id ? 'bg-[#DDFBE8] text-[#136E37]' : 'text-[#5B4F45] hover:bg-[#F6F7F6]'}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          {tab === 'work' ? (
            assignments.length ? <ul className="divide-y divide-[#E3E8E4]">
              {assignments.map((assignment) => {
                const module = MODULES.find((item) => item.id === assignment.module_id);
                const lab = CLASSROOM_LABS.find((item) => item.id === assignment.lab_id);
                const complete = module && STEP_ORDER.every((step) => completedSteps.has(stepId(module.id, step)));
                const path = module ? `/modules/${module.id}` : lab?.path ?? '/pro/modules';
                return (
                  <li key={assignment.id}>
                    <Link to={path} className="group flex items-center justify-between gap-3 py-3.5">
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[#241C18] group-hover:text-[#136E37]">{assignment.title}</span>
                        <span className="mt-1 block text-xs text-[#5B4F45]">{module?.title ?? lab?.label ?? 'Professional lab'} · {assignment.due_date ? `Due ${dateLabel.format(new Date(assignment.due_date))}` : 'No due date'}</span>
                      </span>
                      {complete ? <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#136E37]"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Done</span> : <ArrowRight className="h-4 w-4 shrink-0 text-[#136E37]" aria-hidden="true" />}
                    </Link>
                  </li>
                );
              })}
            </ul> : <p className="mt-4 text-sm text-[#5B4F45]">No assignments in this classroom yet.</p>
          ) : shownRanking?.error ? (
            <p className="mt-4 text-sm text-[#A12721]" role="alert">Couldn’t load the class leaderboard. <button type="button" onClick={() => { setRanking(null); setReload((n) => n + 1); }} className="font-semibold underline">Retry</button></p>
          ) : !shownRanking?.students ? <p className="mt-4 text-sm text-[#5B4F45]" role="status">Loading leaderboard…</p> : shownRanking.students.length ? (
            <ol className="divide-y divide-[#E3E8E4]">
              {shownRanking.students.slice(0, 10).map((student, i) => (
                <li key={student.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="text-xs tabular-nums text-[#6F635B]">{i + 1}.</span>
                  <span className="min-w-0 flex-1 font-medium text-[#241C18]">{student.displayName}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-[#136E37]">{student.xp} XP</span>
                </li>
              ))}
            </ol>
          ) : <p className="mt-4 text-sm text-[#5B4F45]">Classmates will appear here after they join.</p>}
        </div>
      )}
    </section>
  );
}
