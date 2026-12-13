import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { BookOpen, ArrowRight, FlaskConical, RotateCcw } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { useAccessibility } from '../../context/AccessibilityContext';
import LetterGlitch from '../../components/LetterGlitch';
import ParticleText from '../../components/ParticleText';
import QuestionDemo from '../../components/QuestionDemo';
import ProLabDemo from '../../components/explore/ProLabDemo';
import { PRO_DEMO_QUESTIONS } from '../../data/proDemoQuestions';

// three.js + postprocessing stay out of the initial bundle; the hero text and
// buttons render immediately and the pixel scene fades in once it has loaded.
const HeroDiveScene = lazy(() => import('../../components/pro/HeroDiveScene'));

// long enough for the "AI" particles to gather inside the brain before the dive starts
const INTRO_HOLD_S = 2.6;
// into the brain, down a winding nerve, then out among the neurons
const INTRO_DIVE_S = 9;

const TRACK_TABS: Record<string, string> = {
  'how-llms-work': 'How LLMs Work',
  'training-and-data': 'Training & Data',
  'using-ai-responsibly': 'Responsible AI',
  'building-with-ai': 'Building with AI',
};

/** Like the Standard landing's module tabs: what each track covers, next to a watch-only practice question. */
function TrackTabs() {
  const [active, setActive] = useState(0);
  const track = PRO_TRACKS[active];
  const minutes = track.lessons.reduce((sum, l) => sum + l.estimatedMinutes, 0);
  const xp = track.lessons.reduce((sum, l) => sum + l.xpReward, 0);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (active + (e.key === 'ArrowRight' ? 1 : PRO_TRACKS.length - 1)) % PRO_TRACKS.length;
    setActive(next);
    document.getElementById(`pro-track-tab-${next}`)?.focus();
  };

  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Tracks" className="flex flex-wrap gap-2">
        {PRO_TRACKS.map((t, i) => (
          <button
            key={t.id}
            id={`pro-track-tab-${i}`}
            role="tab"
            type="button"
            aria-selected={i === active}
            aria-controls="pro-track-panel"
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              i === active ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] ring-1 ring-[var(--pro-border)]' : 'text-white/50 hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {TRACK_TABS[t.id] ?? t.title}
          </button>
        ))}
      </div>

      <div id="pro-track-panel" role="tabpanel" aria-labelledby={`pro-track-tab-${active}`} className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.6fr)] lg:gap-10">
        <div className="lg:pt-4">
          <p className="text-xs uppercase tracking-widest text-white/60">Track {active + 1} of {PRO_TRACKS.length}</p>
          <h3 className="mt-2 text-2xl font-light tracking-tight text-white">{track.title}</h3>
          <p className="mt-3 text-sm font-light leading-relaxed text-white/60">{track.description}</p>
          <ul className="mt-5 space-y-2.5">
            {track.lessons.slice(0, 5).map((lesson, i) => (
              <li key={lesson.id} className="flex items-start gap-2.5 text-sm text-white/80">
                <span className="mt-px w-4 flex-none text-right tabular-nums text-[var(--pro-accent)]" aria-hidden="true">{i + 1}</span>
                {lesson.title}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-white/60">{track.lessons.length} lessons · about {minutes} min · +{xp} XP</p>
        </div>
        <div>
          <p className="sr-only">An animated example of a {track.title} practice question: a learner picks a wrong answer, asks Pip for a hint, then chooses the right answer and reads the explanation.</p>
          <QuestionDemo tone="pro" questions={PRO_DEMO_QUESTIONS[track.id] ?? []} label={TRACK_TABS[track.id] ?? track.title} />
        </div>
      </div>
    </div>
  );
}

// The professional landing: the dive hero above, over a track overview, with
// the modules themselves on /pro/modules, and the lab call-to-action.
// Full-bleed: ProLayout drops the docs sidebars for this route.
export default function ProHub() {
  const { t: tr, proLightMode, reduceMotion } = useAccessibility();

  const deviceReducedMotion = useReducedMotion();
  const reduced = reduceMotion || deviceReducedMotion;
  // runId 0 = settled frame, no intro. Each increment (re)plays the intro.
  // Arriving from the Standard dashboard's "Open Expert mode" plays it at once.
  const location = useLocation();
  const navigate = useNavigate();
  const [runId, setRunId] = useState(() =>
    !reduced && (location.state as { playIntro?: boolean } | null)?.playIntro ? 1 : 0,
  );
  // Drop the flag so a reload or Back doesn't replay it.
  useEffect(() => {
    if ((location.state as { playIntro?: boolean } | null)?.playIntro) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);
  const playIntro = runId > 0;
  const [playing, setPlaying] = useState(playIntro);

  // Dive progress (0 = brain, 1 = settled on a neuron). The scene reads the
  // refs; the text layers read the motion value, so neither re-renders React.
  const diveProgress = useRef(playIntro ? 0 : 1);
  const dive = useMotionValue(playIntro ? 0 : 1);
  const rafRef = useRef(0);
  const [aiVisible, setAiVisible] = useState(playIntro);

  // Don't render the hero while it's scrolled out of view.
  const heroRef = useRef<HTMLElement>(null);
  const [heroVisible, setHeroVisible] = useState(true);
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const setDive = (p: number) => {
    diveProgress.current = p;
    // the particle "AI" is only needed while the brain is still on screen
    if (p > 0.14) setAiVisible(false);
    dive.set(p);
  };

  const finishIntro = () => {
    cancelAnimationFrame(rafRef.current);
    setDive(1);
    setPlaying(false);
  };

  useEffect(() => {
    if (runId === 0) return;
    setAiVisible(true);
    setDive(0);
    setPlaying(true);
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000 - INTRO_HOLD_S;
      const q = Math.min(1, Math.max(0, t / INTRO_DIVE_S));
      // ease in and out so the dive picks up speed, then settles onto the cell
      const p = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      setDive(p);
      if (q < 1) rafRef.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // setDive only touches refs and a motion value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  // the particle "AI" sits in the brain, then scatters as the dive begins
  const aiOpacity = useTransform(dive, [0.02, 0.12], [1, 0]);
  const headlineOpacity = useTransform(dive, [0.88, 1], [0, 1]);
  const headlineShift = useTransform(dive, [0.88, 1], [28, 0]);
  const headlineEvents = useTransform(headlineOpacity, (v) => (v > 0.5 ? 'auto' : 'none'));
  // the beats follow HeroDiveScene's timeline: inside the nerve, then among the neurons
  const midOpacity = useTransform(dive, [0.26, 0.34, 0.5, 0.58], [0, 1, 1, 0]);
  const midShift = useTransform(dive, [0.26, 0.34, 0.5, 0.58], [28, 0, 0, -28]);
  const endOpacity = useTransform(dive, [0.64, 0.7, 0.8, 0.87], [0, 1, 1, 0]);
  const endShift = useTransform(dive, [0.64, 0.7, 0.8, 0.87], [28, 0, 0, -28]);
  // dark wash behind the canvas: hides the page backdrop once we're inside,
  // but leaves enough that the drifting code still reads faintly
  const washOpacity = useTransform(dive, [0.05, 0.25, 0.45], [0, 0.5, 0.85]);

  return (
    <div>
      {/* ── Hero: brain -> through it -> neurons, played once ────────────── */}
      <section ref={heroRef} className="relative isolate flex min-h-[calc(100dvh-var(--pro-nav-height))] flex-col justify-center overflow-hidden">
        <motion.div className="pro-hero-wash absolute inset-0 -z-10" style={{ opacity: washOpacity }} />
        <div
          className="absolute inset-0 -z-10 pointer-events-none"
          style={{ background: 'radial-gradient(60% 70% at 70% 50%, rgba(62, 234, 128, 0.14), transparent 70%)' }}
        />
        <div className="absolute inset-0 -z-10 opacity-[0.1] pointer-events-none">
          <LetterGlitch glitchColors={['#062c18', '#0f5230', '#3EEA80']} glitchSpeed={70} centerVignette outerVignette smooth />
        </div>

        {/* Dimmed so the pixel neurons sit behind the headline instead of competing with it. */}
        <div className="absolute inset-0 -z-10 opacity-[0.45]">
          <Suspense fallback={null}>
            <HeroDiveScene progress={diveProgress} still={Boolean(reduced)} paused={!heroVisible} />
          </Suspense>
        </div>

        {/* keeps the headline legible over the thick dendrites */}
        <div className="pro-hero-legibility absolute inset-0 pointer-events-none" />

        {/* Fade to solid black before the hero's hard bottom edge. */}
        <div className="pro-hero-fade absolute inset-x-0 bottom-0 h-[30%] pointer-events-none" />

        {/* the headline: appears once the dive has settled (or at once when skipped) */}
        <motion.div
          className="relative px-6 sm:px-8 md:px-12 pt-16 pb-24"
          style={{ opacity: headlineOpacity, y: headlineShift, pointerEvents: headlineEvents }}
        >
          <div className="max-w-7xl mx-auto w-full">
            <div className="max-w-2xl">
              <p className="text-sky-400 text-xs tracking-widest uppercase mb-5">{tr('pro.eyebrow')}</p>
              <h1 className="text-white text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light leading-[1.1] tracking-tight">
                {tr('pro.line1')}
                <br />
                {tr('pro.line2')}
                <br />
                {tr('pro.line3')}
              </h1>
              <p className="text-white/60 text-sm mt-6 font-light max-w-md leading-relaxed">
                {tr('pro.subtitle')}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-8">
                <Link
                  to="/pro/explore/modules"
                  className="inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-3 rounded-full hover:bg-white/90 transition-colors"
                >
                  Browse the modules
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/pro/explore/lab"
                  className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm px-4 py-3 transition-colors"
                >
                  <FlaskConical className="w-4 h-4" />
                  Tour the Lab
                </Link>
                {!reduced && (
                  <button
                    type="button"
                    onClick={() => setRunId((r) => r + 1)}
                    className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm px-2 py-3 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {playing ? tr('pro.replayIntro') : 'Play intro'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {playIntro && (
          <>
            {/* "AI" assembled from particles inside the brain; the wrapper is shifted
                to sit over the brain, which the scene parks right of center on wide screens */}
            {aiVisible && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center lg:pl-[40%]"
              style={{ opacity: aiOpacity, pointerEvents: playing ? 'auto' : 'none' }}
            >
              <ParticleText
                key={runId}
                text="AI"
                trigger="mount"
                color={proLightMode ? '#1FB85A' : '#f0fdf5'}
                highlightColor="#3EEA80"
                fontSize="clamp(4rem, 16vw, 11rem)"
                fontWeight={700}
                particleSize={2.5}
                density={3}
                scatter={140}
                gatherDuration={1500}
                stagger={420}
                pointerRepel={36}
                repelRadius={110}
                idleDrift={0.5}
                glow
                className="w-full h-full max-w-xl max-h-64"
              />
            </motion.div>
            )}

            {/* intro beats, shown while the camera is inside the brain and then among the neurons */}
            <motion.div
              className="absolute inset-0 flex flex-col justify-center px-6 sm:px-8 md:px-12 pointer-events-none"
              style={{ opacity: midOpacity, y: midShift }}
            >
              <div className="max-w-7xl mx-auto w-full">
                <p className="text-sky-400 text-xs tracking-widest uppercase mb-4">Following the signal</p>
                <h2 className="text-white text-3xl sm:text-4xl md:text-5xl font-light tracking-tight max-w-md leading-[1.15]">
                  Every model is a network.
                </h2>
              </div>
            </motion.div>

            <motion.div
              className="absolute inset-0 flex flex-col justify-center px-6 sm:px-8 md:px-12 pointer-events-none"
              style={{ opacity: endOpacity, y: endShift }}
            >
              <div className="max-w-7xl mx-auto w-full">
                <p className="text-sky-400 text-xs tracking-widest uppercase mb-4">Down to the neuron</p>
                <h2 className="text-white text-3xl sm:text-4xl md:text-5xl font-light tracking-tight max-w-md leading-[1.15]">
                  Billions of tiny decisions, learned from data.
                </h2>
              </div>
            </motion.div>

            {playing && (
              <button
                type="button"
                onClick={finishIntro}
                className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/60 hover:text-white text-xs tracking-[0.25em] uppercase transition-colors"
              >
                Skip intro
              </button>
            )}
          </>
        )}
      </section>

      {/* ── Modules: one tab per track, each with a watch-only practice question ── */}
      <section className="px-6 sm:px-8 md:px-12 py-20" id="pro-modules">
        <div className="max-w-6xl mx-auto">
          <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">Curriculum</p>
          <h2 className="text-white text-2xl sm:text-3xl font-light tracking-tight max-w-lg">
            Four tracks, from tokens to shipping real AI features.
          </h2>
          <TrackTabs />
          <div className="mt-10">
            <Link
              to="/pro/explore/modules"
              className="inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-3 rounded-full hover:bg-white/90 transition-colors"
            >
              See every lesson in each track
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Lab CTA: neuron's hand-built navy/blue gradient ──────────────── */}
      <section className="relative px-6 sm:px-8 md:px-12 py-28 md:py-36 overflow-hidden">
        <div
          className="pro-cta-bg absolute inset-0"
          style={{
            background: `
              radial-gradient(60% 90% at 100% 15%, rgba(132, 241, 174, 0.35), transparent 60%),
              radial-gradient(45% 65% at 92% 60%, rgba(62, 234, 128, 0.3), transparent 65%),
              radial-gradient(35% 45% at 78% 88%, rgba(62, 234, 128, 0.22), transparent 70%),
              linear-gradient(155deg, #020a05 0%, #04100a 40%, #06180d 70%, #062c18 100%)
            `,
          }}
        />
        <div className="pro-cta-fade absolute inset-x-0 bottom-0 h-40" />
        <div className="relative max-w-6xl mx-auto">
          <div className="max-w-2xl">
            <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">The Lab</p>
            <h2 className="text-white text-3xl sm:text-4xl font-light tracking-tight">Train a model of your own</h2>
            <p className="text-white/60 text-sm font-light mt-4 max-w-md">
              Label examples, watch the model learn, and see which words drive its predictions.
            </p>
          </div>
          <p className="sr-only">An animated sample run of the Lab: three prompts are labeled, the classifier's accuracy rises with each, then it predicts a new prompt.</p>
          <div className="mt-10">
            <ProLabDemo />
          </div>
          <Link
            to="/pro/explore/lab"
            className="inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-3 rounded-full hover:bg-white/90 transition-colors mt-10"
          >
            See how the Lab works
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
