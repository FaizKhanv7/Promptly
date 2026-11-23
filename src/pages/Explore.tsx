import { useEffect, useState, type ReactElement } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Flame,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Layers,
  LogIn,
  Play,
  Sparkles,
  Swords,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { MODULES, STEP_LABELS, STEP_ORDER, XP, type StepId } from '../data/modules';
import { BADGES } from '../data/badges';
import BlastsDemo from '../components/explore/BlastsDemo';
import ArenaDemo from '../components/explore/ArenaDemo';
import TourDemo from '../components/explore/TourDemo';
import ModulesDemo from '../components/explore/ModulesDemo';
import TeachersDemo from '../components/explore/TeachersDemo';
import CalendarDemo from '../components/CalendarDemo';
import ClassroomPanel from '../components/ClassroomPanel';
import { useAuth } from '../context/AuthContext';
import { isJudgeMode } from '../lib/judgeMode';
import { useProfile } from '../context/ProfileContext';
import { prefersReducedMotion } from '../lib/motion';
import Footer from '../components/Footer';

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
  ['Ethics Story', 'A choose-your-own-adventure with real consequences.'],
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
                      <li key={sec.id} className="flex items-start gap-2 text-sm text-[#241C18]"><CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[#1FB85A]" aria-hidden="true" /> {sec.heading}</li>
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
  { icon: Users, title: 'Classes and join codes', text: 'Create a class, then share its join link or code. Joined students appear on your roster.' },
  { icon: ClipboardCheck, title: 'Assignments with due dates', text: 'Assign modules and labs to a class. See how many students have finished each assigned module.' },
  { icon: BarChart3, title: 'Class insights', text: 'Common misconceptions, the hardest questions, quiz performance, and where students stall.' },
  { icon: Sparkles, title: 'A suggested teaching focus', text: 'Promptly turns class evidence into what to teach next.' },
  { icon: FlaskConical, title: 'Teaching labs', text: 'Hands-on demos for class: a tokenizer visualizer, a next-word predictor, and a train-a-model lab on bias from data.' },
  { icon: Download, title: 'Export', text: 'Download class data for your own records and grading.' },
];

