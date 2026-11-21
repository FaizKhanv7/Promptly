import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BarChart3, Check, Clipboard, Download, LayoutDashboard, Link2, Loader2, Plus, Users } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { MODULES } from '../data/modules';
import { DEMO_ASSIGNMENTS, DEMO_CLASSROOM, DEMO_HARDEST_QUESTIONS, DEMO_MISCONCEPTIONS, DEMO_MODULE_STALLS, DEMO_STUDENTS } from '../data/classroomDemo';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useTheme } from '../context/ThemeContext';
import ProBackdrop from '../components/pro/ProBackdrop';
import { CLASSROOM_LABS, classroomJoinPath, createAssignment, createClassroom, getTeacherClassrooms, getTeacherClassroomSnapshot, regenerateJoinCode, type Classroom, type ClassroomSnapshot } from '../lib/classrooms';

type Tab = 'classes' | 'roster' | 'assignments' | 'insights';
const EMPTY: ClassroomSnapshot = { students: [], assignments: [], questionAttempts: [], arenaAttempts: [] };
const fieldClass = 'w-full rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg)] px-3 py-2.5 text-sm font-normal text-[var(--pro-text)] outline-none focus:border-[var(--pro-accent)]';
const buttonClass = 'inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-[#04140a] disabled:opacity-50';

const relativeDate = (value: string | null) => {
  if (!value) return 'No activity yet';
  const days = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 86_400_000));
  return days === 0 ? 'Active today' : days === 1 ? 'Active yesterday' : `Active ${days} days ago`;
};
const dueDateLabel = (value: string | null) => value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value)) : 'No due date';

function Meter({ value, tone = 'bg-cyan-300' }: { value: number; tone?: string }) {
  return <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/[0.08]"><span className={`block h-full rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(value, 100))}%` }} /></span>;
}

