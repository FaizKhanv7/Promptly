import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BarChart3, Check, Clipboard, Download, LayoutDashboard, Loader2, Plus, Users } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MODULES } from '../data/modules';
import { DEMO_ASSIGNMENTS, DEMO_CLASSROOM, DEMO_HARDEST_QUESTIONS, DEMO_MISCONCEPTIONS, DEMO_MODULE_STALLS, DEMO_STUDENTS } from '../data/classroomDemo';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useTheme } from '../context/ThemeContext';
import ProBackdrop from '../components/pro/ProBackdrop';
import { createAssignment, createClassroom, getTeacherClassrooms, getTeacherClassroomSnapshot, type Classroom, type ClassroomAssignment, type ClassroomSnapshot } from '../lib/classrooms';

type Tab = 'classes' | 'roster' | 'assignments' | 'insights';
const LABS = [{ id: 'tokenizer-visualizer', label: 'Tokenizer Visualizer' }, { id: 'next-word-predictor', label: 'Next-Word Predictor' }, { id: 'train-a-model', label: 'Train-a-Model: Bias from Data' }];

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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setMode } = useTheme();
  const { user, isConfigured } = useAuth();
  const { profile } = useProfile();
  const [tab, setTab] = useState<Tab>('classes');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [activeId, setActiveId] = useState('');
  const [snapshot, setSnapshot] = useState<ClassroomSnapshot>({ students: [], assignments: [], questionAttempts: [], arenaAttempts: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentTarget, setAssignmentTarget] = useState(`module:${MODULES[0].id}`);
  const [dueDate, setDueDate] = useState('');
  const [busy, setBusy] = useState<'class' | 'assignment' | null>(null);
  const [copied, setCopied] = useState('');

  const preview = demo || searchParams.get('demo') === '1' || !isConfigured || !user || profile?.role !== 'teacher' || !profile.teacher_verified;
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
      setSnapshot(chosen ? await getTeacherClassroomSnapshot(chosen) : { students: [], assignments: [], questionAttempts: [], arenaAttempts: [] });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load your classrooms.');
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); /* scope changes with Supabase identity and role */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, profile?.role, preview]);

  const chooseClass = async (id: string) => {
    setActiveId(id);
    if (preview) return;
    setLoading(true);
    try { setSnapshot(await getTeacherClassroomSnapshot(id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load that classroom.'); }
    finally { setLoading(false); }
  };

  const createClass = async (event: React.FormEvent) => {
    event.preventDefault();
    if (preview || !user || !newClassName.trim()) return;
    setBusy('class');
    try {
      const classroom = await createClassroom(user.id, newClassName.trim());
      setNewClassName('');
      setClassrooms((current) => [classroom, ...current]);
      setActiveId(classroom.id);
      setSnapshot({ students: [], assignments: [], questionAttempts: [], arenaAttempts: [] });
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create the classroom.'); }
    finally { setBusy(null); }
  };

  const addAssignment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (preview || !activeClassroom || !assignmentTitle.trim()) return;
    setBusy('assignment');
    const [kind, target] = assignmentTarget.split(':', 2);
    try {
      const assignment = await createAssignment({ classroom_id: activeClassroom.id, title: assignmentTitle.trim(), module_id: kind === 'module' ? target : null, lab_id: kind === 'lab' ? target : null, due_date: dueDate ? new Date(`${dueDate}T23:59:00`).toISOString() : null });
      setSnapshot((current) => ({ ...current, assignments: [...current.assignments, assignment] }));
      setAssignmentTitle('');
      setDueDate('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create the assignment.'); }
    finally { setBusy(null); }
  };

  const copyCode = async (code: string) => {
    try { await navigator.clipboard.writeText(code); setCopied(code); window.setTimeout(() => setCopied(''), 1500); }
    catch { setError('Copying is unavailable in this browser. The code is displayed above.'); }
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

  return <div className="keep-white relative isolate min-h-screen bg-[var(--pro-bg)] text-[var(--pro-text)]"><ProBackdrop dim />
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/55 px-4 py-3.5 backdrop-blur-md sm:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4"><Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]"><ArrowLeft className="h-4 w-4" />Student dashboard</Link><p className="hidden items-center gap-2 text-lg font-light tracking-wide text-white sm:flex"><img src="/edupip.png" alt="Promptly Logo" className="h-8 w-8 rounded-lg object-contain" /><span className="font-normal tracking-widest">PROMPTLY</span> <span className="rounded-full border border-sky-400/40 bg-sky-400/10 px-2 py-0.5 text-[10px] font-medium tracking-widest text-sky-300">TEACHER</span></p><button type="button" onClick={() => navigate('/teacher/preview')} className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-[var(--pro-text-muted)] transition-colors hover:border-white/30 hover:text-white">Presentation preview</button></div></header>
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10">
      {preview && <div className="mb-7 flex flex-col justify-between gap-3 rounded-2xl border border-sky-300/25 bg-sky-300/[0.07] p-4 text-sm sm:flex-row sm:items-center"><span><strong className="text-sky-200">Presentation preview.</strong> Sample data for 25 learners. Preview changes do not affect a real classroom.</span><Link to="/dashboard" className="text-xs font-semibold text-cyan-200 hover:text-cyan-100">Switch to student view →</Link></div>}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-300">Teacher workspace</p><h1 className="mt-2 text-3xl font-light tracking-tight sm:text-4xl">{activeClassroom?.name ?? 'Your classrooms'}</h1><p className="mt-2 text-sm text-[var(--pro-text-muted)]">Plan work, see progress, and turn class evidence into the next teaching move.</p></div>{activeClassroom && <div className="flex items-center gap-2 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] px-3 py-2"><span className="text-[11px] uppercase tracking-widest text-[var(--pro-text-muted)]">Join code</span><code className="font-mono text-sm font-bold tracking-[.2em] text-cyan-200">{activeClassroom.join_code}</code><button type="button" onClick={() => void copyCode(activeClassroom.join_code)} className="rounded-lg p-1.5 text-[var(--pro-text-muted)] hover:bg-white/10" aria-label="Copy join code">{copied === activeClassroom.join_code ? <Check className="h-4 w-4 text-sky-300" /> : <Clipboard className="h-4 w-4" />}</button></div>}</div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3"><Stat label="Enrolled learners" value={snapshot.students.length} detail="Current classroom" /><Stat label="Average XP" value={avgXp} detail="Across enrolled learners" /><Stat label="Average completion" value={`${avgCompletion}%`} detail="All seven modules" /></div>
      <div className="mt-8 flex gap-1 overflow-x-auto rounded-xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-1">{tabs.map(({ id, label, Icon }) => <button key={id} type="button" onClick={() => setTab(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition ${tab === id ? 'bg-white font-medium text-black' : 'text-[var(--pro-text-muted)] hover:text-white'}`}><Icon className="h-4 w-4" />{label}</button>)}</div>
      {error && <p className="mt-5 rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
      {loading ? <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-[var(--pro-text-muted)]"><Loader2 className="h-4 w-4 animate-spin" />Loading classroom data…</div> : <div className="mt-6">{tab === 'classes' && <Classes preview={preview} classrooms={classrooms} activeId={activeClassroom?.id ?? ''} chooseClass={chooseClass} name={newClassName} setName={setNewClassName} busy={busy === 'class'} submit={createClass} copied={copied} copy={copyCode} />}{tab === 'roster' && <Roster students={snapshot.students} onExport={() => exportCsv([['Student', 'XP', 'Completion %', 'Last active', ...MODULES.map((module) => module.title)], ...snapshot.students.map((student) => [student.displayName, String(student.xp), String(student.completion), student.lastActive ?? '', ...MODULES.map((module) => student.moduleStatus[module.id] ?? 'not-started')])], `${(activeClassroom?.name ?? 'classroom').replaceAll(/[^a-z0-9]+/gi, '-').toLowerCase()}-progress.csv`)} />}{tab === 'assignments' && <Assignments preview={preview} assignments={snapshot.assignments} title={assignmentTitle} setTitle={setAssignmentTitle} target={assignmentTarget} setTarget={setAssignmentTarget} due={dueDate} setDue={setDueDate} busy={busy === 'assignment'} submit={addAssignment} />}{tab === 'insights' && !preview && teachingFocus.length > 0 && <section className="teacher-suggestions"><h2>Suggested teaching focus</h2><p>Based on recorded answers in this classroom. Review the suggested lesson before assigning it.</p>{teachingFocus.map(item => <Link key={item.module.id} to={`/modules/${item.module.id}`}>{item.module.title}: {item.missed} of {item.total} checks need review. Open the lesson ↗</Link>)}</section>}
      {tab === 'insights' && <Insights data={insightData} hasData={preview || snapshot.questionAttempts.length > 0} />}</div>}
    </main>
  </div>;
}

function Stat({ label, value, detail }: { label: string; value: string | number; detail: string }) { return <div className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-4"><p className="text-xs uppercase tracking-widest text-[var(--pro-text-muted)]">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-[var(--pro-text-muted)]">{detail}</p></div>; }

function Classes({ preview, classrooms, activeId, chooseClass, name, setName, busy, submit, copied, copy }: { preview: boolean; classrooms: Classroom[]; activeId: string; chooseClass: (id: string) => void; name: string; setName: (value: string) => void; busy: boolean; submit: (event: React.FormEvent) => void; copied: string; copy: (code: string) => void }) { return <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]"><section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5"><p className="text-sm font-semibold">Your classrooms</p><div className="mt-4 space-y-2">{classrooms.map((room) => <button key={room.id} type="button" onClick={() => void chooseClass(room.id)} className={`flex w-full items-center justify-between rounded-xl border p-4 text-left ${activeId === room.id ? 'border-cyan-300/50 bg-cyan-300/[0.08]' : 'border-[var(--pro-border)] hover:border-white/30'}`}><span><span className="block text-sm font-medium">{room.name}</span><span className="mt-1 block text-xs text-[var(--pro-text-muted)]">Created {new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(room.created_at))}</span></span><span className="flex items-center gap-2 text-sm tracking-[.14em] text-cyan-200">{room.join_code}<span role="button" tabIndex={0} onClick={(event) => { event.stopPropagation(); void copy(room.join_code); }} onKeyDown={(event) => { if (event.key === 'Enter') void copy(room.join_code); }} className="rounded p-1 hover:bg-white/10">{copied === room.join_code ? <Check className="h-3.5 w-3.5 text-sky-300" /> : <Clipboard className="h-3.5 w-3.5" />}</span></span></button>)}</div>{!classrooms.length && <p className="mt-4 text-sm text-[var(--pro-text-muted)]">Create a classroom to generate a join code.</p>}</section><section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5"><p className="text-sm font-semibold">Create a classroom</p><p className="mt-1 text-xs leading-relaxed text-[var(--pro-text-muted)]">Every class receives a unique eight-character join code.</p>{preview ? <p className="mt-5 rounded-xl border border-sky-300/20 bg-sky-300/[0.06] p-3 text-xs text-sky-100">Creating is disabled in presentation preview. Use a Supabase teacher profile to save your own class.</p> : <form onSubmit={submit} className="mt-5"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. AI Foundations — Period 4" maxLength={120} className="w-full rounded-xl border border-[var(--pro-border)] bg-[#04140a] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300" /><button disabled={!name.trim() || busy} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-[#04140a] disabled:opacity-50"><Plus className="h-4 w-4" />{busy ? 'Creating…' : 'Create class'}</button></form>}</section></div>; }

function Roster({ students, onExport }: { students: ClassroomSnapshot['students']; onExport: () => void }) { return <section className="overflow-hidden rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)]"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pro-border)] p-5"><div><p className="text-sm font-semibold">Roster and learning status</p><p className="mt-1 text-xs text-[var(--pro-text-muted)]">Only this classroom’s teacher can see per-module status.</p></div><button type="button" onClick={onExport} className="inline-flex items-center gap-2 rounded-xl border border-[var(--pro-border)] px-3 py-2 text-xs font-semibold text-[var(--pro-text-muted)] hover:text-white"><Download className="h-3.5 w-3.5" />Export CSV</button></div><div className="overflow-x-auto"><table className="min-w-[920px] w-full text-left text-sm"><thead className="border-b border-[var(--pro-border)] text-[11px] uppercase tracking-widest text-[var(--pro-text-muted)]"><tr><th className="px-5 py-3">Learner</th><th className="px-4 py-3">XP</th><th className="px-4 py-3">Complete</th><th className="px-4 py-3">Last active</th>{MODULES.map((module) => <th title={module.title} key={module.id} className="px-2 py-3 text-center">{module.title.split(' ')[0]}</th>)}</tr></thead><tbody>{students.map((student) => <tr key={student.id} className="border-b border-[var(--pro-border)] last:border-0"><td className="px-5 py-3.5 font-medium text-white">{student.displayName}</td><td className="px-4 py-3.5 text-cyan-200">{student.xp}</td><td className="px-4 py-3.5"><span>{student.completion}%</span><Meter value={student.completion} /></td><td className="px-4 py-3.5 text-xs text-[var(--pro-text-muted)]">{relativeDate(student.lastActive)}</td>{MODULES.map((module) => { const status = student.moduleStatus[module.id] ?? 'not-started'; return <td key={module.id} className="px-2 py-3.5 text-center"><span title={`${module.title}: ${status}`} className={`inline-block h-2.5 w-2.5 rounded-full ${status === 'complete' ? 'bg-sky-300' : status === 'in-progress' ? 'bg-amber-300' : 'bg-white/15'}`} /></td>; })}</tr>)}</tbody></table></div>{!students.length && <p className="p-6 text-sm text-[var(--pro-text-muted)]">No learners have joined yet. Share the join code to populate the roster.</p>}</section>; }

function Assignments({ preview, assignments, title, setTitle, target, setTarget, due, setDue, busy, submit }: { preview: boolean; assignments: ClassroomAssignment[]; title: string; setTitle: (value: string) => void; target: string; setTarget: (value: string) => void; due: string; setDue: (value: string) => void; busy: boolean; submit: (event: React.FormEvent) => void }) { return <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]"><section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5"><p className="text-sm font-semibold">Assign learning</p><p className="mt-1 text-xs text-[var(--pro-text-muted)]">Choose a course module or Professional lab with an optional due date.</p>{preview ? <p className="mt-5 rounded-xl border border-sky-300/20 bg-sky-300/[0.06] p-3 text-xs text-sky-100">Assignment creation is disabled in preview mode.</p> : <form className="mt-5 space-y-3" onSubmit={submit}><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Assignment title" maxLength={160} className="w-full rounded-xl border border-[var(--pro-border)] bg-[#04140a] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300" /><select value={target} onChange={(event) => setTarget(event.target.value)} className="w-full rounded-xl border border-[var(--pro-border)] bg-[#04140a] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300">{MODULES.map((module) => <option key={module.id} value={`module:${module.id}`}>Module — {module.title}</option>)}{LABS.map((lab) => <option key={lab.id} value={`lab:${lab.id}`}>Pro lab — {lab.label}</option>)}</select><input value={due} onChange={(event) => setDue(event.target.value)} type="date" className="w-full rounded-xl border border-[var(--pro-border)] bg-[#04140a] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300" /><button disabled={!title.trim() || busy} className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-[#04140a] disabled:opacity-50"><Plus className="h-4 w-4" />{busy ? 'Assigning…' : 'Assign work'}</button></form>}</section><section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5"><p className="text-sm font-semibold">Scheduled work</p><div className="mt-4 divide-y divide-[var(--pro-border)]">{assignments.map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-cyan-300/10 text-cyan-200"><Clipboard className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-sm text-white">{item.title}</span><span className="mt-0.5 block text-xs text-[var(--pro-text-muted)]">{item.module_id ? `Module: ${MODULES.find((module) => module.id === item.module_id)?.title ?? item.module_id}` : `Lab: ${LABS.find((lab) => lab.id === item.lab_id)?.label ?? item.lab_id}`}</span></span><span className="text-xs text-sky-100">{dueDateLabel(item.due_date)}</span></div>)}</div>{!assignments.length && <p className="mt-4 text-sm text-[var(--pro-text-muted)]">No work is scheduled yet.</p>}</section></div>; }

function Insights({ data, hasData }: { data: { misconceptions: { label: string; value: number; detail: string }[]; hardest: { label: string; value: number; attempts: number }[]; stalls: { label: string; value: number }[] }; hasData: boolean }) { if (!hasData) return <section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-8"><p className="text-lg font-semibold">Insights will appear as learners answer questions.</p><p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--pro-text-muted)]">Misconception rates come from classroom quiz and arena data. The dashboard identifies the hardest five questions and the modules where learners stall; individual answer detail is not visible to classmates.</p></section>; const cards = [{ title: 'Common misconceptions', subtitle: 'Highest incorrect-answer rates', rows: data.misconceptions.map((item) => ({ label: item.label, value: item.value, right: item.detail })), tone: 'bg-rose-300' }, { title: 'Hardest five questions', subtitle: 'Quiz performance in this class', rows: data.hardest.map((item) => ({ label: item.label, value: item.value, right: `${item.attempts} attempts` })), tone: 'bg-amber-300' }, { title: 'Where learners stall', subtitle: 'Not yet complete by module', rows: data.stalls.map((item) => ({ label: item.label, value: item.value, right: `${item.value}% unfinished` })), tone: 'bg-cyan-300' }]; return <div className="grid gap-5 xl:grid-cols-3">{cards.map((card) => <section key={card.title} className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5"><p className="text-sm font-semibold">{card.title}</p><p className="mt-1 text-xs text-[var(--pro-text-muted)]">{card.subtitle}</p><div className="mt-5 space-y-4">{card.rows.map((row) => <div key={row.label}><div className="flex gap-3 text-xs"><span className="min-w-0 flex-1 leading-relaxed text-white/80">{row.label}</span><span className="shrink-0 text-[var(--pro-text-muted)]">{row.right}</span></div><Meter value={row.value} tone={card.tone} /></div>)}</div></section>)}</div>; }
