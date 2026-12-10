// The battle scene: a full-screen stage with the trainer and pet on one
// platform, the glitch on another, and a bottom sheet for spells and
// questions. All the game logic lives in lib/battle.ts (a pure reducer);
// this file only turns each turn's result into visuals: spell projectiles,
// impacts, screen shake, floating numbers and the victory / defeat beats.

import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Award, Music, Check, Coins, Crown, Droplets, Flame, Gift, Hammer, Heart, KeyRound, Lightbulb, LogOut, Maximize2, RotateCcw, Shield, ShieldHalf, Sparkles, Star, Swords, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { useArena, type BattleReward } from '../../arena/ArenaContext';
import { ELITE, ENEMY_BY_ID, MAX_TOKENS, RECHARGE_AMOUNT, SPELLS } from '../../arena/data/enemies';
import { RARITY_STYLE, ROLE_INFO, SPECIES_BY_ID, stageOf } from '../../arena/data/pets';
import { TOPICS } from '../../arena/data/topics';
import { getSource } from '../../data/sources';
import {
  METER_MAX,
  battleReducer,
  canCast,
  difficultyFor,
  initBattle,
  moveFor,
  phaseOf,
  type BattleConfig,
  type BattleState,
  type Intent,
  type TurnResult,
} from '../../arena/lib/battle';
import { pickQuestion } from '../../arena/lib/pick';
import { playSfx } from '../../arena/lib/sfx';
import { toggleFullscreen } from '../../arena/lib/fullscreen';
import { canElite, unlockHint } from '../../arena/lib/unlock';
import { useLearned } from '../../arena/useLearned';
import BattleBackdrop, { type Mood } from '../../arena/art/BattleBackdrop';
import { savedRegion } from '../../arena/world/region';
import { isFloater } from '../../arena/art/MonsterArt';
import FxCanvas, { type FxApi, type Pt } from '../../arena/fx/FxCanvas';
import MonsterArt from '../../arena/art/MonsterArt';
import PetArt from '../../arena/art/PetArt';
import TrainerArt from '../../arena/art/TrainerArt';
import { SPRITES_ON } from '../../arena/sprites/flag';
import { SPRITES } from '../../arena/sprites/manifest';
import { snapScale } from '../../arena/sprites/scale';
import { Chip, btnPrimary, btnSecondary } from '../../arena/ui';
import Book, { Page, Sigil, SpellDiagram, type Spread } from './BattleBook';
import { hasScene } from '../../arena/art/ArenaScene';
import type { Enemy, EnemyMove, SpellId } from '../../arena/types';

export default function ArenaBattle() {
  const { enemyId } = useParams();
  const [params] = useSearchParams();
  const { save } = useArena();
  const [attempt, setAttempt] = useState(0);
  const learned = useLearned();
  const enemy = enemyId ? ENEMY_BY_ID[enemyId] : undefined;
  const elite = params.get('elite') === '1';

  if (!enemy || save.pets.length === 0 || unlockHint(enemy, save.cleared, learned)) return <Navigate to="/arena" replace />;
  if (elite && !canElite(enemy, save.cleared)) return <Navigate to="/arena" replace />;
  return <Battle key={`${enemy.id}-${elite ? 'elite' : 'normal'}-${attempt}`} enemy={enemy} elite={elite} onRestart={() => setAttempt((a) => a + 1)} />;
}

const DIFF_LABEL = { easy: 'Easy question', medium: 'Medium question', hard: 'Hard question' } as const;
const SPELL_STYLE: Record<SpellId, { fx: string; fx2: string; hot: string; c1: string; c2: string; Icon: typeof Zap }> = {
  spark: { fx: '#3EEA80', fx2: '#5FF5E0', hot: '#B9FFE8', c1: '#2FD98A', c2: '#5FF5E0', Icon: Sparkles },
  bolt: { fx: '#5FD8FF', fx2: '#F5C84C', hot: '#FFFFFF', c1: '#3E9BFF', c2: '#F5C84C', Icon: Zap },
  nova: { fx: '#B26CFF', fx2: '#FFD76A', hot: '#FF5BD1', c1: '#D13FE0', c2: '#8B5CF6', Icon: Star },
};
/** Each spell's ink in the grimoire: verdigris, ink-blue and violet. */
const SPELL_INK: Record<SpellId, string> = { spark: '#2F7F6F', bolt: '#2D4F8F', nova: '#5B3A8C' };
const DIFF_SHORT = { easy: 'Easy', medium: 'Med', hard: 'Hard' } as const;

/** What each enemy move means, shown before the player picks an ability. */
const MOVE_INFO: Record<EnemyMove, { label: string; verb: string; tip: string; color: string; bg: string; tint: string; Icon: typeof Zap }> = {
  strike: { label: 'Strike', verb: 'strike', tip: 'A standard hit.', color: '#4F443D', bg: '#EDE8E4', tint: '#5B4A36', Icon: Swords },
  heavy: { label: 'Heavy', verb: 'wind up a heavy blow', tip: 'Hits hard. A right answer staggers it ×1.5.', color: '#9E3B2F', bg: '#FBE4DF', tint: '#8E2A2A', Icon: Hammer },
  guard: { label: 'Guard', verb: 'guard', tip: 'Pulse and Arc halved. Nova breaks it.', color: '#2F5E8A', bg: '#E1EDF8', tint: '#2D4F8F', Icon: ShieldHalf },
  drain: { label: 'Drain', verb: 'drain you', tip: 'Steals a charge. A miss heals it.', color: '#6B3E96', bg: '#EFE5F8', tint: '#5B3A8C', Icon: Droplets },
};
const ELITE_AURA = 'radial-gradient(circle, rgba(138, 91, 184, 0.5), transparent 66%)';

type Floater = { id: number; x: number; y: number; text: string; color: string; big?: boolean };

// Turn timeline: answer -> the question shows right/wrong briefly and closes ->
// the attack plays on the clear stage -> a short pause -> the explanation card.
const REVEAL_MS = 450;
const CARD_DELAY_MS = 450;

/** How long the on-stage exchange takes (your move, then the enemy's), so the explanation can wait for it. */
function attackDuration(turn: TurnResult): number {
  if (!turn.correct) return turn.enemyHeal > 0 ? 2400 : 1900;
  let main = 700;
  if (turn.intent.kind === 'spell') {
    main = (turn.intent.spell === 'nova' ? 1640 : turn.intent.spell === 'bolt' ? 960 : 760) + (turn.assist?.startsWith('Pet strike') ? 900 : turn.assist ? 600 : 0);
  }
  return main + (turn.enemyActed ? 250 + 1300 : 200);
}

function Orbs({ filled, total, color, label }: { filled: number; total: number; color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`${label}: ${filled} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="plate-stud" style={i < filled ? { background: color, borderColor: '#2A1E14' } : undefined} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Health as ink in a vial: the ghost segment trails the real value so a hit reads as the ink draining. */
function HpBar({ value, max, label, kind, tall = false }: { value: number; max: number; label: string; kind: 'player' | 'enemy'; tall?: boolean }) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  const fill = kind === 'player' ? (pct > 25 ? '#2F6B4A' : '#8E2A2A') : '#8E2A2A';
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} className={`plate-track relative w-full overflow-hidden ${tall ? 'h-4' : 'h-3'}`}>
      <div className="absolute inset-y-0 left-0 bg-[#D9B86A] transition-[width] delay-300 duration-700 ease-out motion-reduce:transition-none" style={{ width: `${pct}%` }} />
      <div className="absolute inset-y-0 left-0 transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${pct}%`, background: fill }} />
    </div>
  );
}

