import { useEffect, useState } from 'react';
import { ArrowLeft, BarChart3, Clipboard, Download, LayoutDashboard, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MODULES } from '../data/modules';
import { DEMO_ASSIGNMENTS, DEMO_CLASSROOM, DEMO_HARDEST_QUESTIONS, DEMO_MISCONCEPTIONS, DEMO_MODULE_STALLS, DEMO_STUDENTS } from '../data/classroomDemo';
import { useTheme } from '../context/ThemeContext';
import ProBackdrop from '../components/pro/ProBackdrop';
import { CLASSROOM_LABS, type Classroom, type ClassroomSnapshot } from '../lib/classrooms';

type Tab = 'classes' | 'roster' | 'assignments' | 'insights';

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

const SAMPLE: ClassroomSnapshot = { students: DEMO_STUDENTS, assignments: DEMO_ASSIGNMENTS, questionAttempts: [], arenaAttempts: [] };
const SAMPLE_INSIGHTS = { misconceptions: DEMO_MISCONCEPTIONS, hardest: DEMO_HARDEST_QUESTIONS, stalls: DEMO_MODULE_STALLS };

/** The teacher workspace, shown with a sample class (Promptly has no accounts). */
export default function TeacherView() {
  const { setMode } = useTheme();
  const [tab, setTab] = useState<Tab>('classes');
  const classroom = DEMO_CLASSROOM;
  const snapshot = SAMPLE;

  useEffect(() => { setMode('professional'); }, [setMode]);

  const avgXp = Math.round(snapshot.students.reduce((sum, student) => sum + student.xp, 0) / snapshot.students.length);
  const avgCompletion = Math.round(snapshot.students.reduce((sum, student) => sum + student.completion, 0) / snapshot.students.length);
  const tabs: { id: Tab; label: string; Icon: typeof LayoutDashboard }[] = [{ id: 'classes', label: 'Classes', Icon: LayoutDashboard }, { id: 'roster', label: 'Roster', Icon: Users }, { id: 'assignments', label: 'Assignments', Icon: Clipboard }, { id: 'insights', label: 'Insights', Icon: BarChart3 }];

  return (
    <div className="keep-white relative isolate min-h-screen bg-[var(--pro-bg)] text-[var(--pro-text)]">
      <ProBackdrop dim />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/55 px-4 py-3.5 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <Link to="/explore/teachers" className="inline-flex items-center gap-2 text-sm text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Teachers</Link>
          <Link to="/modules" className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]">Back to the course</Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10">
        <p className="mb-7 rounded-2xl border border-sky-300/25 bg-sky-300/[0.07] p-4 text-sm"><strong className="text-sky-200">Classroom preview.</strong> Explore assignments and progress for {snapshot.students.length} sample learners.</p>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-300">Teacher workspace</p>
            <h1 className="mt-2 text-3xl font-light tracking-tight sm:text-4xl">{classroom.name}</h1>
            <p className="mt-2 text-sm text-[var(--pro-text-muted)]">Assign work and see how your class is progressing.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-3">
            <span className="text-xs text-[var(--pro-text-muted)]">Join code</span>
            <span className="font-semibold tracking-[.16em] text-cyan-200">{classroom.join_code}</span>
          </div>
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
        <div className="mt-6">
          {tab === 'classes' && <Classes classrooms={[classroom]} />}
          {tab === 'roster' && <Roster students={snapshot.students} onExport={() => exportCsv(
            [['Student', 'XP', 'Completion %', 'Last active', ...MODULES.map((module) => module.title)], ...snapshot.students.map((student) => [student.displayName, String(student.xp), String(student.completion), student.lastActive ?? '', ...MODULES.map((module) => student.moduleStatus[module.id] ?? 'not-started')])],
            `${classroom.name.replaceAll(/[^a-z0-9]+/gi, '-').toLowerCase()}-progress.csv`,
          )} />}
          {tab === 'assignments' && <Assignments snapshot={snapshot} />}
          {tab === 'insights' && <Insights data={SAMPLE_INSIGHTS} />}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return (
    <div className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-4">
      <p className="text-xs uppercase tracking-widest text-[var(--pro-text-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-[var(--pro-text-muted)]">{detail}</p>
    </div>
  );
}

