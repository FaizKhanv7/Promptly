import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  GraduationCap,
  Brain,
  CalendarDays,
  CheckCircle2,
  Globe,
  Leaf,
  Palette,
  Rocket,
  Scale,
  Wrench,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { MODULES, STEP_ORDER, XP } from '../data/modules';
import FAQ, { type FAQItem } from './FAQ';
import WhyItMattersScroll from './WhyItMattersScroll';
import NewsFeedStrip from './NewsFeedStrip';
import QuestionDemo, { type DemoQuestion } from './QuestionDemo';
import CalendarDemo from './CalendarDemo';
import LearningAnalytics, { exampleEvents } from './LearningAnalytics';
import BadgeShowcase from './BadgeShowcase';
import TeacherPreview from './TeacherPreview';
import WelcomeBack from './learner/WelcomeBack';
import { useLearner } from '../lib/useLearner';

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'Is this course actually free?',
    answer:
      'Yes. Every module, article, flashcard deck, mini-game, and quiz is free, and there’s no account to create. Just open a module and start.',
  },
  {
    question: 'Do I need any coding or AI experience?',
    answer:
      'No. This course starts from the basics, what AI actually is, and builds up from there. It’s written for high school students with no prior background.',
  },
  {
    question: 'How does XP and leveling work?',
    answer:
      'Each module has five steps: article, flashcards, video, mini-game, and quiz. Completing a step earns XP; passing a module’s quiz at 80% or higher unlocks that module’s badge and a completion bonus. Your level is based on total XP earned.',
  },
  {
    question: 'What are the 3D badges?',
    answer:
      'Each badge is a unique, procedurally generated 3D shape you earn by mastering a module or hitting an XP milestone. They’re shown on your dashboard and public profile.',
  },
  {
    question: 'How do the AI learning features help me?',
    answer:
      'Inline explanations, prompt experiments, and feedback help you understand the concept you are working on. Check AI explanations against the lesson sources, and follow your teacher’s AI policy for assignments.',
  },
  {
    question: 'Where do the facts in this course come from?',
    answer:
      'Every factual claim is tied to a specific, citable source: government agencies like NIST and the U.S. Copyright Office, standards bodies like SAE International, peer-reviewed papers, and established AI-education nonprofits like AI4K12. The full bibliography is on the Reference page.',
  },
  {
    question: 'How is my progress saved?',
    answer:
      'In your browser, on your device. There are no accounts or passwords. To move your progress to another computer, download a backup from your profile and load it there.',
  },
  {
    question: 'Is the leaderboard public? Does it show my real name?',
    answer:
      'No. It ranks you against a sample class using the nickname and color from your profile, and it only appears on your own screen.',
  },
];

// Each module's tab, in course order.
const MODULE_TABS: Record<string, { tab: string; icon: typeof Brain }> = {
  fundamentals: { tab: 'Fundamentals', icon: Brain },
  tools: { tab: 'AI Tools', icon: Wrench },
  ethics: { tab: 'Ethics', icon: Scale },
  'real-world': { tab: 'Real World', icon: Globe },
  creativity: { tab: 'Creativity', icon: Palette },
  future: { tab: 'Future of AI', icon: Rocket },
  sustainability: { tab: 'Sustainability', icon: Leaf },
};

const MODULE_XP = STEP_ORDER.reduce((sum, step) => sum + XP[step], 0) + XP.moduleBonus;

/** Stored quick checks keep the right answer in a fixed slot (the lessons
 *  shuffle them), so the demo gives each question its own stable order. */
function shuffled(q: DemoQuestion): DemoQuestion {
  let seed = [...q.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, choices: order.map((i) => q.choices[i]), correctIndex: order.indexOf(q.correctIndex) };
}

function SectionHead({ eyebrow, title, text, align = 'center' }: { eyebrow: string; title: string; text?: string; align?: 'center' | 'left' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-xl'}>
      <p className="marker text-sm font-bold text-[#241C18]">{eyebrow}</p>
      <h2 className="mt-5 text-4xl font-bold tracking-tight text-[#241C18] sm:text-5xl">{title}</h2>
      {text && <p className="mt-5 text-lg leading-relaxed text-[#4E4338]">{text}</p>}
    </div>
  );
}

