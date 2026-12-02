import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Network,
  Cpu,
  MessageCircle,
  Layers,
  Zap,
  Snowflake,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Crown,
  CheckCircle2,
  Circle,
  XCircle,
  RotateCw,
  Flame,
} from 'lucide-react';
import type { Module } from '../../data/modules';
import { getQuestions, pickBankForNewAttempt, commitRotation } from '../../lib/gameBanks';
import { buildQuestionAttempt, newSeed, type BankId } from '../../lib/gameLogic';
import { BRIDGE_X, FIELD_H, FIELD_W, MATCH_SECONDS, MAX_ENERGY, getCard, type RoyaleCard } from '../../data/royaleCards';
import {
  PLAYER_MIN_Y,
  addEnergy,
  createEngine,
  crowns,
  handOf,
  nextCardOf,
  playCard,
  stepEngine,
  type Engine,
  type Winner,
} from '../../lib/royaleEngine';
import { buildBackground, renderArena, type View } from '../../lib/royaleRender';

const ICONS = {
  chatbot: MessageCircle,
  network: Network,
  cpu: Cpu,
  bot: Bot,
  layers: Layers,
  zap: Zap,
  snowflake: Snowflake,
  sparkles: Sparkles,
};

type Hud = { time: number; energy: number; hand: string[]; next: string; you: number; bot: number };
type Result = { winner: Winner; you: number; bot: number };