function Classes({ classrooms }: { classrooms: Classroom[] }) {
  return (
    <section className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5">
      <h2 className="font-semibold">Your classrooms</h2>
      <div className="mt-4 space-y-2">
        {classrooms.map((room) => (
          <div key={room.id} className="flex w-full items-center justify-between gap-3 rounded-xl border border-cyan-300/50 bg-cyan-300/[0.08] p-4">
            <span className="text-sm font-medium">{room.name}</span>
            <span className="shrink-0 text-xs tracking-wider text-cyan-200">{room.join_code}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Roster({ students, onExport }: { students: ClassroomSnapshot['students']; onExport: () => void }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pro-border)] p-5">
        <div>
          <p className="text-sm font-semibold">Roster and learning status</p>
          <p className="mt-1 text-xs text-[var(--pro-text-muted)]">Only this classroom’s teacher can see per-module status.</p>
        </div>
        <button type="button" onClick={onExport} className="inline-flex items-center gap-2 rounded-xl border border-[var(--pro-border)] px-3 py-2 text-xs font-semibold text-[var(--pro-text-muted)] hover:text-white">
          <Download className="h-3.5 w-3.5" />Export CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-[920px] w-full text-left text-sm">
          <thead className="border-b border-[var(--pro-border)] text-[11px] uppercase tracking-widest text-[var(--pro-text-muted)]">
            <tr>
              <th className="px-5 py-3">Learner</th>
              <th className="px-4 py-3">XP</th>
              <th className="px-4 py-3">Complete</th>
              <th className="px-4 py-3">Last active</th>
              {MODULES.map((module) => <th title={module.title} key={module.id} className="px-2 py-3 text-center">{module.title.split(' ')[0]}</th>)}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className="border-b border-[var(--pro-border)] last:border-0">
                <td className="px-5 py-3.5 font-medium text-white">{student.displayName}</td>
                <td className="px-4 py-3.5 text-cyan-200">{student.xp}</td>
                <td className="px-4 py-3.5"><span>{student.completion}%</span><Meter value={student.completion} /></td>
                <td className="px-4 py-3.5 text-xs text-[var(--pro-text-muted)]">{relativeDate(student.lastActive)}</td>
                {MODULES.map((module) => {
                  const status = student.moduleStatus[module.id] ?? 'not-started';
                  return (
                    <td key={module.id} className="px-2 py-3.5 text-center">
                      <span title={`${module.title}: ${status}`} className={`inline-block h-2.5 w-2.5 rounded-full ${status === 'complete' ? 'bg-sky-300' : status === 'in-progress' ? 'bg-amber-300' : 'bg-white/15'}`} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!students.length && <p className="p-6 text-sm text-[var(--pro-text-muted)]">No learners have joined yet. Share the join code to populate the roster.</p>}
    </section>
  );
}

function Assignments({ snapshot }: { snapshot: ClassroomSnapshot }) {
  return (
    <div className="grid gap-5">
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

type InsightData = {
  misconceptions: { label: string; value: number; detail: string }[];
  hardest: { label: string; value: number; attempts: number }[];
  stalls: { label: string; value: number }[];
};

function Insights({ data }: { data: InsightData }) {
  const cards = [
    { title: 'Common misconceptions', subtitle: 'Highest incorrect-answer rates', rows: data.misconceptions.map((item) => ({ label: item.label, value: item.value, right: item.detail })), tone: 'bg-rose-300' },
    { title: 'Hardest five questions', subtitle: 'Quiz performance in this class', rows: data.hardest.map((item) => ({ label: item.label, value: item.value, right: `${item.attempts} attempts` })), tone: 'bg-amber-300' },
    { title: 'Where learners stall', subtitle: 'Not yet complete by module', rows: data.stalls.map((item) => ({ label: item.label, value: item.value, right: `${item.value}% unfinished` })), tone: 'bg-cyan-300' },
  ];
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      {cards.map((card) => (
        <section key={card.title} className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5">
          <p className="text-sm font-semibold">{card.title}</p>
          <p className="mt-1 text-xs text-[var(--pro-text-muted)]">{card.subtitle}</p>
          <div className="mt-5 space-y-4">
            {card.rows.map((row) => (
              <div key={row.label}>
                <div className="flex gap-3 text-xs">
                  <span className="min-w-0 flex-1 leading-relaxed text-white/80">{row.label}</span>
                  <span className="shrink-0 text-[var(--pro-text-muted)]">{row.right}</span>
                </div>
                <Meter value={row.value} tone={card.tone} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
