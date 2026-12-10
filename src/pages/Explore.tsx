import { useEffect, useState, type ComponentProps, type ReactElement } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  ClipboardCheck,
  Download,
  FileText,
  Flame,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Layers,
  Lightbulb,
  Lock,
  Play,
  Route,
  Swords,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { MODULES, STEP_LABELS, STEP_ORDER, XP, type StepId } from '../data/modules';
import { BADGES } from '../data/badges';
import { DEMO_ASSIGNMENTS, DEMO_CLASSROOM, DEMO_STUDENTS } from '../data/classroomDemo';
import ArenaDemo from '../components/explore/ArenaDemo';
import TourDemo from '../components/explore/TourDemo';
import ModulesDemo from '../components/explore/ModulesDemo';
import TeachersDemo from '../components/explore/TeachersDemo';
import CalendarDemo from '../components/CalendarDemo';
import { prefersReducedMotion } from '../lib/motion';
import Footer from '../components/Footer';
import { useOpenLink } from '../lib/infoPages';
import { useLearner } from '../lib/useLearner';

/** A link into a feature. Without a profile it goes through "Make it yours" first, then on to the feature. */
function OpenLink({ to, ...rest }: Omit<ComponentProps<typeof Link>, 'to'> & { to: string }) {
  const open = useOpenLink();
  return <Link to={open(to)} {...rest} />;
}

/** Ticks once per `ms` while motion is allowed: drives the small looping previews. */
function useTick(ms: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t = window.setInterval(() => setTick((n) => n + 1), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return tick;
}



const PARTNERS = [
  { id: 'bitbug', name: 'Glimbug', topic: 'AI Fundamentals' },
  { id: 'datapup', name: 'Cinderpup', topic: 'Ethical AI' },
  { id: 'neuron-newt', name: 'Voltnewt', topic: 'AI Tools' },
];




const CHALLENGES = [
  ['Hallucination Hunt', 'Spot the fabricated claims planted inside a fake AI answer.'],
  ['Ethics Courtroom', 'Read a scenario, pick a verdict, compare it against the rubric.'],
  ['Bias Detective', 'Trace an AI output back to its actual root cause.'],
  ['Debug the AI', 'Find where a broken pipeline went wrong.'],
  ['Concept Map Builder', 'Connect AI terms into the relationships that hold.'],
  ['Ethics Story', 'A choose-your-own-adventure with several endings.'],
  ['Adaptive Challenge', 'Questions that get harder when you’re right.'],
  ['Duel Mode', 'Race a classmate live through the same cases.'],
];

function ChallengesPreview() {
  const tick = useTick(1500);
  const active = tick % CHALLENGES.length;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {CHALLENGES.map(([title, text], i) => (
        <li key={title} className={`rounded-2xl border p-4 transition-colors ${i === active ? 'border-[#1FB85A] bg-[#F0FDF5]' : 'border-[#E3E8E4] bg-white'}`}>
          <p className="font-semibold text-[#241C18]">{title}</p>
          <p className="mt-1 text-sm text-[#5B4F45]">{text}</p>
        </li>
      ))}
    </ul>
  );
}

const STEP_INFO: Record<StepId, { icon: typeof Play; text: string }> = {
  article: { icon: FileText, text: 'A sourced reading, with quick checks along the way and an option to listen.' },
  flashcards: { icon: Layers, text: 'The module’s key terms to flip through until they stick.' },
  video: { icon: Video, text: 'A short explainer video on the module’s big idea.' },
  game: { icon: Gamepad2, text: 'Practice in a mini-game: Sort, Blast, Live, Match or Royale.' },
  quiz: { icon: ClipboardCheck, text: 'Score 80% or more to master the module and unlock its badge.' },
};
const MODULE_BADGE: Record<string, string> = {
  fundamentals: 'fundamentals-master', tools: 'toolsmith', ethics: 'ethics-advocate', 'real-world': 'world-explorer',
  creativity: 'creative-collaborator', future: 'future-ready', sustainability: 'green-computing',
};
const MODULE_XP = STEP_ORDER.reduce((sum, step) => sum + XP[step], 0) + XP.moduleBonus;


