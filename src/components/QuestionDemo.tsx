import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Flame, Lightbulb, Sparkles, X, Zap } from 'lucide-react';
import { prefersReducedMotion } from '../lib/motion';

export type DemoQuestion = {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  /** The lesson section the question comes from, used for Pip's hint. */
  topic?: string;
};

/**
 * The beats of one question, in order. A student picks a wrong answer, Pip
 * pops up with a hint, then the student gets it right and reads why.
 */
type Beat = 'read' | 'toWrong' | 'wrong' | 'pip' | 'typing' | 'sent' | 'hint' | 'toRight' | 'right';
const BEATS: { beat: Beat; ms: number }[] = [
  { beat: 'read', ms: 1300 },
  { beat: 'toWrong', ms: 900 },
  { beat: 'wrong', ms: 1000 },
  { beat: 'pip', ms: 800 },
  { beat: 'typing', ms: 1300 },
  { beat: 'sent', ms: 900 },
  { beat: 'hint', ms: 2600 },
  { beat: 'toRight', ms: 900 },
  { beat: 'right', ms: 3600 },
];
const ASK = 'Why is this wrong? Can you help?';
const KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];
const XP_PER = 25;
const at = (b: Beat, from: Beat) => BEATS.findIndex((x) => x.beat === b) >= BEATS.findIndex((x) => x.beat === from);

// Colors for the light (Standard) and dark (Pro) versions of the card.
const TONES = {
  light: {
    card: 'bg-[linear-gradient(160deg,#F0FDF5_0%,#FFFFFF_45%)] ring-[#DDEFE3]',
    pill: 'bg-white text-[#136E37] ring-[#DDEFE3]',
    track: 'bg-[#E3EFE7]',
    xp: 'bg-[#241C18] text-[#3EEA80]',
    prompt: 'text-[#241C18]',
    why: 'bg-[#241C18]',
  },
  pro: {
    card: 'bg-[linear-gradient(160deg,#0D2418_0%,#08160E_55%)] ring-[#234433]',
    pill: 'bg-[#10281B] text-[#79F2A7] ring-[#28503B]',
    track: 'bg-[#1E3D2C]',
    xp: 'bg-[#3EEA80] text-[#04140A]',
    prompt: 'text-[#F0FFF5]',
    why: 'bg-[#10281B] ring-1 ring-[#2B5A40]',
  },
};

const hintFor = (q: DemoQuestion) =>
  `Think back to “${q.topic ?? 'this lesson'}”. Which choice matches what the system actually does, without claiming more?`;

/**
 * A watch-only quick check in Promptly's own style. A cursor answers, Pip
 * pops in with a hint after a wrong pick, and the explanation slides up after
 * the right one. Decorative: not focusable or clickable and hidden from screen
 * readers (the page gives them a short description); still with reduced motion.
 */