/** Loose hand-drawn strokes, like pencil marks in the margin. */
function Squiggle({ className, d }: { className: string; d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" fill="none" className={`pointer-events-none absolute ${className}`}>
      <path d={d} stroke="#241C18" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const PHOTOS = [
  { src: '/images/student-laptop.jpg', alt: 'A student typing on a laptop by a window', label: 'Learn', pos: 'object-center' },
  { src: '/images/classroom.jpg', alt: 'Students listening to their teacher in a classroom', label: 'Practice together', pos: 'object-[50%_40%]' },
  { src: '/images/study-floor.jpg', alt: 'A student working on a laptop in the sun', label: 'At your pace', pos: 'object-[50%_30%]' },
];

/** One tab per module; each shows what it covers next to a watch-only practice question from it. */
function ModuleTabs() {
  const [active, setActive] = useState(0);
  const tabs = useMemo(
    () =>
      MODULES.map((mod) => {
        const sections = mod.steps.article.sections;
        const questions: DemoQuestion[] = sections.flatMap((s) => (s.checkpoint ? [shuffled({ ...s.checkpoint, topic: s.heading })] : []));
        return { mod, ...MODULE_TABS[mod.id], questions, topics: sections.slice(0, 4).map((s) => s.heading) };
      }),
    [],
  );
  const current = tabs[active];

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (active + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    setActive(next);
    document.getElementById(`module-tab-${next}`)?.focus();
  };

  return (
    <div className="mt-10">
      <div role="tablist" aria-label="Modules" className="mx-auto flex max-w-full flex-wrap justify-center gap-2">
        {tabs.map((tab, i) => {
          const TabIcon = tab.icon ?? Brain;
          const selected = i === active;
          return (
            <button
              key={tab.mod.id}
              id={`module-tab-${i}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls="module-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={onKey}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                selected ? 'bg-[#F4F5F4] text-[#241C18]' : 'text-[#6F635B] hover:text-[#241C18]'
              }`}
            >
              <TabIcon className={`h-4 w-4 ${selected ? 'text-[#136E37]' : ''}`} aria-hidden="true" />
              {tab.tab}
            </button>
          );
        })}
      </div>

      <div id="module-panel" role="tabpanel" aria-labelledby={`module-tab-${active}`} className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.6fr)] lg:gap-10">
        <div className="lg:pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F635B]">Module {active + 1} of {tabs.length}</p>
          <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#241C18]">{current.mod.title}</h3>
          <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-[#5B4F45]">{current.mod.description}</p>
          <ul className="mt-5 space-y-2.5">
            {current.topics.map((topic) => (
              <li key={topic} className="flex items-start gap-2.5 text-[15px] text-[#241C18]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[#1FB85A]" aria-hidden="true" />
                {topic}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-[#6F635B]">5 steps · +{MODULE_XP} XP · 1 badge</p>
        </div>
        <div>
          <p className="sr-only">
            An animated example of a {current.mod.title} practice question: a student picks a wrong answer, asks Pip for a hint, then chooses the right answer and reads the explanation.
          </p>
          <QuestionDemo questions={current.questions} label={current.tab} />
        </div>
      </div>
    </div>
  );
}

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export default function HeroContent() {
  const { t } = useAccessibility();
  const learner = useLearner();
  const example = useMemo(() => exampleEvents(), []);

  // The nav's Modules link for signed-out visitors is /#modules: jump to the
  // module tabs, including when the home page is already open.
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    return () => window.clearTimeout(timer);
  }, [hash, key]);

  return (
    <div>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative px-6 sm:px-8 md:px-12 pt-40 pb-24 sm:pt-48 overflow-hidden">
        <Squiggle className="left-[8%] top-28 hidden h-16 w-16 md:block" d="M14 8c-6 18-4 40 14 58M40 22c-6 8-8 16-6 26" />
        <Squiggle className="right-[10%] top-36 hidden h-14 w-14 md:block" d="M10 60c12-4 30-20 50-48" />
        <Squiggle className="left-[14%] bottom-24 hidden h-16 w-16 md:block" d="M8 46c14 4 28-2 40-14M30 70c12-2 26-14 34-34" />

        <div data-tour-target="hero" className="relative scroll-mt-24 max-w-6xl mx-auto text-center">
          {learner && <div className="mb-8 flex justify-center"><WelcomeBack /></div>}

          <h1 className="text-[#191410] text-5xl sm:text-6xl md:text-7xl lg:text-[92px] font-bold leading-[1.1] tracking-[-0.03em]">
            <span className="block">
              {t('hero.line1')}
              <img src="/images/laptop-lap.jpg" alt="" className="hero-pill hidden w-[2.4em] object-[50%_35%] sm:inline-block" />
            </span>
            <span className="block">
              <span aria-hidden="true" className="mr-[0.15em] hidden align-middle sm:inline-flex">
                <span className="flex h-[0.92em] w-[0.92em] items-center justify-center overflow-hidden rounded-full border-2 border-[#241C18] bg-[#5C9C63]"><img src="/jollypip.png" alt="" className="h-[0.62em] w-[0.62em] object-contain" /></span>
                <span className="-ml-[0.2em] flex h-[0.92em] w-[0.92em] items-center justify-center rounded-full border-2 border-[#241C18] bg-[#F2EE9C]"><span className="text-[0.5em] font-black leading-none">&amp;</span></span>
              </span>
              {t('hero.line2')}
            </span>
            <span className="block">
              <span className="marker">{t('hero.line3')}</span>
              <img src="/images/students-reading.jpg" alt="" className="hero-pill hidden w-[1.6em] object-[50%_35%] sm:inline-block" />
            </span>
          </h1>

          <p className="mx-auto mt-10 max-w-2xl text-lg sm:text-xl leading-relaxed text-[#4E4338]">{t('hero.subtitle')}</p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => scrollTo('modules')}
              className="keep-white group inline-flex items-center gap-2 bg-[#241814] text-white text-base font-semibold px-7 py-3.5 rounded-2xl hover:bg-[#3D2C24] transition-colors"
            >
              See how it works
              <ArrowDown className="w-4 h-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollTo('planner')}
              className="inline-flex items-center gap-2 text-[#241C18] text-base font-semibold px-7 py-3.5 rounded-2xl border-[1.5px] border-[#241C18] hover:bg-[rgba(36,28,24,0.05)] transition-colors"
            >
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
              Plan your week
            </button>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-medium text-[#4E4338]">
            {[t('hero.free'), t('hero.noAccount'), t('hero.sourced')].map((label) => (
              <span key={label} className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1FB85A]" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Photo band ───────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 md:px-12 pb-28">
        <div className="max-w-6xl mx-auto grid grid-cols-1 gap-5 sm:grid-cols-3">
          {PHOTOS.map((p, i) => (
            <figure key={p.src} className={`relative overflow-hidden rounded-[32px] border-2 border-[#241C18] ${i === 1 ? 'sm:translate-y-10' : ''}`}>
              <img src={p.src} alt={p.alt} loading="lazy" className={`h-72 w-full object-cover sm:h-96 ${p.pos}`} />
              <figcaption className="keep-white absolute bottom-4 left-4 rounded-full bg-[#241C18] px-4 py-2 text-sm font-semibold text-white">{p.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="px-6 sm:px-8 md:px-12 pb-24">
        <div className="max-w-6xl mx-auto">
          <NewsFeedStrip />
        </div>
      </section>

      {/* ── Practice, module by module ───────────────────────────────────── */}
      <section id="modules" className="scroll-mt-20 px-6 sm:px-8 md:px-12 py-32">
        <div className="max-w-6xl mx-auto">
          <div data-tour-target="modules" className="scroll-mt-24">
          <SectionHead
            eyebrow="Seven modules"
            title="Learn, practice, get unstuck"
            text="From how AI works to its footprint, with Pip on hand for hints."
          />
          </div>
          <ModuleTabs />
          <div className="mt-14 text-center">
            <Link to="/explore/modules" className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241C18] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3A302A]">
              Learn more about the modules <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Study planner (green band) ─────────────────────────────────────── */}
      <section id="planner" className="scroll-mt-20 px-3 sm:px-5">
        <div className="leaf-section rounded-[40px] px-6 py-28 sm:px-10 md:px-14">
          <div className="max-w-6xl mx-auto">
            <div data-tour-target="calendar" className="scroll-mt-24 flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
              <SectionHead
                align="left"
                eyebrow="Study planner"
                title="Know what to study next"
                text="Pick your days. Promptly plans the rest and syncs to Google Calendar."
              />
              <Link to="/explore/calendar" className="keep-white inline-flex flex-none items-center gap-2 rounded-2xl bg-[#241C18] px-6 py-3 text-base font-semibold text-white hover:bg-[#3A302A]">Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            <div className="mt-16 rounded-[28px] border-2 border-[#241C18] bg-white p-2 sm:p-3">
              <CalendarDemo />
            </div>
          </div>
        </div>
      </section>

      {/* ── Analytics and badges ──────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 md:px-12 py-32">
        <div className="max-w-6xl mx-auto">
          <SectionHead
            eyebrow="Analytics"
            title="See progress, not just scores"
            text="Every lesson and game shows you what to practice next."
          />
          <div className="mt-16">
            <LearningAnalytics events={example} example />
          </div>

          <div className="mt-24 grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="rounded-[32px] border-2 border-[#241C18] bg-white px-4 py-6 sm:px-6">
              <BadgeShowcase />
            </div>
            <div>
              <h3 className="text-3xl font-bold tracking-tight text-[#241C18]">Earn real 3D badges</h3>
              <p className="mt-4 text-lg leading-relaxed text-[#4E4338]">Master a module, unlock its badge.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── For teachers (green band) ─────────────────────────────────────── */}
      <section className="px-3 sm:px-5">
        <div className="leaf-section rounded-[40px] px-6 py-28 sm:px-10 md:px-14">
          <div className="max-w-6xl mx-auto grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
            <div data-tour-target="teachers" className="scroll-mt-24">
              <SectionHead align="left" eyebrow="For teachers" title="Run it with your class" text="See who’s stuck and what to teach next." />
              <ul className="mt-8 space-y-4">
                {['Class overview and roster heatmap', 'Common misconceptions, flagged', 'Hands-on teaching labs'].map((point) => (
                  <li key={point} className="flex items-center gap-3 text-lg font-medium text-[#241C18]">
                    <CheckCircle2 className="h-5 w-5 flex-none" aria-hidden="true" /> {point}
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-wrap gap-3">
                <Link to="/teacher/preview" className="keep-white inline-flex items-center gap-2 rounded-2xl bg-[#241C18] px-6 py-3 text-base font-semibold text-white hover:bg-[#3A302A]">
                  Open the teacher preview <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/explore/teachers" className="inline-flex items-center gap-2 rounded-2xl border-[1.5px] border-[#241C18] px-6 py-3 text-base font-semibold text-[#241C18] hover:bg-[rgba(36,28,24,0.06)]">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" /> Learn more
                </Link>
              </div>
            </div>
            <div className="relative">
              <img src="/images/teacher-whiteboard.jpg" alt="A smiling teacher at a whiteboard" loading="lazy" className="h-80 w-full rounded-[32px] border-2 border-[#241C18] object-cover object-[75%_30%] sm:h-[420px]" />
            </div>
          </div>
          <div className="max-w-6xl mx-auto mt-16">
            <TeacherPreview />
          </div>
        </div>
      </section>

      {/* ── Why it matters (sourced) ──────────────────────────────────────── */}
      <WhyItMattersScroll />

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 md:px-12 py-32">
        <div className="max-w-3xl mx-auto">
          <SectionHead eyebrow="FAQ" title="Common questions" />
          <div className="mt-10">
            <FAQ items={FAQ_ITEMS} />
          </div>
        </div>
      </section>
    </div>
  );
}
