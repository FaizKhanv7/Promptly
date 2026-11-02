import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Dices, Pause, Play, RotateCcw, Thermometer, User } from 'lucide-react';
import ChapterPath from '../components/tour/ChapterPath';
import PromptTray from '../components/tour/PromptTray';
import useTypewriter from '../components/tour/useTypewriter';
import TourWorld from '../components/tour/world/TourWorld';
import { restPose } from '../components/tour/world/path';
import { CHAPTERS } from '../components/tour/chapters';
import { buildTourData, DEFAULT_PROMPT } from '../components/tour/tourModel';
import { useProgress } from '../context/ProgressContext';
import '../components/tour/tour.css';

type Position = { chapter: number; beat: number };

const EASE = [0.16, 1, 0.3, 1] as const;
const FINALE = CHAPTERS.length - 1;
export const TOUR_XP_AWARD_ID = 'ai-tour-complete';

function Headline({ lead, bold, reduced, big }: { lead: string; bold: string; reduced: boolean; big: boolean }) {
  const words = [...lead.split(' ').map((w) => ({ w, b: false })), ...bold.split(' ').map((w) => ({ w, b: true }))];
  return (
    <h1 className={`font-light leading-[1.1] tracking-tight text-[#241C18] ${big ? 'text-4xl sm:text-5xl md:text-6xl' : 'text-2xl sm:text-3xl lg:text-4xl'}`}>
      {words.map(({ w, b }, i) => (
        <motion.span
          key={`${w}-${i}`}
          className={`inline-block ${b ? 'font-semibold' : ''}`}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.6, delay: 0.1 + i * 0.07, ease: EASE }}
        >
          {w}
          {i < words.length - 1 && ' '}
          {!b && words[i + 1]?.b && <br />}
        </motion.span>
      ))}
    </h1>
  );
}

const pill = 'inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-all';
const pillOutline = `${pill} border border-[#E5E7EB] bg-[#FFFFFF] text-[#241C18] hover:bg-[#F9FAFB]`;
const pillMint = `${pill} border border-[#8BE3AE] bg-[#DEFBE9] text-[#1B673B] hover:bg-[#C8F5DA]`;
const pillDark = `${pill} bg-[#241814] text-[#FFFFFF] hover:bg-[#3D2C24] shadow-sm`;

