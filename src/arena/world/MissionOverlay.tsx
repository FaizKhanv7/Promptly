// Signal Mission: three quick questions straight from the course, asked at a
// study terminal. Pays a few credits once per terminal per day, and counts
// toward the same per-topic stats as battles, so it feeds the adaptive picker.

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Coins, X } from 'lucide-react';
import { useArena } from '../ArenaContext';
import { getSource } from '../../data/sources';
import { TOPICS } from '../data/topics';
import { pickQuestion } from '../lib/pick';
import { REGION_BOOKS, TERMINAL_REGION } from '../data/regionBooks';
import { useLearned } from '../useLearned';
import { playSfx } from '../lib/sfx';
import type { HistoryEntry, Served } from '../lib/battle';
import type { Difficulty, Enemy, TopicId } from '../types';
import { btnPrimary, btnSecondary, Chip } from '../ui';

const ALL_TOPICS = Object.keys(TOPICS) as TopicId[];
const MISSION_ENEMY: Enemy = {
  id: 'mission',
  zone: 'basics',
  kind: 'regular',
  name: 'Signal Mission',
  tagline: '',
  hp: 1,
  attack: 0,
  topics: ALL_TOPICS,
  weakness: 'fundamentals',
  credits: 0,
  xp: 0,
};
const TIERS: Difficulty[] = ['easy', 'medium', 'hard'];
const COLORS = ['#6F635B', '#188F46', '#188F46', '#136E37'];