function TeachersDetail() {
  const { user } = useAuth();
  const { profile, loading, error, refreshProfile } = useProfile();
  const { pathname, search, hash } = useLocation();
  const [params] = useSearchParams();
  const initialCode = (params.get('join') ?? '').toUpperCase();
  const verified = profile?.role === 'teacher' && profile.teacher_verified;
  const wantsTeacher = profile?.teacher_requested || profile?.role === 'teacher';
  const from = pathname + search + (hash || '#classroom');

  return (
    <section id="classroom" className="scroll-mt-24 border-t border-[#EEF1EF] px-6 py-16 sm:px-8 md:px-12">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-3xl font-semibold tracking-tight text-[#241C18]">Classroom</h2>
        {user && profile?.username && !verified ? (
          <>
            {wantsTeacher && <p className="mt-3 text-sm text-[#5B4F45]">Teacher workspace access is pending verification.</p>}
            <ClassroomPanel key={initialCode} initialCode={initialCode} />
          </>
        ) : (
          <div className="mt-5 rounded-3xl border border-[#E3E8E4] bg-[#F6F8F6] p-6">
            {user && loading ? <p role="status">Loading your classroom access…</p> : user && error ? (
              <><p role="alert">Your profile information couldn’t load.</p><button type="button" onClick={refreshProfile} className="mt-3 text-sm font-semibold text-[#136E37] underline">Try again</button></>
            ) : verified ? (
              <><p className="text-sm text-[#5B4F45]">Manage your classes, review the roster and assign work.</p><Link to="/teacher" className={`${PRIMARY_ACTION} mt-4`}>Open classroom workspace <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></>
            ) : (
              <>
                <p className="text-sm text-[#5B4F45]">{initialCode ? 'Sign in to join the classroom from your invitation.' : 'Students can join with a class code to see their assignments and class leaderboard.'}</p>
                <Link to={user ? '/username' : '/login'} state={{ from }} className={`${PRIMARY_ACTION} mt-4`}>
                  {user ? 'Finish profile setup' : 'Sign in to join a class'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        )}

        <h2 className="mt-16 text-2xl font-semibold tracking-tight text-[#241C18]">Teacher tools</h2>
        <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TEACHER_TOOLS.map(({ title, text }) => (
            <li key={title} className="rounded-3xl border border-[#E7EBE8] bg-white p-6">
              <h3 className="font-semibold text-[#241C18]">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5B4F45]">{text}</p>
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
        <Link to="/calendar" className={`${PRIMARY_ACTION} mt-8`}>Open study planner <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

function TeacherActions() {
  const { user } = useAuth();
  const { profile } = useProfile();
  if (profile?.role === 'teacher' && profile.teacher_verified) {
    return <Link to="/teacher" className={PRIMARY_ACTION}>Open classroom workspace <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>;
  }
  return (
    <>
      <Link to="/teacher/preview" className={PRIMARY_ACTION}>Preview teacher workspace <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      <a href="#classroom" className={SECONDARY_ACTION}>{user ? 'Your classroom' : 'Join a classroom'}</a>
      {!user && <Link to="/login?role=teacher" className={SECONDARY_ACTION}>Create a teacher account</Link>}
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
    Actions: () => <Link to="/modules" className={PRIMARY_ACTION}>Open modules <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>,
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
    Actions: () => <><Link to="/calendar" className={PRIMARY_ACTION}>Open study planner <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><a href="#how-it-works" className={SECONDARY_ACTION}>Learn more</a></>,
  },
  teachers: {
    eyebrow: 'Teachers',
    title: 'Bring AI literacy into your classroom',
    text: 'Create a class, assign lessons, and use student progress to decide what to teach next.',
    points: ['Classes with join codes, rosters and assignments', 'Insights on misconceptions, hard questions and where students stall', 'Hands-on teaching labs to use in class'],
    icon: GraduationCap,
    Preview: TeachersDemo,
    Detail: TeachersDetail,
    Actions: TeacherActions,
  },
  blasts: {
    eyebrow: 'Blasts',
    title: 'AI ideas in under a minute',
    text: 'Blasts are short, vertical videos that each explain one AI idea, followed by a quick check so it sticks.',
    points: ['Short explainers on neural networks, data, bias and prompting', 'A quick question after each video', 'Swipe through at your own pace, on any device'],
    icon: Play,
    Preview: BlastsDemo,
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
    title: 'Follow your own question inside a language model',
    text: 'Type any question, then watch it travel through a model in a guided 3D tour: from words to tokens, through meaning, attention and layers, to its answer.',
    points: ['A 2½-minute guided film with captions and optional sound', 'Uses your real question and real tokenization', 'Ends with the model’s answer and a reminder to fact-check it'],
    icon: Sparkles,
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
 * Public overviews with animated previews and paths into the signed-in tools.
 */
// Where each overview's real feature lives. Signed-in visitors go straight
// there; the overview pages are only for people who aren't signed in.
const REAL_PAGE: Record<string, string> = {
  modules: '/modules',
  blasts: '/blasts',
  arena: '/arena',
  tour: '/tour',
  calendar: '/calendar',
  teachers: '/classroom',
  challenges: '/challenges',
};

export default function Explore() {
  const { feature = '' } = useParams();
  const { hash, search } = useLocation();
  const { user, loading: authLoading } = useAuth();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [feature, hash]);
  const f = Object.hasOwn(FEATURES, feature) ? FEATURES[feature] : undefined;
  if (!f) return <Navigate to="/" replace />;
  // keeps ?join=CODE on classroom invitations
  if (((isJudgeMode() && feature !== 'teachers') || (user && !authLoading)) && REAL_PAGE[feature]) return <Navigate to={`${REAL_PAGE[feature]}${feature === 'teachers' ? search : ''}`} replace />;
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
                  <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-[#1FB85A]" aria-hidden="true" /> {p}
                </li>
              ))}
            </ul>
            {Actions ? <div className="mt-6 flex flex-wrap gap-2.5"><Actions /></div> : <p className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-[#F6F7F6] px-4 py-3 text-sm text-[#4A4038]">
              <LogIn className="h-4 w-4 text-[#136E37]" aria-hidden="true" />
              Sign in for free to get started.
            </p>}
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
