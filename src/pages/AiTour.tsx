import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import * as THREE from 'three';
import LetterGlitch from '../components/LetterGlitch';
import ChapterPath from '../components/tour/ChapterPath';
import useTypewriter from '../components/tour/useTypewriter';
import TourScene from '../components/tour/scene/TourScene';
import StationLayer, { type StationLayerHandle } from '../components/tour/scene/StationLayer';
import { finaleShot, shotFor, stationPosition } from '../components/tour/scene/shots';
import { CHAPTERS } from '../components/tour/chapters';
import { buildTourData, DEFAULT_PROMPT } from '../components/tour/tourModel';
import type { ChapterDef, ChapterProps } from '../components/tour/types';
import '../components/tour/tour.css';

type Position = { chapter: number; beat: number };

const EASE = [0.16, 1, 0.3, 1] as const;
const FINALE = CHAPTERS.length - 1;
const STATIONS = CHAPTERS.map((_, i) => i).filter((i) => i > 0);
const CARDS = STATIONS.map((i) => ({ chapter: i, title: CHAPTERS[i].title, short: CHAPTERS[i].short }));

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

function Headline({ lead, bold, reduced, big }: { lead: string; bold: string; reduced: boolean; big: boolean }) {
  const words = [...lead.split(' ').map((w) => ({ w, b: false })), ...bold.split(' ').map((w) => ({ w, b: true }))];
  return (
    <h1 className={`font-light leading-[1.1] tracking-tight text-[#241C18] ${big ? 'text-4xl sm:text-5xl md:text-6xl' : 'text-3xl sm:text-4xl xl:text-[2.75rem]'}`}>
      {words.map(({ w, b }, i) => (
        <motion.span
          key={`${w}-${i}`}
          className={`inline-block ${b ? 'font-semibold' : ''}`}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(8px)' }}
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

/** A chapter's floating panel, styled like the site's cards. */
function Panel({ def, index, active, props, inSpace }: { def: ChapterDef; index: number; active: boolean; props: ChapterProps; inSpace: boolean }) {
  const Icon = def.icon;
  const Stage = def.Component;
  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-[28px] border bg-[#FFFFFF] transition-[opacity,box-shadow,border-color] duration-700 ${
        active ? 'border-[#D9EEE1] opacity-100 shadow-[0_40px_90px_-40px_rgba(36,28,24,0.45)]' : 'border-[#E5E7EB] opacity-70 shadow-[0_20px_50px_-30px_rgba(36,28,24,0.3)]'
      }`}
      style={inSpace ? { backfaceVisibility: 'hidden' } : undefined}
    >
      <div className="flex items-center justify-between border-b border-[#F0F1F3] px-6 py-3">
        <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#75685B]">
          <span className="text-[#26A75C]">{String(index).padStart(2, '0')}</span> {def.title}
        </span>
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
          <span className={`h-2.5 w-2.5 rounded-full ${active ? 'bg-[#5ADC8C]' : 'bg-[#E5E7EB]'}`} />
        </span>
      </div>
      <div className="h-[calc(100%-45px)]">
        {active ? (
          <motion.div
            className="h-full"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: inSpace ? 0.5 : 0, ease: EASE }}
          >
            <Stage {...props} />
          </motion.div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F0FBF4] shadow-[inset_0_0_0_2px_#DCF2E4]">
              <Icon className="h-9 w-9 text-[#9FCDB0]" strokeWidth={1.6} />
            </span>
            <span className="text-3xl font-light text-[#9C8E80]">{def.short}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AiTour() {
  const reduced = Boolean(useReducedMotion());
  const vp = useViewport();
  const mobile = vp.w < 1024;
  const aspect = vp.w / Math.max(1, vp.h);

  const [pos, setPos] = useState<Position>({ chapter: 0, beat: 0 });
  const [autoplay, setAutoplay] = useState(false);
  const [flying, setFlying] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_PROMPT);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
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
    const current = posRef.current;
    // Leaving the prompt chapter commits whatever the learner typed.
    if (current.chapter === 0 && chapterIndex !== 0) setPrompt(draftRef.current.trim() || DEFAULT_PROMPT);
    if (current.chapter !== chapterIndex && window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const restart = useCallback(() => {
    setAutoplay(false);
    goTo(0, 1);
  }, [goTo]);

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

  // Autoplay waits for Pip to finish and for the camera to land.
  const holdMs = Math.min(9000, Math.max(3500, caption.length * 28));
  const waitingForPrompt = pos.chapter === 0 && pos.beat === 1;
  useEffect(() => {
    if (!autoplay || !done || flying || waitingForPrompt || isLast) return;
    const t = window.setTimeout(next, holdMs);
    return () => window.clearTimeout(t);
  }, [autoplay, done, flying, waitingForPrompt, isLast, next, holdMs, pos]);

  // Camera shot for where we are. The finale opens wide on the whole journey.
  const shot = useMemo(
    () => (pos.chapter === FINALE && pos.beat === 0 ? finaleShot(mobile) : shotFor(pos.chapter, pos.beat, mobile, aspect)),
    [pos.chapter, pos.beat, mobile, aspect],
  );
  const station = useMemo(() => (pos.chapter > 0 ? stationPosition(pos.chapter) : null), [pos.chapter]);
  const mood = useMemo(
    () => (pos.chapter === 0 && pos.beat === 1 ? { ...chapter.mood, energy: 0.45 } : chapter.mood),
    [chapter, pos.chapter, pos.beat],
  );

  // The finale's opening wide shot shows every station as a card in the ring.
  const wide = pos.chapter === FINALE && pos.beat === 0;
  const liveStation = wide ? -1 : pos.chapter;

  const layer = useRef<StationLayerHandle>(null);
  const onFrame = useCallback((camera: THREE.PerspectiveCamera, size: { width: number; height: number }) => {
    layer.current?.render(camera, size);
  }, []);

  const stageProps: ChapterProps = { data, beat: pos.beat, reduced, draft, setDraft, next, restart };
  const renderPanel = (ch: number) => (
    <Panel def={CHAPTERS[ch]} index={ch} active={ch === pos.chapter} props={{ ...stageProps, beat: ch === pos.chapter ? pos.beat : 0 }} inSpace />
  );

  const chapterProgress = (pos.beat + 1) / beats.length;
  const IntroStage = CHAPTERS[0].Component;

  const guide = (
    <div className="pointer-events-auto">
      <AnimatePresence mode="wait">
        <motion.div key={chapter.id} exit={{ opacity: 0, y: -10, transition: { duration: 0.25 } }}>
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-[#317F4F]">
            <span>AI Tour</span>
            <span className="h-1 w-1 rounded-full bg-[#8BE3AE]" />
            <span className="text-[#75685B]">
              Stop {String(pos.chapter + 1).padStart(2, '0')} of {String(CHAPTERS.length).padStart(2, '0')}
            </span>
          </div>
          <Headline lead={chapter.headline.lead} bold={chapter.headline.bold} reduced={reduced} big={isIntro} />
        </motion.div>
      </AnimatePresence>

      {/* Pip, the guide */}
      <div className="mt-6 rounded-3xl border border-[#CDEFD9] bg-[rgba(252,254,252,0.92)] p-4 shadow-[0_14px_40px_-26px_rgba(35,105,62,0.55)] backdrop-blur-sm sm:p-5">
        <div className="flex items-start gap-4">
          <div className="relative h-16 w-16 shrink-0 sm:h-[72px] sm:w-[72px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={chapter.pose}
                src={`/${chapter.pose}.png`}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full select-none object-contain drop-shadow-[0_8px_10px_rgba(35,105,62,0.2)]"
                initial={reduced ? { opacity: 0 } : { scale: 0.4, opacity: 0, rotate: -12, y: 10 }}
                animate={reduced ? { opacity: 1 } : { scale: 1, opacity: 1, rotate: [-3, 3, -3], y: [0, -6, 0] }}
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
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#26A75C]">
              Pip says
              {flying && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DEFBE9] px-2 py-0.5 text-[9px] tracking-[0.16em] text-[#1B673B]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#26A75C]" /> flying
                </span>
              )}
            </div>
            <p className="relative mt-1 text-[15px] font-light leading-relaxed text-[#241C18]" aria-live="polite">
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

      {isIntro && (
        <div className="mt-4">
          <IntroStage {...stageProps} />
        </div>
      )}

      {/* Controls */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={back}
          disabled={pos.chapter === 0 && pos.beat === 0}
          className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#241C18] shadow-xs transition-all hover:bg-[#F9FAFB] disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        {!isLast && !waitingForPrompt && (
          <motion.button
            type="button"
            onClick={next}
            whileTap={{ scale: 0.97 }}
            className="relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-[#241814] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] shadow-sm transition-colors hover:bg-[#3D2C24]"
          >
            {autoplay && done && !flying && (
              <motion.span
                key={`${pos.chapter}-${pos.beat}`}
                className="absolute inset-y-0 left-0 bg-[rgba(255,255,255,0.16)]"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: holdMs / 1000, ease: 'linear' }}
              />
            )}
            <span className="relative inline-flex items-center gap-2.5">
              {isIntro ? 'Begin the tour' : 'Next'} <ArrowRight className="h-4 w-4" />
            </span>
          </motion.button>
        )}
        <button
          type="button"
          onClick={() => setAutoplay((a) => !a)}
          aria-pressed={autoplay}
          className="inline-flex items-center gap-2 rounded-full border border-[#8BE3AE] bg-[#DEFBE9] px-4 py-2.5 text-sm font-medium text-[#1B673B] transition-all hover:bg-[#C8F5DA]"
        >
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
  );

  return (
    <div className={`relative ${mobile ? 'min-h-screen' : 'h-[100svh] min-h-[640px] overflow-hidden'}`}>
      {/* The world: soft code backdrop, the AI model, floating stations */}
      <div className={`${mobile ? 'fixed' : 'absolute'} inset-0`}>
        <div className="pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden="true">
          <LetterGlitch glitchColors={['#B8A48D', '#9E8870', '#857058']} glitchSpeed={70} centerVignette outerVignette smooth />
        </div>
        <div className="absolute inset-0">
          <TourScene
            shot={shot}
            mood={mood}
            station={station}
            onFrame={onFrame}
            onFlying={setFlying}
            reduced={reduced}
            cards={CARDS}
            activeCard={mobile ? -1 : liveStation}
            showCards={!isIntro}
            aspect={aspect}
          />
        </div>
        {!mobile && <StationLayer ref={layer} chapters={STATIONS} aspect={aspect} renderPanel={renderPanel} active={liveStation} />}
        {/* Keep the guide column readable over the scene */}
        {!mobile && (
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[46%] bg-[linear-gradient(90deg,rgba(255,255,255,0.92)_0%,rgba(255,255,255,0.75)_55%,rgba(255,255,255,0)_100%)]" />
        )}
      </div>

      {/* Overlay UI */}
      <div className={`relative z-10 mx-auto flex w-full max-w-7xl flex-col px-6 sm:px-8 md:px-12 ${mobile ? 'pb-14 pt-20' : 'pointer-events-none h-full pt-20'}`}>
        <div className="pointer-events-auto">
          <ChapterPath chapters={CHAPTERS} current={pos.chapter} progress={chapterProgress} onSelect={(i) => goTo(i)} />
        </div>

        {mobile ? (
          <>
            {/* The model shows through this gap */}
            <div className="h-[34vh]" />
            {!isIntro && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={chapter.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: 0.3 } }}
                  exit={{ opacity: 0, y: -20, transition: { duration: 0.25 } }}
                  className="mb-6 h-[520px]"
                >
                  <Panel def={chapter} index={pos.chapter} active props={stageProps} inSpace={false} />
                </motion.div>
              </AnimatePresence>
            )}
            {guide}
          </>
        ) : (
          <div className="flex flex-1 items-center">
            <div className="w-full max-w-[410px] xl:max-w-[440px]">{guide}</div>
          </div>
        )}
      </div>
    </div>
  );
}
