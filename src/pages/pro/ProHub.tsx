import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, ArrowRight, FlaskConical } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress, PRO_PROGRESS_UPDATED_EVENT, type ProProgressMap } from '../../lib/proProgress';
import { useProOutlet } from './ProLayout';
import LetterGlitch from '../../components/LetterGlitch';
import PixelSnow from '../../components/PixelSnow';

// The professional landing: neuron's hero (glitching letters, blue pixel-snow; no brain) over a track overview, with the modules
// themselves on /pro/modules, and the lab call-to-action. Full-bleed:
// ProLayout drops the docs sidebars for this route.
export default function ProHub() {
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);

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
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative isolate min-h-[calc(100vh-69px)] overflow-hidden flex flex-col justify-center">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 opacity-[0.1]">
            <LetterGlitch glitchColors={['#0c1f3d', '#1e3a5f', '#38bdf8']} glitchSpeed={70} centerVignette outerVignette smooth />
          </div>
          <div className="absolute inset-0 opacity-60 pointer-events-none">
            <PixelSnow color="#7dd3fc" direction={110} />
          </div>
          {/* Fade to solid black before the hero's hard bottom edge. */}
          <div className="absolute inset-x-0 bottom-0 h-[55%] pointer-events-none bg-[linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.35)_35%,rgba(0,0,0,0.8)_70%,#000_95%)]" />
        </div>

        <div className="relative px-6 sm:px-8 md:px-12 pt-16 pb-24 pointer-events-none">
          <div className="max-w-7xl mx-auto w-full">
            <div className="pointer-events-auto max-w-2xl">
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
              </div>
            </div>
          </div>
        </div>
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
              radial-gradient(60% 90% at 100% 15%, rgba(125, 211, 252, 0.35), transparent 60%),
              radial-gradient(45% 65% at 92% 60%, rgba(56, 189, 248, 0.3), transparent 65%),
              radial-gradient(35% 45% at 78% 88%, rgba(59, 130, 246, 0.22), transparent 70%),
              linear-gradient(155deg, #04050c 0%, #060b1c 40%, #081230 70%, #0a1740 100%)
            `,
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-40" style={{ background: 'linear-gradient(to bottom, transparent, #060b1c)' }} />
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