/** Below the hero on the Modules page: the five steps, then every module. */
function ModulesDetail() {
  return (
    <>
      <section className="border-t border-[#EEF1EF] px-6 py-20 sm:px-8 md:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-[#241C18]">What’s in every module</h2>
          <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEP_ORDER.map((st, i) => {
              return (
                <li key={st} className="rounded-2xl border border-[#E7EBE8] bg-white p-5">
                  <p className="text-xs font-semibold text-[#6F635B]">Step {i + 1} · +{XP[st]} XP</p>
                  <p className="mt-1 font-semibold text-[#241C18]">{STEP_LABELS[st]}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5B4F45]">{STEP_INFO[st].text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <section className="border-t border-[#EEF1EF] px-6 py-20 sm:px-8 md:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-[#241C18]">The seven modules</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-[#5B4F45]">The first three are the core of the course. The rest take you further. Start in any order.</p>
          <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {MODULES.map((m, i) => {
              const badge = BADGES.find((b) => b.id === MODULE_BADGE[m.id]);
              return (
                <li key={m.id} className="rounded-3xl border border-[#E7EBE8] bg-white p-6">
                  <div className="flex items-start gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6F635B]">Module {i + 1}{i < 3 ? ' · Core' : ''}</p>
                      <h3 className="mt-1 text-xl font-semibold text-[#241C18]">{m.title}</h3>
                      <p className="mt-1 text-sm text-[#5B4F45]">{m.tagline}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed text-[#4A4038]">{m.description}</p>
                  <ul className="mt-4 space-y-2">
                    {m.steps.article.sections.slice(0, 4).map((sec) => (
                      <li key={sec.id} className="flex items-start gap-2 text-sm text-[#241C18]"><span className="mt-0.5 flex h-4 w-4 flex-none items-center justify-center" aria-hidden="true"><span className="h-1.5 w-1.5 rounded-full bg-[#1FB85A]" /></span> {sec.heading}</li>
                    ))}
                  </ul>
                  <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[#F4F5F4] px-2.5 py-1 font-medium text-[#4A4038]">5 steps</span>
                    <span className="rounded-full bg-[#F4F5F4] px-2.5 py-1 font-medium text-[#4A4038]">+{MODULE_XP} XP</span>
                    {badge && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F5F4] px-2.5 py-1 font-medium text-[#4A4038]">
                        <Award className="h-3.5 w-3.5" style={{ color: badge.color }} aria-hidden="true" /> {badge.title} badge
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}

const TEACHER_TOOLS = [
  { icon: Users, tab: 'roster', color: '#1FB85A', title: 'Class roster', text: 'Every student’s progress, XP and last activity in one table, with a square for each module.' },
  { icon: ClipboardCheck, tab: 'assignments', color: '#0EA5E9', title: 'Assignments with due dates', text: 'Modules and labs assigned to a class, with how many students have finished each one.' },
  { icon: BarChart3, tab: 'insights', color: '#F43F5E', title: 'Class insights', text: 'Common misconceptions, the hardest questions, quiz performance, and where students stall.' },
  { icon: Lightbulb, tab: 'overview', color: '#F59E0B', title: 'A suggested teaching focus', text: 'Promptly turns class evidence into what to teach next.' },
  { icon: FlaskConical, tab: 'labs', color: '#8B5CF6', title: 'Teaching labs', text: 'Hands-on demos for class: a tokenizer visualizer, a next-word predictor, and a train-a-model lab on bias from data.' },
  { icon: Download, tab: 'roster', color: '#14B8A6', title: 'Export', text: 'Download class data as a spreadsheet for your own records and grading.' },
];
const SAMPLE_AVATAR_COLORS = ['#1FB85A', '#0EA5E9', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6'];

function TeachersDetail() {
  const learners = DEMO_STUDENTS.length;
  const completion = Math.round(DEMO_STUDENTS.reduce((sum, s) => sum + s.completion, 0) / learners);
  return (
    <section id="classroom" className="scroll-mt-24 border-t border-[#EEF1EF] bg-[#F6F8F6] px-6 py-16 sm:px-8 md:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="keep-white relative overflow-hidden rounded-[32px] bg-[#0B3B22] p-7 text-white shadow-[0_30px_80px_-40px_rgba(6,44,24,0.8)] sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_10%,rgba(62,234,128,0.35),transparent_45%),radial-gradient(circle_at_0%_120%,rgba(31,184,90,0.45),transparent_50%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:32px_32px]" />
          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#86EFAC]">Classroom preview</p>
              <h2 className="mt-3 text-3xl font-light tracking-tight text-white sm:text-4xl">{DEMO_CLASSROOM.name}</h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">Promptly has no accounts, so the teacher workspace runs on a sample class. Open it to explore the roster, assignments, insights and labs.</p>
              <OpenLink to="/teacher/preview" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0B3B22] hover:bg-[#F0FDF5]">
                Open the sample class <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </OpenLink>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: String(learners), label: 'Sample learners' },
                { value: `${completion}%`, label: 'Average completion' },
                { value: String(DEMO_ASSIGNMENTS.length), label: 'Assignments' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
                  <p className="text-2xl font-semibold text-white">{stat.value}</p>
                  <p className="mt-1 text-[11px] leading-snug text-white/70">{stat.label}</p>
                </div>
              ))}
              <div className="col-span-3 flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                <div className="flex -space-x-2">
                  {DEMO_STUDENTS.slice(0, 6).map((s, i) => (
                    <span key={s.id} aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold text-white ring-2 ring-[#0B3B22]" style={{ background: SAMPLE_AVATAR_COLORS[i] }}>
                      {s.displayName.split(' ').map((part) => part[0]).join('')}
                    </span>
                  ))}
                </div>
                <span className="text-xs text-white/80">Join code <span className="font-mono font-semibold tracking-[0.14em] text-white">{DEMO_CLASSROOM.join_code}</span></span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#136E37]">Teacher tools</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#241C18]">What’s in the teacher workspace</h2>
          </div>
          <p className="max-w-sm text-sm text-[#5B4F45]">Each card opens that part of the sample class.</p>
        </div>
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TEACHER_TOOLS.map(({ icon: ToolIcon, tab, color, title, text }) => (
            <li key={title}>
              <OpenLink to={`/teacher/preview?tab=${tab}`} className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#E3E8E4] bg-white p-6 transition hover:-translate-y-0.5 hover:border-transparent hover:shadow-[0_24px_50px_-30px_rgba(6,44,24,0.55)]">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 opacity-0 transition-opacity group-hover:opacity-100" style={{ background: color }} />
                <span aria-hidden="true" className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.12]" style={{ background: color }} />
                <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: `${color}1A`, color }}>
                  <ToolIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="relative mt-4 font-semibold text-[#241C18]">{title}</h3>
                <p className="relative mt-1.5 flex-1 text-sm leading-relaxed text-[#5B4F45]">{text}</p>
                <span className="relative mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#136E37]">
                  See it in the sample class <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </OpenLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function CalendarDetail() {
  const items = [
    { icon: CalendarDays, title: 'Build your study plan', text: 'Choose your study days, session length, and an optional goal date. Promptly schedules the next unfinished steps in your course.' },
    { icon: Flame, title: 'Keep your daily streak', text: 'See the days you studied alongside the sessions you have planned. Choose any date to see what’s scheduled.' },
    { icon: CalendarPlus, title: 'Take your plan with you', text: 'Add a session to Google Calendar or download the full plan as an .ics file for your calendar app.' },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-24 border-t border-[#EEF1EF] px-6 py-16 sm:px-8 md:px-12">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-semibold tracking-tight text-[#241C18]">How the calendar works</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {items.map(({ icon: Icon, title, text }) => (
            <div key={title} className="border-t border-[#DDE5DF] pt-5">
              <Icon className="h-5 w-5 text-[#136E37]" aria-hidden="true" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B4F45]">{text}</p>
            </div>
          ))}
        </div>
        <OpenLink to="/calendar" className={`${PRIMARY_ACTION} mt-8`}>Open study planner <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink>
      </div>
    </section>
  );
}

function TeacherActions() {
  return (
    <>
      <OpenLink to="/teacher/preview" className={PRIMARY_ACTION}>Preview teacher workspace <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink>
      {/* The manual is a plain PDF, so it opens without a profile. */}
      <a href="/teachers-manual.pdf" target="_blank" rel="noopener" className={SECONDARY_ACTION}>Read the teacher’s manual</a>
    </>
  );
}

const PRIMARY_ACTION = 'keep-white inline-flex items-center justify-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24] active:scale-[0.98]';
const SECONDARY_ACTION = 'inline-flex items-center justify-center gap-2 rounded-full border border-[#DFE5DF] px-5 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37] active:scale-[0.98]';

type Feature = {
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
  icon: typeof Play;
  Preview: () => ReactElement;
  /** Extra sections below the hero, for the pages with more to show. */
  Detail?: () => ReactElement;
  Actions?: () => ReactElement;
  /** Show the demo full-width under the text (for demos that need room, like the Arena). */
  wide?: boolean;
  stacked?: boolean;
};

const FEATURES: Record<string, Feature> = {
  modules: {
    eyebrow: 'Modules',
    title: 'Seven modules, from how AI works to its future',
    text: 'Each module is one unit of five steps, in order. Three core modules cover how AI works, how to use it well, and how to use it fairly; four more take you further.',
    points: ['Sourced articles with quick checks, flashcards, a video, a mini-game and a quiz', `+${MODULE_XP} XP and a 3D badge for mastering each module`, 'Pip helps with hints when you’re stuck, never just the answer'],
    icon: BookOpen,
    Preview: ModulesDemo,
    Detail: ModulesDetail,
    wide: true,
    stacked: true,
    Actions: () => <OpenLink to="/modules" className={PRIMARY_ACTION}>Open modules <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink>,
  },
  calendar: {
    eyebrow: 'Study planner',
    title: 'Know what to study next',
    text: 'A full calendar built into Promptly. Add a study session on any day and it goes into your Google Calendar too.',
    points: ['Month and week calendar views inside Promptly', 'Every session you add is also added to your Google Calendar', 'Suggested sessions for your next steps, plus your daily streak'],
    icon: CalendarDays,
    Preview: CalendarDemo,
    Detail: CalendarDetail,
    wide: true,
    Actions: () => <><OpenLink to="/calendar" className={PRIMARY_ACTION}>Open study planner <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink><a href="#how-it-works" className={SECONDARY_ACTION}>How it works</a></>,
  },
  teachers: {
    eyebrow: 'Teachers',
    title: 'Teach AI literacy to your class',
    text: 'Assign lessons, follow student progress, and see what to teach next, shown here with a sample class.',
    points: ['Rosters, assignments and due dates', 'Insights on misconceptions, hard questions and where students stall', 'Hands-on teaching labs to use in class'],
    icon: GraduationCap,
    Preview: TeachersDemo,
    Detail: TeachersDetail,
    Actions: TeacherActions,
  },
  arena: {
    eyebrow: 'Arena',
    title: 'Answer questions, power up your partner',
    text: 'Driftfall is Promptly’s adventure game. Pick a partner creature, explore the world, and win battles by answering AI questions correctly.',
    points: [`Three starting partners: ${PARTNERS.map((p) => `${p.name} (${p.topic})`).join(', ')}`, 'Every right answer charges an attack; streaks unlock bonus moves', 'Rescue creatures, collect partners and complete quests'],
    icon: Swords,
    Preview: ArenaDemo,
    wide: true,
  },
  tour: {
    eyebrow: 'AI Tour',
    title: 'Fly your own question through an AI model',
    text: 'Type any question, dive through the surface of a glowing brain, and follow your words from stop to stop: tokens, meaning, attention, the layers, and finally the answer.',
    points: ['Fly between stops yourself with WASD, or let autopilot steer', 'Uses your real question and real tokenization, with captions and generated sound', 'Ends with the model’s answer and a reminder to fact-check it'],
    icon: Route,
    Preview: TourDemo,
  },
  challenges: {
    eyebrow: 'Challenges',
    title: 'Short, sharp AI-literacy drills',
    text: 'Each challenge takes a few minutes. Unlike the module quizzes, they test judgment, not recall.',
    points: ['Eight challenge types, from fact-checking to ethics cases', 'Solo, adaptive, or live against a classmate', 'Every challenge feeds your analytics'],
    icon: Zap,
    Preview: ChallengesPreview,
  },
};

/**
 * Feature overviews with animated previews and links into the real tools.
 */
// Where each overview's real feature lives.
const REAL_PAGE: Record<string, string> = {
  modules: '/modules',
  arena: '/arena',
  tour: '/tour',
  calendar: '/calendar',
  teachers: '/teacher/preview',
  challenges: '/challenges',
};

export default function Explore() {
  const { feature = '' } = useParams();
  const { hash } = useLocation();
  const learner = useLearner();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [feature, hash]);
  const f = Object.hasOwn(FEATURES, feature) ? FEATURES[feature] : undefined;
  if (!f) return <Navigate to="/" replace />;
  const Icon = f.icon;
  const Preview = f.Preview;
  const Detail = f.Detail;
  const Actions = f.Actions;
  return (
    <>
      <section className="px-6 pt-28 pb-16 sm:px-8 md:px-12 md:pt-32">
        <div className={`mx-auto grid max-w-7xl grid-cols-1 items-center gap-9 ${f.wide ? "" : "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12"}`}>
          <div className={f.stacked ? "max-w-4xl" : f.wide ? "grid grid-cols-1 gap-x-12 lg:grid-cols-2" : ""}>
            <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F0FDF5] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#136E37]">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {f.eyebrow}
            </span>
            <h1 className="mt-5 text-4xl font-light tracking-tight text-[#241C18] sm:text-5xl">{f.title}</h1>
            <p className="mt-5 text-lg leading-relaxed text-[#5B4F45]">{f.text}</p>
            </div>
            <div>
            <ul className={f.stacked ? "mt-5 flex flex-wrap gap-x-5 gap-y-2" : f.wide ? "mt-4 space-y-3 lg:mt-14" : "mt-6 space-y-3"}>
              {f.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15px] text-[#241C18]">
                  <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center" aria-hidden="true"><span className="h-1.5 w-1.5 rounded-full bg-[#1FB85A]" /></span> {p}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {Actions ? <Actions /> : <OpenLink to={REAL_PAGE[feature]} className={PRIMARY_ACTION}>Open {f.eyebrow} <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink>}
            </div>
            {!learner && (
              <p className="mt-4 flex items-center gap-2 text-sm text-[#5B4F45]">
                <Lock className="h-4 w-4 flex-none text-[#136E37]" aria-hidden="true" />
                Opens after you make Promptly yours: six quick questions, no account.
              </p>
            )}
            </div>
          </div>
          <div aria-hidden="true" inert className="min-w-0">
            <Preview />
          </div>
        </div>
      </section>
      {Detail && <Detail />}
      <Footer />
    </>
  );
}
