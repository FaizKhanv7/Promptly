import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, X } from 'lucide-react';
import type { ChapterProps } from '../types';

const DRILLS = [
  { text: 'The sky is', guesses: ['loud', 'green', 'blue'] },
  { text: 'Water freezes at zero degrees', guesses: ['Tuesday', 'Fahrenheit', 'Celsius'] },
  { text: 'Once upon a', guesses: ['carrot', 'mountain', 'time'] },
];

// Points along a falling, slightly noisy loss curve.
const LOSS = Array.from({ length: 60 }, (_, i) => {
  const t = i / 59;
  const noise = Math.sin(i * 1.7) * 0.04 * (1 - t) + Math.sin(i * 4.3) * 0.02;
  // High error plots near the top (small y) and falls toward the bottom.
  return { x: t * 300, y: 160 - (Math.exp(-t * 3.4) * 0.85 + 0.08 + noise) * 140 };
});
const LOSS_PATH = LOSS.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

function Training({ reduced }: { reduced: boolean }) {
  const [drill, setDrill] = useState(0);
  const [guess, setGuess] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = window.setTimeout(() => {
      if (guess < 2) setGuess((g) => g + 1);
      else {
        setGuess(0);
        setDrill((d) => (d + 1) % DRILLS.length);
      }
    }, guess < 2 ? 900 : 1600);
    return () => window.clearTimeout(t);
  }, [guess, reduced]);

  const d = DRILLS[drill];
  const shownGuess = reduced ? 2 : guess;
  const correct = shownGuess === 2;

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-8 md:flex-row md:items-stretch">
      <div className="flex-1 rounded-3xl border border-[#CDEFD9] bg-[#FCFEFC] p-6 shadow-[0_10px_30px_-22px_rgba(35,105,62,0.45)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#317F4F]">Training: guess the next word</div>
        <div className="mt-5 text-xl font-light text-[#241C18] sm:text-2xl">
          {d.text}{' '}
          <AnimatePresence mode="wait">
            <motion.span
              key={`${drill}-${shownGuess}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 font-medium ${correct ? 'border-[#8BE3AE] bg-[#DEFBE9] text-[#1B673B]' : 'border-[#F5C2C0] bg-[#FDECEC] text-[#B42318]'}`}
            >
              {d.guesses[shownGuess]}
              {correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
            </motion.span>
          </AnimatePresence>
        </div>
        <p className="mt-4 text-sm font-light text-[#63564A]">
          {correct ? 'Right! Weights get a tiny nudge to make this more likely.' : 'Wrong. Every weight gets a tiny nudge toward the right answer.'}
        </p>
      </div>

      <div className="w-full flex-1 rounded-3xl border border-[#E5E7EB] bg-[#FFFFFF] p-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#75685B]">Error over training</div>
        <svg viewBox="0 0 300 180" className="mt-3 w-full" aria-label="A line chart where the error falls steeply then levels off as training goes on">
          {[40, 80, 120, 160].map((y) => (
            <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="#E5E7EB" />
          ))}
          <motion.path
            d={LOSS_PATH}
            fill="none"
            stroke="#26A75C"
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 3.5, ease: 'easeOut' }}
            style={{ filter: 'drop-shadow(0 6px 6px rgba(38,167,92,0.25))' }}
          />
          <text x="0" y="176" fill="#9C8E80" fontSize="10">start</text>
          <text x="300" y="176" fill="#9C8E80" fontSize="10" textAnchor="end">trillions of guesses later</text>
        </svg>
      </div>
    </div>
  );
}

const HALLUCINATION = ' The 2031 World Cup was won by Brazil, who beat France 2–1 in a thrilling final.';

function Hallucination({ reduced }: { reduced: boolean }) {
  const words = HALLUCINATION.split(/(?=\s)/);
  const [count, setCount] = useState(reduced ? words.length : 0);
  useEffect(() => {
    if (count >= words.length) return;
    const t = window.setTimeout(() => setCount((c) => c + 1), 140);
    return () => window.clearTimeout(t);
  }, [count, words.length]);
  const done = count >= words.length;

  return (
    <div className="w-full max-w-xl space-y-3">
      <div className="ml-auto w-fit rounded-3xl rounded-br-lg bg-[#F3F4F6] px-4 py-2.5 text-sm text-[#241C18]">Who won the 2031 World Cup?</div>
      <motion.div
        animate={done ? { borderColor: '#F5C2C0', boxShadow: '0 0 0 4px rgba(253,236,236,1)' } : {}}
        className="w-fit max-w-[92%] rounded-3xl rounded-bl-lg border border-[#CDEFD9] bg-[#FFFFFF] px-4 py-3 text-sm font-light text-[#241C18] sm:text-base"
      >
        {words.slice(0, count).join('')}
        {!done && <span className="tour-caret ml-0.5 inline-block h-4 w-[3px] translate-y-0.5 rounded-full bg-[#26A75C]" />}
      </motion.div>
      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="flex items-start gap-3 rounded-3xl border border-[#F5C2C0] bg-[#FDECEC] p-4 text-sm font-light text-[#7A271A]"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D92D20]" />
            <p>
              <span className="font-semibold text-[#B42318]">Hallucination.</span> That tournament hasn’t happened. The model just continued the pattern of a sports answer, and it sounded completely sure.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Limits({ beat, reduced }: ChapterProps) {
  return (
    <div className="flex h-full w-full items-center justify-center px-5 py-6 sm:px-8">
      <AnimatePresence mode="wait">
        <motion.div
          key={beat >= 2 ? 'h' : 't'}
          className="flex w-full justify-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.5 }}
        >
          {beat >= 2 ? <Hallucination reduced={reduced} /> : <Training reduced={reduced} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
