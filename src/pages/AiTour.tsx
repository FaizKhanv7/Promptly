import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import TourBackdrop from '../components/tour/TourBackdrop';
import GuideOrb from '../components/tour/GuideOrb';
import useTypewriter from '../components/tour/useTypewriter';
import { CHAPTERS } from '../components/tour/chapters';
import { buildTourData, DEFAULT_PROMPT } from '../components/tour/tourModel';
import '../components/tour/tour.css';

type Position = { chapter: number; beat: number };

const FLY = [0.16, 1, 0.3, 1] as const;

export default function AiTour() {
  const navigate = useNavigate();
  const reduced = Boolean(useReducedMotion());
  const [pos, setPos] = useState<Position>({ chapter: 0, beat: 0 });
  const [direction, setDirection] = useState(1);
  const [warp, setWarp] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_PROMPT);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const data = useMemo(() => buildTourData(prompt), [prompt]);
  const chapter = CHAPTERS[pos.chapter];
  const beats = useMemo(() => chapter.beats(data), [chapter, data]);
  const caption = beats[Math.min(pos.beat, beats.length - 1)];
  const { visible, done } = useTypewriter(caption, reduced);
  const isLast = pos.chapter === CHAPTERS.length - 1 && pos.beat === beats.length - 1;

  const warpTimer = useRef<number>(0);
  const posRef = useRef(pos);
  posRef.current = pos;
  const goTo = useCallback((chapterIndex: number, beat = 0) => {
    const current = posRef.current;
    if (current.chapter !== chapterIndex) {
      // Leaving the prompt chapter commits whatever the learner typed.
      if (current.chapter === 0) setPrompt(draftRef.current.trim() || DEFAULT_PROMPT);
      setDirection(chapterIndex > current.chapter ? 1 : -1);
      setWarp(true);
      window.clearTimeout(warpTimer.current);
      warpTimer.current = window.setTimeout(() => setWarp(false), 900);
    }
    setPos({ chapter: chapterIndex, beat });
  }, []);

  const next = useCallback(() => {
    const count = CHAPTERS[pos.chapter].beats(data).length;
    if (pos.beat < count - 1) setPos({ chapter: pos.chapter, beat: pos.beat + 1 });
    else if (pos.chapter < CHAPTERS.length - 1) goTo(pos.chapter + 1, 0);
    else setAutoplay(false);
  }, [pos, data, goTo]);

  const back = useCallback(() => {
    if (pos.beat > 0) setPos({ chapter: pos.chapter, beat: pos.beat - 1 });
    else if (pos.chapter > 0) goTo(pos.chapter - 1, CHAPTERS[pos.chapter - 1].beats(data).length - 1);
  }, [pos, data, goTo]);

  const restart = useCallback(() => {
    setAutoplay(false);
    goTo(0, 1);
  }, [goTo]);

  // Keyboard: ← → to move, Esc to leave. Ignore keys meant for form fields.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (e.key === 'Escape') navigate('/');
      if (typing) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && el === document.body)) {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back, navigate]);

  // Autoplay waits for the caption to finish, then gives time to look.
  const holdMs = Math.min(9000, Math.max(3500, caption.length * 28));
  const waitingForPrompt = pos.chapter === 0 && pos.beat === 1;
  useEffect(() => {
    if (!autoplay || !done || waitingForPrompt || isLast) return;
    const t = window.setTimeout(next, holdMs);
    return () => window.clearTimeout(t);
  }, [autoplay, done, waitingForPrompt, isLast, next, holdMs, pos]);

  // The tour owns the whole viewport; stop the page behind it scrolling.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const Stage = chapter.Component;
  const progress = (pos.chapter + (pos.beat + 1) / beats.length) / CHAPTERS.length;

  const variants = reduced
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1, transition: { duration: 0.4 } },
        exit: { opacity: 0, transition: { duration: 0.3 } },
      }
    : {
        enter: (dir: number) => ({ opacity: 0, scale: dir > 0 ? 0.6 : 1.5, filter: 'blur(16px)' }),
        center: { opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 1, ease: FLY, delay: 0.15 } },
        exit: (dir: number) => ({
          opacity: 0,
          scale: dir > 0 ? 1.8 : 0.55,
          filter: 'blur(18px)',
          transition: { duration: 0.6, ease: [0.7, 0, 0.84, 0] as const },
        }),
      };

  return (
    <div className="keep-white fixed inset-0 z-[60] overflow-hidden bg-[#02060A] font-sans text-white" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <TourBackdrop warp={warp} accent={chapter.accent} reduced={reduced} />

      {/* Header */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2" aria-label="Promptly home">
          <img src="/edupip.png" alt="" className="h-8 w-8 rounded-lg object-contain" />
          <span className="hidden text-sm font-semibold tracking-[0.2em] text-white/90 sm:inline">PROMPTLY</span>
          <span className="rounded-full border border-[#3EEA80]/40 bg-[#3EEA80]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#3EEA80]">AI Tour</span>
        </Link>
        <AnimatePresence mode="wait">
          <motion.div
            key={chapter.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="hidden items-center gap-3 md:flex"
          >
            <span className="font-mono text-xs text-white/40">
              {String(pos.chapter + 1).padStart(2, '0')} / {String(CHAPTERS.length).padStart(2, '0')}
            </span>
            <span className="text-sm font-medium" style={{ color: chapter.accent }}>
              {chapter.title}
            </span>
          </motion.div>
        </AnimatePresence>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoplay((a) => !a)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs text-white/80 transition-colors hover:bg-white/10"
            aria-pressed={autoplay}
          >
            {autoplay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{autoplay ? 'Pause' : 'Autoplay'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Exit tour"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-colors hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>
      {/* Overall progress hairline */}
      <div className="absolute inset-x-0 top-0 z-30 h-0.5 bg-white/5">
        <motion.div className="h-full" style={{ backgroundColor: chapter.accent, boxShadow: `0 0 12px ${chapter.accent}` }} animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.6 }} />
      </div>

      {/* Chapter rail (desktop) */}
      <nav aria-label="Tour chapters" className="absolute left-5 top-1/2 z-30 hidden -translate-y-1/2 lg:block">
        <div className="absolute bottom-4 left-[15px] top-4 w-px bg-white/10" />
        <motion.div
          className="absolute left-[15px] top-4 w-px"
          style={{ backgroundColor: chapter.accent }}
          animate={{ height: `calc(${(pos.chapter / (CHAPTERS.length - 1)) * 100}% - ${(pos.chapter / (CHAPTERS.length - 1)) * 32}px)` }}
          transition={{ duration: 0.8, ease: FLY }}
        />
        <ol className="relative space-y-3">
          {CHAPTERS.map((c, i) => {
            const Icon = c.icon;
            const active = i === pos.chapter;
            const visited = i < pos.chapter;
            return (
              <li key={c.id}>
                <button type="button" onClick={() => goTo(i)} className="group flex items-center gap-3" aria-current={active ? 'step' : undefined}>
                  <motion.span
                    animate={{ scale: active ? 1.15 : 1 }}
                    className="relative flex h-8 w-8 items-center justify-center rounded-full border transition-colors"
                    style={{
                      borderColor: active || visited ? c.accent : 'rgba(255,255,255,0.15)',
                      backgroundColor: active ? c.accent : visited ? `${c.accent}22` : '#02060A',
                      boxShadow: active ? `0 0 22px ${c.accent}` : 'none',
                      color: active ? '#02130A' : visited ? c.accent : 'rgba(255,255,255,0.45)',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </motion.span>
                  <span
                    className={`text-xs font-medium transition-all ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'}`}
                    style={{ color: active ? c.accent : '#fff' }}
                  >
                    {c.short}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Stage */}
      <main className="absolute inset-x-0 bottom-[178px] top-14 z-10 sm:bottom-[164px] lg:left-28 lg:right-6">
        <AnimatePresence custom={direction} initial={false}>
          <motion.section
            key={chapter.id}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 overflow-y-auto overflow-x-hidden"
            aria-label={chapter.title}
          >
            <Stage data={data} beat={pos.beat} reduced={reduced} draft={draft} setDraft={setDraft} next={next} restart={restart} />
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Light streak on chapter change */}
      <AnimatePresence>
        {warp && !reduced && (
          <motion.div
            key={`streak-${pos.chapter}`}
            className="pointer-events-none absolute inset-y-0 z-20 w-[40vw] -skew-x-12"
            style={{ background: `linear-gradient(90deg, transparent, ${chapter.accent}33, transparent)` }}
            initial={{ left: direction > 0 ? '-40vw' : '100vw' }}
            animate={{ left: direction > 0 ? '100vw' : '-40vw' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          />
        )}
      </AnimatePresence>

      {/* Narrator + controls */}
      <footer className="absolute inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-6 sm:pb-5">
        <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-[#030B07]/75 p-3 shadow-[0_-10px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:p-4">
          <div className="flex items-start gap-3 sm:gap-4">
            <GuideOrb speaking={!done} accent={chapter.accent} size={48} />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: chapter.accent }}>
                Pip · {chapter.short}
              </div>
              <p className="relative mt-1 min-h-[3.75rem] text-sm leading-relaxed text-white/90 sm:min-h-[3rem] sm:text-[15px]" aria-live="polite">
                <span className="invisible" aria-hidden="true">{caption}</span>
                <span className="absolute inset-0">
                  {visible}
                  {!done && <span className="tour-caret ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5" style={{ backgroundColor: chapter.accent }} />}
                </span>
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={back}
              disabled={pos.chapter === 0 && pos.beat === 0}
              className="inline-flex h-10 items-center gap-1 rounded-full border border-white/15 px-4 text-sm text-white/80 transition-colors hover:bg-white/10 disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            {/* Beat dots for this chapter, chapter dots on mobile */}
            <div className="flex items-center gap-1.5">
              <div className="hidden items-center gap-1.5 sm:flex">
                {beats.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Step ${i + 1}`}
                    onClick={() => setPos({ chapter: pos.chapter, beat: i })}
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{ width: i === pos.beat ? 26 : 8, backgroundColor: i <= pos.beat ? chapter.accent : 'rgba(255,255,255,0.2)' }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1 sm:hidden">
                {CHAPTERS.map((c, i) => (
                  <span
                    key={c.id}
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{ width: i === pos.chapter ? 18 : 6, backgroundColor: i <= pos.chapter ? chapter.accent : 'rgba(255,255,255,0.2)' }}
                  />
                ))}
              </div>
            </div>
            {isLast ? (
              <Link to="/modules" className="inline-flex h-10 items-center gap-1 rounded-full px-5 text-sm font-semibold text-[#02130A]" style={{ backgroundColor: chapter.accent }}>
                Finish <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <motion.button
                type="button"
                onClick={next}
                whileTap={{ scale: 0.95 }}
                className="relative inline-flex h-10 items-center gap-1 overflow-hidden rounded-full px-5 text-sm font-semibold text-[#02130A]"
                style={{ backgroundColor: chapter.accent, boxShadow: `0 0 24px ${chapter.accent}66` }}
              >
                {/* Autoplay countdown fill */}
                {autoplay && done && !waitingForPrompt && (
                  <motion.span
                    key={`${pos.chapter}-${pos.beat}`}
                    className="absolute inset-y-0 left-0 bg-white/35"
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: holdMs / 1000, ease: 'linear' }}
                  />
                )}
                <span className="relative inline-flex items-center gap-1">
                  {pos.chapter === 0 && pos.beat === 1 ? 'Launch' : 'Next'} <ChevronRight className="h-4 w-4" />
                </span>
              </motion.button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
