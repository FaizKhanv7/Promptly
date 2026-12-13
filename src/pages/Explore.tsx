import { useEffect, useState, type ComponentProps, type ReactElement } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  ClipboardCheck,
  FileText,
  Flame,
  Gamepad2,
  GraduationCap,
  Layers,
  Lock,
  Play,
  Route,
  Swords,
  Video,
  Zap,
} from 'lucide-react';
import { MODULES, STEP_LABELS, STEP_ORDER, XP, type StepId } from '../data/modules';
import { BADGES } from '../data/badges';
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
        <li key={title} className={`rounded-2xl border p-4 transition-colors ${i === active ? 'border-[#1FB85A] bg-[#F0FDF5]' : 'border-edge bg-white'}`}>
          <p className="font-semibold text-ink">{title}</p>
          <p className="mt-1 text-sm text-ink-body">{text}</p>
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
      <section className="border-t border-edge px-6 py-20 sm:px-8 md:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-ink">What’s in every module</h2>
          <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEP_ORDER.map((st, i) => {
              return (
                <li key={st} className="rounded-2xl border border-edge bg-white p-5">
                  <p className="text-xs font-semibold text-ink-muted">Step {i + 1} · +{XP[st]} XP</p>
                  <p className="mt-1 font-semibold text-ink">{STEP_LABELS[st]}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-body">{STEP_INFO[st].text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <section className="border-t border-edge px-6 py-20 sm:px-8 md:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-ink">The seven modules</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-ink-body">The first three are the core of the course. The rest take you further. Start in any order.</p>
          <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {MODULES.map((m, i) => {
              const badge = BADGES.find((b) => b.id === MODULE_BADGE[m.id]);
              return (
                <li key={m.id} className="rounded-3xl border border-edge bg-white p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">Module {i + 1}{i < 3 ? ' · Core' : ''}</p>
                      <h3 className="mt-1 text-xl font-semibold text-ink">{m.title}</h3>
                      <p className="mt-1 text-sm text-ink-body">{m.tagline}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{m.description}</p>
                  <ul className="mt-4 space-y-2">
                    {m.steps.article.sections.slice(0, 4).map((sec) => (
                      <li key={sec.id} className="flex items-start gap-2 text-sm text-ink"><span className="mt-0.5 flex h-4 w-4 flex-none items-center justify-center" aria-hidden="true"><span className="h-1.5 w-1.5 rounded-full bg-[#1FB85A]" /></span> {sec.heading}</li>
                    ))}
                  </ul>
                  <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-surface-inset px-2.5 py-1 font-medium text-ink-soft">5 steps</span>
                    <span className="rounded-full bg-surface-inset px-2.5 py-1 font-medium text-ink-soft">+{MODULE_XP} XP</span>
                    {badge && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-inset px-2.5 py-1 font-medium text-ink-soft">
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

const TEACHER_STEPS = [
  ['Create a class', 'Give it a name and Promptly makes a class code and an invite link. It takes ten seconds and there is no sign-up.'],
  ['Send one link', 'Post the invite link wherever your class gets links. Students open it and the class shows up on their dashboard.'],
  ['Paste their progress', 'Students copy a progress code from their dashboard and send it to you. Paste the codes in and the workspace fills in.'],
];
const TEACHER_TOOLS: [tab: string, title: string, text: string][] = [
  ['students', 'Roster', 'Every student’s XP, completion and last activity, with a square for each module.'],
  ['assignments', 'Assignments', 'Assign modules and labs with due dates, and see how many students have finished each one.'],
  ['insights', 'Insights', 'Topics by accuracy, the questions most students miss, and where they stall.'],
  ['overview', 'What to teach next', 'A suggestion built from your class’s weakest topic, with an activity to run.'],
  ['labs', 'Teaching labs', 'A tokenizer, a next-word predictor and a bias-from-data lab to put on the projector.'],
  ['students', 'Export', 'Download the class as a spreadsheet for your gradebook.'],
];

/** Below the hero on the Teachers page: how a class works, then what's in the workspace. */
function TeachersDetail() {
  return (
    <>
      <section id="how-it-works" className="scroll-mt-24 px-6 py-24 sm:px-8 md:px-12">
        <div className="mx-auto max-w-6xl">
          <p className="marker text-sm font-bold text-ink">How it works</p>
          <h2 className="mt-5 max-w-2xl text-4xl font-bold tracking-tight text-ink sm:text-5xl">Your class in three steps</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {TEACHER_STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-3xl border-2 border-ink bg-white p-6 sm:p-7">
                <p className="text-5xl font-bold tracking-tight text-ink">{i + 1}</p>
                <h3 className="mt-6 text-xl font-bold tracking-tight text-ink">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#4E4338]">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 max-w-3xl text-[15px] leading-relaxed text-[#4E4338]">
            Promptly has no accounts, so your classes are saved in your browser and nothing goes to a server. Students decide when to send their progress, and a code holds only their name, XP, steps, quiz scores and the questions they missed.
          </p>
        </div>
      </section>

      <section className="px-6 pb-24 sm:px-8 md:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="marker text-sm font-bold text-ink">The workspace</p>
              <h2 className="mt-5 text-4xl font-bold tracking-tight text-ink sm:text-5xl">What you get</h2>
            </div>
            <OpenLink to="/teacher?class=sample" className="inline-flex flex-none items-center rounded-2xl border-[1.5px] border-ink px-6 py-3 text-base font-semibold text-ink hover:bg-[rgba(36,28,24,0.06)]">Look around the sample class</OpenLink>
          </div>
          <ul className="mt-12 grid border-t-2 border-ink md:grid-cols-2">
            {TEACHER_TOOLS.map(([tab, title, text], i) => (
              <li key={title} className={`border-b-2 border-ink/15 ${i % 2 === 0 ? 'md:border-r-2 md:pr-8' : 'md:pl-8'}`}>
                <OpenLink to={`/teacher?class=sample&tab=${tab}`} className="group block py-6">
                  <h3 className="text-xl font-bold tracking-tight text-ink underline decoration-transparent underline-offset-[6px] group-hover:decoration-ink">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4E4338]">{text}</p>
                </OpenLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

function CalendarDetail() {
  const items = [
    { icon: CalendarDays, title: 'Build your study plan', text: 'Choose your study days, session length, and an optional goal date. Promptly schedules the next unfinished steps in your course.' },
    { icon: Flame, title: 'Keep your daily streak', text: 'See the days you studied alongside the sessions you have planned. Choose any date to see what’s scheduled.' },
    { icon: CalendarPlus, title: 'Take your plan with you', text: 'Add a session to Google Calendar or download the full plan as an .ics file for your calendar app.' },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-24 border-t border-edge px-6 py-16 sm:px-8 md:px-12">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-semibold tracking-tight text-ink">How the calendar works</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {items.map(({ icon: Icon, title, text }) => (
            <div key={title} className="border-t border-[#DDE5DF] pt-5">
              <Icon className="h-5 w-5 text-brand-deep" aria-hidden="true" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-body">{text}</p>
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
      <OpenLink to="/teacher" className={PRIMARY_ACTION}>Set up a class <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink>
      {/* The manual is a plain PDF, so it opens without a profile. */}
      <a href="/teachers-manual.pdf" target="_blank" rel="noopener" className={SECONDARY_ACTION}>Read the teacher’s manual</a>
      <a href="#how-it-works" className={SECONDARY_ACTION}>How it works</a>
    </>
  );
}

const PRIMARY_ACTION = 'keep-white inline-flex items-center justify-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24] active:scale-[0.98]';
const SECONDARY_ACTION = 'inline-flex items-center justify-center gap-2 rounded-full border border-edge px-5 py-2.5 text-sm font-semibold text-ink hover:border-brand-deep active:scale-[0.98]';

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
    text: 'Plan study sessions in Promptly, then download an .ics file to import into Google Calendar or another calendar app.',
    points: ['Month and week calendar views inside Promptly', 'Manual calendar import from an .ics file. Where Google Calendar is configured, you can also connect it and add events directly.', 'Suggested sessions for your next steps, plus your daily streak'],
    icon: CalendarDays,
    Preview: CalendarDemo,
    Detail: CalendarDetail,
    wide: true,
    Actions: () => <><OpenLink to="/calendar" className={PRIMARY_ACTION}>Open study planner <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink><a href="#how-it-works" className={SECONDARY_ACTION}>How it works</a></>,
  },
  teachers: {
    eyebrow: 'Teachers',
    title: 'Teach AI literacy to your class',
    text: 'Create a class, send your students one link, and see their progress when they send it back. No accounts for you or them.',
    points: ['Assign modules and labs with due dates', 'A roster, plus the topics and questions your class finds hardest', 'Hands-on teaching labs to use in class'],
    icon: GraduationCap,
    Preview: TeachersDemo,
    Detail: TeachersDetail,
    Actions: TeacherActions,
  },
  arena: {
    eyebrow: 'Driftfall',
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
  teachers: '/teacher',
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
  const Preview = f.Preview;
  const Detail = f.Detail;
  const Actions = f.Actions;
  return (
    <>
      <section className="px-6 pt-28 pb-16 sm:px-8 md:px-12 md:pt-32">
        <div className={`mx-auto grid max-w-7xl grid-cols-1 items-center gap-9 ${f.wide ? "" : "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12"}`}>
          <div className={f.stacked ? "max-w-4xl" : f.wide ? "grid grid-cols-1 gap-x-12 lg:grid-cols-2" : ""}>
            <div>
            {/* The site's one page-label style: the highlighter, set in index.css for this class combination. */}
            <p className="text-sky-400 text-xs tracking-widest uppercase">{f.eyebrow}</p>
            <h1 className="mt-5 text-4xl font-light tracking-tight text-ink sm:text-5xl">{f.title}</h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-body">{f.text}</p>
            </div>
            <div>
            <ul className={f.stacked ? "mt-5 flex flex-wrap gap-x-5 gap-y-2" : f.wide ? "mt-4 space-y-3 lg:mt-14" : "mt-6 space-y-3"}>
              {f.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15px] text-ink">
                  <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center" aria-hidden="true"><span className="h-1.5 w-1.5 rounded-full bg-[#1FB85A]" /></span> {p}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {Actions ? <Actions /> : <OpenLink to={REAL_PAGE[feature]} className={PRIMARY_ACTION}>Open {f.eyebrow} <ArrowRight className="h-4 w-4" aria-hidden="true" /></OpenLink>}
            </div>
            {!learner && (
              <p className="mt-4 flex items-center gap-2 text-sm text-ink-body">
                <Lock className="h-4 w-4 flex-none text-brand-deep" aria-hidden="true" />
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
