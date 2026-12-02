import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Database, Gavel, ListChecks, RotateCcw, X } from 'lucide-react';
import { JUDGE_STOPS, stopGuide, updateGuide, useJudgeGuide } from '../lib/judgeGuide';
import { hasSampleProgress, loadSampleProgress, restoreOwnProgress } from '../lib/deviceData';

/** The floating guide that walks a judge through the site, stop by stop. */
export default function JudgeGuide() {
  const guide = useJudgeGuide();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [listOpen, setListOpen] = useState(false);
  const [sample, setSample] = useState(hasSampleProgress);

  useEffect(() => { if (!guide.active) setListOpen(false); }, [guide.active]);
  if (!guide.active) return null;

  const stop = JUDGE_STOPS[guide.step];
  const last = guide.step === JUDGE_STOPS.length - 1;
  const go = (step: number) => {
    updateGuide({ step, collapsed: false });
    setListOpen(false);
    navigate(JUDGE_STOPS[step].path);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const exit = () => {
    stopGuide();
    if (hasSampleProgress()) {
      restoreOwnProgress();
      window.location.reload();
    }
  };
  // Progress lives in React state that loads once, so the page reloads to show it.
  const toggleSample = () => {
    if (sample) restoreOwnProgress();
    else loadSampleProgress();
    setSample(!sample);
    window.location.reload();
  };

  if (guide.collapsed) {
    return (
      <button
        type="button"
        onClick={() => updateGuide({ collapsed: false })}
        className="judge-guide keep-white fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-[49] inline-flex items-center gap-2 rounded-full bg-[#0B1F14] py-2 pl-2 pr-4 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(6,30,18,0.35)] ring-1 ring-[#3EEA80]/30 hover:ring-[#3EEA80]/70"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3EEA80] text-[#04140A]"><Gavel className="h-3.5 w-3.5" aria-hidden="true" /></span>
        Judge guide · {guide.step + 1}/{JUDGE_STOPS.length}
      </button>
    );
  }

  return (
    <motion.aside
      aria-label="TSA judge guide"
      initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="judge-guide keep-white fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-[49] w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-3xl bg-[#0B1F14] text-white shadow-[0_24px_60px_rgba(6,30,18,0.45)] ring-1 ring-[#3EEA80]/25"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#3EEA80]/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:22px_22px]" />

      <div className="relative p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#84F1AE]">
            <Gavel className="h-3.5 w-3.5" aria-hidden="true" /> TSA judge guide
          </p>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => updateGuide({ collapsed: true })} aria-label="Minimize judge guide" className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"><ChevronDown className="h-4 w-4" /></button>
            <button type="button" onClick={exit} aria-label="Close judge guide" className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="mt-3 flex gap-1" aria-hidden="true">
          {JUDGE_STOPS.map((_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i === guide.step ? 'bg-[#3EEA80]' : guide.seen.includes(i) ? 'bg-[#3EEA80]/45' : 'bg-white/15'}`} />
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={guide.step}
            initial={reduceMotion ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
            aria-live="polite"
          >
            <p className="mt-4 text-xs text-white/55">
              Stop {guide.step + 1} of {JUDGE_STOPS.length} · <span className="text-[#84F1AE]">{stop.criterion}</span>
            </p>
            <h2 className="mt-1 text-lg font-semibold leading-snug">{stop.title}</h2>
            <ul className="mt-3 space-y-1.5">
              {stop.look.map((item) => (
                <li key={item} className="flex gap-2 text-sm leading-snug text-white/80">
                  <span aria-hidden="true" className="mt-[0.6em] h-[2px] w-4 flex-none rounded-full bg-[#3EEA80]" /> {item}
                </li>
              ))}
            </ul>
            {stop.sample && (
              <button type="button" onClick={toggleSample} className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#3EEA80]/40 px-3.5 py-1.5 text-xs font-semibold text-[#84F1AE] hover:bg-[#3EEA80]/10">
                {sample ? <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> : <Database className="h-3.5 w-3.5" aria-hidden="true" />}
                {sample ? 'Remove sample progress' : 'Load sample progress'}
              </button>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-5 flex items-center gap-2">
          <button type="button" onClick={() => go(guide.step - 1)} disabled={guide.step === 0} aria-label="Previous stop" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 disabled:opacity-30">
            <ArrowLeft className="h-4 w-4" />
          </button>
          {last ? (
            <button type="button" onClick={exit} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#3EEA80] text-sm font-semibold text-[#04140A] hover:bg-[#84F1AE]">
              Finish review <Check className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" onClick={() => go(guide.step + 1)} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#3EEA80] text-sm font-semibold text-[#04140A] hover:bg-[#84F1AE]">
              Next stop <ArrowRight className="h-4 w-4 flex-none" aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={() => setListOpen((open) => !open)} aria-expanded={listOpen} aria-label="All stops" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10">
            <ListChecks className="h-4 w-4" />
          </button>
        </div>

        {listOpen && (
          <ol className="mt-4 max-h-52 space-y-0.5 overflow-y-auto border-t border-white/10 pt-3">
            {JUDGE_STOPS.map((s, i) => (
              <li key={i}>
                <button type="button" onClick={() => go(i)} aria-current={i === guide.step ? 'step' : undefined} className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm ${i === guide.step ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
                  <span className={`flex h-5 w-5 flex-none items-center justify-center rounded-full text-[10px] font-bold ${guide.seen.includes(i) ? 'bg-[#3EEA80] text-[#04140A]' : 'bg-white/10'}`}>{guide.seen.includes(i) ? <Check className="h-3 w-3" /> : i + 1}</span>
                  <span className="truncate">{s.title}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </motion.aside>
  );
}
