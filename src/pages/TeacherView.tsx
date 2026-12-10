import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MODULES } from '../data/modules';
import { MODULE_SHORT } from '../data/moduleShort';
import BlobAvatar from '../components/BlobAvatar';
import StripedColumns from '../components/charts/StripedColumns';
import { sampleClass } from '../data/classroomDemo';
import { CLASSROOM_LABS } from '../lib/classrooms';
import { uiLocale } from '../lib/locale';
import {
  CLASSES_UPDATED,
  MODULE_IDS,
  addReports,
  completionOf,
  createClass,
  daysSince,
  inviteLink,
  loadClasses,
  readReports,
  saveClasses,
  statusOf,
  summarize,
  type AddResult,
  type ClassAssignment,
  type ModuleStatus,
  type StudentReport,
  type TeacherClass,
} from '../lib/classroomLocal';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'manual', label: 'Teacher’s manual' },
  { id: 'students', label: 'Students' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'insights', label: 'Insights' },
  { id: 'labs', label: 'Teaching labs' },
] as const;
type Tab = (typeof TABS)[number]['id'];
const MANUAL_URL = '/teachers-manual.pdf';

// Paper panels, ink actions and the shared highlighter label.
const CARD = 'rounded-3xl border border-edge bg-white';
const BUTTON = 'keep-white inline-flex min-h-11 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-semibold text-white hover:bg-[#3A302A] disabled:cursor-not-allowed disabled:opacity-40';
const OUTLINE = 'inline-flex min-h-11 items-center justify-center rounded-2xl border-[1.5px] border-ink px-5 text-sm font-semibold text-ink hover:bg-[rgba(36,28,24,0.06)]';
const QUIET = 'inline-flex min-h-9 items-center text-sm font-semibold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink';
const INPUT = 'min-h-11 w-full rounded-2xl border-[1.5px] border-ink/30 bg-white px-4 text-[15px] text-ink placeholder:text-ink-muted focus:border-ink';
const BODY = 'text-[15px] leading-relaxed text-[#4E4338]';

const MODULE_TITLE = Object.fromEntries(MODULES.map((m) => [m.id, m.title]));
const SHORT: Record<string, string> = {
  fundamentals: 'Basics', tools: 'Tools', ethics: 'Ethics', 'real-world': 'Real world', creativity: 'Creativity', future: 'Future', sustainability: 'Footprint',
};
const LAB_TITLE: Record<string, string> = Object.fromEntries(CLASSROOM_LABS.map((l) => [l.id, l.label]));
const QUESTION_TEXT = new Map<string, string>();
for (const m of MODULES) {
  for (const q of m.steps.quiz.questions) QUESTION_TEXT.set(q.id, q.prompt);
  for (const s of m.steps.article.sections) if (s.checkpoint) QUESTION_TEXT.set(s.checkpoint.id, s.checkpoint.prompt);
}

// What to do in class when a topic is where the class is weakest.
const FOCUS: Record<string, { tip: string; to: string; action: string }> = {
  fundamentals: { tip: 'Go back over how a model predicts the next word, and why that is different from looking facts up.', to: '/tour', action: 'Fly the AI tour together' },
  tools: { tip: 'Compare two AI tools on the same task as a class, then check both answers against a source.', to: '/challenges/debug-the-ai', action: 'Run Debug the AI' },
  ethics: { tip: 'Work through one bias case out loud: where did the unfair result come from, and who should fix it?', to: '/challenges/bias-detective', action: 'Run Bias Detective' },
  'real-world': { tip: 'Pick one AI system students use every day and trace who it helps, who it misses, and how they would know.', to: '/challenges/ethics-courtroom', action: 'Run the Ethics Courtroom' },
  creativity: { tip: 'Have students improve an AI draft by hand and explain each change they made.', to: '/challenges/concept-map', action: 'Build a concept map' },
  future: { tip: 'Ask students to sort claims about AI’s future into evidence, guesses and hype.', to: '/challenges/hallucination-hunt', action: 'Run Hallucination Hunt' },
  sustainability: { tip: 'Estimate the energy behind a day of class AI use, then discuss when it is worth it.', to: '/modules/sustainability', action: 'Open the module' },
};

const STATUS: Record<ModuleStatus, { label: string; cell: string }> = {
  complete: { label: 'Mastered', cell: 'bg-ink' },
  'in-progress': { label: 'In progress', cell: 'border-[1.5px] border-ink bg-[#D4EDCF]' },
  'not-started': { label: 'Not started', cell: 'border-[1.5px] border-ink/20' },
};