export default function MissionOverlay({ terminalId, onClose }: { terminalId: string; onClose: () => void }) {
  const { save, finishMission } = useArena();
  const learned = useLearned();
  const asked = useRef<string[]>([]);
  const pick = (step: number): Served => {
    const served = pickQuestion({ enemy: MISSION_ENEMY, difficulty: TIERS[step], stats: save.topicStats, avoid: new Set([...asked.current, ...save.recentQuestionIds]), learned, books: REGION_BOOKS[TERMINAL_REGION[terminalId] ?? 'waystation_deck'] });
    asked.current.push(served.q.id);
    return served;
  };
  const [step, setStep] = useState(0);
  const [served, setServed] = useState<Served>(() => pick(0));
  const [selected, setSelected] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [result, setResult] = useState<{ credits: number; xp: number; paid: boolean } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const answer = (i: number) => {
    if (selected !== null || result) return;
    const q = served.q;
    const correct = i === served.correctDisplay;
    playSfx(correct ? 'hit' : 'miss', save.sound);
    setSelected(i);
    setHistory((h) => [
      ...h,
      { qid: q.id, topic: q.topic, prompt: q.prompt, correct, chosenText: q.choices[served.order[i]], correctText: q.choices[q.correctIndex], explanation: q.explanation, sourceId: q.sourceId },
    ]);
  };

  const next = () => {
    if (selected === null) return;
    if (step < 2) {
      setStep(step + 1);
      setServed(pick(step + 1));
      setSelected(null);
    } else {
      const r = finishMission({ terminalId, history, askedIds: asked.current });
      if (r.credits > 0) playSfx('coin', save.sound);
      setResult(r);
    }
  };

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (!result && selected === null && /^[1-4]$/.test(e.key)) {
      if (Number(e.key) - 1 < served.order.length) answer(Number(e.key) - 1);
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [step, selected, result]);

  const q = served.q;
  const src = q.sourceId ? getSource(q.sourceId) : undefined;
  const right = history.filter((h) => h.correct).length;

  return (
    <div className="absolute inset-0 z-[80] flex items-center justify-center bg-ink/70 p-3 sm:p-6">
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-label="Signal Mission"
        initial={{ scale: 0.85, y: 24, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
        className="max-h-[92%] w-full max-w-2xl overflow-y-auto rounded-2xl border border-black/10 bg-surface p-5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">Signal Mission</p>
          <button type="button" onClick={onClose} aria-label="Close mission" className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10 hover:bg-surface-inset">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!result ? (
          <>
            <div className="mt-2 flex items-center gap-2" role="img" aria-label={`Question ${step + 1} of 3`}>
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-3 flex-1 rounded-full border border-black/10" style={{ background: i < history.length ? (history[i].correct ? '#1FB85A' : '#6F635B') : i === step ? '#3EEA80' : '#F3F4F6' }} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Chip color="#136E37" bg="#DDFBE8">{TOPICS[q.topic].label}</Chip>
              <Chip>{['Warm-up', 'Core question', 'Challenge'][step]}</Chip>
            </div>
            <h2 className="mt-2 text-xl font-semibold leading-snug text-ink">{q.prompt}</h2>
            <ul className="mt-3 grid gap-2.5">
              {served.order.map((orig, i) => {
                const isCorrect = i === served.correctDisplay;
                const chosen = selected === i;
                const reveal = selected !== null;
                const tone = reveal ? (isCorrect ? 'border-brand-deep bg-[#DDF6E7]' : chosen ? 'border-[#4F443D] bg-[#EDE8E4]' : 'border-ink/25 opacity-60') : 'border-ink hover:-translate-y-0.5 hover:bg-[#F6FCF8]';
                return (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={reveal}
                      data-autofocus={!reveal && i === 0 ? '' : undefined}
                      onClick={() => answer(i)}
                      className={`flex w-full items-center gap-3 rounded-2xl border-[3px] bg-surface px-3 py-2.5 text-left text-[15px] font-bold text-ink shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] transition-all focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand-deep ${tone}`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black/10 text-sm font-semibold text-[#FFFFFF]" style={{ background: reveal && isCorrect ? '#136E37' : reveal && chosen ? '#4F443D' : COLORS[i] }}>
                        {reveal && isCorrect ? <Check className="h-4 w-4" aria-hidden="true" /> : reveal && chosen ? <X className="h-4 w-4" aria-hidden="true" /> : i + 1}
                      </span>
                      <span>
                        {q.choices[orig]}
                        {reveal && isCorrect && <span className="sr-only"> (correct answer)</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {selected !== null && (
              <div role="status" className="mt-3 rounded-2xl border border-black/10 bg-[#F6FCF8] p-3.5">
                <p className="text-base font-semibold text-ink">{history[history.length - 1]?.correct ? 'Correct!' : 'Not quite.'}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink">{q.explanation}</p>
                {src && (
                  <p className="mt-1.5 text-xs text-[#615448]">
                    Source:{' '}
                    <a href={src.url} target="_blank" rel="noreferrer" className="font-semibold text-brand-deep underline underline-offset-2">{src.title}</a>
                  </p>
                )}
                <button type="button" data-autofocus="" className={`${btnPrimary} mt-3`} onClick={next}>
                  {step < 2 ? 'Next question' : 'Finish mission'}
                </button>
              </div>
            )}
          </>
        ) : (
          <div role="status" className="text-center">
            <h2 className="mt-3 text-4xl font-semibold text-brand-deep" style={{ textShadow: '0 3px 0 #241C18' }}>
              {right === 3 ? 'PERFECT!' : 'MISSION DONE'}
            </h2>
            <p className="mt-1 text-lg font-bold text-ink">{right} / 3 correct</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {result.paid ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#DDFBE8] px-3 py-2 text-sm font-semibold text-[#0F5230]"><Coins className="h-4 w-4" aria-hidden="true" /> +{result.credits} credits</span>
                  {result.xp > 0 && <span className="rounded-xl bg-[#DDFBE8] px-3 py-2 text-sm font-semibold text-brand-deep">+{result.xp} Driftfall XP</span>}
                </>
              ) : (
                <span className="rounded-xl bg-surface-inset px-3 py-2 text-sm font-bold text-[#615448]">Reward already claimed today. Nice practice!</span>
              )}
            </div>
            {history.some((h) => !h.correct) && (
              <ul className="mt-4 space-y-2 text-left">
                {history.filter((h) => !h.correct).map((h) => (
                  <li key={h.qid} className="rounded-2xl border border-black/10 bg-surface-inset p-3 text-sm">
                    <p className="font-bold text-ink">{h.prompt}</p>
                    <p className="text-brand-deep">Correct: {h.correctText}</p>
                    <p className="mt-1 text-[#615448]">{h.explanation}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex justify-center gap-3">
              <button type="button" data-autofocus="" className={btnPrimary} onClick={onClose}>Back to the field</button>
              <button type="button" className={btnSecondary} onClick={() => { setResult(null); setHistory([]); asked.current = []; setStep(0); setServed(pick(0)); setSelected(null); }}>Practice again</button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
