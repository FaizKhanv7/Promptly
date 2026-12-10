import BlobAvatar from '../components/BlobAvatar';
import StripedColumns from '../components/charts/StripedColumns';
import { MODULE_SHORT } from '../data/moduleShort';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  Check,
  Clipboard,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Lightbulb,
  TrendingUp,
  Users,
} from 'lucide-react';
import { MODULES } from '../data/modules';
import { DEMO_ASSIGNMENTS, DEMO_CLASSROOM, DEMO_HARDEST_QUESTIONS, DEMO_MISCONCEPTIONS, DEMO_MODULE_STALLS, DEMO_STUDENTS } from '../data/classroomDemo';
import { CLASSROOM_LABS, type ClassroomSnapshot } from '../lib/classrooms';

const TABS = ['overview', 'manual', 'roster', 'assignments', 'insights', 'labs'] as const;
const MANUAL_URL = '/teachers-manual.pdf';
type Tab = (typeof TABS)[number];
type Student = ClassroomSnapshot['students'][number];
type Status = Student['moduleStatus'][string];

const DAY = 86_400_000;
const SHORT: Record<string, string> = {
  fundamentals: 'Basics',
  tools: 'Tools',
  ethics: 'Ethics',
  'real-world': 'Real world',
  creativity: 'Creativity',
  future: 'Future',
  sustainability: 'Footprint',
};
const AVATAR_COLORS = ['#1FB85A', '#0EA5E9', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];
const STATUS_STYLE: Record<Status, { cell: string; label: string }> = {
  complete: { cell: 'bg-[#1FB85A]', label: 'Mastered' },
  'in-progress': { cell: 'bg-[#FCD34D]', label: 'In progress' },
  'not-started': { cell: 'bg-[#EEF1EF]', label: 'Not started' },
};

const daysSince = (value: string | null) => (value ? Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / DAY)) : null);
const relativeDate = (value: string | null) => {
  const days = daysSince(value);
  if (days === null) return 'No activity yet';
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
};
const dueLabel = (value: string | null) => {
  if (!value) return { text: 'No due date', late: false };
  const days = Math.ceil((new Date(value).getTime() - Date.now()) / DAY);
  if (days < 0) return { text: `Closed ${-days} ${days === -1 ? 'day' : 'days'} ago`, late: true };
  if (days === 0) return { text: 'Due today', late: false };
  return { text: `Due in ${days} ${days === 1 ? 'day' : 'days'}`, late: false };
};