export default function AiTour() {
  const reduced = Boolean(useReducedMotion());
  const { awardXp } = useProgress();
  const [pos, setPos] = useState<Position>({ chapter: 0, beat: 0 });
  const [autoplay, setAutoplay] = useState(false);
  const [flying, setFlying] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_PROMPT);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [headIndex, setHeadIndex] = useState(0);
  const [temperature, setTemperature] = useState(1);
  const [rollKey, setRollKey] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const data = useMemo(() => buildTourData(prompt), [prompt]);
  const chapter = CHAPTERS[pos.chapter];
  const beats = useMemo(() => chapter.beats(data), [chapter, data]);
  const caption = beats[Math.min(pos.beat, beats.length - 1)];
  const { visible, done } = useTypewriter(caption, reduced, 60);
  const isLast = pos.chapter === FINALE && pos.beat === beats.length - 1;
  const isIntro = pos.chapter === 0;

  const posRef = useRef(pos);
  posRef.current = pos;
  const goTo = useCallback((chapterIndex: number, beat = 0) => {
    // Leaving the prompt stop commits whatever the learner typed.
    if (posRef.current.chapter === 0 && chapterIndex !== 0) setPrompt(draftRef.current.trim() || DEFAULT_PROMPT);
    setPos({ chapter: chapterIndex, beat });
  }, []);

  const next = useCallback(() => {
    const count = CHAPTERS[pos.chapter].beats(data).length;
    if (pos.beat < count - 1) setPos({ chapter: pos.chapter, beat: pos.beat + 1 });
    else if (pos.chapter < FINALE) goTo(pos.chapter + 1, 0);
    else setAutoplay(false);
  }, [pos, data, goTo]);

  const back = useCallback(() => {
    if (pos.beat > 0) setPos({ chapter: pos.chapter, beat: pos.beat - 1 });
    else if (pos.chapter > 0) goTo(pos.chapter - 1, CHAPTERS[pos.chapter - 1].beats(data).length - 1);
  }, [pos, data, goTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back]);

  // Autoplay waits for Pip to finish and for the ride to arrive.
  const holdMs = Math.min(9000, Math.max(3800, caption.length * 30));
  const waitingForPrompt = pos.chapter === 0 && pos.beat === 1;
  useEffect(() => {
    if (!autoplay || !done || flying || waitingForPrompt || isLast) return;
    const t = window.setTimeout(next, holdMs);
    return () => window.clearTimeout(t);
  }, [autoplay, done, flying, waitingForPrompt, isLast, next, holdMs, pos]);

  useEffect(() => {
    if (pos.chapter === FINALE) awardXp(TOUR_XP_AWARD_ID, 50, 'AI Tour complete');
    // award once per arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos.chapter]);

  // The whole page is the ride: no scrolling behind it.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const rest = restPose(pos.chapter, pos.beat);
  // Frame each sight in the open part of the screen: right of the narration
  // on wide screens, above it on phones.
  const [vw, setVw] = useState(() => window.innerWidth);
  useEffect(() => {
    const on = () => setVw(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const frame = useMemo(() => (vw >= 1024 ? { x: pos.chapter === 8 ? 0.2 : 0.17, y: 0 } : { x: 0, y: pos.chapter === 0 ? 0.28 : 0.2 }), [vw, pos.chapter]);
  const controls = useMemo(
    () => ({ headIndex, temperature, rollKey, replayKey, onPick: setPicked }),
    [headIndex, temperature, rollKey, replayKey],
  );

  // Little controls that belong to the current stop.
  let tray: React.ReactNode = null;
  if (waitingForPrompt) {
    tray = <PromptTray draft={draft} setDraft={setDraft} onLaunch={next} reduced={reduced} />;
  } else if (pos.chapter === 3) {
    tray = (
      <div className="flex flex-wrap gap-2">
        {data.heads.map((h, i) => {
          const on = pos.beat >= 2 || headIndex === i;
          return (
            <button
              key={h.name}
              type="button"
              disabled={pos.beat >= 2}
              onClick={() => setHeadIndex(i)}
              className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] transition-all disabled:cursor-default"
              style={{ color: h.color, borderColor: on ? h.color : '#E5E7EB', backgroundColor: on ? `${h.color}14` : '#FFFFFF' }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: h.color }} />
              {h.name}
            </button>
          );
        })}
      </div>
    );
  } else if (pos.chapter === 5 && pos.beat >= 1) {
    tray = (
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-[240px] flex-1 items-center gap-3 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-4 py-2">
          <Thermometer className="h-4 w-4 shrink-0 text-[#D29922]" />
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#75685B]">Temperature</span>
          <input
            type="range"
            min={0.2}
            max={2}
            step={0.05}
            value={temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
            className="min-w-0 flex-1 bg-transparent accent-[#26A75C]"
            aria-label="Temperature"
          />
          <span className="w-9 text-right text-sm tabular-nums text-[#1F8549]">{temperature.toFixed(2)}</span>
        </label>
        {pos.beat >= 2 && (
          <button type="button" onClick={() => setRollKey((k) => k + 1)} className={pillMint}>
            <Dices className="h-4 w-4" /> Roll again
          </button>
        )}
        {pos.beat >= 2 && picked && <span className="text-sm text-[#63564A]">Picked: <span className="font-medium text-[#1F8549]">{picked}</span></span>}
      </div>
    );
  } else if (pos.chapter === 6) {
    tray = (
      <button type="button" onClick={() => setReplayKey((k) => k + 1)} className={pillOutline}>
        <RotateCcw className="h-4 w-4" /> Replay the answer
      </button>
    );
  } else if (isLast) {
    tray = (
      <div className="flex flex-wrap gap-2">
        <Link to="/modules" className={pillDark}>
          Start Learning <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/dashboard" className={pillOutline}>
          <User className="h-4 w-4 text-[#317F4F]" /> Go to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => {
            setAutoplay(false);
            goTo(0, 1);
          }}
          className={pillMint}
        >
          <RotateCcw className="h-4 w-4" /> Take it again
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-[100svh] min-h-[560px] overflow-hidden">
      {/* The world inside the AI */}
      <div className="absolute inset-0">
        <TourWorld
          t={rest.t}
          chapter={pos.chapter}
          beat={pos.beat}
          data={data}
          mood={pos.chapter === 0 && pos.beat === 1 ? { ...chapter.mood, energy: 0.45 } : chapter.mood}
          reduced={reduced}
          controls={controls}
          onFlying={setFlying}
          frame={frame}
          showCore={pos.chapter === 0 || pos.chapter === 8 || (pos.chapter === 1 && flying)}
        />
      </div>
      {/* Soft light behind the narration so it stays readable over the scene */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-[radial-gradient(ellipse_at_12%_100%,rgba(255,255,255,0.97)_0%,rgba(255,255,255,0.85)_32%,rgba(255,255,255,0)_68%)] lg:h-full lg:bg-[radial-gradient(ellipse_at_0%_78%,rgba(255,255,255,0.96)_0%,rgba(255,255,255,0.8)_30%,rgba(255,255,255,0)_58%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.9),rgba(255,255,255,0))]" />

      <div className="pointer-events-none relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col px-4 pb-4 pt-[4.6rem] sm:px-8 sm:pb-8 md:px-12">
        <div className="pointer-events-auto">
          <ChapterPath chapters={CHAPTERS} current={pos.chapter} progress={(pos.beat + 1) / beats.length} onSelect={(i) => goTo(i)} />
        </div>

        <div className={`flex flex-1 flex-col ${isIntro ? 'justify-center' : 'justify-end'}`}>
          <div className="pointer-events-auto w-full max-w-[460px]">
            <AnimatePresence mode="wait">
              <motion.div key={chapter.id} exit={{ opacity: 0, y: -10, transition: { duration: 0.25 } }}>
                <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#317F4F] sm:text-xs">
                  <span>Inside the AI</span>
                  <span className="h-1 w-1 rounded-full bg-[#8BE3AE]" />
                  <span className="text-[#75685B]">
                    Stop {String(pos.chapter + 1).padStart(2, '0')} of {String(CHAPTERS.length).padStart(2, '0')}
                  </span>
                </div>
                <Headline lead={chapter.headline.lead} bold={chapter.headline.bold} reduced={reduced} big={isIntro} />
              </motion.div>
            </AnimatePresence>

            {/* Pip narrates */}
            <div className="mt-4 rounded-3xl border border-[#CDEFD9] bg-[rgba(252,254,252,0.94)] p-3.5 shadow-[0_14px_40px_-26px_rgba(35,105,62,0.55)] backdrop-blur-sm sm:mt-5 sm:p-4">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="relative h-14 w-14 shrink-0 sm:h-16 sm:w-16">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={chapter.pose}
                      src={`/${chapter.pose}.png`}
                      alt=""
                      draggable={false}
                      className="absolute inset-0 h-full w-full select-none object-contain drop-shadow-[0_8px_10px_rgba(35,105,62,0.2)]"
                      initial={reduced ? { opacity: 0 } : { scale: 0.4, opacity: 0, rotate: -12, y: 10 }}
                      animate={reduced ? { opacity: 1 } : { scale: 1, opacity: 1, rotate: [-3, 3, -3], y: [0, -5, 0] }}
                      exit={reduced ? { opacity: 0, transition: { duration: 0.15 } } : { scale: 0.5, opacity: 0, y: -10, rotate: 0, transition: { duration: 0.2 } }}
                      transition={
                        reduced
                          ? { duration: 0.2 }
                          : {
                              scale: { type: 'spring', damping: 12, stiffness: 260 },
                              opacity: { duration: 0.2 },
                              rotate: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
                              y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
                            }
                      }
                    />
                  </AnimatePresence>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#26A75C] sm:text-[11px]">
                    Pip says
                    {flying && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DEFBE9] px-2 py-0.5 text-[9px] tracking-[0.16em] text-[#1B673B]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#26A75C]" /> travelling
                      </span>
                    )}
                  </div>
                  <p className="relative mt-1 text-sm font-light leading-relaxed text-[#241C18] sm:text-[15px]" aria-live="polite">
                    <span className="invisible" aria-hidden="true">
                      {caption}
                    </span>
                    <span className="absolute inset-0">
                      {visible}
                      {!done && <span className="tour-caret ml-0.5 inline-block h-4 w-[3px] translate-y-0.5 rounded-full bg-[#26A75C]" />}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {tray && (
                <motion.div
                  key={`${pos.chapter}-${waitingForPrompt}-${isLast}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6, transition: { duration: 0.15 } }}
                  className="mt-3"
                >
                  {tray}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-4">
              <button type="button" onClick={back} disabled={pos.chapter === 0 && pos.beat === 0} className={`${pillOutline} disabled:opacity-40`}>
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              {!isLast && !waitingForPrompt && (
                <motion.button type="button" onClick={next} whileTap={{ scale: 0.97 }} className={`${pillDark} relative overflow-hidden px-6`}>
                  {autoplay && done && !flying && (
                    <motion.span
                      key={`${pos.chapter}-${pos.beat}`}
                      className="absolute inset-y-0 left-0 bg-[rgba(255,255,255,0.16)]"
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: holdMs / 1000, ease: 'linear' }}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-2">
                    {isIntro ? 'Begin the tour' : 'Next'} <ArrowRight className="h-4 w-4" />
                  </span>
                </motion.button>
              )}
              <button type="button" onClick={() => setAutoplay((a) => !a)} aria-pressed={autoplay} className={pillMint}>
                {autoplay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {autoplay ? 'Pause' : 'Autoplay'}
              </button>
              <div className="ml-auto flex gap-1.5">
                {beats.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Step ${i + 1}`}
                    onClick={() => setPos({ chapter: pos.chapter, beat: i })}
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === pos.beat ? 'w-6 bg-[#317F4F]' : i < pos.beat ? 'w-1.5 bg-[#8BE3AE]' : 'w-1.5 bg-[#E5E7EB]'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