const assignmentTitle = (a: ClassAssignment) => (a.kind === 'module' ? MODULE_TITLE[a.ref] : LAB_TITLE[a.ref]) ?? a.ref;
const when = (iso: string | null) => {
  const days = daysSince(iso);
  if (days === null) return 'No activity yet';
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
};
const dueText = (iso: string | null) => {
  if (!iso) return 'No due date';
  const days = Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000);
  if (days < 0) return `Was due ${-days === 1 ? 'yesterday' : `${-days} days ago`}`;
  return days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`;
};
const shortDate = (iso: string) => new Date(iso).toLocaleDateString(uiLocale(), { month: 'short', day: 'numeric' });

function downloadCsv(cls: TeacherClass) {
  const rows = [
    ['Student', 'XP', 'Completion %', 'Last active', 'Progress sent', ...MODULE_IDS.map((id) => MODULE_TITLE[id]), ...MODULE_IDS.map((id) => `${MODULE_TITLE[id]} quiz %`)],
    ...cls.students.map((s) => [
      s.name, String(s.xp), String(completionOf(s)), s.lastActive?.slice(0, 10) ?? '', s.sentAt.slice(0, 10),
      ...MODULE_IDS.map((id) => STATUS[statusOf(s, id)].label),
      ...MODULE_IDS.map((id) => (s.quiz[id] === undefined ? '' : String(s.quiz[id]))),
    ]),
  ];
  const body = rows.map((row) => row.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${cls.name.replaceAll(/[^a-z0-9]+/gi, '-').toLowerCase()}-progress.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** The teacher workspace: your own classes, kept in this browser, plus a sample class to look around. */
export default function TeacherView() {
  const [params, setParams] = useSearchParams();
  const [classes, setClasses] = useState(loadClasses);
  const sample = useMemo(sampleClass, []);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const reload = () => setClasses(loadClasses());
    window.addEventListener(CLASSES_UPDATED, reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener(CLASSES_UPDATED, reload);
      window.removeEventListener('storage', reload);
    };
  }, []);

  const asked = params.get('class');
  const current = asked === 'sample' ? sample : classes.find((c) => c.id === asked) ?? classes[0] ?? sample;
  const isSample = current.id === 'sample';
  const askedTab = params.get('tab');
  const tab: Tab = TABS.some((t) => t.id === askedTab) ? (askedTab as Tab) : 'overview';

  const go = (classId: string, nextTab: Tab = 'overview') => setParams({ class: classId, tab: nextTab }, { replace: true });
  const setTab = (next: Tab) => setParams({ class: current.id, tab: next }, { replace: true });
  const store = (list: TeacherClass[]) => {
    setClasses(list);
    saveClasses(list);
  };
  const update = (next: TeacherClass) => store(classes.map((c) => (c.id === next.id ? next : c)));
  const create = (name: string) => {
    const cls = createClass(name, classes);
    store([...classes, cls]);
    setCreating(false);
    go(cls.id);
  };
  const remove = () => {
    if (!window.confirm(`Delete ${current.name}? Its students and progress codes are removed from this browser.`)) return;
    const rest = classes.filter((c) => c.id !== current.id);
    store(rest);
    go(rest[0]?.id ?? 'sample');
  };

  return (
    <section className="min-h-screen px-6 pb-32 pt-32 sm:px-8 md:px-12 md:pt-40">
      <div className="mx-auto max-w-7xl">
        <p className="marker text-sm font-bold text-ink">Teacher workspace</p>
        <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl md:text-6xl">
          {classes.length ? 'Your classes' : 'Set up your class'}
        </h1>
        <p className={`mt-4 max-w-2xl ${BODY} text-lg`}>
          Create a class, send your students one link, and paste in the progress codes they send back. Everything stays in this browser. There are no accounts.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-2" aria-label="Classes">
          {classes.map((c) => (
            <ClassPill key={c.id} active={c.id === current.id} onClick={() => go(c.id)}>{c.name}</ClassPill>
          ))}
          <ClassPill active={isSample} onClick={() => go('sample')}>Sample class</ClassPill>
          {classes.length > 0 && !creating && (
            <button type="button" onClick={() => setCreating(true)} className="min-h-10 rounded-full border-[1.5px] border-dashed border-ink/40 px-4 text-sm font-semibold text-ink hover:border-ink">
              New class
            </button>
          )}
        </div>

        {(classes.length === 0 || creating) && (
          <CreateClass first={classes.length === 0} onCreate={create} onCancel={classes.length ? () => setCreating(false) : undefined} />
        )}

        <ClassHeader cls={current} sample={isSample} onDelete={remove} />

        <div role="tablist" aria-label="Workspace views" className="mt-8 flex gap-1 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls="workspace-panel"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(event) => {
                const currentIndex = TABS.findIndex((item) => item.id === tab);
                const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1 :
                  event.key === 'ArrowRight' ? (currentIndex + 1) % TABS.length :
                  event.key === 'ArrowLeft' ? (currentIndex + TABS.length - 1) % TABS.length : -1;
                if (nextIndex < 0) return;
                event.preventDefault();
                setTab(TABS[nextIndex].id);
                const next = document.getElementById(`tab-${TABS[nextIndex].id}`);
                next?.focus();
                next?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
              }}
              className={`min-h-10 flex-none rounded-full px-4 text-sm font-semibold transition-colors ${tab === t.id ? 'keep-white bg-ink text-white' : 'text-ink hover:bg-[rgba(36,28,24,0.06)]'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div id="workspace-panel" role="tabpanel" tabIndex={0} aria-labelledby={`tab-${tab}`} className="mt-6">
          {tab === 'overview' && <Overview cls={current} sample={isSample} onChange={update} onTab={setTab} />}
          {tab === 'students' && <Students cls={current} sample={isSample} onChange={update} />}
          {tab === 'assignments' && <Assignments cls={current} sample={isSample} onChange={update} />}
          {tab === 'insights' && <Insights cls={current} />}
          {tab === 'manual' && <Manual />}
          {tab === 'labs' && <Labs />}
        </div>
      </div>
    </section>
  );
}

function ClassPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 max-w-[16rem] truncate rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors ${active ? 'keep-white border-ink bg-ink text-white' : 'border-ink/25 text-ink hover:border-ink'}`}
    >
      {children}
    </button>
  );
}

function CreateClass({ first, onCreate, onCancel }: { first: boolean; onCreate: (name: string) => void; onCancel?: () => void }) {
  const [name, setName] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onCreate(name);
  };
  return (
    <form onSubmit={submit} className={`${CARD} mt-6 p-6 sm:p-8`}>
      <h2 className="text-2xl font-bold tracking-tight text-ink">{first ? 'Make your first class' : 'New class'}</h2>
      <p className={`mt-2 max-w-xl ${BODY}`}>Use the name your students know it by. You get a class code and an invite link to send them.</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="class-name">Class name</label>
        <input id="class-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="For example: Period 2, Computer Science" className={`${INPUT} sm:max-w-md`} autoFocus={!first} />
        <button type="submit" disabled={!name.trim()} className={BUTTON}>Create class</button>
        {onCancel && <button type="button" onClick={onCancel} className={OUTLINE}>Cancel</button>}
      </div>
      {first && <p className="mt-4 text-sm text-ink-muted">Until then, the sample class below shows the workspace with 25 made-up students.</p>}
    </form>
  );
}

function ClassHeader({ cls, sample, onDelete }: { cls: TeacherClass; sample: boolean; onDelete: () => void }) {
  return (
    <div data-tour="teacher-class" className={`${CARD} mt-6 p-6 sm:p-8`}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2 className="break-words text-3xl font-bold tracking-tight text-ink sm:text-4xl">{cls.name}</h2>
          <p className="mt-2 text-[15px] text-[#4E4338]">
            Class code <span className="font-mono font-bold tracking-[0.14em] text-ink">{cls.code}</span>
            <span aria-hidden="true"> · </span>{cls.students.length} {cls.students.length === 1 ? 'student' : 'students'}
            <span aria-hidden="true"> · </span>{cls.assignments.length} assigned
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!sample && <CopyInvite cls={cls} />}
          <button type="button" onClick={() => downloadCsv(cls)} disabled={!cls.students.length} className={`${OUTLINE} disabled:cursor-not-allowed disabled:opacity-40`}>Export CSV</button>
          {!sample && <button type="button" onClick={onDelete} className={QUIET}>Delete class</button>}
        </div>
      </div>
      {sample && (
        <p className="mt-5 rounded-2xl bg-[#D4EDCF] px-4 py-3 text-sm font-medium text-ink">
          A sample class with made-up students, so you can look around. Nothing here is saved. Create a class to use it with yours.
        </p>
      )}
    </div>
  );
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
    } catch {
      window.prompt('Copy this:', text);
    }
  };
  return { copied, copy };
}

function CopyInvite({ cls }: { cls: TeacherClass }) {
  const { copied, copy } = useCopy();
  return (
    <button type="button" onClick={() => copy(inviteLink(cls, window.location.origin), 'invite')} className={BUTTON}>
      <span aria-live="polite">{copied ? 'Invite link copied' : 'Copy invite link'}</span>
    </button>
  );
}

function Stats({ cls }: { cls: TeacherClass }) {
  const s = useMemo(() => summarize(cls.students), [cls.students]);
  const cells = [
    { value: String(s.count), label: s.count === 1 ? 'Student' : 'Students' },
    { value: `${s.avgCompletion}%`, label: 'Average completion' },
    { value: String(s.activeThisWeek), label: 'Active this week' },
    { value: String(s.mastered), label: 'Modules mastered' },
  ];
  return (
    <dl className={`${CARD} grid grid-cols-2 lg:grid-cols-4`}>
      {cells.map((c, i) => (
        <div key={c.label} className={`p-5 sm:p-6 ${i % 2 ? 'border-l-2 border-ink/10' : ''} ${i > 1 ? 'border-t-2 border-ink/10 lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l-2' : ''}`}>
          <dt className="text-sm font-medium text-[#4E4338]">{c.label}</dt>
          <dd className="mt-1 text-4xl font-bold tracking-tight text-ink">{c.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Panel({ title, text, action, children, className = '' }: { title: string; text?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${CARD} p-6 sm:p-7 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-ink">{title}</h3>
          {text && <p className="mt-1 text-sm text-[#4E4338]">{text}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Overview({ cls, sample, onChange, onTab }: { cls: TeacherClass; sample: boolean; onChange: (c: TeacherClass) => void; onTab: (t: Tab) => void }) {
  const s = useMemo(() => summarize(cls.students), [cls.students]);
  if (!cls.students.length) {
    return (
      <div className="grid gap-6">
        <Stats cls={cls} />
        <GetStudentsIn cls={cls} onChange={onChange} />
      </div>
    );
  }
  const focus = s.focus && FOCUS[s.focus.moduleId];
  return (
    <div className="grid gap-6">
      <Stats cls={cls} />
      <div className="grid gap-6 lg:grid-cols-3 [&>*]:min-w-0">
        <Panel title="Progress by module" text={s.count === 1 ? 'How far your student has got in each module' : `How far your ${s.count} students have got in each module`} className="lg:col-span-2">
          <ModuleBars rows={s.byModule} count={s.count} />
        </Panel>
        <div className="grid content-start gap-6">
          {s.focus && focus && (
            <section data-tour="teach-next" className="rounded-3xl border-2 border-ink bg-[#D4EDCF] p-6 sm:p-7">
              <h3 className="text-xl font-bold tracking-tight text-ink">Teach next: {MODULE_TITLE[s.focus.moduleId]}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink">
                {s.focus.reason === 'accuracy'
                  ? `Your class gets ${s.focus.value}% of these questions right, the lowest of any topic.`
                  : `${s.focus.value} ${s.focus.value === 1 ? 'student has' : 'students have'} started this module without finishing it.`}{' '}
                {focus.tip}
              </p>
              <Link to={focus.to} className={`${QUIET} mt-3`}>{focus.action}</Link>
            </section>
          )}
          <Panel title="Check in with" text="Lowest progress, or quiet for five days or more">
            {s.checkIns.length ? (
              <ul className="divide-y-2 divide-ink/10">
                {s.checkIns.map(({ s: st, completion, idle }) => (
                  <li key={st.name} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="min-w-0 truncate font-semibold text-ink">{st.name}</span>
                    <span className="flex-none text-sm text-[#4E4338]">{completion}% · {idle === null ? 'no activity' : when(st.lastActive).toLowerCase()}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={BODY}>Everyone has been active this week.</p>
            )}
          </Panel>
        </div>
      </div>
      <Panel title="Assigned work" text="What’s due, and how many students have finished it" action={<button type="button" onClick={() => onTab('assignments')} className={QUIET}>{sample ? 'See all' : 'Assign work'}</button>}>
        <AssignmentList cls={cls} />
      </Panel>
      {!sample && <GetStudentsIn cls={cls} onChange={onChange} compact />}
    </div>
  );
}

function ModuleBars({ rows, count }: { rows: ReturnType<typeof summarize>['byModule']; count: number }) {
  return (
    <>
      <div className="pt-10">
        <StripedColumns
          max={Math.max(count, 1)}
          unit={['student', 'students']}
          columns={rows.map((m) => ({
            id: m.id,
            label: MODULE_SHORT[m.id] ?? MODULE_TITLE[m.id],
            title: MODULE_TITLE[m.id],
            segments: [
              { key: 'complete', label: 'Mastered', value: m.complete, color: '#1FB85A' },
              { key: 'progress', label: 'In progress', value: m['in-progress'], color: '#E5A800' },
            ],
          }))}
        />
      </div>
      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#4E4338]">
        {[['Mastered', '#1FB85A'], ['In progress', '#E5A800']].map(([label, c]) => (
          <li key={label} className="inline-flex items-center gap-2"><span aria-hidden="true" className="stripe-fill h-3.5 w-3.5" style={{ '--c': c } as CSSProperties} />{label}</li>
        ))}
        <li className="inline-flex items-center gap-2"><span aria-hidden="true" className="h-3.5 w-3.5 rounded-[6px] border-[1.5px] border-dashed border-[#DAD3C8]" />Not started</li>
      </ul>
    </>
  );
}

function Legend() {
  return (
    <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#4E4338]">
      {(Object.keys(STATUS) as ModuleStatus[]).map((k) => (
        <li key={k} className="inline-flex items-center gap-2"><span aria-hidden="true" className={`h-3.5 w-3.5 rounded ${STATUS[k].cell}`} />{STATUS[k].label}</li>
      ))}
    </ul>
  );
}

function GetStudentsIn({ cls, onChange, compact = false }: { cls: TeacherClass; onChange: (c: TeacherClass) => void; compact?: boolean }) {
  const { copied, copy } = useCopy();
  const link = inviteLink(cls, window.location.origin);
  const steps = [
    ['Send the invite link', 'Post it wherever your class gets links: your class page, email or chat.'],
    ['Students open it and join', 'The class and its assignments show up on their Promptly dashboard.'],
    ['They send you a progress code', 'From their dashboard. Paste the codes here whenever you want an update.'],
  ];
  return (
    <div className={`grid gap-6 [&>*]:min-w-0 ${compact ? 'lg:grid-cols-2' : 'lg:grid-cols-[1fr_1.1fr]'}`}>
      <Panel title={compact ? 'Invite more students' : 'Get your students in'} text={compact ? 'Send the link again after you assign new work, so students see it.' : undefined}>
        {!compact && (
          <ol className="mb-6 space-y-4">
            {steps.map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full border-2 border-ink text-sm font-bold text-ink">{i + 1}</span>
                <div>
                  <p className="font-semibold text-ink">{title}</p>
                  <p className="mt-0.5 text-sm text-[#4E4338]">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <label htmlFor={`invite-${cls.id}`} className="text-sm font-semibold text-ink">Invite link</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input id={`invite-${cls.id}`} readOnly value={link} onFocus={(e) => e.currentTarget.select()} className={`${INPUT} font-mono text-sm`} />
          <button type="button" onClick={() => copy(link, 'link')} className={`${BUTTON} flex-none`}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></button>
        </div>
      </Panel>
      <PasteCodes cls={cls} onChange={onChange} />
    </div>
  );
}

// The last paste's results, per class: the first student arriving swaps the Overview's layout, which remounts this box.
const lastResults = new Map<string, AddResult[]>();

function PasteCodes({ cls, onChange }: { cls: TeacherClass; onChange: (c: TeacherClass) => void }) {
  const [text, setText] = useState('');
  const [results, setShown] = useState<AddResult[] | null>(() => lastResults.get(cls.id) ?? null);
  const setResults = (r: AddResult[]) => {
    lastResults.set(cls.id, r);
    setShown(r);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const reports = readReports(text);
    if (!reports.length) {
      setResults([]);
      return;
    }
    const { cls: next, results: res } = addReports(cls, reports);
    onChange(next);
    setResults(res);
    if (res.every((r) => r.outcome !== 'other-class')) setText('');
  };
  const say: Record<AddResult['outcome'], string> = {
    added: 'added to the class',
    updated: 'progress updated',
    older: 'already has a newer code here',
    'other-class': `this code is for a different class, not ${cls.code}`,
  };
  return (
    <form onSubmit={submit} className={`${CARD} p-6 sm:p-7`}>
      <h3 className="text-xl font-bold tracking-tight text-ink">Add progress codes</h3>
      <p className="mt-1 text-sm text-[#4E4338]">Paste one code or a whole batch. A newer code from the same student replaces the old one.</p>
      <label htmlFor={`codes-${cls.id}`} className="sr-only">Progress codes</label>
      <textarea id={`codes-${cls.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="PR1.eyJ2Ijox…" className={`${INPUT} mt-4 resize-y py-3 font-mono text-sm`} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!text.trim()} className={BUTTON}>Add to class</button>
      </div>
      <div aria-live="polite">
        {results && (
          results.length ? (
            <ul className="mt-4 space-y-1 text-sm">
              {results.map((r, i) => (
                <li key={`${r.name}-${i}`} className={r.outcome === 'other-class' || r.outcome === 'older' ? 'text-[#9A3412]' : 'text-ink'}>
                  <span className="font-semibold">{r.name}</span>: {say[r.outcome]}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#9A3412]">No progress codes found. A code starts with PR1. and comes from a student’s dashboard.</p>
          )
        )}
      </div>
    </form>
  );
}

function Students({ cls, sample, onChange }: { cls: TeacherClass; sample: boolean; onChange: (c: TeacherClass) => void }) {
  if (!cls.students.length) {
    return (
      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel title="No students yet" text="Students appear here once you paste in their progress codes.">
          <p className={BODY}>Send your invite link from the Overview. Each student joins, then copies a progress code from their dashboard and sends it to you.</p>
        </Panel>
        <PasteCodes cls={cls} onChange={onChange} />
      </div>
    );
  }
  const removeStudent = (s: StudentReport) => {
    if (window.confirm(`Remove ${s.name} from ${cls.name}?`)) onChange({ ...cls, students: cls.students.filter((x) => x !== s) });
  };
  return (
    <Panel title="Students" text="Each square is one module. Progress is as of the last code each student sent.">
      <div className="-mx-6 overflow-x-auto sm:-mx-7">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="border-y-2 border-ink/10 text-[#4E4338]">
            <tr>
              <th scope="col" className="px-6 py-3 font-semibold sm:px-7">Student</th>
              <th scope="col" className="px-3 py-3 font-semibold">XP</th>
              <th scope="col" className="px-3 py-3 font-semibold">Complete</th>
              <th scope="col" className="px-3 py-3 font-semibold">Last active</th>
              {MODULE_IDS.map((id) => <th key={id} scope="col" title={MODULE_TITLE[id]} className="px-1 py-3 text-center font-semibold">{SHORT[id]}</th>)}
              <th scope="col" className="px-3 py-3 font-semibold">Code sent</th>
              {!sample && <th scope="col" className="px-6 py-3 sm:px-7"><span className="sr-only">Remove</span></th>}
            </tr>
          </thead>
          <tbody>
            {cls.students.map((s) => {
              const idle = daysSince(s.lastActive);
              const completion = completionOf(s);
              return (
                <tr key={s.name} className="border-b-2 border-ink/5 last:border-0">
                  <th scope="row" className="px-6 py-3 font-semibold text-ink sm:px-7"><span className="flex items-center gap-3"><BlobAvatar name={s.name} className="h-8 w-8 flex-none" />{s.name}</span></th>
                  <td className="px-3 py-3 font-semibold text-ink">{s.xp}</td>
                  <td className="w-36 px-3 py-3">
                    <span className="font-semibold text-ink">{completion}%</span>
                    <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[rgba(36,28,24,0.08)]"><span className="block h-full rounded-full bg-ink" style={{ width: `${completion}%` }} /></span>
                  </td>
                  <td className={`px-3 py-3 ${idle === null || idle >= 5 ? 'font-semibold text-[#9A3412]' : 'text-[#4E4338]'}`}>{when(s.lastActive)}</td>
                  {MODULE_IDS.map((id) => {
                    const st = statusOf(s, id);
                    return (
                      <td key={id} className="px-1 py-3 text-center">
                        <span role="img" aria-label={`${MODULE_TITLE[id]}: ${STATUS[st].label}`} title={`${MODULE_TITLE[id]}: ${STATUS[st].label}`} className={`mx-auto block h-6 w-9 rounded-md ${STATUS[st].cell}`} />
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-[#4E4338]">{shortDate(s.sentAt)}</td>
                  {!sample && (
                    <td className="px-6 py-3 text-right sm:px-7">
                      <button type="button" onClick={() => removeStudent(s)} className={QUIET} aria-label={`Remove ${s.name}`}>Remove</button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Legend />
    </Panel>
  );
}

function AssignmentList({ cls, onRemove }: { cls: TeacherClass; onRemove?: (a: ClassAssignment) => void }) {
  if (!cls.assignments.length) return <p className={BODY}>Nothing assigned yet.</p>;
  const sorted = [...cls.assignments].sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'));
  return (
    <ul className="divide-y-2 divide-ink/10">
      {sorted.map((a) => {
        const done = a.kind === 'module' ? cls.students.filter((s) => statusOf(s, a.ref) === 'complete').length : null;
        const late = a.due !== null && Date.parse(a.due) < Date.now();
        return (
          <li key={a.id} className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_14rem_auto] sm:items-center">
            <div className="min-w-0">
              <p className="font-semibold text-ink">{assignmentTitle(a)}</p>
              <p className={`mt-0.5 text-sm ${late ? 'text-[#4E4338]' : 'font-medium text-ink'}`}>{a.kind === 'module' ? 'Module' : 'Teaching lab'} · {dueText(a.due)}</p>
            </div>
            {done !== null && cls.students.length ? (
              <div>
                <p className="text-sm text-[#4E4338]"><span className="font-semibold text-ink">{done} of {cls.students.length}</span> finished</p>
                <span aria-hidden="true" className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[rgba(36,28,24,0.08)]"><span className="block h-full rounded-full bg-ink" style={{ width: `${(done / cls.students.length) * 100}%` }} /></span>
              </div>
            ) : (
              <p className="text-sm text-[#4E4338]">{a.kind === 'lab' ? 'Done together in class' : 'No progress codes yet'}</p>
            )}
            {onRemove && <button type="button" onClick={() => onRemove(a)} className={`${QUIET} justify-self-start sm:justify-self-end`} aria-label={`Remove ${assignmentTitle(a)}`}>Remove</button>}
          </li>
        );
      })}
    </ul>
  );
}

function Assignments({ cls, sample, onChange }: { cls: TeacherClass; sample: boolean; onChange: (c: TeacherClass) => void }) {
  const [what, setWhat] = useState('m:fundamentals');
  const [due, setDue] = useState('');
  const add = (e: FormEvent) => {
    e.preventDefault();
    const [kind, ref] = what.split(':');
    const a: ClassAssignment = { id: `a-${Date.now().toString(36)}`, kind: kind === 'm' ? 'module' : 'lab', ref, due: due ? new Date(`${due}T23:59:00`).toISOString() : null };
    onChange({ ...cls, assignments: [...cls.assignments, a] });
    setDue('');
  };
  const remove = (a: ClassAssignment) => onChange({ ...cls, assignments: cls.assignments.filter((x) => x.id !== a.id) });
  return (
    <div className="grid gap-6">
      {!sample && (
        <form onSubmit={add} className={`${CARD} p-6 sm:p-7`}>
          <h3 className="text-xl font-bold tracking-tight text-ink">Assign work</h3>
          <p className="mt-1 text-sm text-[#4E4338]">After you assign something, copy the invite link again and send it. Students who open it see the new work.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
            <div>
              <label htmlFor="assign-what" className="text-sm font-semibold text-ink">What</label>
              <select id="assign-what" value={what} onChange={(e) => setWhat(e.target.value)} className={`${INPUT} mt-2`}>
                <optgroup label="Modules">
                  {MODULES.map((m) => <option key={m.id} value={`m:${m.id}`}>{m.title}</option>)}
                </optgroup>
                <optgroup label="Teaching labs">
                  {CLASSROOM_LABS.map((l) => <option key={l.id} value={`l:${l.id}`}>{l.label}</option>)}
                </optgroup>
              </select>
            </div>
            <div>
              <label htmlFor="assign-due" className="text-sm font-semibold text-ink">Due date</label>
              <input id="assign-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} className={`${INPUT} mt-2`} />
            </div>
            <button type="submit" className={BUTTON}>Assign</button>
          </div>
        </form>
      )}
      <Panel title="Assigned work" text="Sorted by due date">
        <AssignmentList cls={cls} onRemove={sample ? undefined : remove} />
      </Panel>
    </div>
  );
}

function Insights({ cls }: { cls: TeacherClass }) {
  const s = useMemo(() => summarize(cls.students), [cls.students]);
  const empty = <p className={BODY}>Shows up once students send progress codes.</p>;
  const topics = s.topics.filter((t) => t.accuracy !== null).sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0));
  return (
    <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
      <Panel title="Topics by accuracy" text="Share of answers the class got right, weakest first">
        {topics.length ? (
          <ul className="space-y-4">
            {topics.map((t) => (
              <li key={t.id}>
                <div className="flex justify-between gap-3 text-sm"><span className="font-semibold text-ink">{MODULE_TITLE[t.id]}</span><span className="font-semibold text-ink">{t.accuracy}%</span></div>
                <span aria-hidden="true" className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[rgba(36,28,24,0.08)]"><span className="block h-full rounded-full bg-ink" style={{ width: `${t.accuracy}%` }} /></span>
                <p className="mt-1 text-xs text-[#4E4338]">{t.answered} answers</p>
              </li>
            ))}
          </ul>
        ) : empty}
      </Panel>
      <Panel title="Hardest questions" text="Missed by the most students">
        {s.hardest.length ? (
          <ol className="space-y-4">
            {s.hardest.map((q, i) => (
              <li key={q.id} className="flex gap-3">
                <span aria-hidden="true" className="w-5 flex-none text-sm font-bold text-ink">{i + 1}.</span>
                <div className="min-w-0">
                  <p className="text-sm leading-snug text-ink">{QUESTION_TEXT.get(q.id) ?? 'A Driftfall question'}</p>
                  <p className="mt-1 text-xs text-[#4E4338]">Missed by {q.students} {q.students === 1 ? 'student' : 'students'} · {q.share}% of attempts wrong</p>
                </div>
              </li>
            ))}
          </ol>
        ) : empty}
      </Panel>
      <Panel title="Where students stall" text="Started a module but haven’t finished it">
        {s.stalls.length ? (
          <ul className="space-y-4">
            {s.stalls.map((m) => (
              <li key={m.id}>
                <div className="flex justify-between gap-3 text-sm"><span className="font-semibold text-ink">{MODULE_TITLE[m.id]}</span><span className="font-semibold text-ink">{m['in-progress']}</span></div>
                <span aria-hidden="true" className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[rgba(36,28,24,0.08)]"><span className="block h-full rounded-full bg-[#8FCB88]" style={{ width: `${(m['in-progress'] / s.count) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
        ) : empty}
      </Panel>
    </div>
  );
}

/** The teacher's manual, a six-page PDF, shown in place with links to open or save it. */
function Manual() {
  return (
    <section aria-labelledby="manual-title" className={`${CARD} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-edge p-6 sm:p-7">
        <div className="max-w-2xl">
          <h2 id="manual-title" className="text-xl font-bold tracking-tight text-ink">Teacher’s manual</h2>
          <p className={`mt-1 ${BODY}`}>
            Six pages: the seven modules at a glance, which lab to pair with each lesson, a ten-day pacing plan, classroom norms for AI use, and how the course lines up with MIT RAISE’s Day of AI and the AI4K12 Five Big Ideas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={MANUAL_URL} target="_blank" rel="noopener" className={OUTLINE}>Open in new tab</a>
          <a href={MANUAL_URL} download="Promptly-Teachers-Manual.pdf" className={BUTTON}>Download PDF</a>
        </div>
      </div>
      <object data={`${MANUAL_URL}#view=FitH`} type="application/pdf" aria-label="Teacher’s manual (PDF)" className="block h-[82vh] min-h-[560px] w-full bg-[#F4F2EC]">
        <p className={`p-8 text-center ${BODY}`}>
          Your browser can’t show PDFs here. <a href={MANUAL_URL} className="font-semibold text-ink underline">Open the manual</a> instead.
        </p>
      </object>
    </section>
  );
}

function Labs() {
  return (
    <div className="grid gap-6 md:grid-cols-3 [&>*]:min-w-0">
      {CLASSROOM_LABS.map((lab) => (
        <Link key={lab.id} to={lab.path} className={`${CARD} group flex flex-col p-6 transition-transform hover:-translate-y-0.5 sm:p-7`}>
          <h3 className="text-xl font-bold tracking-tight text-ink">{lab.label}</h3>
          <p className={`mt-2 flex-1 ${BODY}`}>{lab.description}</p>
          <span className="mt-5 text-sm font-semibold text-ink underline decoration-ink/30 underline-offset-4 group-hover:decoration-ink">Open the lab</span>
        </Link>
      ))}
      <p className="text-sm text-[#4E4338] md:col-span-3">Each lab is a hands-on demo to put on the projector. They open in the Pro track.</p>
    </div>
  );
}
