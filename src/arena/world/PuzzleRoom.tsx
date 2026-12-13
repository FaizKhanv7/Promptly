// A puzzle room: a repair job on the map, played with course questions.
// Rules live in ../lib/puzzles.ts. Answers feed the same per-topic stats as
// battles, so the adaptive picker keeps favoring what the player finds hard.

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Coins, Moon, X } from 'lucide-react';
import { useArena } from '../ArenaContext';
import { getSource } from '../../data/sources';
import { TOPICS } from '../data/topics';
import { pickQuestion } from '../lib/pick';
import { REGION_BOOKS } from '../data/regionBooks';
import { useLearned } from '../useLearned';
import { playSfx } from '../lib/sfx';
import { PUZZLES, advance, blackoutCorrect, buildClaim, isSolved, litAnswers, type PuzzleId } from '../lib/puzzles';
import type { HistoryEntry, Served } from '../lib/battle';
import type { Difficulty, Enemy, TopicId } from '../types';
import { btnPrimary, btnSecondary, Chip } from '../ui';

const ALL_TOPICS = Object.keys(TOPICS) as TopicId[];
const PUZZLE_ENEMY: Enemy = {
  id: 'puzzle',
  zone: 'basics',
  kind: 'regular',
  name: 'Puzzle Room',
  tagline: '',
  hp: 1,
  attack: 0,
  topics: ALL_TOPICS,
  weakness: 'fundamentals',
  credits: 0,
  xp: 0,
};

const tierFor = (progress: number, steps: number): Difficulty => (progress === 0 ? 'easy' : progress >= steps - 1 ? 'hard' : 'medium');

type Round = { served: Served; claim: { display: number; isTrue: boolean } | null; lit: number[] | null };

const optionClass = 'flex w-full items-center gap-3 rounded-2xl border border-black/10 bg-surface px-3 py-2.5 text-left text-[15px] font-bold text-ink shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] transition-all enabled:hover:-translate-y-0.5 disabled:opacity-60 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#26A75C]';

function Machine({ id, progress, steps }: { id: PuzzleId; progress: number; steps: number }) {
  const label = `${progress} of ${steps} ${id === 'power-grid' ? 'relays powered' : id === 'security-door' ? 'lock pins set' : 'corridor sections lit'}`;
  return (
    <div className="mt-3 flex items-center gap-2" role="img" aria-label={label}>
      {Array.from({ length: steps }, (_, i) => (
        <span key={i} className="h-5 flex-1 rounded-md border border-black/10 transition-colors duration-300" style={{ background: i < progress ? (id === 'blackout' ? '#fbb954' : id === 'security-door' ? '#91db69' : '#46EA85') : '#3e3546' }} />
      ))}
    </div>
  );
}