function exportCsv(rows: string[][], filename: string) {
  const body = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function TeacherView({ demo = false }: { demo?: boolean }) {
  const [searchParams] = useSearchParams();
  const { setMode } = useTheme();
  const { user, isConfigured } = useAuth();
  const { profile } = useProfile();
  const [tab, setTab] = useState<Tab>('classes');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [activeId, setActiveId] = useState('');
  const [snapshot, setSnapshot] = useState<ClassroomSnapshot>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentTarget, setAssignmentTarget] = useState(`module:${MODULES[0].id}`);
  const [dueDate, setDueDate] = useState('');
  const [busy, setBusy] = useState<'class' | 'assignment' | 'code' | null>(null);
  const [copied, setCopied] = useState('');

  const verified = isConfigured && user && profile?.role === 'teacher' && profile.teacher_verified;
  const preview = demo || searchParams.get('demo') === '1' || !verified;
  const activeClassroom = classrooms.find((item) => item.id === activeId) ?? classrooms[0];

  useEffect(() => { setMode('professional'); }, [setMode]);

  const load = async (classroomId?: string) => {
    if (preview) {
      setClassrooms([DEMO_CLASSROOM]);
      setActiveId(DEMO_CLASSROOM.id);
      setSnapshot({ students: DEMO_STUDENTS, assignments: DEMO_ASSIGNMENTS, questionAttempts: [], arenaAttempts: [] });
      setLoading(false);
      return;
    }
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const found = await getTeacherClassrooms(user.id);
      setClassrooms(found);
      const chosen = classroomId && found.some((item) => item.id === classroomId) ? classroomId : found[0]?.id ?? '';
      setActiveId(chosen);
      setSnapshot(chosen ? await getTeacherClassroomSnapshot(chosen) : EMPTY);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load your classrooms.');
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); /* scope changes with Supabase identity and role */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, profile?.role, preview]);

  const chooseClass = async (id: string) => {
    if (busy || loading || id === activeClassroom?.id) return;
    setActiveId(id);
    setCopied('');
    if (preview) return;
    setError('');
    setSnapshot(EMPTY);
    setLoading(true);
    try { setSnapshot(await getTeacherClassroomSnapshot(id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load that classroom.'); }
    finally { setLoading(false); }
  };

  const createClass = async (event: React.FormEvent) => {
    event.preventDefault();
    if (preview || !user || busy || loading || !newClassName.trim()) return;
    setBusy('class');
    setError('');
    try {
      const classroom = await createClassroom(user.id, newClassName.trim());
      setNewClassName('');
      setClassrooms((current) => [classroom, ...current]);
      setActiveId(classroom.id);
      setCopied('');
      setSnapshot(EMPTY);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create the classroom.'); }
    finally { setBusy(null); }
  };

  const addAssignment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (preview || !activeClassroom || busy || loading || !assignmentTitle.trim()) return;
    setBusy('assignment');
    setError('');
    const [kind, target] = assignmentTarget.split(':', 2);
    try {
      const assignment = await createAssignment({ classroom_id: activeClassroom.id, title: assignmentTitle.trim(), module_id: kind === 'module' ? target : null, lab_id: kind === 'lab' ? target : null, due_date: dueDate ? new Date(`${dueDate}T23:59:00`).toISOString() : null });
      setSnapshot((current) => ({ ...current, assignments: [...current.assignments, assignment].sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')) }));
      setAssignmentTitle('');
      setDueDate('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create the assignment.'); }
    finally { setBusy(null); }
  };

  const copyInvite = async (code: string, link: boolean) => {
    const value = link ? new URL(classroomJoinPath(code), window.location.origin).href : code;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(link ? 'link' : 'code');
    } catch {
      setError('Copying is unavailable in this browser. You can share the displayed code.');
    }
  };

  const renewCode = async () => {
    if (preview || !activeClassroom || busy) return;
    const id = activeClassroom.id;
    setBusy('code');
    setError('');
    setCopied('');
    try {
      const code = await regenerateJoinCode(id);
      setClassrooms((rooms) => rooms.map((room) => room.id === id ? { ...room, join_code: code, join_code_expires_at: undefined } : room));
    } catch {
      setError('The invite code could not be renewed. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const insightData = useMemo(() => {
    if (preview) return { misconceptions: DEMO_MISCONCEPTIONS, hardest: DEMO_HARDEST_QUESTIONS, stalls: DEMO_MODULE_STALLS };
    const labels = new Map<string, string>(MODULES.flatMap((module) => module.steps.quiz.questions.map((question) => [`${module.id}:${question.id}`, question.prompt] as const)));
    const counts = new Map<string, { missed: number; total: number }>();
    snapshot.questionAttempts.forEach((answer) => {
      const key = `${answer.module_id}:${answer.question_id}`;
      const current = counts.get(key) ?? { missed: 0, total: 0 };
      current.total += 1; if (!answer.is_correct) current.missed += 1; counts.set(key, current);
    });
    const hardest = [...counts.entries()].map(([key, count]) => ({ label: labels.get(key) ?? key, value: Math.round((count.missed / count.total) * 100), attempts: count.total })).sort((a, b) => b.value - a.value).slice(0, 5);
    const misconceptions = hardest.slice(0, 3).map((item) => ({ ...item, detail: `${item.value}% chose an incorrect answer` }));
    const stalls = MODULES.map((module) => ({ label: module.title, value: snapshot.students.length ? Math.round(snapshot.students.filter((student) => student.moduleStatus[module.id] !== 'complete').length / snapshot.students.length * 100) : 0 })).sort((a, b) => b.value - a.value).slice(0, 5);
    return { misconceptions, hardest, stalls };
  }, [preview, snapshot]);

  const teachingFocus = useMemo(() => MODULES.map(module => {
    const attempts = snapshot.questionAttempts.filter(answer => answer.module_id === module.id);
    const missed = attempts.filter(answer => !answer.is_correct).length;
    return { module, total: attempts.length, missed };
  }).filter(item => item.total >= 3 && item.missed / item.total >= 0.3).sort((a, b) => b.missed / b.total - a.missed / a.total).slice(0, 3), [snapshot.questionAttempts]);

  const avgXp = snapshot.students.length ? Math.round(snapshot.students.reduce((sum, student) => sum + student.xp, 0) / snapshot.students.length) : 0;
  const avgCompletion = snapshot.students.length ? Math.round(snapshot.students.reduce((sum, student) => sum + student.completion, 0) / snapshot.students.length) : 0;
  const tabs: { id: Tab; label: string; Icon: typeof LayoutDashboard }[] = [{ id: 'classes', label: 'Classes', Icon: LayoutDashboard }, { id: 'roster', label: 'Roster', Icon: Users }, { id: 'assignments', label: 'Assignments', Icon: Clipboard }, { id: 'insights', label: 'Insights', Icon: BarChart3 }];

  const expired = Boolean(activeClassroom?.join_code_expires_at && Date.parse(activeClassroom.join_code_expires_at) <= Date.now());

  return (
    <div className="keep-white relative isolate min-h-screen bg-[var(--pro-bg)] text-[var(--pro-text)]">
      <ProBackdrop dim />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/55 px-4 py-3.5 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <Link to="/explore/teachers" className="inline-flex items-center gap-2 text-sm text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Teachers</Link>
          <Link to={preview ? verified ? '/teacher' : '/login?role=teacher' : '/teacher/preview'} className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]">
            {preview ? verified ? 'Open my classrooms' : 'Create a teacher account' : 'Preview a sample class'}
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10">
        {preview && <p className="mb-7 rounded-2xl border border-sky-300/25 bg-sky-300/[0.07] p-4 text-sm"><strong className="text-sky-200">Classroom preview.</strong> Explore assignments and progress for 25 sample learners.</p>}
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-300">Teacher workspace</p>
            <h1 className="mt-2 text-3xl font-light tracking-tight sm:text-4xl">{activeClassroom?.name ?? 'Your classrooms'}</h1>
            <p className="mt-2 text-sm text-[var(--pro-text-muted)]">Assign work and see how your class is progressing.</p>
          </div>
          {activeClassroom && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-3">
              <span className="text-xs text-[var(--pro-text-muted)]">{expired ? 'Expired join code' : 'Join code'}</span>
              <span className="font-semibold tracking-[.16em] text-cyan-200">{activeClassroom.join_code}</span>
              {!preview && (expired ? (
                <button type="button" onClick={() => void renewCode()} disabled={Boolean(busy)} className="rounded-lg border border-[var(--pro-border)] px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50">{busy === 'code' ? 'Renewing…' : 'Renew code'}</button>
              ) : (
                <>
                  <button type="button" onClick={() => void copyInvite(activeClassroom.join_code, false)} aria-label="Copy join code" className="rounded-lg p-2 hover:bg-white/10">{copied === 'code' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Clipboard className="h-4 w-4" aria-hidden="true" />}</button>
                  <button type="button" onClick={() => void copyInvite(activeClassroom.join_code, true)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--pro-border)] px-2.5 py-1.5 text-xs font-semibold hover:bg-white/10"><Link2 className="h-4 w-4" aria-hidden="true" /> {copied === 'link' ? 'Link copied' : 'Copy invite link'}</button>
                  <span className="sr-only" role="status">{copied ? `Invite ${copied} copied` : ''}</span>
                </>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Stat label="Enrolled learners" value={snapshot.students.length} detail="Current classroom" />
          <Stat label="Average XP" value={avgXp} detail="Across enrolled learners" />
          <Stat label="Average completion" value={`${avgCompletion}%`} detail="Across all seven modules" />
        </div>
        <div className="mt-8 flex flex-wrap gap-1 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-1" role="group" aria-label="Teacher workspace views">
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition ${tab === id ? 'bg-white font-medium text-black' : 'text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]'}`}><Icon className="h-4 w-4" aria-hidden="true" />{label}</button>
          ))}
        </div>
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
        {loading ? (
          <div role="status" className="flex min-h-52 items-center justify-center gap-2 text-sm text-[var(--pro-text-muted)]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Loading classroom data…</div>
        ) : (
          <div className="mt-6">
            {tab === 'classes' && <Classes preview={preview} classrooms={classrooms} activeId={activeClassroom?.id ?? ''} chooseClass={chooseClass} name={newClassName} setName={setNewClassName} busy={Boolean(busy)} submit={createClass} />}
            {tab === 'roster' && <Roster students={snapshot.students} onExport={() => exportCsv(
              [['Student', 'XP', 'Completion %', 'Last active', ...MODULES.map((module) => module.title)], ...snapshot.students.map((student) => [student.displayName, String(student.xp), String(student.completion), student.lastActive ?? '', ...MODULES.map((module) => student.moduleStatus[module.id] ?? 'not-started')])],
              `${(activeClassroom?.name ?? 'classroom').replaceAll(/[^a-z0-9]+/gi, '-').toLowerCase()}-progress.csv`,
            )} />}
            {tab === 'assignments' && <Assignments preview={preview} classroom={activeClassroom} snapshot={snapshot} title={assignmentTitle} setTitle={setAssignmentTitle} target={assignmentTarget} setTarget={setAssignmentTarget} due={dueDate} setDue={setDueDate} busy={Boolean(busy)} submit={addAssignment} />}
            {tab === 'insights' && (
              <>
                {!preview && teachingFocus.length > 0 && (
                  <section className="teacher-suggestions">
                    <h2>Suggested teaching focus</h2>
                    <p>Based on recorded answers in this classroom.</p>
                    {teachingFocus.map(({ module, missed, total }) => <Link key={module.id} to={`/modules/${module.id}`}>{module.title} · {missed} of {total} checks need review. Open the lesson ↗</Link>)}
                  </section>
                )}
                <Insights data={insightData} hasData={preview || snapshot.questionAttempts.length > 0} />
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, detail }: { label: string; value: string | number; detail: string }) { return <div className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-4"><p className="text-xs uppercase tracking-widest text-[var(--pro-text-muted)]">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-[var(--pro-text-muted)]">{detail}</p></div>; }

function Classes({ preview, classrooms, activeId, chooseClass, name, setName, busy, submit }: {
  preview: boolean;
  classrooms: Classroom[];
  activeId: string;
  chooseClass: (id: string) => void;
  name: string;
  setName: (value: string) => void;
  busy: boolean;
  submit: (event: React.FormEvent) => void;
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
      <section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5">
        <h2 className="font-semibold">Your classrooms</h2>
        <div className="mt-4 space-y-2">
          {classrooms.map((room) => (
            <button key={room.id} type="button" onClick={() => void chooseClass(room.id)} aria-pressed={activeId === room.id} disabled={busy} className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left ${activeId === room.id ? 'border-cyan-300/50 bg-cyan-300/[0.08]' : 'border-[var(--pro-border)] hover:border-white/30'}`}>
              <span className="text-sm font-medium">{room.name}</span>
              <span className="shrink-0 text-xs tracking-wider text-cyan-200">{room.join_code}</span>
            </button>
          ))}
        </div>
        {!classrooms.length && <p className="mt-3 text-sm text-[var(--pro-text-muted)]">Create your first classroom to get a join code.</p>}
      </section>
      {!preview && (
        <section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5">
          <h2 className="font-semibold">Create a classroom</h2>
          <form onSubmit={submit} className="mt-4">
            <label className="block text-sm font-medium">Class name
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="AI Foundations, Period 4" maxLength={120} className={`${fieldClass} mt-2`} />
            </label>
            <button type="submit" disabled={!name.trim() || busy} className={`${buttonClass} mt-3`}><Plus className="h-4 w-4" aria-hidden="true" />{busy ? 'Please wait…' : 'Create class'}</button>
          </form>
        </section>
      )}
    </div>
  );
}

function Roster({ students, onExport }: { students: ClassroomSnapshot['students']; onExport: () => void }) { return <section className="overflow-hidden rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)]"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pro-border)] p-5"><div><p className="text-sm font-semibold">Roster and learning status</p><p className="mt-1 text-xs text-[var(--pro-text-muted)]">Only this classroom’s teacher can see per-module status.</p></div><button type="button" onClick={onExport} className="inline-flex items-center gap-2 rounded-xl border border-[var(--pro-border)] px-3 py-2 text-xs font-semibold text-[var(--pro-text-muted)] hover:text-white"><Download className="h-3.5 w-3.5" />Export CSV</button></div><div className="overflow-x-auto"><table className="min-w-[920px] w-full text-left text-sm"><thead className="border-b border-[var(--pro-border)] text-[11px] uppercase tracking-widest text-[var(--pro-text-muted)]"><tr><th className="px-5 py-3">Learner</th><th className="px-4 py-3">XP</th><th className="px-4 py-3">Complete</th><th className="px-4 py-3">Last active</th>{MODULES.map((module) => <th title={module.title} key={module.id} className="px-2 py-3 text-center">{module.title.split(' ')[0]}</th>)}</tr></thead><tbody>{students.map((student) => <tr key={student.id} className="border-b border-[var(--pro-border)] last:border-0"><td className="px-5 py-3.5 font-medium text-white">{student.displayName}</td><td className="px-4 py-3.5 text-cyan-200">{student.xp}</td><td className="px-4 py-3.5"><span>{student.completion}%</span><Meter value={student.completion} /></td><td className="px-4 py-3.5 text-xs text-[var(--pro-text-muted)]">{relativeDate(student.lastActive)}</td>{MODULES.map((module) => { const status = student.moduleStatus[module.id] ?? 'not-started'; return <td key={module.id} className="px-2 py-3.5 text-center"><span title={`${module.title}: ${status}`} className={`inline-block h-2.5 w-2.5 rounded-full ${status === 'complete' ? 'bg-sky-300' : status === 'in-progress' ? 'bg-amber-300' : 'bg-white/15'}`} /></td>; })}</tr>)}</tbody></table></div>{!students.length && <p className="p-6 text-sm text-[var(--pro-text-muted)]">No learners have joined yet. Share the join code to populate the roster.</p>}</section>; }

function Assignments({ preview, classroom, snapshot, title, setTitle, target, setTarget, due, setDue, busy, submit }: {
  preview: boolean;
  classroom?: Classroom;
  snapshot: ClassroomSnapshot;
  title: string;
  setTitle: (value: string) => void;
  target: string;
  setTarget: (value: string) => void;
  due: string;
  setDue: (value: string) => void;
  busy: boolean;
  submit: (event: React.FormEvent) => void;
}) {
  return (
    <div className={`grid gap-5 ${preview ? '' : 'lg:grid-cols-[.9fr_1.1fr]'}`}>
      {!preview && (
        <section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5">
          <h2 className="font-semibold">Assign learning</h2>
          {classroom ? (
            <form className="mt-4 space-y-3" onSubmit={submit}>
              <label className="block text-sm font-medium">Assignment title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} className={`${fieldClass} mt-2`} /></label>
              <label className="block text-sm font-medium">Module or lab
                <select value={target} onChange={(event) => setTarget(event.target.value)} className={`${fieldClass} mt-2`}>
                  <optgroup label="Modules">{MODULES.map((module) => <option key={module.id} value={`module:${module.id}`}>{module.title}</option>)}</optgroup>
                  <optgroup label="Professional labs">{CLASSROOM_LABS.map((lab) => <option key={lab.id} value={`lab:${lab.id}`}>{lab.label}</option>)}</optgroup>
                </select>
              </label>
              <label className="block text-sm font-medium">Due date <span className="font-normal text-[var(--pro-text-muted)]">(optional)</span><input value={due} onChange={(event) => setDue(event.target.value)} type="date" className={`${fieldClass} mt-2`} /></label>
              <button type="submit" disabled={!title.trim() || busy} className={buttonClass}><Plus className="h-4 w-4" aria-hidden="true" />{busy ? 'Please wait…' : 'Assign work'}</button>
            </form>
          ) : <p className="mt-3 text-sm text-[var(--pro-text-muted)]">Create a classroom from the Classes tab to assign work.</p>}
        </section>
      )}
      <section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5">
        <h2 className="font-semibold">Scheduled work</h2>
        {snapshot.assignments.length ? (
          <ul className="mt-4 divide-y divide-[var(--pro-border)]">
            {snapshot.assignments.map((item) => {
              const module = MODULES.find((entry) => entry.id === item.module_id);
              const lab = CLASSROOM_LABS.find((entry) => entry.id === item.lab_id);
              const finished = module ? snapshot.students.filter((student) => student.moduleStatus[module.id] === 'complete').length : null;
              return (
                <li key={item.id} className="flex flex-wrap justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-[var(--pro-text-muted)]">{module?.title ?? lab?.label ?? 'Professional lab'}</p>
                  </div>
                  <div className="text-xs">
                    <p className="text-sky-100">{dueDateLabel(item.due_date)}</p>
                    {finished !== null && <p className="mt-1 text-[var(--pro-text-muted)]">{finished} of {snapshot.students.length} learners completed</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-4 text-sm text-[var(--pro-text-muted)]">No work is scheduled yet.</p>}
      </section>
    </div>
  );
}

function Insights({ data, hasData }: { data: { misconceptions: { label: string; value: number; detail: string }[]; hardest: { label: string; value: number; attempts: number }[]; stalls: { label: string; value: number }[] }; hasData: boolean }) { if (!hasData) return <section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-8"><p className="text-lg font-semibold">Insights will appear as learners answer questions.</p><p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--pro-text-muted)]">Misconception rates come from classroom quiz and arena data. The dashboard identifies the hardest five questions and the modules where learners stall; individual answer detail is not visible to classmates.</p></section>; const cards = [{ title: 'Common misconceptions', subtitle: 'Highest incorrect-answer rates', rows: data.misconceptions.map((item) => ({ label: item.label, value: item.value, right: item.detail })), tone: 'bg-rose-300' }, { title: 'Hardest five questions', subtitle: 'Quiz performance in this class', rows: data.hardest.map((item) => ({ label: item.label, value: item.value, right: `${item.attempts} attempts` })), tone: 'bg-amber-300' }, { title: 'Where learners stall', subtitle: 'Not yet complete by module', rows: data.stalls.map((item) => ({ label: item.label, value: item.value, right: `${item.value}% unfinished` })), tone: 'bg-cyan-300' }]; return <div className="grid gap-5 xl:grid-cols-3">{cards.map((card) => <section key={card.title} className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5"><p className="text-sm font-semibold">{card.title}</p><p className="mt-1 text-xs text-[var(--pro-text-muted)]">{card.subtitle}</p><div className="mt-5 space-y-4">{card.rows.map((row) => <div key={row.label}><div className="flex gap-3 text-xs"><span className="min-w-0 flex-1 leading-relaxed text-white/80">{row.label}</span><span className="shrink-0 text-[var(--pro-text-muted)]">{row.right}</span></div><Meter value={row.value} tone={card.tone} /></div>)}</div></section>)}</div>; }
