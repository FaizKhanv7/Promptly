import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { BookOpen, ArrowRight, FlaskConical, RotateCcw } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress, PRO_PROGRESS_UPDATED_EVENT, type ProProgressMap } from '../../lib/proProgress';
import { useProOutlet } from './ProLayout';
import LetterGlitch from '../../components/LetterGlitch';
import ParticleText from '../../components/ParticleText';

// three.js + postprocessing stay out of the initial bundle; the hero text and
// buttons render immediately and the pixel scene fades in once it has loaded.
const HeroDiveScene = lazy(() => import('../../components/pro/HeroDiveScene'));

// The first time someone lands on Pro in a session, the hero plays a short
// timed intro: the brain (with the particle "AI" in it), then a dive through
// it into a field of pixel neurons, settling on one in close-up under the
// headline. Later visits in the same session (and reduced-motion) skip
// straight to that settled frame; "Replay intro" plays it again on demand.
const INTRO_SEEN_KEY = 'neuron-pro-intro-seen-session-v1';
// long enough for the "AI" particles to gather inside the brain before the dive starts
const INTRO_HOLD_S = 2.6;
const INTRO_DIVE_S = 6.2;

function introAlreadySeen() {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Storage unavailable: the intro will just play again next visit.
  }
}

// The professional landing: the dive hero above, over a track overview, with
// the modules themselves on /pro/modules, and the lab call-to-action.
// Full-bleed: ProLayout drops the docs sidebars for this route.
export default function ProHub() {
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);

  const reduced = useReducedMotion() ?? false;
  // runId 0 = settled frame, no intro. Each increment (re)plays the intro.
  const [runId, setRunId] = useState(() => (!reduced && !introAlreadySeen() ? 1 : 0));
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
    markIntroSeen();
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
  const midOpacity = useTransform(dive, [0.16, 0.26, 0.42, 0.52], [0, 1, 1, 0]);
  const midShift = useTransform(dive, [0.16, 0.26, 0.42, 0.52], [28, 0, 0, -28]);
  const endOpacity = useTransform(dive, [0.54, 0.62, 0.76, 0.85], [0, 1, 1, 0]);
  const endShift = useTransform(dive, [0.54, 0.62, 0.76, 0.85], [28, 0, 0, -28]);
  // dark wash behind the canvas: hides the page backdrop once we're inside,
  // but leaves enough that the drifting code still reads faintly
  const washOpacity = useTransform(dive, [0.05, 0.25, 0.45], [0, 0.5, 0.85]);

  useEffect(() => {
    setBreadcrumbs([{ label: 'Professional Track' }]);
    setOutlineHeadings(
      PRO_TRACKS.map((t) => ({
        id: t.id,
        text: t.title,
      }))
    );
  }, [setBreadcrumbs, setOutlineHeadings]);

  useEffect(() => {
    const handleUpdate = () => setProProgress(loadProProgress());
    window.addEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const totalCompleted = PRO_TRACKS.reduce(
    (acc, t) => acc + t.lessons.filter((l) => proProgress[l.id]?.completed).length,
    0
  );

  // "Start learning" resumes at the first lesson that isn't done yet.
  const resumeTrack = PRO_TRACKS.find((t) => t.lessons.some((l) => !proProgress[l.id]?.completed)) ?? PRO_TRACKS[0];
  const resumeLesson = resumeTrack.lessons.find((l) => !proProgress[l.id]?.completed) ?? resumeTrack.lessons[0];

  return (
    <div>
      {/* ── Hero: brain -> through it -> neurons, played once ────────────── */}
      <section ref={heroRef} className="relative isolate min-h-[calc(100vh-69px)] overflow-hidden flex flex-col justify-center">
        <motion.div className="absolute inset-0 -z-10 bg-[#020d07]" style={{ opacity: washOpacity }} />
        <div
          className="absolute inset-0 -z-10 pointer-events-none"
          style={{ background: 'radial-gradient(60% 70% at 70% 50%, rgba(62, 234, 128, 0.14), transparent 70%)' }}
        />
        <div className="absolute inset-0 -z-10 opacity-[0.1] pointer-events-none">
          <LetterGlitch glitchColors={['#0a2a18', '#14532d', '#3EEA80']} glitchSpeed={70} centerVignette outerVignette smooth />
        </div>

        <div className="absolute inset-0 -z-10">
          <Suspense fallback={null}>
            <HeroDiveScene progress={diveProgress} still={reduced} paused={!heroVisible} />
          </Suspense>
        </div>

        {/* keeps the headline legible over the thick dendrites */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,rgba(2,13,7,0.7),transparent_55%)]" />

        {/* Fade to solid black before the hero's hard bottom edge. */}
        <div className="absolute inset-x-0 bottom-0 h-[30%] pointer-events-none bg-[linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.6)_60%,#000_100%)]" />

        {/* the headline: appears once the dive has settled (or at once when skipped) */}
        <motion.div
          className="relative px-6 sm:px-8 md:px-12 pt-16 pb-24"
          style={{ opacity: headlineOpacity, y: headlineShift, pointerEvents: headlineEvents }}
        >
          <div className="max-w-7xl mx-auto w-full">
            <div className="max-w-2xl">
              <p className="text-sky-400 text-xs tracking-widest uppercase mb-5">Professional track</p>
              <h1 className="text-white text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light leading-[1.1] tracking-tight">
                Understand LLMs.
                <br />
                Train them well.
                <br />
                Ship them wisely.
              </h1>
              <p className="text-white/60 text-sm mt-6 font-light max-w-md leading-relaxed">
                In-depth technical curricula for AI engineers, researchers, and systems architects: the mathematics of
                transformers, dataset engineering, evaluation pipelines, and rigorous deployment governance.
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-8">
                <Link
                  to={`/pro/track/${resumeTrack.id}/${resumeLesson.id}`}
                  className="inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-3 rounded-full hover:bg-white/90 transition-colors"
                >
                  {totalCompleted === 0 ? 'Start learning' : 'Continue learning'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/pro/experiment"
                  className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm px-4 py-3 transition-colors"
                >
                  <FlaskConical className="w-4 h-4" />
                  Open the lab
                </Link>
                {!reduced && (
                  <button
                    type="button"
                    onClick={() => setRunId((r) => r + 1)}
                    className="inline-flex items-center gap-2 text-white/40 hover:text-white text-sm px-2 py-3 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Replay intro
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {playIntro && (
          <>
            {/* "AI" assembled from particles inside the brain; the wrapper is shifted
                to sit over the brain, which the scene parks right of centre on wide screens */}
            {aiVisible && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center lg:pl-[40%]"
              style={{ opacity: aiOpacity, pointerEvents: playing ? 'auto' : 'none' }}
            >
              <ParticleText
                key={runId}
                text="AI"
                trigger="mount"
                color="#d9ffe8"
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
                <p className="text-sky-400 text-xs tracking-widest uppercase mb-4">Zooming in</p>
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
                className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/40 hover:text-white text-[11px] tracking-[0.25em] uppercase transition-colors"
              >
                Skip intro
              </button>
            )}
          </>
        )}
      </section>

      {/* ── Curriculum pointer: the modules themselves live on /pro/modules ── */}
      <motion.section
        className="px-6 sm:px-8 md:px-12 py-20"
        initial={{ opacity: 0, y: 80, scale: 0.97 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="max-w-5xl mx-auto">
          <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">Curriculum</p>
          <h2 className="text-white text-2xl sm:text-3xl font-light tracking-tight max-w-lg mb-10">
            Three tracks, from tokens to governance.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PRO_TRACKS.map((track, trackIdx) => {
              const trackCompleted = track.lessons.filter((l) => proProgress[l.id]?.completed).length;
              const percent = Math.round((trackCompleted / track.lessons.length) * 100);
              return (
                <Link
                  key={track.id}
                  to="/pro/modules"
                  className="group rounded-2xl liquid-glass p-6 transition-shadow hover:shadow-lg hover:shadow-sky-500/10"
                >
                  <span className="text-white/30 text-xs tracking-widest">TRACK 0{trackIdx + 1}</span>
                  <h3 className="text-white text-lg font-light tracking-tight mt-2 group-hover:text-sky-300 transition-colors">
                    {track.title}
                  </h3>
                  <p className="text-white/50 text-sm font-light mt-2 leading-relaxed line-clamp-3">{track.description}</p>
                  <div className="mt-5 flex items-center justify-between text-xs text-white/40">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      {track.lessons.length} lessons
                    </span>
                    <span>{percent}%</span>
                  </div>
                  <div className="mt-2 w-full h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-sky-400 transition-all duration-300" style={{ width: `${percent}%` }} />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-10">
            <Link
              to="/pro/modules"
              className="inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-3 rounded-full hover:bg-white/90 transition-colors"
            >
              View all modules
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </motion.section>

      {/* ── Lab CTA: neuron's hand-built navy/blue gradient ──────────────── */}
      <section className="relative px-6 sm:px-8 md:px-12 py-28 md:py-36 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(60% 90% at 100% 15%, rgba(132, 241, 174, 0.35), transparent 60%),
              radial-gradient(45% 65% at 92% 60%, rgba(62, 234, 128, 0.3), transparent 65%),
              radial-gradient(35% 45% at 78% 88%, rgba(62, 234, 128, 0.22), transparent 70%),
              linear-gradient(155deg, #020a05 0%, #04100a 40%, #06180d 70%, #0a2a17 100%)
            `,
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-40" style={{ background: 'linear-gradient(to bottom, transparent, #04100a)' }} />
        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="text-white text-3xl sm:text-4xl font-light tracking-tight">Train a model of your own</h2>
          <p className="text-white/60 text-sm font-light mt-4 max-w-md mx-auto">
            Label examples, watch the companion learn, and trace every saved example through the network.
          </p>
          <Link
            to="/pro/experiment"
            className="inline-flex items-center gap-2 bg-white text-black text-sm font-medium px-6 py-3 rounded-full hover:bg-white/90 transition-colors mt-8"
          >
            Open the lab
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
