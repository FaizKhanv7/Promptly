import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, CheckCircle2, Rocket } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import FAQ, { type FAQItem } from './FAQ';
import HowItWorksShowcase from './HowItWorksShowcase';
import CurriculumAccordion from './CurriculumAccordion';
import WhyItMattersScroll from './WhyItMattersScroll';
import NewsFeedStrip from './NewsFeedStrip';
import TechText from './TechText';
import FolderFloat from './FolderFloat';
import Button3D from './Button3D';

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'Is this course actually free?',
    answer:
      'Yes. Every module, article, flashcard deck, mini-game, and quiz is free to use. Explore lessons without an account. Sign in to sync your progress across devices.',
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
      'Guest progress stays on this device. Sign in with your email and password to keep account progress across devices.',
  },
  {
    question: 'Is the leaderboard public? Does it show my real name or email?',
    answer:
      'The leaderboard only shows the display name and avatar color you choose, never your email.',
  },
];

export default function HeroContent() {
  const { t } = useAccessibility();
  const [isHeadHovered, setIsHeadHovered] = useState(false);

  return (
    <div>
      {/* ── Top: headline + simplified overview ─────────────────────────────── */}
      <section data-tour-id="hero" className="relative min-h-screen flex flex-col justify-center px-6 sm:px-8 md:px-12 pt-28 pb-20 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center w-full">
          <div className="relative lg:col-span-7">
            {/* Colour anchors: a saturated emerald and a warm ember glow keep
                the headline column from reading as flat off-white. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-24 h-80 w-80 -z-10 rounded-full bg-[radial-gradient(circle,rgba(34,160,100,0.22),transparent_65%)] blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-36 top-6 h-72 w-72 -z-10 rounded-full bg-[radial-gradient(circle,rgba(226,132,48,0.18),transparent_65%)] blur-2xl"
            />

            <h1 className="text-[#191410] text-4xl sm:text-5xl md:text-6xl font-light leading-[1.12] tracking-tight">
              {t('hero.line1')}
              <br />
              {t('hero.line2')}
              <br />
              <span className="font-semibold bg-[linear-gradient(100deg,#0B6B43_0%,#2E9463_45%,#C2552C_100%)] bg-clip-text text-transparent">
                {t('hero.line3')}
              </span>
            </h1>

            <p className="text-[#4E4338] text-base sm:text-lg mt-6 font-light max-w-lg leading-relaxed">
              {t('hero.subtitle')}
            </p>

            <div data-tour-target="hero-cta" className="flex flex-wrap items-center gap-3 mt-8">
              <Link
                to="/modules"
                className="group inline-flex items-center gap-2 bg-[#241814] text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-[#3D2C24] transition-all shadow-sm hover:shadow-md"
              >
                {t('hero.startLearning')}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/tour"
                className="inline-flex items-center gap-2 bg-white/70 text-[#241C18] text-sm font-medium px-5 py-2.5 rounded-full border border-[#241814]/15 hover:bg-white hover:border-[#241814]/30 backdrop-blur-sm transition-all"
              >
                <Rocket className="w-4 h-4 text-[#C2552C]" />
                {t('hero.takeTour')}
              </Link>
            </div>

            <div className="mt-10 pt-6">
              <div
                aria-hidden="true"
                className="h-px w-full bg-[linear-gradient(to_right,rgba(11,107,67,0.4),rgba(194,85,44,0.35),rgba(229,231,235,0))]"
              />
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#4E4338]">
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCF3E4] text-[#0B6B43]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-medium text-[#0B6B43]">{t('hero.free')}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FBEEDA] text-[#B4731B]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                  {t('hero.noAccount')}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FBE4DA] text-[#C2552C]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                  {t('hero.sourced')}
                </span>
              </div>
            </div>
          </div>


        </div>

        <div className="max-w-7xl mx-auto w-full mt-14">
          <NewsFeedStrip />
        </div>
      </section>

      {/* ── The Future is Here Section ────────────────────────────────────── */}
      <section className="relative px-6 sm:px-8 md:px-12 py-24 overflow-visible">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
          {/* Centered Animated Text */}
          <div className="w-full h-28 sm:h-36 md:h-44 relative flex items-center justify-center">
            <TechText
              text="The future is here"
              fontWeight={600}
              fontSize={86}
              reveal="letter"
              dashLength={4}
              dashGap={2}
              specks={15}
              fontFamily=""
              color="#241C18"
              accentColor="#317F4F"
              letterSpacing={-0.02}
              reach={200}
              softness={0.7}
              strokeWidth={1.5}
              speed={1}
              lineStyle="dashed"
              selection
              labels
              draggable
              sweep
            />
          </div>

          {/* Interactive Head Image with hover pills */}
          <div className="mt-8 sm:mt-12 relative flex flex-col items-center">
            <div
              className="relative cursor-pointer group"
              onMouseEnter={() => setIsHeadHovered(true)}
              onMouseLeave={() => setIsHeadHovered(false)}
            >
              {/* Image with slight tilt and rounded corners */}
              <div className="relative transform rotate-[-2.5deg] hover:rotate-0 hover:scale-[1.02] transition-all duration-500 ease-out">
                <img
                  src="/head.png"
                  alt="AI Learning"
                  className="w-72 h-72 sm:w-80 sm:h-80 md:w-96 md:h-96 object-cover rounded-3xl shadow-xl border border-[#E5E7EB]/60"
                />
              </div>

              {/* Floating Pills that scatter around the image on hover (above, sides, below) */}
              <FolderFloat
                isHovered={isHeadHovered}
                items={[
                  'AI is transforming every industry',
                  'Critical thinking in the digital age',
                  'Ethical AI use matters',
                  'Future career opportunities',
                  'Understanding how AI works',
                ]}
              />
            </div>

            {/* Subtle text below image */}
            <p className="mt-6 text-xs sm:text-sm font-medium tracking-widest uppercase text-[#8C7A64]">
              Why Learn AI?
            </p>
          </div>
        </div>
      </section>

      {/* ── How a unit works ──────────────────────────────────────────── */}
      <section data-tour-id="how-it-works" className="px-4 sm:px-6 md:px-8 py-16 bg-[#FFFFFF]">
        <div className="max-w-5xl mx-auto">
          <p className="text-[#317F4F] text-xs tracking-widest uppercase mb-3 font-semibold">How it works</p>
          <h2 className="text-[#241C18] text-2xl sm:text-3xl font-light tracking-tight max-w-lg mb-6">
            Every module is one unit: five steps, in order.
          </h2>

          <div data-tour-target="how-it-works-orbit">
            <HowItWorksShowcase />
          </div>
        </div>
      </section>

      {/* ── Module preview ────────────────────────────────────────────── */}
      <div data-tour-id="curriculum" data-tour-target="curriculum-accordion">
        <CurriculumAccordion />
      </div>

      {/* ── Why it matters (sourced) ──────────────────────────────────── */}
      <div data-tour-id="why-matters" data-tour-target="why-matters-scroll">
        <WhyItMattersScroll />
      </div>

      {/* ── FAQ ────────────────────────────────────────────────────────── */}
      <section data-tour-id="faq" className="px-6 sm:px-8 md:px-12 py-20 border-t border-[#E5E7EB]">
        <div className="max-w-3xl mx-auto">
          <p className="text-[#317F4F] text-xs tracking-widest uppercase mb-3 font-semibold">FAQ</p>
          <h2 className="text-[#241C18] text-2xl sm:text-3xl font-light tracking-tight mb-10">Common questions</h2>
          <div data-tour-target="faq-list">
            <FAQ items={FAQ_ITEMS} />
          </div>
        </div>
      </section>

      {/* ── Final CTA transitioning into footer ───────────────────────── */}
      <section className="relative px-6 sm:px-8 md:px-12 py-28 md:py-36 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(60% 90% at 100% 15%, rgba(103, 185, 134, 0.2), transparent 60%),
              radial-gradient(45% 65% at 10% 60%, rgba(206, 187, 166, 0.3), transparent 65%),
              linear-gradient(to bottom, #FFFFFF 0%, #E5E7EB 40%, #38231C 85%, #261611 100%)
            `,
          }}
        />

        <div className="relative max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-[#E5E7EB] text-[#23693E] text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Explore AI with curiosity and evidence</span>
          </div>
          <h2 className="text-[#241C18] text-3xl sm:text-4xl font-light tracking-tight">Start learning the skills shaping tomorrow</h2>
          <p className="text-[#63564A] text-base mt-4 max-w-lg mx-auto font-light">
            Interactive, sourced, and free to use. Create an account to begin.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
            <Button3D to="/modules" variant="dark">
              {t('hero.startLearning')}
              <ArrowRight className="w-4 h-4" />
            </Button3D>
          </div>
        </div>
      </section>
    </div>
  );
}