function Battle({ enemy, elite, onRestart }: { enemy: Enemy; elite: boolean; onRestart: () => void }) {
  const { save, activePet, trainer, finishBattle, toggleSound, toggleMusic } = useArena();
  const learned = useLearned();
  const reduce = !!useReducedMotion();

  const [petSnap] = useState(activePet);
  const [cfg] = useState<BattleConfig>(() => {
    const species = activePet ? SPECIES_BY_ID[activePet.speciesId] : null;
    return {
      enemy,
      petRole: species?.role ?? null,
      petTopic: species?.topic ?? null,
      trainerLevel: trainer.level,
      // An Elite is a rematch for rewards, never a rescue.
      guardsPet: !elite && enemy.kind === 'regular' && !!enemy.rescueSpeciesId && !save.pets.some((p) => p.speciesId === enemy.rescueSpeciesId),
      elite,
    };
  });
  const [state, dispatch] = useReducer(battleReducer, cfg, initBattle);
  const [reward, setReward] = useState<BattleReward | null>(null);

  // Visual state (nothing here affects the rules)
  const [scene, setScene] = useState({ w: 1200, h: 720 });
  // The arena comes from where the fight started on the map, not from the drifter.
  const [region] = useState(savedRegion);
  const [shown, setShown] = useState({ enemyHp: state.enemyHp, playerHp: state.playerHp });
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [hurtEnemy, setHurtEnemy] = useState(false);
  const [hurtPlayer, setHurtPlayer] = useState(false);
  const [casting, setCasting] = useState(false);
  const [lunge, setLunge] = useState(0);
  const [lunging, setLunging] = useState(false);
  const shakeCtl = useAnimationControls();
  const [flash, setFlash] = useState<{ id: number; color: string } | null>(null);
  const [petHop, setPetHop] = useState(0);
  const [petDash, setPetDash] = useState(0);
  const [knock, setKnock] = useState({ n: 0, power: 0 });
  const [charging, setCharging] = useState(false);
  const [dim, setDim] = useState(false);
  const [reticle, setReticle] = useState<{ id: number } | null>(null);
  const [runeRing, setRuneRing] = useState<{ id: number; color: string } | null>(null);
  const [vanish, setVanish] = useState(false);
  // The spell book stays closed until you choose to attack.
  const [opened, setOpened] = useState(false);
  const [previewSpell, setPreviewSpell] = useState<SpellId>('spark');
  const [showResult, setShowResult] = useState(false);
  const [intro, setIntro] = useState(true);
  const [ribbon, setRibbon] = useState<string | null>(null);
  // Hit-stop: the struck sprite holds a white impact frame while the particles freeze.
  const [impactOn, setImpactOn] = useState<'enemy' | 'player' | null>(null);
  // After an answer: reveal the result on the question card, hide the pop-up so the attack
  // is visible on the stage, then show the explanation card.
  const [fbStage, setFbStage] = useState<'reveal' | 'hidden' | 'card'>('card');
  const fbTimers = useRef<number[]>([]);

  const sceneRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<FxApi>(null);
  const finished = useRef(false);
  const idRef = useRef(1);
  const timers = useRef<number[]>([]);
  const lastPhase = useRef(1);
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});

  const later = (ms: number, fn: () => void) => {
    if (reduce) {
      fn();
      return;
    }
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => () => fbTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const skipToCard = () => {
    fbTimers.current.forEach((t) => window.clearTimeout(t));
    fbTimers.current = [];
    setFbStage('card');
  };
  // A layout effect, so the explanation card never flashes before the reveal stage starts.
  useLayoutEffect(() => {
    if (state.phase !== 'feedback') return;
    fbTimers.current.forEach((t) => window.clearTimeout(t));
    fbTimers.current = [];
    if (reduce) {
      setFbStage('card');
      return;
    }
    setFbStage('reveal');
    fbTimers.current.push(
      window.setTimeout(() => setFbStage('hidden'), REVEAL_MS),
      window.setTimeout(() => setFbStage('card'), REVEAL_MS + (state.turn ? attackDuration(state.turn) : 1200) + CARD_DELAY_MS),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.turnCount]);

  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScene({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setScene({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // ── Layout ──
  // The bottom sheet covers the lower part of the screen, so the stage lives above it.
  const boss = enemy.kind === 'boss';
  // The stage fills the whole screen. Programs, questions and explanations all pop up over it.
  const reserve = 0;
  const U = Math.max(260, scene.h - reserve);
  const S = Math.min(U * 0.6, scene.w * 0.5);
  // Everyone shares one pixel size, so art never mixes crisp and chunky pixels.
  const k = snapScale(S * 0.66, 128);
  const es = SPRITES_ON ? (enemy.kind === 'regular' ? 128 : 144) * k : S * (boss ? 0.8 : 0.66);
  const hero = SPRITES_ON && 'hero-battle' in SPRITES;
  const tw = SPRITES_ON ? (hero ? 108 : 64) * k : S * 0.38;
  const th = SPRITES_ON ? (hero ? 154 : 96) * k : (tw * 124) / 104;
  const pw = SPRITES_ON ? 64 * k : S * 0.3;
  // Sprites stand either side of the ability menu; on tall screens they sit above it.
  const tall = scene.h > scene.w;
  // With the region arenas, everyone's feet (bottom-centre) stand on the open ground in the lower third: groundY is 80% of the
  // screen height. The wizard is left of centre, the enemy right (clear of the Retreat and audio buttons), and the pet a little
  // in front and further left, so it is not clipped by the screen edge.
  const groundY = scene.h * 0.8;
  const arena = SPRITES_ON && (hasScene(region) || `arena-${region}` in SPRITES);
  const enemyFeet: Pt = arena ? { x: scene.w * 0.79, y: groundY } : SPRITES_ON ? { x: scene.w * (tall ? 0.72 : 0.84), y: U * (tall ? 0.42 : 0.58) } : { x: scene.w * 0.8, y: U * 0.56 };
  const trainerFeet: Pt = arena ? { x: scene.w * 0.19, y: groundY } : SPRITES_ON ? { x: scene.w * (tall ? 0.34 : 0.17), y: U * (tall ? 0.56 : 0.66) } : { x: scene.w * 0.22, y: U * 0.86 };
  // The pet stands behind the trainer, on the far side from the pop-ups.
  const petFeet: Pt = arena ? { x: scene.w * 0.1, y: scene.h * 0.83 } : { x: trainerFeet.x - tw * (SPRITES_ON ? 1.05 : 0.95), y: U * (SPRITES_ON ? (tall ? 0.57 : 0.67) : 0.89) };
  // Floating and flying drifters hover above the ground; their shadow stays on it.
  const hover = arena && isFloater(enemy.id) ? 30 : 0;
  // The ability menu is kept between the two fighters when the screen is wide enough, so it never hides their feet.
  const enemyBottom = SPRITES[`enemy-${enemy.id}-battle`]?.ink?.[1] ?? 0.94;       // where the drawing's feet sit in its frame
  const enemyCenter: Pt = { x: enemyFeet.x, y: enemyFeet.y - es * 0.45 };
  const hand = SPRITES[hero ? 'hero-battle' : 'player-battle-body'].hand;
  const wand: Pt = SPRITES_ON && hand ? { x: trainerFeet.x + tw * (hand.x - 0.5), y: trainerFeet.y - th * (1 - hand.y) } : { x: trainerFeet.x + tw * 0.41, y: trainerFeet.y - th * 0.53 };
  const trainerCenter: Pt = { x: trainerFeet.x, y: trainerFeet.y - th * 0.5 };
  const petCenter: Pt = { x: petFeet.x, y: petFeet.y - pw * 0.45 };
  const mood: Mood = boss ? 'boss' : enemy.kind === 'miniboss' ? 'dusk' : 'day';

  const phase = phaseOf(state);
  // The enemy's move for the coming answer: what the player is playing against.
  const nextMove = moveFor(state);
  const move = MOVE_INFO[nextMove];
  const telegraph = !intro && (state.phase === 'menu' || state.phase === 'question');
  const species = petSnap ? SPECIES_BY_ID[petSnap.speciesId] : null;

  // ── Effects ──
  const addFloater = (p: Pt, text: string, color: string, big = false) => {
    const id = idRef.current++;
    setFloaters((f) => [...f, { id, x: p.x, y: p.y, text, color, big }]);
    later(1200, () => setFloaters((f) => f.filter((x) => x.id !== id)));
  };
  const doShake = (amp: number, zoom = 0) => {
    if (reduce) return;
    void shakeCtl.start({
      x: [0, -amp, amp, -amp * 0.6, amp * 0.6, 0],
      y: [0, amp * 0.5, -amp * 0.5, amp * 0.3, 0, 0],
      scale: zoom > 0 ? [1, 1 + zoom, 1 + zoom * 0.4, 1] : 1,
      transition: { duration: 0.45 },
    });
  };
  const doFlash = (color: string) => setFlash({ id: idRef.current++, color });
  /** Freeze for a beat on contact, then let the shake go: the hit lands instead of sliding past. */
  const impact = (target: 'enemy' | 'player', ms: number, shake: number, zoom = 0) => {
    if (reduce) return;
    fxRef.current?.freeze(ms);
    setImpactOn(target);
    later(ms, () => {
      setImpactOn(null);
      doShake(shake, zoom);
    });
  };

  const runTurnFx = (turn: TurnResult) => {
    const fx = fxRef.current;
    const snd = save.sound;
    const intent = turn.intent;
    const petStrike = !!turn.assist?.startsWith('Pet strike');

    // Shared bits of the choreography
    const hitEnemy = (power: number) => {
      setHurtEnemy(true);
      later(power > 1 ? 480 : 340, () => setHurtEnemy(false));
      setKnock((k) => ({ n: k.n + 1, power: es * 0.05 * power }));
    };
    const lockOn = (color: string) => {
      setReticle({ id: idRef.current++ });
      setRuneRing({ id: idRef.current++, color });
      later(1000, () => {
        setReticle(null);
        setRuneRing(null);
      });
    };

    /**
     * The enemy's turn, played after yours: it winds up with a flash, lunges at the wizard and hits with knockback and a damage
     * number. `t0` is when it starts; a fizzled spell gets a longer wind-up so the miss reads first.
     */
    const enemyTurn = (t0: number, afterMiss: boolean) => {
      const wind = afterMiss ? 380 : 0;
      const heavy = turn.move === 'heavy';
      const graze = turn.move === 'guard';
      later(t0 + wind, () => {
        setCharging(true);
        playSfx(heavy ? 'windup' : 'cast', snd);
        fx?.converge(enemyCenter, heavy ? MOVE_INFO.heavy.color : '#E7D9FF', heavy ? 40 : 24, es * (heavy ? 0.8 : 0.62), 0.5);
        if (heavy) fx?.ring(enemyCenter, MOVE_INFO.heavy.color, es * 0.6, 0.5);
      });
      later(t0 + wind + 520, () => {
        setCharging(false);
        setLunge((n) => n + 1);
        setLunging(true);
        later(550, () => setLunging(false));
        playSfx('whoosh', snd);
      });
      later(t0 + wind + 850, () => {
        if (turn.blocked) {
          playSfx('shield', snd);
          fx?.ring(trainerCenter, '#BBF7D2', 140, 0.7);
          later(120, () => fx?.ring(trainerCenter, '#fff', 200, 0.6));
          fx?.burst(trainerCenter, { color: ['#BBF7D2', '#fff'], count: 26, speed: 260, size: 4.5, gravity: 0 });
          addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.35 }, 'Blocked!', '#BBF7D2', true);
        } else {
          const hue = heavy ? '#FF8A6B' : '#D9C2FF';
          playSfx(heavy ? 'slam' : graze ? 'clank' : 'boom', snd);
          fx?.burst(trainerCenter, { color: [hue, '#FFE9B0', '#fff'], count: heavy ? 34 : graze ? 8 : 18, speed: heavy ? 480 : 380, size: 3.5, gravity: 200, angle: -0.7, spread: 0.9 });
          fx?.burst(trainerCenter, { color: [hue, '#fff'], count: heavy ? 20 : 12, speed: 260, size: 3.5, gravity: 120, life: 0.8 });
          fx?.ring(trainerCenter, hue, heavy ? 190 : 140, 0.5);
          if (!graze) later(130, () => fx?.ring(trainerCenter, '#E7D9FF', heavy ? 300 : 220, 0.6));
          setHurtPlayer(true);
          later(450, () => setHurtPlayer(false));
          impact('player', heavy ? 140 : graze ? 40 : 70, heavy ? 22 : graze ? 5 : 13, heavy ? 0.04 : 0.02);
          doFlash(heavy ? '#E8A595' : '#8F7BC9');
          addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.35 }, `-${turn.enemyDamage}`, heavy ? '#FF8A6B' : '#FFD2C8', !graze);
          if (graze) later(140, () => addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.75 }, 'Graze', '#DCD4CE'));
          else if (turn.braced) later(140, () => addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.75 }, 'Braced', '#84F1AE'));
        }
        setShown((sh) => ({ ...sh, playerHp: state.playerHp }));
      });
      // Drain: a stream of charge flows from the trainer back into the enemy.
      if (turn.move === 'drain' && (turn.enemyHeal > 0 || turn.tokenLoss > 0)) {
        later(t0 + wind + 1250, () => {
          playSfx('drain', snd);
          fx?.beam(trainerCenter, enemyCenter, MOVE_INFO.drain.color, 0.5, 10);
          fx?.converge(enemyCenter, '#C9A8EA', 26, es * 0.5, 0.5);
          later(450, () => {
            fx?.rise(enemyCenter, '#C9A8EA', 18);
            if (turn.enemyHeal > 0) addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.5 }, `+${turn.enemyHeal}`, '#C9A8EA', true);
            setShown((sh) => ({ ...sh, enemyHp: state.enemyHp }));
          });
        });
      }
      if (turn.tokenLoss > 0) later(t0 + wind + 1100, () => addFloater({ x: scene.w * 0.5, y: U * 0.2 }, 'Charge stolen!', '#DCD4CE'));
    };

    // When the wizard's own move is over (the enemy answers after this).
    let mainEnd = 0;

    if (turn.correct) {
      if (intent.kind === 'spell') {
        const st = SPELL_STYLE[intent.spell];
        const crit = turn.bonuses.length >= 2;
        const baseDmg = turn.playerDamage - (petStrike ? 15 : 0);
        const hpAfterMain = Math.max(0, state.enemyHp + (petStrike ? 15 : 0));
        // Damage number, bonus callouts and the health bar, all at the moment of impact.
        const showDamage = () => {
          addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.25 }, `-${baseDmg}`, intent.spell === 'nova' ? '#FFD76A' : intent.spell === 'bolt' ? '#8FE8FF' : '#84F1AE', true);
          if (crit) {
            later(120, () => addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.8 }, 'CRITICAL!', '#FFD76A', true));
            fx?.ring(enemyCenter, '#FFD76A', 210, 0.6);
            doShake(7, 0.02);
          }
          turn.bonuses.forEach((b, k) =>
            later(160 + k * 170, () => addFloater({ x: enemyCenter.x + (k % 2 ? 1 : -1) * es * 0.32, y: enemyCenter.y - es * 0.55 - k * 26 }, `${b.split(' ')[0].toUpperCase()}!`, '#3EEA80')),
          );
          setShown((sh) => ({ ...sh, enemyHp: hpAfterMain }));
          const top = { x: enemyCenter.x, y: enemyCenter.y - es * 0.95 };
          if (turn.guarded) {
            playSfx('clank', snd);
            fx?.ring(enemyCenter, MOVE_INFO.guard.color, es * 0.55, 0.5);
            later(80, () => addFloater(top, 'GUARDED', '#B9D6F2', true));
          } else if (turn.guardBroken) {
            playSfx('shatter', snd);
            fx?.burst(enemyCenter, { color: ['#B9D6F2', '#fff', MOVE_INFO.guard.color], count: 36, speed: 420, size: 5, gravity: 420, life: 0.9, shape: 'confetti' });
            fx?.ring(enemyCenter, '#B9D6F2', es * 0.7, 0.55);
            later(80, () => addFloater(top, 'GUARD BREAK!', '#B9D6F2', true));
          } else if (turn.move === 'heavy') {
            playSfx('stagger', snd);
            later(80, () => addFloater(top, 'STAGGERED!', '#F5B7A8', true));
          }
        };

        setCasting(true);
        playSfx('cast', snd);
        lockOn(st.fx);

        if (intent.spell === 'spark') {
          // Pulse: the wizard thrusts the lantern staff, one fast emerald-cyan bolt streaks across, and it ends in a crisp spark burst.
          fx?.burst(wand, { color: [st.fx, st.fx2, '#fff'], count: 14, speed: 160, size: 3.5, gravity: -20, life: 0.4 });
          fx?.ring(wand, st.fx2, 54, 0.3);
          later(120, () => {
            playSfx('whoosh', snd);
            fx?.beam(wand, enemyCenter, st.fx2, 0.2, 7);
            fx?.projectile(wand, enemyCenter, { color: st.fx, size: 13, duration: 0.2, arc: 10 }, () => {
              fx?.burst(enemyCenter, { color: [st.fx, st.fx2, '#fff'], count: 34, speed: 420, size: 3.5, gravity: 220, life: 0.6, shape: 'star' });
              fx?.burst(enemyCenter, { color: ['#fff', st.fx2], count: 14, speed: 300, size: 3, gravity: 120, life: 0.45 });
              fx?.ring(enemyCenter, st.fx, 120, 0.35);
              playSfx('hit', snd);
              hitEnemy(1);
              impact('enemy', 60, 6);
              showDamage();
            });
          });
          later(620, () => setCasting(false));
          mainEnd = 760;
        } else if (intent.spell === 'bolt') {
          // Arc: the staff goes up, then jagged cyan-and-gold lightning arcs down onto the enemy with an electric shockwave.
          fx?.converge(wand, st.fx2, 22, 90, 0.34);
          later(340, () => {
            playSfx('zap', snd);
            fx?.bolt({ x: enemyCenter.x - es * 0.1, y: -20 }, enemyCenter, st.fx);
            fx?.bolt(wand, enemyCenter, st.fx2);
            later(70, () => fx?.bolt({ x: enemyCenter.x + es * 0.12, y: -20 }, enemyCenter, '#fff'));
            later(140, () => fx?.bolt(wand, enemyCenter, st.fx));
            later(110, () => {
              fx?.burst(enemyCenter, { color: [st.fx, st.fx2, '#fff'], count: 40, speed: 380, size: 4, gravity: 220, life: 0.7, shape: 'star' });
              fx?.ring(enemyCenter, st.fx, 170, 0.5);
              later(90, () => fx?.ring(enemyCenter, st.fx2, 240, 0.55));
              playSfx('hit', snd);
              hitEnemy(1.4);
              impact('enemy', 80, 9, 0.015);
              doFlash('#E6FAFF');
              showDamage();
            });
          });
          later(820, () => setCasting(false));
          mainEnd = 960;
        } else {
          // Nova: a brief charge-up with the backdrop dimmed, then a cosmic violet-and-gold star-burst on the enemy.
          setDim(true);
          fx?.converge(wand, st.fx2, 40, 190, 0.68);
          fx?.ring(wand, st.fx, 120, 0.62);
          later(140, () => fx?.converge(enemyCenter, st.fx, 22, es * 0.6, 0.55));
          later(760, () => {
            setDim(false);
            playSfx('whoosh', snd);
            fx?.projectile(wand, enemyCenter, { color: st.fx2, size: 28, duration: 0.45, arc: 150 }, () => {
              fx?.burst(enemyCenter, { color: [st.fx, st.fx2, '#fff', st.hot], count: 90, speed: 520, size: 6, gravity: 140, life: 1, shape: 'star' });
              fx?.burst(enemyCenter, { color: ['#fff', st.fx2], count: 26, speed: 400, size: 5, gravity: 200, life: 1 });
              for (let i = 0; i < 10; i += 1) {
                const a = (i / 10) * Math.PI * 2;
                fx?.beam(enemyCenter, { x: enemyCenter.x + Math.cos(a) * es * 0.85, y: enemyCenter.y + Math.sin(a) * es * 0.85 }, i % 2 ? st.fx2 : st.fx, 0.5, i % 2 ? 7 : 11);
              }
              fx?.ring(enemyCenter, st.fx2, 240, 0.7);
              later(110, () => fx?.ring(enemyCenter, '#fff', 320, 0.7));
              later(240, () => fx?.ring(enemyCenter, st.fx, 420, 0.85));
              playSfx('boom', snd);
              hitEnemy(2.6);
              impact('enemy', 140, 19, 0.055);
              doFlash('#F1E6FF');
              showDamage();
            });
          });
          later(1500, () => setCasting(false));
          mainEnd = 1640;
        }

        // The pet dashes in for its own strike once the main attack has landed.
        if (petStrike) {
          later(mainEnd + 250, () => {
            setPetDash((n) => n + 1);
            playSfx('whoosh', snd);
            later(260, () => {
              fx?.burst(enemyCenter, { color: ['#1FB85A', '#fff'], count: 24, speed: 300, size: 4, gravity: 300 });
              fx?.ring(enemyCenter, '#1FB85A', 120, 0.5);
              playSfx('hit', snd);
              hitEnemy(1);
              doShake(6);
              addFloater({ x: enemyCenter.x + es * 0.18, y: enemyCenter.y + es * 0.02 }, '-15', '#1FB85A');
              setShown((sh) => ({ ...sh, enemyHp: state.enemyHp }));
            });
          });
          mainEnd += 900;
        }
      } else {
        playSfx('coin', snd);
        fx?.converge(trainerCenter, '#3EEA80', 26, 130, 0.45);
        later(380, () => {
          fx?.rise(trainerCenter, '#3EEA80', 22);
          fx?.ring(trainerCenter, '#3EEA80', 100, 0.55);
          addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.5 }, `+${turn.tokenGain} charge`, '#3EEA80');
        });
        mainEnd = 700;
      }

      if (intent.kind !== 'spell') setShown((sh) => ({ ...sh, enemyHp: state.enemyHp }));

      // Non-damage pet assists
      if (turn.assist && !petStrike) {
        later(intent.kind === 'spell' ? 900 : 700, () => {
          setPetHop((n) => n + 1);
          if (turn.assist === 'Pet heal') {
            playSfx('levelup', snd);
            fx?.rise(trainerCenter, '#84F1AE', 26);
            addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.4 }, `+${turn.heal}`, '#84F1AE', true);
            setShown((sh) => ({ ...sh, playerHp: state.playerHp }));
          } else if (turn.assist === 'Pet shield raised') {
            playSfx('shield', snd);
            fx?.ring(trainerCenter, '#BBF7D2', 120, 0.7);
            fx?.burst(trainerCenter, { color: ['#BBF7D2', '#fff'], count: 20, speed: 200, size: 4, gravity: 0 });
          } else {
            playSfx('select', snd);
            fx?.rise(petCenter, '#BBF7D2', 16);
          }
        });
      }
      // Then the enemy takes its turn, unless that attack just ended the fight.
      if (turn.enemyActed) enemyTurn(mainEnd + 250, false);
    } else {
      // Wrong answer: the ability fizzles, then the enemy takes its turn.
      playSfx('miss', snd);
      setCasting(true);
      fx?.burst(wand, { color: ['#8A8178', '#B9B1A6'], count: 14, speed: 90, size: 9, gravity: -20, life: 0.8, shape: 'smoke' });
      fx?.burst(wand, { color: ['#968A81', '#DCD4CE'], count: 8, speed: 140, size: 3.5, gravity: 120, life: 0.6 });
      later(320, () => setCasting(false));
      enemyTurn(0, true);
    }
  };

  // Fire the visuals once per answered turn.
  useEffect(() => {
    const turn = state.turn;
    if (!turn) return;
    // The question card shows right/wrong, closes, and only then does the attack play.
    later(REVEAL_MS, () => runTurnFx(turn));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.turn?.id]);

  // Boss phase changes get a ribbon, a rumble and a flash.
  useEffect(() => {
    if (phase > lastPhase.current && enemy.kind !== 'regular') {
      setRibbon(phase === 3 ? 'RAGE! It hits much harder!' : boss ? 'Phase 2: tougher questions!' : 'It’s getting angry!');
      playSfx('boom', save.sound);
      doShake(14);
      doFlash('#968A81');
      later(2600, () => setRibbon(null));
    }
    lastPhase.current = phase;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Intro banner
  useEffect(() => {
    playSfx(elite ? 'elite' : 'encounter', save.sound);
    const id = window.setTimeout(() => setIntro(false), reduce ? 600 : 1700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Settle the battle exactly once, then play the finishing beat.
  useEffect(() => {
    if ((state.phase === 'won' || state.phase === 'lost') && !finished.current) {
      finished.current = true;
      setShown({ enemyHp: state.enemyHp, playerHp: state.playerHp });
      setReward(
        finishBattle({ enemyId: enemy.id, won: state.phase === 'won', rescued: state.rescued, history: state.history, askedIds: state.asked, elite }),
      );
      const fx = fxRef.current;
      if (state.phase === 'won') {
        later(500, () => {
          // It runs away: it bolts off to the right and fades, in a puff of dust.
          setVanish(true);
          fx?.burst(enemyCenter, { color: ['#E7D9FF', '#fff', '#B9A6E8'], count: 36, speed: 300, size: 7, gravity: -10, life: 0.9, shape: 'smoke' });
          playSfx(state.rescued ? 'rescue' : 'fanfare', save.sound);
          fx?.confetti();
        });
        later(1700, () => setShowResult(true));
      } else {
        doShake(8);
        later(900, () => setShowResult(true));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  // ── Actions ──
  const act = (intent: Intent) => {
    if (state.phase !== 'menu') return;
    if (intent.kind === 'spell' && !canCast(state, intent.spell)) return;
    if (intent.kind === 'recharge' && state.tokens >= MAX_TOKENS) return;
    const served = pickQuestion({
      enemy,
      difficulty: difficultyFor(intent, state),
      stats: save.topicStats,
      avoid: new Set([...state.asked, ...save.recentQuestionIds]),
      learned,
    });
    playSfx('select', save.sound);
    dispatch({ type: 'ask', intent, served });
  };
  const answer = (index: number) => {
    if (state.phase === 'question') dispatch({ type: 'answer', index });
  };

  keyHandler.current = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (state.phase === 'menu') {
      if (key === 'escape' && opened) {
        setOpened(false);
        return;
      }
      if (!opened && !intro && (key === 'a' || key === 'enter' || key === ' ')) {
        e.preventDefault();
        setOpened(true);
      } else if (key === '1') act({ kind: 'spell', spell: 'spark' });
      else if (key === '2') act({ kind: 'spell', spell: 'bolt' });
      else if (key === '3') act({ kind: 'spell', spell: 'nova' });
      else if (key === '4') act({ kind: 'recharge' });
    } else if (state.phase === 'question') {
      if (['1', '2', '3', '4'].includes(key)) answer(Number(key) - 1);
      else if (key === 'h') dispatch({ type: 'hint' });
    } else if (state.phase === 'feedback' && fbStage !== 'card' && (key === 'enter' || key === ' ' || key === 'escape')) {
      e.preventDefault();
      skipToCard();
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const target = showResult ? document.querySelector<HTMLElement>('[data-result] [data-autofocus]') : panelRef.current?.querySelector<HTMLElement>('[data-autofocus]');
    target?.focus({ preventScroll: true });
  }, [state.phase, state.turnCount, showResult, fbStage, opened]);

  // The grimoire: which spread is open, and what is written on its pages.
  const spread: Spread | null =
    state.phase === 'menu' && !intro
      ? 'menu'
      : (state.phase === 'question' || (state.phase === 'feedback' && fbStage === 'reveal')) && state.served && state.intent
        ? 'question'
        : state.phase === 'feedback' && fbStage === 'card' && state.turn && state.served
          ? 'result'
          : null;

  const preview = SPELLS.find((spell) => spell.id === previewSpell)!;
  const menuPages = (
    <>
      <Page side="left">
        <p className="grim-label">Spells</p>
        <ul className="grim-list">
          {SPELLS.map((spell, i) => {
            const ok = canCast(state, spell.id);
            const firstOk = SPELLS.findIndex((sp) => canCast(state, sp.id)) === i;
            const ink = SPELL_INK[spell.id];
            const note = !ok ? `needs ${spell.cost}` : nextMove === 'guard' ? (spell.id === 'nova' ? 'breaks guard' : 'guarded ×0.5') : nextMove === 'heavy' ? 'stagger ×1.5' : '';
            return (
              <li key={spell.id}>
                <button
                  type="button"
                  disabled={!ok}
                  data-autofocus={firstOk ? '' : undefined}
                  aria-keyshortcuts={String(i + 1)}
                  onClick={() => act({ kind: 'spell', spell: spell.id })}
                  onPointerEnter={() => setPreviewSpell(spell.id)}
                  onFocus={() => setPreviewSpell(spell.id)}
                  className="grim-spell"
                  style={{ '--ink': ink } as React.CSSProperties}
                >
                  <span className="grim-sigil"><Sigil spell={spell.id} /></span>
                  <span className="min-w-0 text-left">
                    <span className="grim-spell-name">{spell.name}</span>
                    <span className="grim-meta">
                      {spell.cost === 0 ? 'Free' : <span role="img" aria-label={`Costs ${spell.cost} charge`} className="inline-flex items-center gap-0.5">{Array.from({ length: spell.cost }, (_, k) => <span key={k} className="grim-stud" aria-hidden="true" />)}</span>}
                      <span aria-hidden="true">·</span> {DIFF_SHORT[spell.difficulty]}{note && <span> · {note}</span>}
                    </span>
                  </span>
                  <span className="grim-dmg">{spell.damage}<span className="grim-damage-label">damage</span></span>
                  <span className="grim-key" aria-hidden="true">{i + 1}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Page>
      <Page side="right">
        <div className="grim-preview" style={{ '--ink': SPELL_INK[previewSpell] } as React.CSSProperties}>
          <SpellDiagram spell={previewSpell} />
          <span className="grim-preview-name">{preview.name}</span>
          <p className="grim-note">{preview.blurb}</p>
        </div>
        <div className="grim-rule" />
        <p className="grim-move" style={{ color: move.tint }}><move.Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> <span>{enemy.name} · {move.label}</span></p>
        <p className="grim-note">{move.tip}</p>
        <div className="grim-rule" />
        <button type="button" className="grim-btn" disabled={state.tokens >= MAX_TOKENS} aria-keyshortcuts="4" onClick={() => act({ kind: 'recharge' })}>
          <Zap className="h-4 w-4" aria-hidden="true" /> Recharge +{RECHARGE_AMOUNT}{nextMove === 'guard' ? ' · safe now' : ''} <span className="grim-key" aria-hidden="true">4</span>
        </button>
        <div className="mt-2 flex items-center gap-2"><span className="grim-label !mb-0">Charge</span><Orbs filled={state.tokens} total={MAX_TOKENS} color="#B8893A" label="Charge" /></div>
        <p className="grim-fine">Choose a spell, then answer to cast</p>
      </Page>
    </>
  );

  const questionPages =
    spread === 'question' && state.served && state.intent ? (
      <>
        <Page side="left">
          <p className="grim-label">{TOPICS[state.served.q.topic].label} · {intentLabel(state)}</p>
          <h2 className="grim-q">{state.served.q.prompt}</h2>
          {state.phase === 'question' && (state.hintAvailable || state.freeFifty) && state.eliminated.length === 0 && (
            <button type="button" className="grim-link" aria-keyshortcuts="h" onClick={() => dispatch({ type: 'hint' })}>
              <Lightbulb className="h-4 w-4" aria-hidden="true" /> Cross out two wrong answers (H)
            </button>
          )}
          {state.phase === 'feedback' && <p className="sr-only" role="status">{feedbackHeadline(state, enemy)}</p>}
        </Page>
        <Page side="right">
          <ul className="grim-list">
            {state.served.order.map((originalIndex, i) => {
              const text = state.served!.q.choices[originalIndex];
              const isCorrect = i === state.served!.correctDisplay;
              const isChosen = state.selected === i;
              const eliminated = state.eliminated.includes(i);
              const reveal = state.phase === 'feedback';
              const firstLive = state.served!.order.findIndex((_, k) => !state.eliminated.includes(k)) === i;
              const tone = reveal ? (isCorrect ? 'grim-answer-right' : isChosen ? 'grim-answer-wrong' : 'grim-answer-dim') : '';
              return (
                <li key={i}>
                  <button
                    type="button"
                    disabled={reveal || eliminated}
                    data-autofocus={!reveal && firstLive ? '' : undefined}
                    aria-keyshortcuts={String(i + 1)}
                    onClick={() => answer(i)}
                    className={`grim-answer ${tone} ${eliminated ? 'grim-answer-out' : ''}`}
                  >
                    <span className="grim-num">{reveal && isCorrect ? <Check className="h-4 w-4" aria-hidden="true" /> : reveal && isChosen ? <X className="h-4 w-4" aria-hidden="true" /> : i + 1}</span>
                    <span>
                      {text}
                      {reveal && isCorrect && <span className="sr-only"> (correct answer)</span>}
                      {reveal && isChosen && !isCorrect && <span className="sr-only"> (your answer, incorrect)</span>}
                      {eliminated && <span className="sr-only"> (crossed out)</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Page>
      </>
    ) : null;

  const resultPages =
    spread === 'result' && state.turn && state.served ? (
      <>
        <Page side="left">
          <p className="grim-label" style={{ color: state.turn.correct ? '#2F6B4A' : '#8E2A2A' }}>{state.turn.correct ? 'Nice' : 'Not quite'}</p>
          <h2 role="status" className="grim-q">{feedbackHeadline(state, enemy)}</h2>
          {state.turn.bonuses.length > 0 && <p className="grim-note">{state.turn.bonuses.join(' · ')}</p>}
          {state.turn.assist && <p className="grim-note">{state.turn.assist}</p>}
          {state.turn.tokenLoss > 0 && <p className="grim-note">{enemy.name} stole a charge</p>}
          {state.turn.enemyHeal > 0 && <p className="grim-note">It drained {state.turn.enemyHeal} health back</p>}
        </Page>
        <Page side="right">
          <p className="grim-label">Correct answer</p>
          <p className="grim-answer-text">{state.served.q.choices[state.served.q.correctIndex]}</p>
          <p className="grim-body">{state.served.q.explanation}</p>
          <SourceLine id={state.served.q.sourceId} />
          <button type="button" data-autofocus="" className="grim-seal" onClick={() => dispatch({ type: 'next' })}>
            {state.outcome === 'continue' ? 'Turn the page' : state.outcome === 'won' ? 'Claim victory' : 'Continue'}
          </button>
        </Page>
      </>
    ) : null;
  const lastPages = useRef<React.ReactNode>(null);
  if (spread) lastPages.current = spread === 'menu' ? menuPages : spread === 'question' ? questionPages : resultPages;

  useEffect(() => {
    if (state.phase !== 'menu') setOpened(false);
  }, [state.phase]);

  const streakOn = state.streak >= 2;

  return (
    <div ref={sceneRef} className="fixed inset-0 z-40 overflow-hidden bg-[#1A1320] text-ink">
      <motion.div className="absolute inset-0" animate={shakeCtl}>
        <BattleBackdrop mood={mood} region={region} scene={scene} />

        {/* Contact shadows: a soft dark-purple oval right under each fighter's feet, on the ground, even when one hovers. */}
        {arena ? (
          <>
            {[
              { p: enemyFeet, w: es * 0.62 },
              { p: trainerFeet, w: tw * 0.5 },
              ...(petSnap && species ? [{ p: petFeet, w: pw * 0.5 }] : []),
            ].map(({ p, w }, i) => (
              <div key={i} className="pointer-events-none absolute rounded-[50%]" style={{ left: p.x - w / 2, top: p.y - w * 0.1, width: w, height: w * 0.2, background: 'radial-gradient(ellipse, rgba(20, 10, 40, 0.35) 0%, rgba(20, 10, 40, 0.35) 55%, rgba(20, 10, 40, 0) 100%)' }} aria-hidden="true" />
            ))}
          </>
        ) : (
          <>
            <div className="absolute" style={{ left: enemyFeet.x - es * 0.55, top: enemyFeet.y - es * 0.09, width: es * 1.1, height: es * 0.2 }} aria-hidden="true">
              <div className="relative h-full w-full rounded-[50%] bg-black/15"><div className="absolute inset-[16%] rounded-[50%] border-2 border-[#BBF7D2]/60" /><div className="absolute inset-[34%] rounded-[50%] border border-[#BBF7D2]/40" /></div>
            </div>
            <div className="absolute" style={{ left: trainerFeet.x - S * 0.42, top: trainerFeet.y - S * 0.06, width: S * 1.2, height: S * 0.2 }} aria-hidden="true">
              <div className="relative h-full w-full rounded-[50%] bg-black/15"><div className="absolute inset-[16%] rounded-[50%] border-2 border-[#BBF7D2]/60" /><div className="absolute inset-[34%] rounded-[50%] border border-[#BBF7D2]/40" /></div>
            </div>
          </>
        )}

        {/* Enemy */}
        <div className="absolute" style={{ left: enemyFeet.x, top: enemyFeet.y - hover, width: es, height: es, transform: arena ? `translate(-50%, -${(enemyBottom * 100).toFixed(1)}%)` : 'translate(-50%, -94%)' }}>
          <motion.div
            className="h-full w-full"
            initial={reduce ? false : { y: -scene.h * 0.7, opacity: 0, scale: 0.7 }}
            animate={vanish ? { x: scene.w * 0.28, opacity: 0, scale: 0.85 } : { x: 0, y: 0, opacity: 1, scale: 1 }}
            transition={vanish ? { duration: 0.9, ease: 'easeIn' } : { type: 'spring', stiffness: 130, damping: 11, delay: 0.1 }}
          >
            <motion.div key={`lunge-${lunge}`} className="h-full w-full" animate={lunge > 0 && !reduce ? { x: [0, -es * 0.06, -scene.w * 0.2, -scene.w * 0.2, 0], y: [0, -es * 0.04, es * 0.3, es * 0.3, 0] } : { x: 0, y: 0 }} transition={{ duration: 0.55, times: [0, 0.2, 0.5, 0.62, 1], ease: 'easeInOut' }}>
              <motion.div key={`knock-${knock.n}`} className={`h-full w-full ${state.phase === 'lost' || hurtEnemy || SPRITES[`enemy-${enemy.id}-battle`] ? '' : 'arena-breathe'}`} animate={knock.n > 0 && !reduce ? { x: [0, knock.power, knock.power * 0.25, 0], rotate: [0, knock.power * 0.1, -knock.power * 0.03, 0], scale: [1, 1.05, 0.98, 1] } : { x: 0, rotate: 0, scale: 1 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
                {phase === 3 && !reduce && <div className="arena-aura absolute inset-[-8%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(150, 138, 129,0.55), transparent 65%)' }} />}
                {boss && !reduce && <div className="arena-aura absolute inset-[-12%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(62, 234, 128,0.45), transparent 66%)' }} />}
                {elite && !reduce && <div className="arena-aura absolute inset-[-14%] rounded-full" style={{ background: ELITE_AURA }} />}
                {telegraph && nextMove === 'heavy' && !reduce && <div className="arena-telegraph absolute inset-[-10%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(192, 80, 77, 0.55), transparent 64%)' }} />}
                {charging && !reduce && <div className="absolute inset-[-16%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(150, 138, 129,0.6), transparent 66%)' }} />}
                {charging && !reduce && (
                  <motion.span initial={{ scale: 0, y: 10 }} animate={{ scale: [0, 1.3, 1], y: 0 }} className="absolute left-1/2 -top-[6%] -translate-x-1/2 rounded-full border border-black/10 bg-[#968A81] px-3 text-2xl font-semibold text-[#FFFFFF]" aria-hidden="true">!</motion.span>
                )}
                <div className="h-full w-full" style={impactOn === 'enemy' ? { filter: 'brightness(0) invert(1)' } : undefined}>
                  <MonsterArt enemyId={enemy.id} size={es} hurt={hurtEnemy} charging={charging} attacking={lunging} />
                </div>
                {telegraph && nextMove === 'guard' && (
                  <div className="arena-guard pointer-events-none absolute inset-[4%] rounded-[45%] border-[3px]" style={{ borderColor: '#7FB0DE', background: 'radial-gradient(circle, rgba(127,176,222,0.05) 50%, rgba(127,176,222,0.35))', boxShadow: '0 0 24px rgba(127,176,222,0.6)' }} aria-hidden="true" />
                )}
              </motion.div>
            </motion.div>
          </motion.div>
        </div>

        {/* What the enemy is about to do */}
        <AnimatePresence>
          {telegraph && (
            <motion.div
              key={`intent-${state.turnCount}`}
              className="pointer-events-none absolute z-[43]"
              style={{ left: enemyFeet.x - es * 0.5, top: enemyFeet.y - es * 0.8 }}
              initial={reduce ? false : { y: 12, opacity: 0, scale: 0.6 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              aria-hidden="true"
            >
              {/* The pulse lives on the inner pill so it can't undo the outer offset. */}
              <div className="-translate-x-full">
                <span className={`flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-base font-semibold shadow-[0_6px_18px_-8px_rgba(0,0,0,0.6)] ${nextMove === 'heavy' && !reduce ? 'arena-telegraph' : ''}`} style={{ background: move.bg, borderColor: move.color, color: move.color }}>
                  <move.Icon className="h-4 w-4" /> {move.label}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trainer */}
        <div className="absolute" style={{ left: trainerFeet.x, top: trainerFeet.y, width: tw, height: th, transform: arena && hero ? 'translate(-50%, -97.4%)' : 'translate(-50%, -96%)' }}>
          <motion.div
            className="h-full w-full"
            animate={casting && !reduce ? { x: [0, tw * 0.18, 0], scale: [1, 1.06, 1], opacity: 1 } : state.phase === 'lost' && !reduce ? { x: 0, rotate: -12, y: 10, opacity: 1 } : hurtPlayer && !reduce ? { x: [0, -tw * 0.16, -tw * 0.06, -tw * 0.1, 0], y: [0, -tw * 0.03, 0, 0, 0], opacity: 1 } : { x: 0, rotate: 0, y: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
            initial={reduce ? false : { x: -scene.w * 0.3, opacity: 0 }}
          >
            <div className={`${hurtPlayer ? 'brightness-150 saturate-50' : ''} ${state.phase === 'lost' ? 'grayscale' : 'arena-breathe'}`}>
              <div style={impactOn === 'player' ? { filter: 'brightness(0) invert(1)' } : undefined}>
                <TrainerArt equipped={save.equipped} size={tw} casting={casting} hurt={hurtPlayer} />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Pet */}
        {petSnap && species && (
          <div className="absolute" style={{ left: petFeet.x, top: petFeet.y, width: pw, transform: 'translate(-50%, -94%)' }}>
            <motion.div key={`pet-${petHop}-${petDash}`} animate={petDash > 0 && !reduce ? { x: [0, enemyFeet.x - petFeet.x - es * 0.5, enemyFeet.x - petFeet.x - es * 0.5, 0], y: [0, -pw * 0.5, -pw * 0.15, 0], opacity: 1 } : petHop > 0 && !reduce ? { x: 0, y: [0, -pw * 0.35, 0, -pw * 0.18, 0], opacity: 1 } : { x: 0, y: 0, opacity: 1 }} transition={petDash > 0 ? { duration: 0.75, times: [0, 0.34, 0.55, 1], ease: 'easeInOut' } : { duration: 0.6 }} initial={reduce ? false : { x: -scene.w * 0.3, opacity: 0 }}>
              <div className={state.phase === 'lost' ? 'grayscale' : 'arena-hop'}>
                <PetArt speciesId={petSnap.speciesId} stage={stageOf(petSnap.level)} shiny={petSnap.shiny} size={pw} />
              </div>
            </motion.div>
          </div>
        )}

        {/* Floating numbers */}
        <AnimatePresence>
          {floaters.map((f) => (
            <motion.span
              key={f.id}
              initial={{ opacity: 0, y: 10, scale: 0.4 }}
              animate={{ opacity: [0, 1, 1, 0], y: -70, scale: [0.4, 1.35, 1, 1] }}
              transition={{ duration: 1.1, times: [0, 0.18, 0.7, 1] }}
              className="pointer-events-none absolute z-[50] whitespace-nowrap font-semibold"
              style={{ left: f.x, top: f.y, transform: 'translate(-50%, -50%)', color: f.color, fontSize: f.big ? 'clamp(34px, 6vw, 58px)' : 'clamp(24px, 4vw, 38px)', textShadow: '0 3px 0 #241C18, 0 0 3px #241C18, 2px 2px 0 #241C18, -2px -2px 0 #241C18, 2px -2px 0 #241C18, -2px 2px 0 #241C18' }}
              aria-hidden="true"
            >
              {f.text}
            </motion.span>
          ))}
        </AnimatePresence>

        <div className="pointer-events-none absolute inset-0 z-[44] bg-ink transition-opacity duration-500 motion-reduce:transition-none" style={{ opacity: dim ? 0.4 : 0 }} aria-hidden="true" />

        <AnimatePresence>
          {reticle && !reduce && (
            <motion.div
              key={`reticle-${reticle.id}`}
              className="pointer-events-none absolute z-[46]"
              style={{ left: enemyCenter.x - es * 0.36, top: enemyCenter.y - es * 0.36, width: es * 0.72, height: es * 0.72 }}
              initial={{ scale: 2.4, rotate: 100, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 100 100" className="h-full w-full">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#968A81" strokeWidth="4" strokeDasharray="14 8" />
                <circle cx="50" cy="50" r="6" fill="#968A81" />
                <path d="M50 2 V22 M50 78 V98 M2 50 H22 M78 50 H98" stroke="#968A81" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </motion.div>
          )}
          {runeRing && !reduce && (
            <motion.div
              key={`rune-${runeRing.id}`}
              className="pointer-events-none absolute z-[46] rounded-full"
              style={{ left: wand.x - 60, top: wand.y - 60, width: 120, height: 120, color: runeRing.color }}
              initial={{ scale: 0.3, opacity: 0, rotate: 0 }}
              animate={{ scale: 1.25, opacity: [0, 1, 0.9], rotate: 45 }}
              exit={{ opacity: 0, scale: 1.5 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 100 100" className="battle-cast-sigil" fill="none" stroke="currentColor" strokeWidth="1">
                <circle cx="50" cy="50" r="46" />
                <circle cx="50" cy="50" r="38" strokeDasharray="2 6" />
                <path d="M50 2v12m0 72v12M2 50h12m72 0h12M16 16l8 8m52 52 8 8M16 84l8-8m52-52 8-8" />
              </svg>
              {state.turn?.intent.kind === 'spell' && <div className="absolute inset-[27%]"><Sigil spell={state.turn.intent.spell} className="h-full w-full" /></div>}
            </motion.div>
          )}
        </AnimatePresence>

        <FxCanvas ref={fxRef} reduce={reduce} className="pointer-events-none absolute inset-0 z-[45] h-full w-full" />
      </motion.div>

      {/* Hit flash */}
      <AnimatePresence>
        {flash && !reduce && (
          <motion.div key={flash.id} className="pointer-events-none absolute inset-0 z-[48]" style={{ background: flash.color }} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} />
        )}
      </AnimatePresence>
      {state.phase === 'lost' && <div className="pointer-events-none absolute inset-0 z-[47] bg-[#1A1320]/45" />}

      {/* HUD plates */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[52] flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="plate pointer-events-auto flex w-[min(340px,46vw)] flex-col gap-1.5 p-2.5 sm:p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="plate-title flex items-center gap-1.5 text-sm">
              <Heart className="h-4 w-4 fill-[#8E2A2A] text-[#8E2A2A]" aria-hidden="true" /> You · Lv {trainer.level}
            </span>
            <span className="plate-num text-xs">{shown.playerHp} / {state.playerMaxHp}</span>
          </div>
          <HpBar value={shown.playerHp} max={state.playerMaxHp} label="Your health" kind="player" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-[#8A6A1E]" aria-hidden="true" /><Orbs filled={state.tokens} total={MAX_TOKENS} color="#B8893A" label="Tokens" /></span>
            {cfg.petRole && <span className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-[#8A6A1E]" aria-hidden="true" /><Orbs filled={state.meter} total={METER_MAX} color="#B8893A" label="Pet meter" /></span>}
            {state.shield && <span className="plate-chip" style={{ color: '#2F6B4A' }}><Shield className="mr-1 h-3 w-3" aria-hidden="true" />Shield</span>}
          </div>
        </div>

        <div className="plate pointer-events-auto w-[min(360px,48vw)] p-2.5 sm:p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="plate-title flex min-w-0 items-center gap-1.5 text-sm">
              <span className="truncate">{enemy.name}</span>
              {boss && <span className="plate-chip" style={{ color: '#8A6A1E' }}>Boss</span>}
              {enemy.kind === 'miniboss' && <span className="plate-chip" style={{ color: '#5B3A8C' }}>Mini-boss</span>}
              {elite && <span className="plate-chip" style={{ color: '#8E2A2A' }}>Elite</span>}
            </span>
            <span className="plate-num text-xs">{shown.enemyHp} / {state.enemyMaxHp}</span>
          </div>
          <div className="mt-1.5"><HpBar value={shown.enemyHp} max={state.enemyMaxHp} label={`${enemy.name} health`} kind="enemy" tall /></div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-[#6B5A44]">
            <span>Weak to: <span className="text-[#2A1E14]">{TOPICS[enemy.weakness].label}</span></span>
            {state.phase !== 'won' && state.phase !== 'lost' && (
              <span className="hidden items-center gap-1 rounded px-1.5 py-0.5 sm:flex" style={{ background: `${move.tint}1F`, color: move.tint }}>
                <move.Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Next: {move.label}</span>
                {enemy.pattern && <span className="opacity-70">→ {MOVE_INFO[enemy.pattern[(state.turnCount + 1) % enemy.pattern.length]].label}</span>}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-[8.4rem] z-[52] flex gap-2 sm:top-[8.9rem]">
        <button type="button" onClick={toggleSound} aria-pressed={save.sound} aria-label={save.sound ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'} className="leather-btn flex h-9 w-9 items-center justify-center">
          {save.sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <button type="button" onClick={toggleMusic} aria-pressed={save.music} aria-label={save.music ? 'Music on. Turn music off' : 'Music off. Turn music on'} className={`leather-btn flex h-9 w-9 items-center justify-center ${save.music ? '' : 'opacity-60'}`}>
          <Music className="h-4 w-4" />
        </button>
        <button type="button" onClick={toggleFullscreen} aria-label="Toggle full screen" className="leather-btn flex h-9 w-9 items-center justify-center">
          <Maximize2 className="h-4 w-4" />
        </button>
        <Link to="/arena" aria-label="Retreat to the map" className="leather-btn flex h-9 items-center gap-1.5 px-3 text-sm font-bold">
          <LogOut className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Retreat</span>
        </Link>
      </div>

      {/* Streak badge + ribbons */}
      <AnimatePresence>
        {streakOn && state.phase !== 'won' && state.phase !== 'lost' && (
          <motion.div key="streak" initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} className="pointer-events-none absolute left-1/2 top-[6.2rem] z-[52] -translate-x-1/2 sm:top-24">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-gradient-to-b from-[#84F1AE] to-[#1FB85A] px-4 py-1 text-base font-semibold text-[#062C18] shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
              <Flame className="h-5 w-5" aria-hidden="true" /> {state.streak} in a row{state.streak >= 3 ? ' · BONUS' : ''}
            </span>
          </motion.div>
        )}
        {ribbon && (
          <motion.div key="ribbon" initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-[34%] z-[53] flex justify-center">
            <span className="rounded-2xl border border-black/10 bg-gradient-to-b from-[#968A81] to-ink-muted px-6 py-2 text-xl font-semibold text-[#FFFFFF] shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] sm:text-3xl" style={{ textShadow: '0 2px 0 #241C18' }}>{ribbon}</span>
          </motion.div>
        )}
        {intro && (
          <motion.div key="intro" initial={{ x: '-110%' }} animate={{ x: 0 }} exit={{ x: '110%' }} transition={{ type: 'spring', stiffness: 160, damping: 20 }} className="pointer-events-none absolute inset-x-0 top-[30%] z-[53] flex justify-center">
            <span className="w-full bg-gradient-to-r from-transparent via-ink/85 to-transparent py-4 text-center text-3xl font-semibold text-[#FFFFFF] sm:text-5xl" style={{ textShadow: '0 3px 0 #4F443D' }}>
              {elite ? `An Elite ${enemy.name} appears!` : `A wild ${enemy.name} appears!`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls: a slim program dock, plus pop-ups for questions and explanations */}
      <div ref={panelRef} className="pointer-events-none absolute inset-0 z-[54]">
        <Book spread={spread} opened={opened} onOpen={() => { setOpened(true); playSfx('select', save.sound); }} onClose={() => setOpened(false)} sceneW={scene.w} sceneH={scene.h} label={spread === 'question' ? 'Question' : spread === 'result' ? 'Result' : 'Choose an ability'}>
          {lastPages.current}
        </Book>

        {state.phase === 'feedback' && fbStage !== 'card' && (
          <button type="button" onClick={skipToCard} className="grim-tag pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2">
            Skip ▸
          </button>
        )}

        {(state.phase === 'won' || state.phase === 'lost') && !showResult && (
          <p className="grim-tag absolute inset-x-0 bottom-8 mx-auto w-fit text-lg">
            {state.phase === 'won' ? `${enemy.name} ran away!` : 'You were knocked out…'}
          </p>
        )}
      </div>

      {/* Result overlay */}
      <AnimatePresence>
        {showResult && (
          <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[80] flex items-center justify-center bg-[#120C18]/70 p-3 sm:p-6">
            <motion.div data-result initial={{ scale: 0.8, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }} className="grim-sheet max-h-[92vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-7">
              <ResultPanel state={state} enemy={enemy} reward={reward} onRestart={onRestart} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function intentLabel(state: BattleState): string {
  const intent = state.intent;
  if (!intent || !state.served) return '';
  if (intent.kind === 'spell') {
    const name = SPELLS.find((s) => s.id === intent.spell)?.name ?? 'Spell';
    return `${name} · ${DIFF_LABEL[state.served.q.difficulty]}`;
  }
  return 'Recharge';
}

function feedbackHeadline(state: BattleState, enemy: Enemy): string {
  const t = state.turn!;
  if (t.correct) {
    if (t.rescued) return `${t.playerDamage} damage! ${enemy.name} ran away, and the pet it guarded joins you.`;
    if (state.outcome === 'won') return `${t.playerDamage} damage! ${enemy.name} ran away!`;
    if (t.intent.kind === 'recharge') return `Recharged +${t.tokenGain} charge.`;
    if (t.guardBroken) return `Guard broken! ${t.playerDamage} damage.`;
    if (t.guarded) return `Guarded: only ${t.playerDamage} damage. Nova breaks a guard.`;
    if (t.move === 'heavy') return `Staggered it mid-swing! ${t.playerDamage} damage.`;
    if (t.enemyActed && t.enemyDamage > 0) return `Direct hit! ${t.playerDamage} damage. ${enemy.name} hits back for ${t.enemyDamage}.`;
    return `Direct hit! ${t.playerDamage} damage.`;
  }
  if (t.blocked) return `Wrong, but your shield blocked ${enemy.name}’s hit.`;
  if (t.move === 'heavy') return `It was winding up: ${enemy.name} slams you for ${t.enemyDamage}.`;
  if (t.move === 'guard') return `Your ability fizzled, but ${enemy.name} was guarding: only ${t.enemyDamage} damage.`;
  return `Your ability fizzled. ${enemy.name} hits you for ${t.enemyDamage}.`;
}

function SourceLine({ id }: { id?: string }) {
  const src = id ? getSource(id) : undefined;
  if (!src) return null;
  return (
    <p className="mt-1.5 text-xs text-[#615448]">
      Source:{' '}
      <a href={src.url} target="_blank" rel="noreferrer" className="font-semibold text-brand-deep underline underline-offset-2">{src.title}</a>
    </p>
  );
}

function ResultPanel({ state, enemy, reward, onRestart }: { state: BattleState; enemy: Enemy; reward: BattleReward | null; onRestart: () => void }) {
  const won = state.phase === 'won';
  const missed = state.history.filter((h) => !h.correct);
  const byTopic = Object.entries(
    state.history.reduce<Record<string, { right: number; total: number }>>((acc, h) => {
      const cur = acc[h.topic] ?? { right: 0, total: 0 };
      acc[h.topic] = { right: cur.right + (h.correct ? 1 : 0), total: cur.total + 1 };
      return acc;
    }, {}),
  );
  const newSpecies = reward?.newPet ? SPECIES_BY_ID[reward.newPet.speciesId] : null;

  return (
    <div>
      <div role="status" className="text-center">
        <h2 className="text-4xl font-semibold tracking-wide sm:text-5xl" style={{ color: won ? '#1FB85A' : '#4F443D', textShadow: '0 3px 0 #241C18' }}>
          {won ? (state.rescued ? 'PET RESCUED!' : 'VICTORY!') : 'DEFEATED'}
        </h2>
        <p className="mt-1 text-sm text-[#615448]">
          {won ? (state.rescued ? `${enemy.name} ran away! The pet it guarded joins you.` : `${enemy.name} ran away!`) : `${enemy.name} won this round. Review what you missed below, then try again.`}
        </p>
      </div>

      {!reward && <p className="mt-4 text-center text-sm text-[#615448]">Counting rewards…</p>}

      {reward && (reward.trainerLevelUp || reward.petEvolvedTo) && (
        <motion.div initial={{ scale: 0.4, rotate: -6, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: 0.2, type: 'spring', stiffness: 260, damping: 14 }} className="mx-auto mt-4 w-fit rounded-2xl border border-black/10 bg-gradient-to-b from-[#BBF7D2] to-[#3EEA80] px-6 py-2 text-center shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.25em] text-[#0F5230]">{reward.trainerLevelUp ? 'Level up!' : 'Evolution!'}</span>
          <span className="block text-2xl font-semibold text-ink">{reward.trainerLevelUp ? `Explorer Lv ${reward.trainerLevelUp}` : `Evolved into ${reward.petEvolvedTo}`}</span>
        </motion.div>
      )}

      {reward && newSpecies && reward.newPet && (
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.25, type: 'spring' }} className="mt-5 flex flex-wrap items-center justify-center gap-5 rounded-3xl border border-black/10 bg-[#F0FDF5] p-4">
          <div className="arena-float"><PetArt speciesId={newSpecies.id} size={150} shiny={reward.newPet.shiny} /></div>
          <div className="text-center sm:text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-deep">New pet unlocked</p>
            <p className="text-2xl font-semibold text-ink">{newSpecies.name}</p>
            <div className="mt-1 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              <Chip color={RARITY_STYLE[newSpecies.rarity].color} bg={RARITY_STYLE[newSpecies.rarity].bg}>{RARITY_STYLE[newSpecies.rarity].label}</Chip>
              <Chip>{ROLE_INFO[newSpecies.role].label}</Chip>
              {reward.newPet.shiny && <Chip color="#136E37" bg="#DDFBE8">Shiny!</Chip>}
            </div>
            <p className="mt-2 max-w-sm text-sm text-[#615448]">{newSpecies.fact}</p>
          </div>
        </motion.div>
      )}

      {reward && (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {[
            { show: true, node: <><Coins className="h-4 w-4" aria-hidden="true" /> +{reward.credits} credits{reward.elite ? ` (Elite ×${ELITE.credits})` : reward.firstClear ? '' : ' (replay)'}</>, cls: 'bg-[#DDFBE8] text-[#0F5230]' },
            { show: reward.elite, node: <><Crown className="h-4 w-4" aria-hidden="true" /> Elites beaten: {reward.eliteCount}{reward.eliteCount < ELITE.crownAt ? ` / ${ELITE.crownAt} for the Rift Crown` : ''}</>, cls: 'bg-[#EFE5F8] text-[#4B2A6B]' },
            { show: reward.chest > 0, node: <><Gift className="h-4 w-4" aria-hidden="true" /> Chest: +{reward.chest} credits</>, cls: 'bg-[#DDFBE8] text-[#0F5230]' },
            { show: true, node: <>+{reward.xp} Driftfall XP</>, cls: 'bg-[#DDFBE8] text-brand-deep' },
            { show: !!reward.petName, node: <>{reward.petName} +{reward.petXp} XP{reward.petLeveledUp ? ' · Level up!' : ''}</>, cls: 'bg-[#EBDFF7] text-[#0F5230]' },
            { show: !!reward.petEvolvedTo, node: <>Evolved into {reward.petEvolvedTo}!</>, cls: 'bg-[#EBDFF7] text-[#0F5230]' },
            { show: !!reward.trainerLevelUp, node: <>Explorer level {reward.trainerLevelUp}!</>, cls: 'bg-[#DDFBE8] text-brand-deep' },
            { show: !!reward.dropItem, node: <>Unlocked: {reward.dropItem?.name}</>, cls: 'bg-[#DDFBE8] text-[#0F5230]' },
            { show: reward.keyEarned, node: <><KeyRound className="h-4 w-4" aria-hidden="true" /> Power Core earned!</>, cls: 'bg-[#DDFBE8] text-[#0F5230]' },
            { show: reward.keyEarned, node: <><Award className="h-4 w-4" aria-hidden="true" /> Badge earned: Breach Breaker. Find it on your dashboard.</>, cls: 'bg-[#DDFBE8] text-brand-deep' },
          ]
            .filter((r) => r.show)
            .map((r, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.12 }} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${r.cls}`}>
                {r.node}
              </motion.li>
            ))}
        </ul>
      )}

      {byTopic.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-ink">This battle by topic</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {byTopic.map(([topic, s]) => (
              <li key={topic}>
                <Chip color={s.right === s.total ? '#136E37' : '#136E37'} bg={s.right === s.total ? '#DDFBE8' : '#DDFBE8'}>
                  {TOPICS[topic as keyof typeof TOPICS].label}: {s.right}/{s.total}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      )}

      {missed.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-ink">Review what you missed</h3>
          <ul className="mt-2 space-y-3">
            {missed.map((m, i) => (
              <li key={`${m.qid}-${i}`} className="rounded-2xl border border-black/10 bg-surface-inset p-3 text-sm">
                <p className="font-bold text-ink">{m.prompt}</p>
                <p className="mt-1 text-[#4F443D]">You chose: {m.chosenText}</p>
                <p className="text-brand-deep">Correct: {m.correctText}</p>
                <p className="mt-1 text-[#615448]">{m.explanation}</p>
                <SourceLine id={m.sourceId} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/arena" data-autofocus="" className={btnPrimary}>Back to the map</Link>
        <button type="button" className={btnSecondary} onClick={onRestart}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {won ? 'Fight again' : 'Try again'}
        </button>
      </div>
    </div>
  );
}