export default function PuzzleRoom({ puzzleId, onClose }: { puzzleId: PuzzleId; onClose: () => void }) {
  const { save, finishPuzzle } = useArena();
  const learned = useLearned();
  const def = PUZZLES[puzzleId];
  const asked = useRef<string[]>([]);

  const newRound = (progress: number): Round => {
    const served = pickQuestion({ enemy: PUZZLE_ENEMY, difficulty: tierFor(progress, def.steps), stats: save.topicStats, avoid: new Set([...asked.current, ...save.recentQuestionIds]), learned, books: REGION_BOOKS.waystation_deck });
    asked.current.push(served.q.id);
    return {
      served,
      claim: puzzleId === 'security-door' ? buildClaim(served.order, served.correctDisplay, Math.random() < 0.5, Math.random()) : null,
      lit: puzzleId === 'blackout' ? litAnswers(served.order.length, served.correctDisplay, Math.random() < 0.5, Math.random()) : null,
    };
  };

  const [progress, setProgress] = useState(0);
  const [round, setRound] = useState<Round>(() => newRound(0));
  const [feedback, setFeedback] = useState<{ correct: boolean; solved: boolean } | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [result, setResult] = useState<{ credits: number; xp: number; paid: boolean } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const { served } = round;
  const q = served.q;
  const src = q.sourceId ? getSource(q.sourceId) : undefined;
  const textOf = (display: number) => q.choices[served.order[display]];

  const resolve = (correct: boolean, chosenText: string) => {
    if (feedback || result) return;
    playSfx(correct ? 'hit' : 'miss', save.sound);
    const next = advance(puzzleId, progress, correct);
    setProgress(next);
    setHistory((h) => [
      ...h,
      { qid: q.id, topic: q.topic, prompt: q.prompt, correct, chosenText, correctText: q.choices[q.correctIndex], explanation: q.explanation, sourceId: q.sourceId },
    ]);
    setFeedback({ correct, solved: isSolved(puzzleId, next) });
  };

  const onNext = () => {
    if (!feedback) return;
    if (feedback.solved) {
      const r = finishPuzzle({ id: puzzleId, history, askedIds: asked.current });
      if (r.credits > 0) playSfx('coin', save.sound);
      setResult(r);
      return;
    }
    setRound(newRound(progress));
    setFeedback(null);
  };

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e) => {
    if (e.key === 'Escape') onClose();
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [round, feedback, result]);

  const options = () => {
    const off = feedback !== null;
    if (round.claim) {
      const { claim } = round;
      const chosen = `Said this claim was ${claim.isTrue ? 'false' : 'true'}: ${textOf(claim.display)}`;
      return (
        <>
          <p className="mt-3 rounded-2xl border border-black/10 bg-[#EEF4FF] px-4 py-3 text-[15px] font-bold text-ink">Claimed answer: {textOf(claim.display)}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button type="button" data-autofocus={off ? undefined : ''} disabled={off} className={optionClass} onClick={() => resolve(claim.isTrue, chosen)}>True</button>
            <button type="button" disabled={off} className={optionClass} onClick={() => resolve(!claim.isTrue, chosen)}>False</button>
          </div>
        </>
      );
    }
    if (round.lit) {
      const lit = round.lit;
      return (
        <ul className="mt-3 grid gap-2.5">
          {lit.map((display, i) => (
            <li key={display}>
              <button type="button" data-autofocus={!off && i === 0 ? '' : undefined} disabled={off} className={optionClass} onClick={() => resolve(blackoutCorrect(served.correctDisplay, lit, display), textOf(display))}>
                {textOf(display)}
              </button>
            </li>
          ))}
          <li>
            <button type="button" disabled={off} className={`${optionClass} !bg-ink !text-[#fbb954]`} onClick={() => resolve(blackoutCorrect(served.correctDisplay, lit, 'dark'), 'It must be in the dark')}>
              <Moon className="h-4 w-4 shrink-0" aria-hidden="true" /> The right answer is still in the dark
            </button>
          </li>
        </ul>
      );
    }
    return (
      <ul className="mt-3 grid gap-2.5">
        {served.order.map((_, display) => (
          <li key={display}>
            <button type="button" data-autofocus={!off && display === 0 ? '' : undefined} disabled={off} className={optionClass} onClick={() => resolve(display === served.correctDisplay, textOf(display))}>
              {textOf(display)}
            </button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="absolute inset-0 z-[80] flex items-center justify-center bg-ink/75 p-3 sm:p-6">
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-label={def.name}
        initial={{ scale: 0.85, y: 24, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
        className="max-h-[92%] w-full max-w-2xl overflow-y-auto rounded-2xl border border-black/10 bg-surface p-5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1F8549]">{def.name}</p>
          <button type="button" onClick={onClose} aria-label={`Leave ${def.name}`} className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10 hover:bg-surface-inset">
            <X className="h-4 w-4" />
          </button>
        </div>

        {result ? (
          <div className="py-4 text-center">
            <Machine id={puzzleId} progress={def.steps} steps={def.steps} />
            <h2 className="mt-4 text-2xl font-semibold text-ink">Repaired!</h2>
            <p className="mt-1 text-[15px] text-ink">{def.solved}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FBEBC0] px-3 py-1 text-sm font-bold text-[#6B4B00]">
              <Coins className="h-4 w-4" aria-hidden="true" />
              {result.paid ? `+${result.credits} credits · +${result.xp} XP` : 'Practice run, no reward this time'}
            </p>
            <div className="mt-5">
              <button type="button" data-autofocus="" className={btnPrimary} onClick={onClose}>Back to the Reach</button>
            </div>
          </div>
        ) : (
          <>
            <Machine id={puzzleId} progress={progress} steps={def.steps} />
            <p className="mt-2 text-xs font-semibold text-[#615448]">{def.rule}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Chip color="#1F8549" bg="#DEFBE9">{TOPICS[q.topic].label}</Chip>
            </div>
            <h2 className="mt-2 text-xl font-semibold leading-snug text-ink">{q.prompt}</h2>
            {options()}

            {feedback && (
              <div className="mt-4 rounded-2xl border border-black/10 bg-[#F6F7FB] p-3" role="status">
                <p className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: feedback.correct ? '#165a4c' : '#8C2F2C' }}>
                  {feedback.correct ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
                  {feedback.correct ? 'Right!' : `Not quite. The answer is: ${q.choices[q.correctIndex]}`}
                </p>
                <p className="mt-1 text-sm text-ink">{q.explanation}</p>
                {src && <a href={src.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-bold text-[#1F8549] underline">Source: {src.title}</a>}
                <div className="mt-3">
                  <button type="button" data-autofocus="" className={btnSecondary} onClick={onNext}>{feedback.solved ? 'Finish repair' : 'Next'}</button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