export default function QuestionDemo({ questions, label, tone = 'light' }: { questions: DemoQuestion[]; label: string; tone?: 'light' | 'pro' }) {
  const c = TONES[tone];
  const root = useRef<HTMLDivElement>(null);
  const choiceRefs = useRef<(HTMLDivElement | null)[]>([]);
  const inputRef = useRef<HTMLDivElement>(null);
  const [asked, setAsked] = useState(0);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [onScreen, setOnScreen] = useState(false);
  const [typed, setTyped] = useState(0);
  const [xp, setXp] = useState(150);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [reduced] = useState(prefersReducedMotion);

  const total = Math.max(1, questions.length);
  const q = questions[index % total];
  const beat: Beat = reduced ? 'right' : BEATS[step].beat;
  const wrongIndex = q ? (q.correctIndex === 0 ? 1 : 0) : 0;
  const hint = q ? hintFor(q) : '';

  useEffect(() => {
    setIndex(0);
    setStep(0);
  }, [questions]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !onScreen || !q) return;
    const timer = window.setTimeout(() => {
      if (step < BEATS.length - 1) {
        if (BEATS[step + 1].beat === 'right') setXp((v) => v + XP_PER);
        setStep(step + 1);
      } else {
        setStep(0);
        setTyped(0);
        setIndex((i) => (i + 1) % total);
      }
    }, BEATS[step].ms);
    return () => window.clearTimeout(timer);
  }, [step, onScreen, reduced, q, total]);

  // The learner types their question into Pip's chat.
  useEffect(() => {
    if (reduced) return;
    if (beat !== 'typing') {
      if (beat === 'read') setAsked(0);
      return;
    }
    const t = window.setInterval(() => setAsked((n) => Math.min(ASK.length, n + 1)), 36);
    return () => window.clearInterval(t);
  }, [beat, reduced]);

  useEffect(() => {
    if (reduced) return;
    if (beat !== 'hint') {
      if (beat === 'read') setTyped(0);
      return;
    }
    const t = window.setInterval(() => setTyped((n) => Math.min(hint.length, n + 2)), 26);
    return () => window.clearInterval(t);
  }, [beat, hint, reduced]);

  useLayoutEffect(() => {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    const aim = (el: HTMLElement | null) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      setCursor({ x: r.left - box.left + r.width * 0.45, y: r.top - box.top + r.height * 0.6 });
    };
    if (beat === 'read') setCursor({ x: box.width * 0.62, y: box.height - 70 });
    if (beat === 'toWrong') aim(choiceRefs.current[wrongIndex]);
    if (beat === 'pip') aim(inputRef.current);
    if (beat === 'toRight') aim(choiceRefs.current[q?.correctIndex ?? 0]);
  }, [beat, wrongIndex, q]);

  if (!q) return null;
  const showWrong = at(beat, 'wrong');
  const showRight = beat === 'right';
  // Pip's chat closes as the learner goes back to answer, so it never covers the choices.
  const showPip = at(beat, 'pip') && !at(beat, 'toRight');
  const sent = at(beat, 'sent');
  const done = (index % total) + (showRight ? 1 : 0);

  return (
    <div className={`qd relative isolate ${tone === 'pro' ? 'qd-pro' : ''}`} aria-hidden="true" inert>
      <div ref={root} className={`qd-card relative overflow-hidden rounded-[32px] p-5 ring-1 sm:p-7 ${c.card}`}>
        {/* Status bar: progress, streak, XP */}
        <div className="flex items-center gap-3">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold shadow-sm ring-1 ${c.pill}`}>{label}</span>
          <div className="flex flex-1 gap-1.5">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`h-2 flex-1 overflow-hidden rounded-full ${c.track}`}>
                <span className="qd-fill block h-full rounded-full bg-[#1FB85A]" style={{ width: i < done ? '100%' : '0%' }} />
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-bold text-[#E8590C]"><Flame className="h-4 w-4" /> {3 + (index % total)}</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${c.xp}`}><Zap className="h-3.5 w-3.5" /> {xp} XP</span>
        </div>

        <p className={`mt-6 text-xl font-semibold leading-snug tracking-tight sm:text-2xl ${c.prompt}`}>{q.prompt}</p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {q.choices.map((choice, i) => {
            const state = showRight && i === q.correctIndex ? 'right' : showWrong && i === wrongIndex ? 'wrong' : showRight ? 'dim' : 'idle';
            return (
              <div
                key={`${q.id}-${i}`}
                ref={(el) => {
                  choiceRefs.current[i] = el;
                }}
                data-state={state}
                className="qd-tile relative flex min-h-[84px] flex-col justify-between gap-3 rounded-2xl p-4 text-[15px] font-medium leading-snug"
              >
                <span className="qd-key flex h-7 w-7 items-center justify-center rounded-xl text-xs font-bold">
                  {state === 'right' ? <Check className="h-4 w-4" strokeWidth={3} /> : state === 'wrong' ? <X className="h-4 w-4" strokeWidth={3} /> : KEYS[i]}
                </span>
                <span>{choice}</span>
                {state === 'right' && (
                  <span className="qd-spark pointer-events-none absolute -right-1 -top-2 text-[#F59E0B]"><Sparkles className="h-6 w-6" /></span>
                )}
                {state === 'wrong' && <span className="absolute right-3 top-3 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#B42318]">Not quite</span>}
              </div>
            );
          })}
        </div>

        <div className="h-24" aria-hidden="true" />

        {/* Pip's chat pops up after a wrong pick: the learner asks, Pip helps */}
        <div className={`qd-chat absolute bottom-4 right-4 flex w-[min(300px,calc(100%-2rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_50px_-20px_rgba(36,28,24,0.55)] ring-1 ring-[#E3E8E4] ${showPip ? 'is-shown' : ''}`}>
          <div className="flex items-center justify-between border-b border-[#EEF1EF] px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#241C18]"><img src="/jollypip.png" alt="" className="h-6 w-6 object-contain" /> Ask Pip</span>
            <X className="h-3.5 w-3.5 text-[#8A8076]" />
          </div>
          <div className="min-h-[96px] space-y-2 p-3">
            {sent && <p className="qb-msg ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#DDFBE8] px-3 py-2 text-[13px] text-[#0F5230]">{ASK}</p>}
            {beat === 'sent' && (
              <p className="qb-msg inline-flex items-center gap-1.5 text-[13px] text-[#6F635B]"><img src="/jollypip.png" alt="" className="h-5 w-5 object-contain" /> Pip is thinking <span className="qd-dots"><i /><i /><i /></span></p>
            )}
            {at(beat, 'hint') && (
              <div className="qb-msg flex items-start gap-1.5">
                <img src="/jollypip.png" alt="" className="h-6 w-6 flex-none object-contain" />
                <p className="rounded-2xl rounded-tl-md bg-[#F4F5F4] px-3 py-2 text-[13px] leading-relaxed text-[#241C18]">
                  <span className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#136E37]"><Lightbulb className="h-3 w-3" /> Hint, not the answer</span>
                  {hint.slice(0, beat === 'hint' ? typed : hint.length)}
                  {beat === 'hint' && typed < hint.length && <span className="qb-caret" />}
                </p>
              </div>
            )}
          </div>
          <div ref={inputRef} className="m-2 mt-0 flex items-center gap-2 rounded-xl bg-[#F4F5F4] py-1.5 pl-3 pr-1.5 text-[13px]">
            <span className={`min-w-0 flex-1 truncate ${beat === 'typing' ? 'text-[#241C18]' : 'text-[#8A8076]'}`}>
              {beat === 'typing' ? ASK.slice(0, asked) : 'Ask a question…'}
              {beat === 'typing' && <span className="qb-caret" />}
            </span>
            <span className="keep-white flex h-6 w-6 items-center justify-center rounded-full bg-[#241C18] text-white"><ArrowUp className="h-3.5 w-3.5" /></span>
          </div>
        </div>

        {/* The explanation slides up after the right answer */}
        <div className={`qd-why absolute inset-x-3 bottom-3 rounded-3xl p-5 text-[#F1F5F2] ${c.why} ${showRight ? 'is-shown' : ''}`}>
          <div className="flex items-center justify-between">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#3EEA80]"><Check className="h-4 w-4" strokeWidth={3} /> That’s it!</p>
            <span className="qd-xp rounded-full bg-[#3EEA80] px-2.5 py-0.5 text-xs font-bold text-[#062C18]">+{XP_PER} XP</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#E5E7EB]">{q.explanation}</p>
        </div>

        {!reduced && (
          <svg
            className={`qb-cursor pointer-events-none absolute left-0 top-0 ${beat === 'wrong' || beat === 'right' ? 'is-clicking' : ''} ${beat === 'pip' || beat === 'hint' ? 'opacity-40' : ''}`}
            style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
            width="26"
            height="30"
            viewBox="0 0 26 30"
          >
            <path d="M3 2l19 12.5-8.2 1.6 4.6 9.3-3.6 1.8-4.6-9.4L4.4 23z" fill="#241C18" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </div>
  );
}