const snapshot = (e: Engine): Hud => ({
  time: Math.max(0, Math.ceil(MATCH_SECONDS - e.time)),
  energy: e.energy.player,
  hand: handOf(e, 'player'),
  next: nextCardOf(e, 'player'),
  you: crowns(e, 'player'),
  bot: crowns(e, 'bot'),
});

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function RoyaleGame({ module: mod, complete, onComplete }: {
  module: Module;
  complete: boolean;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [hud, setHud] = useState<Hud | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const engineRef = useRef<Engine | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<{ x: number; y: number } | null>(null);
  const selectedRef = useRef<number | null>(null);
  selectedRef.current = selected;

  // Questions: answering correctly is how the player earns energy.
  const [quizOrder, setQuizOrder] = useState(() => buildQuestionAttempt(getQuestions(mod, 'A'), newSeed()));
  const quizBankRef = useRef<BankId>('A');
  const quizTimeoutRef = useRef<number | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [reward, setReward] = useState<string | null>(null);
  useEffect(() => () => { if (quizTimeoutRef.current !== null) window.clearTimeout(quizTimeoutRef.current); }, []);

  const start = () => {
    engineRef.current = createEngine();
    hoverRef.current = null;
    setHud(snapshot(engineRef.current));
    setResult(null);
    setSelected(null);
    setStreak(0);
    setReward(null);
    if (quizTimeoutRef.current !== null) window.clearTimeout(quizTimeoutRef.current);
    const next = pickBankForNewAttempt(mod.id, 'mc');
    commitRotation(mod.id, 'mc', next.rotation);
    quizBankRef.current = next.bank;
    setQuizOrder(buildQuestionAttempt(getQuestions(mod, next.bank), next.seed));
    setQuizIndex(0);
    setQuizSelected(null);
    setPhase('playing');
  };

  // The match loop: step the engine, paint the canvas, and push a light HUD snapshot ~10x/second.
  useEffect(() => {
    if (phase !== 'playing') return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !wrap || !ctx) return;
    let background: HTMLCanvasElement | null = null;
    let backgroundWidth = 0;
    const fit = () => {
      const cssWidth = wrap.clientWidth;
      if (!cssWidth) return;
      const pixelWidth = Math.round(cssWidth * Math.min(window.devicePixelRatio || 1, 2));
      if (pixelWidth === canvas.width) return;
      canvas.width = pixelWidth;
      canvas.height = Math.round(pixelWidth * (FIELD_H / FIELD_W));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(wrap);

    let frame = 0;
    let last = performance.now();
    let hudAt = 0;
    const tick = (now: number) => {
      const e = engineRef.current;
      if (!e) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stepEngine(e, dt);
      if (backgroundWidth !== canvas.width) {
        background = buildBackground(canvas.width);
        backgroundWidth = canvas.width;
      }
      const index = selectedRef.current;
      const card = index !== null ? e.queues.player[index] : undefined;
      const view: View = { selected: card ? getCard(card) : null, hover: hoverRef.current };
      renderArena(ctx, canvas.width, e, now / 1000, view, background);
      if (e.winner) {
        setHud(snapshot(e));
        setResult({ winner: e.winner, you: crowns(e, 'player'), bot: crowns(e, 'bot') });
        setPhase('ended');
        return;
      }
      if (now - hudAt > 100) {
        hudAt = now;
        setHud(snapshot(e));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [phase]);

  const toArena = (event: { clientX: number; clientY: number }) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return null;
    return { x: ((event.clientX - rect.left) / rect.width) * FIELD_W, y: ((event.clientY - rect.top) / rect.height) * FIELD_H };
  };

  const deploy = useCallback((x: number, y: number) => {
    const e = engineRef.current;
    const index = selectedRef.current;
    if (!e || index === null) return;
    if (playCard(e, 'player', index, x, y)) {
      setSelected(null);
      setHud(snapshot(e));
    }
  }, []);

  // 1-4 pick a card, Escape puts it back.
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (event: KeyboardEvent) => {
      const e = engineRef.current;
      if (!e) return;
      if (event.key === 'Escape') setSelected(null);
      const slot = Number(event.key) - 1;
      if (slot >= 0 && slot < 4) {
        const card = getCard(e.queues.player[slot]);
        if (card.cost <= e.energy.player) setSelected((current) => (current === slot ? null : slot));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const answer = (choiceIndex: number) => {
    const e = engineRef.current;
    const question = quizOrder[quizIndex % quizOrder.length];
    if (quizSelected !== null || phase !== 'playing' || !e) return;
    setQuizSelected(choiceIndex);
    const correct = choiceIndex === question.correctIndex;
    if (correct) {
      const bonus = (streak + 1) % 3 === 0 ? 1 : 0;
      addEnergy(e, 'player', 1 + bonus);
      setStreak((s) => s + 1);
      setReward(bonus ? '+2 energy: streak bonus!' : '+1 energy');
      setHud(snapshot(e));
    } else {
      setStreak(0);
      setReward(null);
    }
    quizTimeoutRef.current = window.setTimeout(() => {
      quizTimeoutRef.current = null;
      setQuizSelected(null);
      setReward(null);
      setQuizIndex((i) => {
        const next = i + 1;
        if (next % quizOrder.length === 0) setQuizOrder(buildQuestionAttempt(getQuestions(mod, quizBankRef.current), newSeed()));
        return next;
      });
    }, correct ? 1000 : 2200);
  };

  // ── ready ──────────────────────────────────────────────────────────────
  if (phase === 'ready') {
    return (
      <section className="blast-arena max-w-3xl p-5 sm:p-8">
        <div className="relative z-10">
          <p className="blast-eyebrow mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]"><Swords className="h-3.5 w-3.5" /> AI Royale</p>
          <h2 className="max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">Answer to power up, then send in the bots.</h2>
          <p className="blast-muted mt-3 max-w-lg text-sm leading-relaxed">Every right answer charges your energy. Spend it on cards to send AI bots across the bridge and knock down the other team’s towers.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs">
            <span className="blast-chip rounded-full px-3 py-2">{formatTime(MATCH_SECONDS)} match</span>
            <span className="blast-chip rounded-full px-3 py-2">Right answer = +1 energy</span>
            <span className="blast-chip rounded-full px-3 py-2">3 in a row = bonus</span>
            <span className="blast-chip rounded-full px-3 py-2">Topple the king to win</span>
          </div>
          <button type="button" onClick={start} className="blast-primary mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><Zap className="h-4 w-4" /> Start match</button>
        </div>
      </section>
    );
  }

  // ── ended ──────────────────────────────────────────────────────────────
  if (phase === 'ended' && result) {
    const label = result.winner === 'player' ? 'You won!' : result.winner === 'bot' ? 'The bot won' : 'It’s a draw';
    return (
      <section className="blast-arena max-w-3xl p-5 sm:p-8">
        <div className="relative z-10 mx-auto max-w-xl text-center">
          <Trophy className={`mx-auto mb-3 h-10 w-10 ${result.winner === 'player' ? 'rc-gold' : 'blast-muted'}`} strokeWidth={1.5} />
          <p className="blast-accent mb-2 text-xs font-semibold uppercase tracking-[0.2em]">Match over</p>
          <p className="mb-3 text-4xl font-semibold">{label}</p>
          <div className="mb-6 flex items-center justify-center gap-3 text-sm font-semibold">
            <span className="rc-chip rc-chip-you"><Crown className="h-4 w-4" /> You {result.you}</span>
            <span className="rc-chip rc-chip-bot"><Crown className="h-4 w-4" /> Bot {result.bot}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={start} className="blast-secondary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm transition-colors">
              <RotateCw className="h-3.5 w-3.5" />
              Play again
            </button>
            <button
              type="button"
              onClick={onComplete}
              disabled={complete}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm transition-colors ${complete ? 'blast-finish-complete cursor-default' : 'blast-primary'}`}
            >
              {complete ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
              {complete ? 'Mini-game complete' : 'Finish mini-game'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ── playing ────────────────────────────────────────────────────────────
  const question = quizOrder[quizIndex % quizOrder.length];
  const current = hud ?? snapshot(engineRef.current ?? createEngine());
  const selectedCard: RoyaleCard | null = selected !== null && current.hand[selected] ? getCard(current.hand[selected]) : null;
  const nextCard = getCard(current.next);
  const NextIcon = ICONS[nextCard.icon];
  const whole = Math.floor(current.energy);

  return (
    <div className="rc-shell">
      <div className="rc-layout">
        <div className="rc-arena-col">
          <div className="rc-topbar">
            <span className="rc-chip rc-chip-you"><Crown className="h-4 w-4" /> You {current.you}</span>
            <span className="rc-timer"><Timer className="h-4 w-4" /> {formatTime(current.time)}</span>
            <span className="rc-chip rc-chip-bot">Bot {current.bot} <Crown className="h-4 w-4" /></span>
          </div>

          <div ref={wrapRef} className="rc-arena">
            <canvas
              ref={canvasRef}
              className={`rc-canvas ${selectedCard ? 'rc-canvas-aim' : ''}`}
              role="img"
              aria-label="Battle arena. Pick a card, then tap your side of the field to send it in."
              onPointerMove={(event) => { hoverRef.current = toArena(event); }}
              onPointerLeave={() => { hoverRef.current = null; }}
              onClick={(event) => {
                const point = toArena(event);
                if (point) deploy(point.x, point.y);
              }}
            />
            {selectedCard && (
              <p className="rc-hint" aria-live="polite">
                {selectedCard.kind === 'troop' ? 'Tap your side of the field' : 'Tap where to cast it'}
              </p>
            )}
          </div>

          <div className="rc-tray">
            <div className="rc-energy-row">
              <span className="rc-energy-count"><Zap className="h-4 w-4" />{whole}</span>
              <div className="rc-energy" role="progressbar" aria-label="Energy" aria-valuemin={0} aria-valuemax={MAX_ENERGY} aria-valuenow={whole}>
                {Array.from({ length: MAX_ENERGY }, (_, i) => (
                  <span key={i} className="rc-energy-seg"><span style={{ width: `${Math.max(0, Math.min(1, current.energy - i)) * 100}%` }} /></span>
                ))}
              </div>
            </div>

            <div className="rc-hand">
              <div className="rc-next" title={`Next up: ${nextCard.name}`}>
                <span>Next</span>
                <span className="rc-next-icon" style={{ background: nextCard.color }}><NextIcon className="h-4 w-4" strokeWidth={2} /></span>
              </div>
              {current.hand.map((cardId, i) => {
                const card = getCard(cardId);
                const Icon = ICONS[card.icon];
                const affordable = card.cost <= current.energy;
                return (
                  <button
                    key={`${cardId}-${i}`}
                    type="button"
                    disabled={!affordable}
                    onClick={() => setSelected((value) => (value === i ? null : i))}
                    title={`${card.name}: ${card.description}`}
                    aria-pressed={selected === i}
                    className={`rc-card ${selected === i ? 'rc-card-selected' : ''}`}
                    style={{ '--card': card.color } as React.CSSProperties}
                  >
                    <span className="rc-card-cost"><Zap className="h-3 w-3" />{card.cost}</span>
                    <span className="rc-card-art"><Icon className="h-6 w-6" strokeWidth={2} /></span>
                    <span className="rc-card-name">{card.name}</span>
                  </button>
                );
              })}
            </div>

            {selectedCard?.kind === 'troop' && (
              <div className="rc-lanes">
                <button type="button" onClick={() => deploy(BRIDGE_X.left, PLAYER_MIN_Y + 14)}>Send down the left lane</button>
                <button type="button" onClick={() => deploy(BRIDGE_X.right, PLAYER_MIN_Y + 14)}>Send down the right lane</button>
              </div>
            )}
          </div>
        </div>

        <aside className="rc-panel">
          <div className="rc-panel-head">
            <p>Answer for energy</p>
            {streak > 0 && <span className="rc-streak"><Flame className="h-3.5 w-3.5" /> {streak} in a row</span>}
          </div>
          <p className="rc-question" key={quizIndex}>{question.prompt}</p>
          <div className="rc-choices">
            {question.choices.map((choice, i) => {
              const isCorrect = i === question.correctIndex;
              const isChosen = quizSelected === i;
              const showState = quizSelected !== null;
              return (
                <button
                  key={`${quizIndex}-${i}`}
                  type="button"
                  onClick={() => answer(i)}
                  disabled={showState}
                  data-state={showState ? (isCorrect ? 'right' : isChosen ? 'wrong' : 'idle') : 'idle'}
                  className="rc-choice"
                >
                  <span className="rc-choice-letter">{String.fromCharCode(65 + i)}</span>
                  <span>{choice}</span>
                  {showState && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                  {showState && isChosen && !isCorrect && <XCircle className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
          <div className="rc-feedback" aria-live="polite">
            {quizSelected !== null && (
              quizSelected === question.correctIndex
                ? <p className="rc-feedback-good">{reward ?? 'Nice!'}</p>
                : <p className="rc-feedback-bad">Not quite. {question.explanation}</p>
            )}
          </div>
          <p className="rc-tip">Tip: press 1–4 to pick a card.</p>
        </aside>
      </div>
    </div>
  );
}
