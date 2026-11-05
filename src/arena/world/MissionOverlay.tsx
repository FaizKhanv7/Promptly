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
const COLORS = ['#D1693B', '#4E9A6A', '#6E9A57', '#8A5BB8'];

export default function MissionOverlay({ terminalId, onClose }: { terminalId: string; onClose: () => void }) {
  const { save, finishMission } = useArena();
  const asked = useRef<string[]>([]);
  const pick = (step: number): Served => {
    const served = pickQuestion({ enemy: MISSION_ENEMY, difficulty: TIERS[step], stats: save.topicStats, avoid: new Set([...asked.current, ...save.recentQuestionIds]) });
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
    <div className="absolute inset-0 z-[80] flex items-center justify-center bg-[#2e222f]/70 p-3 sm:p-6">
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-label="Signal Mission"
        initial={{ scale: 0.85, y: 24, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
        className="max-h-[92%] w-full max-w-2xl overflow-y-auto rounded-[28px] border-[4px] border-[#2e222f] bg-[#FFFFFF] p-5 shadow-[0_8px_0_#2e222f] sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#0b5e65]">Signal Mission</p>
          <button type="button" onClick={onClose} aria-label="Close mission" className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2e222f] hover:bg-[#F3F4F6]">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!result ? (
          <>
            <div className="mt-2 flex items-center gap-2" role="img" aria-label={`Question ${step + 1} of 3`}>
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-3 flex-1 rounded-full border-2 border-[#2e222f]" style={{ background: i < history.length ? (history[i].correct ? '#36C672' : '#E0554B') : i === step ? '#F2C94C' : '#F3F4F6' }} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Chip color="#0b5e65" bg="#D7FBF3">{TOPICS[q.topic].label}</Chip>
              <Chip>{['Warm-up', 'Core question', 'Challenge'][step]}</Chip>
            </div>
            <h2 className="mt-2 text-xl font-extrabold leading-snug text-[#2e222f]">{q.prompt}</h2>
            <ul className="mt-3 grid gap-2.5">
              {served.order.map((orig, i) => {
                const isCorrect = i === served.correctDisplay;
                const chosen = selected === i;
                const reveal = selected !== null;
                const tone = reveal ? (isCorrect ? 'border-[#0b5e65] bg-[#DDF6E7]' : chosen ? 'border-[#8C2F2C] bg-[#F8D9D6]' : 'border-[#2e222f]/25 opacity-60') : 'border-[#2e222f] hover:-translate-y-0.5 hover:bg-[#F2FBFA]';
                return (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={reveal}
                      data-autofocus={!reveal && i === 0 ? '' : undefined}
                      onClick={() => answer(i)}
                      className={`flex w-full items-center gap-3 rounded-2xl border-[3px] bg-[#FFFFFF] px-3 py-2.5 text-left text-[15px] font-bold text-[#2e222f] shadow-[0_4px_0_rgba(38,50,44,0.9)] transition-all focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#0b5e65] ${tone}`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#2e222f] text-sm font-extrabold text-[#FFFFFF]" style={{ background: reveal && isCorrect ? '#0b5e65' : reveal && chosen ? '#8C2F2C' : COLORS[i] }}>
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
              <div role="status" className="mt-3 rounded-2xl border-[3px] border-[#2e222f]/40 bg-[#F2FBFA] p-3.5">
                <p className="text-base font-extrabold text-[#2e222f]">{history[history.length - 1]?.correct ? 'Correct!' : 'Not quite.'}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#2e222f]">{q.explanation}</p>
                {src && (
                  <p className="mt-1.5 text-xs text-[#625565]">
                    Source:{' '}
                    <a href={src.url} target="_blank" rel="noreferrer" className="font-semibold text-[#0b5e65] underline underline-offset-2">{src.title}</a>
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
            <h2 className="mt-3 text-4xl font-extrabold text-[#0b5e65]" style={{ textShadow: '0 3px 0 #2e222f' }}>
              {right === 3 ? 'PERFECT!' : 'MISSION DONE'}
            </h2>
            <p className="mt-1 text-lg font-bold text-[#2e222f]">{right} / 3 correct</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {result.paid ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FBEBC0] px-3 py-2 text-sm font-extrabold text-[#6B4B00]"><Coins className="h-4 w-4" aria-hidden="true" /> +{result.credits} credits</span>
                  {result.xp > 0 && <span className="rounded-xl bg-[#D7FBF3] px-3 py-2 text-sm font-extrabold text-[#0b5e65]">+{result.xp} Arena XP</span>}
                </>
              ) : (
                <span className="rounded-xl bg-[#F3F4F6] px-3 py-2 text-sm font-bold text-[#625565]">Reward already claimed today. Nice practice!</span>
              )}
            </div>
            {history.some((h) => !h.correct) && (
              <ul className="mt-4 space-y-2 text-left">
                {history.filter((h) => !h.correct).map((h) => (
                  <li key={h.qid} className="rounded-2xl border-2 border-[#2e222f]/25 bg-[#F9FAFB] p-3 text-sm">
                    <p className="font-bold text-[#2e222f]">{h.prompt}</p>
                    <p className="text-[#0b5e65]">Correct: {h.correctText}</p>
                    <p className="mt-1 text-[#625565]">{h.explanation}</p>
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
