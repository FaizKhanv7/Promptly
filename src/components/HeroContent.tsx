import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  GraduationCap,
  Brain,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Flame,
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
import HeroShowcase from './HeroShowcase';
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

function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#136E37]">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#241C18] sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-relaxed text-[#5B4F45] sm:text-lg">{text}</p>}
    </div>
  );
}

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
          <p className="mt-3 text-[15px] leading-relaxed text-[#5B4F45]">{current.mod.description}</p>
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
      <section className="relative min-h-screen flex flex-col justify-center px-6 sm:px-8 md:px-12 pt-28 pb-20 overflow-hidden">
        {/* Soft green light and a faint grid behind the hero */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-40 -top-40 h-[720px] w-[720px] rounded-full bg-[radial-gradient(circle,rgba(62,234,128,0.22),transparent_62%)]" />
          <div className="absolute -left-60 top-1/3 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(31,184,90,0.10),transparent_65%)]" />
          <div className="absolute inset-0 opacity-[0.5] [background-image:radial-gradient(#DCE5DE_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_70%_35%,black,transparent_70%)]" />
        </div>
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center w-full">
          <div data-tour-target="hero" className="relative scroll-mt-24 lg:col-span-7">
            {learner ? <WelcomeBack /> : (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E7EBE8] bg-white py-1 pl-1 pr-3 text-xs font-medium text-[#241C18] shadow-sm">
                <span className="rounded-full bg-[#DDFBE8] px-2 py-0.5 font-semibold text-[#136E37]">New</span>
                3D AI Tour, study planner and analytics
              </span>
            )}

            <h1 className="mt-6 text-[#191410] text-4xl sm:text-5xl md:text-6xl font-light leading-[1.12] tracking-tight">
              <span className="block">{t('hero.line1')}</span>
              <span className="block">{t('hero.line2')}</span>
              <span className="block font-semibold text-[#188F46]">{t('hero.line3')}</span>
            </h1>

            <p className="text-[#4E4338] text-base sm:text-lg mt-6 font-light max-w-lg leading-relaxed">{t('hero.subtitle')}</p>

            <div className="flex flex-wrap items-center gap-3 mt-8">
              <button
                type="button"
                onClick={() => scrollTo('modules')}
                className="keep-white group inline-flex items-center gap-2 bg-[#241814] text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-[#3D2C24] transition-colors shadow-sm"
              >
                See how it works
                <ArrowDown className="w-4 h-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollTo('planner')}
                className="inline-flex items-center gap-2 bg-white text-[#241C18] text-sm font-medium px-5 py-2.5 rounded-full border border-[#241814]/15 hover:border-[#241814]/30 transition-colors"
              >
                <CalendarDays className="w-4 h-4 text-[#6F635B]" aria-hidden="true" />
                Plan with Google Calendar
              </button>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E7EBE8]">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#4E4338]">
                {[t('hero.free'), t('hero.noAccount'), t('hero.sourced')].map((label) => (
                  <span key={label} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1FB85A]" aria-hidden="true" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="hidden lg:col-span-5 lg:block">
            <HeroShowcase />
          </div>
        </div>

        <div className="max-w-7xl mx-auto w-full mt-14">
          <NewsFeedStrip />
        </div>
      </section>

      {/* ── Practice, module by module ───────────────────────────────────── */}
      <section id="modules" className="scroll-mt-20 px-6 sm:px-8 md:px-12 py-24">
        <div className="max-w-6xl mx-auto">
          <div data-tour-target="modules" className="scroll-mt-24">
          <SectionHead
            eyebrow="Seven modules"
            title="Learn, practice and get unstuck"
            text="From how AI works to its future and footprint. Every lesson checks your understanding, and Pip is there with a hint when you’re stuck."
          />
          </div>
          <ModuleTabs />
          <div className="mt-10 text-center">
            <Link to="/explore/modules" className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241C18] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3A302A]">
              Learn more about the modules <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Study planner ─────────────────────────────────────────────────── */}
      <section id="planner" className="scroll-mt-20 px-6 sm:px-8 md:px-12 py-24 border-t border-[#EEF1EF]">
        <div className="max-w-6xl mx-auto">
          <div data-tour-target="calendar" className="scroll-mt-24">
            <SectionHead
              eyebrow="Study planner"
              title="Stop wondering what to study next"
              text="Pick the days and times that work for you. Promptly schedules your next steps and tracks your daily streak. Add sessions to Google Calendar whenever you like."
            />
            <div className="mt-6 text-center">
              <Link to="/explore/calendar" className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241C18] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3A302A]">Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="mt-12">
            <CalendarDemo />
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { icon: CalendarDays, title: 'Your week at a glance', text: 'Sessions follow the five steps in order, so each one picks up where you left off.' },
              { icon: Flame, title: 'See your daily streak', text: 'See which days you studied alongside what you’ve scheduled next.' },
              { icon: CalendarPlus, title: 'Add sessions to Google Calendar', text: 'Save individual sessions or download the entire plan to import into your calendar.' },
            ].map(({ title, text }) => (
              <div key={title} className="border-t border-[#E3E8E4] pt-5">
                <h3 className="text-lg font-semibold text-[#241C18]">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#5B4F45]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Analytics and badges ──────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 md:px-12 py-24 border-t border-[#EEF1EF]">
        <div className="max-w-6xl mx-auto">
          <SectionHead
            eyebrow="Analytics"
            title="See your progress, not just your score"
            text="Every lesson, quiz and game feeds your analytics, so you can see what’s working and what to practice next."
          />
          <div className="mt-12">
            <LearningAnalytics events={example} example />
          </div>

          <div className="mt-16 rounded-[28px] bg-[#F6F7F6] p-3 sm:p-4">
            <div className="rounded-3xl bg-white px-4 py-6 sm:px-6">
              <BadgeShowcase />
            </div>
            <div className="px-3 pb-2 pt-5 sm:px-4">
              <h3 className="text-xl font-semibold text-[#241C18]">Earn real 3D badges</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5B4F45]">Master a module or hit a milestone to unlock its badge. Each one is its own 3D model, shown on your dashboard.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── For teachers ──────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 md:px-12 py-24 border-t border-[#EEF1EF]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div data-tour-target="teachers" className="scroll-mt-24">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#136E37]">For teachers</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#241C18] sm:text-4xl">Run the course with your class</h2>
            <p className="mt-4 text-base leading-relaxed text-[#5B4F45] sm:text-lg">See the course the way a teacher would, with a sample class of 25 learners: what’s assigned, who’s stuck, and what to teach next.</p>
            <ul className="mt-6 space-y-3">
              {[
                'A class overview, a roster heatmap and assignments with due dates',
                'Insights on common misconceptions, hard questions and where students stall',
                'Hands-on teaching labs: tokenizer, next-word predictor, and bias from data',
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 text-[15px] text-[#241C18]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-[#1FB85A]" aria-hidden="true" /> {point}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/teacher/preview" className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241C18] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3A302A]">
                Open the teacher preview <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/explore/teachers" className="inline-flex items-center gap-2 rounded-full border border-[#241814]/15 bg-white px-5 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#241814]/30">
                <GraduationCap className="h-4 w-4 text-[#136E37]" aria-hidden="true" /> Learn more
              </Link>
            </div>
          </div>
          <TeacherPreview />
        </div>
      </section>

      {/* ── Why it matters (sourced) ──────────────────────────────────────── */}
      <WhyItMattersScroll />

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 md:px-12 py-20 border-t border-[#EEF1EF]">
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