function exportCsv(rows: string[][], filename: string) {
  const body = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Each learner's blobatar, drawn from their name, so it stays the same everywhere. */
function Avatar({ name, size = 'h-8 w-8' }: { name: string; index?: number; size?: string }) {
  return <BlobAvatar name={name} className={`ring-2 ring-white ${size}`} />;
}

function Ring({ value, size = 56, stroke = 7, color = '#1FB85A' }: { value: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF1EF" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(Math.min(value, 100) / 100) * c} ${c}`} />
    </svg>
  );
}

function Bar({ value, color = '#1FB85A' }: { value: number; color?: string }) {
  return (
    <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[#EEF1EF]">
      <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(value, 100))}%`, background: color }} />
    </span>
  );
}

function Card({ title, subtitle, icon: Icon, action, children, className = '' }: { title: string; subtitle?: string; icon?: typeof Users; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-[#E3E8E4] bg-white p-5 shadow-[0_18px_44px_-36px_rgba(6,44,24,0.45)] sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {Icon && <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-[#F0FDF5] text-[#136E37]"><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></span>}
          <div>
            <h2 className="font-semibold text-[#241C18]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#6F635B]">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const SAMPLE: ClassroomSnapshot = { students: DEMO_STUDENTS, assignments: DEMO_ASSIGNMENTS, questionAttempts: [], arenaAttempts: [] };

/** The teacher workspace, shown with a sample class (Promptly has no accounts). */
export default function TeacherView() {
  // ?tab=roster etc. opens a view directly (the Teachers overview links to each one).
  const [params] = useSearchParams();
  const asked = params.get('tab');
  const [tab, setTab] = useState<Tab>(TABS.includes(asked as Tab) ? (asked as Tab) : 'overview');
  const [copied, setCopied] = useState(false);
  const classroom = DEMO_CLASSROOM;
  const { students, assignments } = SAMPLE;

  const stats = useMemo(() => {
    const avgXp = Math.round(students.reduce((sum, s) => sum + s.xp, 0) / students.length);
    const avgCompletion = Math.round(students.reduce((sum, s) => sum + s.completion, 0) / students.length);
    const activeThisWeek = students.filter((s) => (daysSince(s.lastActive) ?? 99) < 7).length;
    const mastered = students.reduce((sum, s) => sum + Object.values(s.moduleStatus).filter((v) => v === 'complete').length, 0);
    const byModule = MODULES.map((m) => {
      const count = (status: Status) => students.filter((s) => (s.moduleStatus[m.id] ?? 'not-started') === status).length;
      return { id: m.id, title: m.title, complete: count('complete'), progress: count('in-progress'), none: count('not-started') };
    });
    const checkIns = students
      .map((s, index) => ({ s, index, idle: daysSince(s.lastActive) ?? 99 }))
      .filter(({ s, idle }) => idle >= 5 || s.completion < 20)
      .sort((a, b) => a.s.completion - b.s.completion || b.idle - a.idle)
      .slice(0, 4);
    return { avgXp, avgCompletion, activeThisWeek, mastered, byModule, checkIns };
  }, [students]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(classroom.join_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked: the code is on screen anyway */ }
  };
  const exportRoster = () => exportCsv(
    [['Student', 'XP', 'Completion %', 'Last active', ...MODULES.map((m) => m.title)], ...students.map((s) => [s.displayName, String(s.xp), String(s.completion), s.lastActive ?? '', ...MODULES.map((m) => s.moduleStatus[m.id] ?? 'not-started')])],
    `${classroom.name.replaceAll(/[^a-z0-9]+/gi, '-').toLowerCase()}-progress.csv`,
  );

  const tabs: { id: Tab; label: string; Icon: typeof Users }[] = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'manual', label: 'Teacher’s manual', Icon: FileText },
    { id: 'roster', label: 'Roster', Icon: Users },
    { id: 'assignments', label: 'Assignments', Icon: Clipboard },
    { id: 'insights', label: 'Insights', Icon: BarChart3 },
    { id: 'labs', label: 'Teaching labs', Icon: FlaskConical },
  ];
  const focus = DEMO_MISCONCEPTIONS[0];

  return (
    <div className="min-h-screen pb-32 pt-28 md:pt-36">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Class banner */}
        <section className="keep-white relative overflow-hidden rounded-[32px] bg-[#0B3B22] px-6 py-8 text-white shadow-[0_30px_80px_-40px_rgba(6,44,24,0.8)] sm:px-10 sm:py-10">
          <img src="/images/classroom.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_35%]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(11,59,34,0.96)_0%,rgba(11,59,34,0.88)_45%,rgba(11,59,34,0.55)_100%)]" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/20">
                <Users className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" /> Classroom preview with {students.length} sample learners
              </span>
              <h1 className="mt-5 text-3xl font-light tracking-tight text-white sm:text-5xl">{classroom.name}</h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                Assign modules and labs, see who’s stuck and on what, and get a suggestion for what to teach next.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTab('manual');
                  document.getElementById('teacher-views')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0B3B22] transition hover:bg-[#DDFBE8]"
              >
                <FileText className="h-4 w-4" aria-hidden="true" /> Read the teacher’s manual
              </button>
              <div className="mt-6 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {students.slice(0, 7).map((s, i) => <Avatar key={s.id} name={s.displayName} index={i} size="h-9 w-9 text-[11px] ring-[#0B3B22]" />)}
                </div>
                <span className="text-sm text-white/80">+{students.length - 7} more · {stats.activeThisWeek} active this week</span>
              </div>
            </div>
            <div className="w-full max-w-xs rounded-3xl bg-white p-5 text-[#241C18] shadow-xl lg:w-72">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6F635B]">Class join code</p>
              <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[#BBF7D2] bg-[#F0FDF5] px-4 py-3">
                <span className="font-mono text-2xl font-bold tracking-[0.18em] text-[#0B3B22]">{classroom.join_code}</span>
                <button type="button" onClick={copyCode} aria-label="Copy join code" className="rounded-xl p-2 text-[#136E37] hover:bg-white">
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#5B4F45]">In a live class, students would enter this code to join. This preview uses sample data, so nothing is shared.</p>
            </div>
          </div>
        </section>

        {/* Headline numbers */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat icon={Users} label="Learners" value={String(students.length)} detail={`${stats.activeThisWeek} active this week`} />
          <Stat icon={TrendingUp} label="Average XP" value={String(stats.avgXp)} detail="Per learner" />
          <div className="flex items-center gap-4 rounded-3xl border border-[#E3E8E4] bg-white p-5">
            <div className="relative">
              <Ring value={stats.avgCompletion} />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#241C18]">{stats.avgCompletion}%</span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F635B]">Completion</p>
              <p className="mt-1 text-xs text-[#5B4F45]">Average across all seven modules</p>
            </div>
          </div>
          <Stat icon={BookOpen} label="Modules mastered" value={String(stats.mastered)} detail="Across the whole class" />
        </div>

        {/* Views */}
        <div id="teacher-views" className="mt-8 flex scroll-mt-28 gap-1 overflow-x-auto rounded-2xl border border-[#E3E8E4] bg-white p-1.5" role="tablist" aria-label="Teacher workspace views">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex flex-none items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${tab === id ? 'keep-white bg-[#0B3B22] text-white shadow-sm' : 'text-[#5B4F45] hover:bg-[#F6F8F6] hover:text-[#241C18]'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />{label}
            </button>
          ))}
        </div>

        <div className="mt-6" role="tabpanel">
          {tab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <Card title="Class progress by module" subtitle="How many of the 25 learners have mastered, started or not opened each module" icon={BarChart3} className="lg:col-span-2">
                <div className="pt-10">
                  <StripedColumns
                    max={students.length}
                    unit={['learner', 'learners']}
                    columns={stats.byModule.map((m) => ({
                      id: m.id,
                      label: MODULE_SHORT[m.id] ?? m.title,
                      title: m.title,
                      segments: [
                        { key: 'complete', label: 'Mastered', value: m.complete, color: '#1FB85A' },
                        { key: 'progress', label: 'In progress', value: m.progress, color: '#E5A800' },
                      ],
                    }))}
                  />
                </div>
                <Legend />
              </Card>

              <div className="grid content-start gap-6">
                <section className="keep-white relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] p-6 text-white shadow-[0_18px_44px_-30px_rgba(234,88,12,0.8)]">
                  <Lightbulb aria-hidden="true" className="absolute -right-4 -top-4 h-28 w-28 text-white/15" />
                  <p className="relative text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85">Suggested teaching focus</p>
                  <p className="relative mt-2 text-lg font-semibold leading-snug text-white">“{focus.label}”</p>
                  <p className="relative mt-2 text-sm text-white/90">{focus.value}% of the class still believe this. Running the Hallucination Hunt challenge together targets it directly.</p>
                </section>

                <Card title="Check in with" subtitle="Lowest progress or quiet for 5+ days" icon={AlertTriangle}>
                  <ul className="space-y-3">
                    {stats.checkIns.map(({ s, index }) => (
                      <li key={s.id} className="flex items-center gap-3">
                        <Avatar name={s.displayName} index={index} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#241C18]">{s.displayName}</p>
                          <p className="text-xs text-[#6F635B]">{s.completion}% complete · last seen {relativeDate(s.lastActive).toLowerCase()}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>

              <Card title="Coming up" subtitle="Assigned work and how much of the class has finished" icon={CalendarClock} className="lg:col-span-3">
                <AssignmentList assignments={assignments} students={students} />
              </Card>
            </div>
          )}

          {tab === 'roster' && (
            <Card
              title="Roster and learning status"
              subtitle="Each square is one module. Only this classroom’s teacher would see per-module status."
              icon={Users}
              action={(
                <button type="button" onClick={exportRoster} className="inline-flex items-center gap-2 rounded-xl border border-[#E3E8E4] px-3.5 py-2 text-xs font-semibold text-[#241C18] hover:border-[#1FB85A]">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export CSV
                </button>
              )}
            >
              <div className="-mx-5 overflow-x-auto sm:-mx-6">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-y border-[#EEF1EF] bg-[#FAFBFA] text-[11px] uppercase tracking-[0.12em] text-[#6F635B]">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Learner</th>
                      <th className="px-4 py-3 font-semibold">XP</th>
                      <th className="px-4 py-3 font-semibold">Complete</th>
                      <th className="px-4 py-3 font-semibold">Last active</th>
                      {MODULES.map((m) => <th key={m.id} title={m.title} className="px-1 py-3 text-center font-semibold">{SHORT[m.id] ?? m.title}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s, index) => {
                      const idle = daysSince(s.lastActive) ?? 99;
                      return (
                        <tr key={s.id} className="border-b border-[#F1F3F1] last:border-0 hover:bg-[#FAFBFA]">
                          <td className="px-6 py-3">
                            <span className="flex items-center gap-3"><Avatar name={s.displayName} index={index} /><span className="font-medium text-[#241C18]">{s.displayName}</span></span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#136E37]">{s.xp}</td>
                          <td className="w-40 px-4 py-3"><span className="text-xs font-semibold text-[#241C18]">{s.completion}%</span><Bar value={s.completion} /></td>
                          <td className={`px-4 py-3 text-xs ${idle >= 5 ? 'font-semibold text-[#B45309]' : 'text-[#6F635B]'}`}>{relativeDate(s.lastActive)}</td>
                          {MODULES.map((m) => {
                            const status = s.moduleStatus[m.id] ?? 'not-started';
                            return (
                              <td key={m.id} className="px-1 py-3 text-center">
                                <span title={`${m.title}: ${STATUS_STYLE[status].label}`} aria-label={`${m.title}: ${STATUS_STYLE[status].label}`} className={`mx-auto block h-6 w-9 rounded-md ${STATUS_STYLE[status].cell}`} />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Legend />
            </Card>
          )}

          {tab === 'assignments' && (
            <Card title="Scheduled work" subtitle="Modules and labs assigned to this class" icon={Clipboard}>
              <AssignmentList assignments={assignments} students={students} />
            </Card>
          )}

          {tab === 'insights' && <Insights />}

          {tab === 'manual' && (
            <section aria-labelledby="manual-title" className="overflow-hidden rounded-3xl border border-[#E3E8E4] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E8E4] p-5 sm:p-6">
                <div className="max-w-2xl">
                  <h2 id="manual-title" className="text-lg font-semibold text-[#241C18]">Teacher’s manual</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#5B4F45]">
                    Six pages: the seven modules at a glance, which lab to pair with each lesson, a ten-day pacing plan, classroom norms for AI use, and how the course lines up with MIT RAISE’s Day of AI and the AI4K12 Five Big Ideas.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={MANUAL_URL} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-xl border border-[#E3E8E4] px-4 py-2 text-sm font-semibold text-[#241C18] hover:bg-[#F6F8F6]">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open in new tab
                  </a>
                  <a href={MANUAL_URL} download="Promptly-Teachers-Manual.pdf" className="keep-white inline-flex items-center gap-2 rounded-xl bg-[#0B3B22] px-4 py-2 text-sm font-semibold text-white hover:bg-[#136E37]">
                    <Download className="h-4 w-4" aria-hidden="true" /> Download PDF
                  </a>
                </div>
              </div>
              <object data={`${MANUAL_URL}#view=FitH`} type="application/pdf" aria-label="Teacher’s manual (PDF)" className="block h-[82vh] min-h-[560px] w-full bg-[#F6F8F6]">
                <div className="p-8 text-center text-sm text-[#5B4F45]">
                  Your browser can’t show PDFs here. <a href={MANUAL_URL} className="font-semibold text-[#136E37] underline">Open the manual</a> instead.
                </div>
              </object>
            </section>
          )}

          {tab === 'labs' && (
            <div className="grid gap-5 md:grid-cols-3">
              {CLASSROOM_LABS.map((lab, i) => (
                <Link key={lab.id} to={lab.path} className="group relative overflow-hidden rounded-3xl border border-[#E3E8E4] bg-white p-6 transition hover:-translate-y-0.5 hover:border-[#1FB85A] hover:shadow-[0_24px_50px_-34px_rgba(6,44,24,0.6)]">
                  <span aria-hidden="true" className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20" style={{ background: AVATAR_COLORS[i] }} />
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F0FDF5] text-[#136E37]"><FlaskConical className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="mt-4 font-semibold text-[#241C18]">{lab.label}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5B4F45]">{lab.description}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#136E37]">Open the lab <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
                </Link>
              ))}
              <p className="text-center text-xs text-[#6F635B] md:col-span-3">Each lab is a hands-on demo you can project in class. They open in the Pro track and need no sign-in.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, detail }: { icon: typeof Users; label: string; value: string; detail: string }) {
  return (
    <div className="rounded-3xl border border-[#E3E8E4] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F635B]">{label}</p>
        <Icon className="h-4 w-4 text-[#1FB85A]" aria-hidden="true" />
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-[#241C18]">{value}</p>
      <p className="mt-1 text-xs text-[#5B4F45]">{detail}</p>
    </div>
  );
}

function Legend() {
  return (
    <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#5B4F45]">
      {(Object.keys(STATUS_STYLE) as Status[]).map((status) => (
        <li key={status} className="inline-flex items-center gap-2"><span className={`h-3 w-3 rounded ${STATUS_STYLE[status].cell}`} />{STATUS_STYLE[status].label}</li>
      ))}
    </ul>
  );
}

function AssignmentList({ assignments, students }: { assignments: ClassroomSnapshot['assignments']; students: Student[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {assignments.map((item) => {
        const module = MODULES.find((m) => m.id === item.module_id);
        const lab = CLASSROOM_LABS.find((l) => l.id === item.lab_id);
        const finished = module ? students.filter((s) => s.moduleStatus[module.id] === 'complete').length : null;
        const due = dueLabel(item.due_date);
        const Icon = module ? BookOpen : FlaskConical;
        return (
          <li key={item.id} className="flex items-center gap-4 rounded-2xl border border-[#EEF1EF] bg-[#FAFBFA] p-4">
            {finished !== null ? (
              <div className="relative flex-none">
                <Ring value={(finished / students.length) * 100} size={52} stroke={6} />
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#241C18]">{finished}/{students.length}</span>
              </div>
            ) : (
              <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full bg-[#F0FDF5] text-[#136E37]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#241C18]">{item.title}</p>
              <p className="mt-0.5 truncate text-xs text-[#6F635B]">{module?.title ?? lab?.label ?? 'Lab'}</p>
              <span className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${due.late ? 'bg-[#F3F4F6] text-[#5B4F45]' : 'bg-[#DDFBE8] text-[#136E37]'}`}>{due.text}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Insights() {
  const cards = [
    { title: 'Common misconceptions', subtitle: 'Highest incorrect-answer rates', icon: AlertTriangle, color: '#F43F5E', rows: DEMO_MISCONCEPTIONS.map((item) => ({ label: item.label, value: item.value, right: `${item.value}%`, note: item.detail })) },
    { title: 'Hardest five questions', subtitle: 'Share of the class that missed each one', icon: BarChart3, color: '#F59E0B', rows: DEMO_HARDEST_QUESTIONS.map((item) => ({ label: item.label, value: item.value, right: `${item.value}%`, note: `${item.attempts} attempts` })) },
    { title: 'Where learners stall', subtitle: 'Share of the class not finished, by module', icon: TrendingUp, color: '#0EA5E9', rows: DEMO_MODULE_STALLS.map((item) => ({ label: item.label, value: item.value, right: `${item.value}%`, note: '' })) },
  ];
  return (
    <div className="grid gap-6 xl:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.title} title={card.title} subtitle={card.subtitle} icon={card.icon}>
          <ul className="space-y-4">
            {card.rows.map((row) => (
              <li key={row.label}>
                <div className="flex gap-3 text-sm">
                  <span className="min-w-0 flex-1 leading-snug text-[#241C18]">{row.label}</span>
                  <span className="shrink-0 font-semibold text-[#241C18]">{row.right}</span>
                </div>
                <Bar value={row.value} color={card.color} />
                {row.note && <p className="mt-1 text-[11px] text-[#6F635B]">{row.note}</p>}
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
