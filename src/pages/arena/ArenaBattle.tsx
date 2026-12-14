// The battle scene: a full-screen stage with the trainer and pet on one
// platform, the glitch on another, and a bottom sheet for spells and
// questions. All the game logic lives in lib/battle.ts (a pure reducer);
// this file only turns each turn's result into visuals: spell projectiles,
// impacts, screen shake, floating numbers and the victory / defeat beats.

import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Music, Check, Droplets, Flame, Hammer, Lightbulb, LogOut, Maximize2, ShieldHalf, Sparkles, Star, Swords, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { useArena, type BattleReward } from '../../arena/ArenaContext';
import { ENEMY_BY_ID, HINT_STREAK, MAX_HINTS, MAX_TOKENS, SPELLS } from '../../arena/data/enemies';
import { SPECIES_BY_ID, stageOf } from '../../arena/data/pets';
import { TOPICS } from '../../arena/data/topics';
import { getSource } from '../../data/sources';
import {
  autoPetMove,
  battleReducer,
  canCast,
  difficultyFor,
  initBattle,
  LOCK_SECONDS,
  moveFor,
  OVERLOAD_MAX,
  OVERLOAD_TURNS,
  petReady,
  phaseOf,
  targetFor,
  upcomingMove,
  type BattleConfig,
  type BattleState,
  type Intent,
  type TurnResult,
} from '../../arena/lib/battle';
import { pickQuestion } from '../../arena/lib/pick';
import { playSfx } from '../../arena/lib/sfx';
import { toggleFullscreen } from '../../arena/lib/fullscreen';
import { canElite, unlockHint } from '../../arena/lib/unlock';
import { missingBooks, regionLock } from '../../arena/lib/knowledge';
import { useLearned } from '../../arena/useLearned';
import BattleBackdrop, { BattleForeground, useCustomArena, useHdArena, type Mood } from '../../arena/art/BattleBackdrop';
import { ActorRing, ItemsBar, Pips, PetOrders, SpellFan, UnitPlate, type Ability, type PetCard } from './BattleHud';
import { ELEMENT_STYLE, STAGE_LEVEL, petKit, type Element, type PetMoveId } from '../../arena/data/petMoves';
import { savedRegion } from '../../arena/world/region';
import { POTION } from '../../arena/data/trader';
import { type ItemId } from '../../arena/data/items';
import { booksForEnemy, ENEMY_REGION } from '../../arena/data/regionBooks';
import { hasMobSheet, isFloater } from '../../arena/art/MonsterArt';
import FxCanvas, { type FxApi, type Pt } from '../../arena/fx/FxCanvas';
import MonsterArt from '../../arena/art/MonsterArt';
import PetArt from '../../arena/art/PetArt';
import TrainerArt from '../../arena/art/TrainerArt';
import { SPRITES_ON } from '../../arena/sprites/flag';
import { SPRITES } from '../../arena/sprites/manifest';
import Book, { Page, Sigil, type Spread } from './BattleBook';
import ResultPanel from './BattleSpoils';
import { hasScene } from '../../arena/art/ArenaScene';
import type { Enemy, EnemyMove, SpellId } from '../../arena/types';

export default function ArenaBattle() {
  const { enemyId } = useParams();
  const [params] = useSearchParams();
  const { save } = useArena();
  const [attempt, setAttempt] = useState(0);
  const enemy = enemyId ? ENEMY_BY_ID[enemyId] : undefined;
  const elite = params.get('elite') === '1';

  if (!enemy || save.pets.length === 0 || unlockHint(enemy, save.cleared)) return <Navigate to="/arena" replace />;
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

/** What each enemy move means, shown before the player picks an ability. */
const MOVE_INFO: Record<EnemyMove, { label: string; verb: string; tip: string; color: string; bg: string; tint: string; Icon: typeof Zap }> = {
  strike: { label: 'Strike', verb: 'strike', tip: 'A standard hit.', color: '#4F443D', bg: '#EDE8E4', tint: '#5B4A36', Icon: Swords },
  heavy: { label: 'Heavy', verb: 'wind up a heavy blow', tip: 'Hits hard. A right answer staggers it ×1.5, and Guard blocks most of it.', color: '#9E3B2F', bg: '#FBE4DF', tint: '#8E2A2A', Icon: Hammer },
  guard: { label: 'Guard', verb: 'guard', tip: 'Pulse and Arc halved, Nova soaked 88%. Build charge instead.', color: '#2F5E8A', bg: '#E1EDF8', tint: '#2D4F8F', Icon: ShieldHalf },
  drain: { label: 'Drain', verb: 'drain you', tip: 'Steals a charge. A miss heals it.', color: '#6B3E96', bg: '#EFE5F8', tint: '#5B3A8C', Icon: Droplets },
};
/** The Logic Lock's glass-blue. */
const LOCK_COLOR = '#7FB0DE';
const ELITE_AURA = 'radial-gradient(circle, rgba(138, 91, 184, 0.5), transparent 66%)';

type Floater = { id: number; x: number; y: number; text: string; color: string; big?: boolean };

// Turn timeline: answer -> the question shows right/wrong briefly and closes ->
// the attack plays on the clear stage -> a short pause -> the explanation card.
const REVEAL_MS = 450;
const CARD_DELAY_MS = 450;

/**
 * How a pet's move looks. Each element has its own shots: Cinderpup breathes fireballs and a flamethrower, Voltnewt spits
 * lightning, Glimbug and Prismferret fire light and crystal darts and beams, Shiftling lashes and phases in, Orbsnail rolls an
 * orb and calls down stars. They start at the pet's mouth, low across the clearing, so they never read as the wizard's spells.
 */
type PetShot = 'ball' | 'volley' | 'beam' | 'stream' | 'bolt' | 'chain' | 'thunder' | 'lash' | 'dash' | 'rain' | 'support';
const PET_SHOTS: Record<Element, Record<PetMoveId, PetShot>> = {
  light: { basic: 'ball', skill: 'volley', signature: 'beam' },
  fire: { basic: 'ball', skill: 'support', signature: 'stream' },
  storm: { basic: 'bolt', skill: 'chain', signature: 'thunder' },
  crystal: { basic: 'ball', skill: 'volley', signature: 'beam' },
  shade: { basic: 'lash', skill: 'support', signature: 'dash' },
  star: { basic: 'ball', skill: 'support', signature: 'rain' },
};
/** When each shot is over, damage number included. */
const PET_SHOT_MS: Record<PetShot, number> = { ball: 700, volley: 950, beam: 1000, stream: 1250, bolt: 620, chain: 880, thunder: 1100, lash: 560, dash: 900, rain: 1200, support: 700 };
const petShotOf = (element: Element, turn: TurnResult): PetShot | null =>
  turn.pet ? (turn.pet.kind === 'attack' ? PET_SHOTS[element][turn.pet.move] : 'support') : null;

/** How long the on-stage exchange takes (your move, your pet's, then the enemy's), so the explanation can wait for it. */
function attackDuration(turn: TurnResult, element: Element | null): number {
  if (!turn.correct) return turn.enemyHeal > 0 ? 2400 : 1900;
  if (turn.intent.kind === 'lock') return turn.lockBroken ? 1500 : 650;
  let main = 700;
  if (turn.intent.kind === 'spell') main = turn.intent.spell === 'nova' ? 1640 : turn.intent.spell === 'bolt' ? 960 : 760;
  const shot = element ? petShotOf(element, turn) : null;
  if (shot) main += 200 + PET_SHOT_MS[shot];
  return main + (turn.enemyActed ? 250 + 1300 : 200);
}

function Battle({ enemy, elite, onRestart }: { enemy: Enemy; elite: boolean; onRestart: () => void }) {
  const { save, activePet, trainer, finishBattle, keepHp, spendItem, toggleSound, toggleMusic } = useArena();
  const learned = useLearned();
  const navigate = useNavigate();
  const reduce = !!useReducedMotion();
  // An unread region book locks the spellbook: you can stand in the fight, but nothing can be cast.
  const bookLock = regionLock(enemy.id, learned);
  const [lockNudge, setLockNudge] = useState(0);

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
      // Health carries in from the map, and any Trader spells still running join the fight.
      startHp: save.hp,
      surge: (save.buffs?.surge ?? 0) > Date.now(),
      vigor: (save.buffs?.vigor ?? 0) > Date.now(),
      frost: (save.buffs?.frost ?? 0) > Date.now(),
      // The partner fights too, with health and moves for its stage.
      pet: activePet ? petKit(activePet.speciesId, activePet.level) : null,
      bag: { potion: save.potions ?? 0, ...save.items },
    };
  });
  const kit = cfg.pet ?? null;
  const [state, dispatch] = useReducer(battleReducer, cfg, initBattle);
  const [reward, setReward] = useState<BattleReward | null>(null);
  const [itemsOpen, setItemsOpen] = useState(false);

  // Visual state (nothing here affects the rules)
  const [scene, setScene] = useState({ w: 1200, h: 720 });
  // The arena is the biome the drifter lives in (so a Shardwood drifter always fights among the purple trees), falling back to
  // where the fight started on the map for a drifter with no home region.
  const [region] = useState(() => ENEMY_REGION[enemy.id] ?? savedRegion());
  // A drifter's own painted arena, when one has been dropped into battle_bgs/.
  const customArena = useCustomArena(enemy.id);
  // The region's full-resolution painting, once loaded (the pixel scene covers the moment before it and any missing file).
  const hdArena = useHdArena(region);
  // What the stage shows, which trails the rules until each hit lands (the lock's barrier included).
  const [shown, setShown] = useState({ enemyHp: state.enemyHp, playerHp: state.playerHp, petHp: state.petHp, lock: false });
  // The order the player gave the pet; when it can't be carried out (resting, or none given) the pet picks its best ready move.
  const [petPick, setPetPick] = useState<PetMoveId | null>(null);
  const petOrder: PetMoveId | null = petPick && petReady(state, petPick) ? petPick : autoPetMove(state);
  const [hurtPet, setHurtPet] = useState(false);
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
  // The pet is mid-move (its strike or an assist), so the actor ring moves under it.
  const [petActing, setPetActing] = useState(false);
  const [knock, setKnock] = useState({ n: 0, power: 0 });
  const [charging, setCharging] = useState(false);
  const [dim, setDim] = useState(false);
  const [reticle, setReticle] = useState<{ id: number } | null>(null);
  const [runeRing, setRuneRing] = useState<{ id: number; color: string } | null>(null);
  const [vanish, setVanish] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [intro, setIntro] = useState(true);
  const [ribbon, setRibbon] = useState<string | null>(null);
  // Hit-stop: the struck sprite holds a white impact frame while the particles freeze.
  const [impactOn, setImpactOn] = useState<'enemy' | 'player' | 'pet' | null>(null);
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
      window.setTimeout(() => setFbStage('card'), REVEAL_MS + (state.turn ? attackDuration(state.turn, kit?.element ?? null) : 1200) + CARD_DELAY_MS),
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
  // A slightly raised camera: the fighters stand on the clearing in the middle of the screen, small enough that the arena reads
  // around them, in a staggered left-vs-right formation. The wizard stands out front, the pet a step behind and to the left, and
  // the drifter on the right. Each one has its status plate on the ground just under its feet, and the bottom-left corner is
  // left free for the spell book.
  const boss = enemy.kind === 'boss';
  const U = Math.max(260, scene.h);
  const S = Math.min(U * 0.6, scene.w * 0.5);
  const tall = scene.h > scene.w;
  // Everyone shares one pixel size, so art never mixes crisp and chunky pixels. The battle art is drawn with 2×2 blocks, so
  // half steps (1.5×, 2.5×) still land each block on whole screen pixels. The wizard (154 px tall) stands about a quarter of
  // the screen tall, less on narrow screens so the three fighters fit side by side.
  const k = Math.max(1, Math.round(Math.min((scene.h * (tall ? 0.2 : 0.25)) / 154, (scene.w * 0.15) / 108) * 2) / 2);
  const es = SPRITES_ON ? (enemy.kind === 'regular' ? 128 : 144) * k : S * (boss ? 0.5 : 0.42);
  const hero = SPRITES_ON && 'hero-battle' in SPRITES;
  const tw = SPRITES_ON ? (hero ? 108 : 64) * k : S * 0.26;
  const th = SPRITES_ON ? (hero ? 154 : 96) * k : (tw * 124) / 104;
  const pw = SPRITES_ON ? 72 * k : S * 0.2;
  const arena = SPRITES_ON && (hasScene(region) || `arena-${region}` in SPRITES);
  // Feet (bottom-centre of each sprite), as shares of the screen.
  const enemyFeet: Pt = { x: scene.w * (tall ? 0.74 : 0.73), y: scene.h * (tall ? 0.56 : 0.62) };
  const trainerFeet: Pt = { x: scene.w * (tall ? 0.45 : 0.35), y: scene.h * (tall ? 0.67 : 0.69) };
  const petFeet: Pt = { x: scene.w * (tall ? 0.2 : 0.2), y: scene.h * (tall ? 0.58 : 0.6) };
  // Floating and flying drifters hover above the ground; their shadow stays on it.
  const hover = isFloater(enemy.id) ? 12 * k : 0;
  // A dropped-in mob sheet stands on the bottom of its box; the built-in art says where its feet sit in its frame.
  const mobSheet = hasMobSheet(enemy.id);
  const enemyBottom = mobSheet ? 1 : (SPRITES[`enemy-${enemy.id}-battle`]?.ink?.[1] ?? 0.94);
  const enemyCenter: Pt = { x: enemyFeet.x, y: enemyFeet.y - es * 0.45 };
  const hand = save.wizard && hero ? { x: 0.74, y: 0.54 } : SPRITES[hero ? 'hero-battle' : 'player-battle-body'].hand;
  const wand: Pt = SPRITES_ON && hand ? { x: trainerFeet.x + tw * (hand.x - 0.5), y: trainerFeet.y - th * (1 - hand.y) } : { x: trainerFeet.x + tw * 0.41, y: trainerFeet.y - th * 0.53 };
  const trainerCenter: Pt = { x: trainerFeet.x, y: trainerFeet.y - th * 0.5 };
  const petCenter: Pt = { x: petFeet.x, y: petFeet.y - pw * 0.45 };
  // Where a pet's shots leave from: its mouth, low and facing the drifter.
  const petMouth: Pt = { x: petFeet.x + pw * 0.3, y: petFeet.y - pw * 0.5 };
  const petFainted = !!kit && shown.petHp <= 0;
  const mood: Mood = boss ? 'boss' : enemy.kind === 'miniboss' ? 'dusk' : 'day';

  const phase = phaseOf(state);
  // The enemy's move for the coming answer: what the player is playing against.
  const nextMove = moveFor(state);
  const move = MOVE_INFO[nextMove];
  const telegraph = !intro && (state.phase === 'menu' || state.phase === 'question');
  const species = petSnap ? SPECIES_BY_ID[petSnap.speciesId] : null;
  // Whose move it is, for the ring on the ground: the drifter while it winds up and strikes, the pet during its own move,
  // and otherwise the wizard while you choose and answer.
  const actor: 'wizard' | 'pet' | 'enemy' | null =
    charging || lunging ? 'enemy' : petActing ? 'pet' : casting || state.phase === 'menu' || state.phase === 'question' ? 'wizard' : null;
  const plateW = Math.round(Math.min(190, Math.max(128, scene.w * (tall ? 0.36 : 0.13))));
  // Drifters have no level of their own, so one is read off their toughness (Elites are a few levels up).
  const enemyLevel = Math.max(1, Math.round(enemy.hp / 18)) + (elite ? 3 : 0);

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
  const impact = (target: 'enemy' | 'player' | 'pet', ms: number, shake: number, zoom = 0) => {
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
    const shot = kit ? petShotOf(kit.element, turn) : null;
    // The fighter the enemy's hit lands on.
    const onPet = turn.target === 'pet';
    const victim = onPet ? petCenter : trainerCenter;
    const victimH = onPet ? pw : th;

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
      // Memory Overload's counter-blast plays as a heavy blow.
      const heavy = turn.move === 'heavy' || turn.counter;
      const graze = turn.move === 'guard' && !turn.counter;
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
        if (turn.frozen) {
          playSfx('shield', snd);
          fx?.ring(victim, '#9FE3FF', 160, 0.7);
          fx?.burst(victim, { color: ['#9FE3FF', '#fff'], count: 22, speed: 200, size: 4, gravity: 0 });
          addFloater({ x: victim.x, y: victim.y - victimH * 0.35 }, 'Frozen!', '#9FE3FF', true);
        } else if (turn.blocked) {
          playSfx('shield', snd);
          fx?.ring(victim, '#BBF7D2', 140, 0.7);
          later(120, () => fx?.ring(victim, '#fff', 200, 0.6));
          fx?.burst(victim, { color: ['#BBF7D2', '#fff'], count: 26, speed: 260, size: 4.5, gravity: 0 });
          addFloater({ x: victim.x, y: victim.y - victimH * 0.35 }, 'Blocked!', '#BBF7D2', true);
        } else {
          const hue = heavy ? '#FF8A6B' : '#D9C2FF';
          playSfx(heavy ? 'slam' : graze ? 'clank' : 'boom', snd);
          fx?.burst(victim, { color: [hue, '#FFE9B0', '#fff'], count: heavy ? 34 : graze ? 8 : 18, speed: heavy ? 480 : 380, size: 3.5, gravity: 200, angle: -0.7, spread: 0.9 });
          fx?.burst(victim, { color: [hue, '#fff'], count: heavy ? 20 : 12, speed: 260, size: 3.5, gravity: 120, life: 0.8 });
          fx?.ring(victim, hue, heavy ? 190 : 140, 0.5);
          if (!graze) later(130, () => fx?.ring(victim, '#E7D9FF', heavy ? 300 : 220, 0.6));
          if (onPet) {
            setHurtPet(true);
            later(450, () => setHurtPet(false));
          } else {
            setHurtPlayer(true);
            later(450, () => setHurtPlayer(false));
          }
          impact(onPet ? 'pet' : 'player', heavy ? 140 : graze ? 40 : 70, heavy ? 22 : graze ? 5 : 13, heavy ? 0.04 : 0.02);
          doFlash(heavy ? '#E8A595' : '#8F7BC9');
          addFloater({ x: victim.x, y: victim.y - victimH * 0.35 }, `-${turn.enemyDamage}`, heavy ? '#FF8A6B' : '#FFD2C8', !graze);
          if (graze) later(140, () => addFloater({ x: victim.x, y: victim.y - victimH * 0.75 }, 'Graze', '#DCD4CE'));
          else if (turn.braced) later(140, () => addFloater({ x: victim.x, y: victim.y - victimH * 0.75 }, 'Braced', '#84F1AE'));
          if (turn.petFainted) {
            later(420, () => {
              playSfx('miss', snd);
              fx?.burst(petCenter, { color: ['#8A8178', '#DCD4CE'], count: 16, speed: 120, size: 8, gravity: -20, life: 0.9, shape: 'smoke' });
              addFloater({ x: petCenter.x, y: petCenter.y - pw * 0.9 }, 'Fainted', '#DCD4CE', true);
            });
          }
        }
        setShown((sh) => ({ ...sh, playerHp: state.playerHp, petHp: state.petHp }));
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

    /** The pet's move: its elemental shot (or support move), from its mouth to the drifter, with a shake on the hit. */
    const petMoveFx = (t0: number, kind: PetShot) => {
      const pet = turn.pet!;
      const st = ELEMENT_STYLE[kit!.element];
      const colors = [st.core, st.glow, st.hot];
      const trail = colors;
      const trailShape = kit!.element === 'star' || kit!.element === 'light' ? ('star' as const) : ('dot' as const);
      const big = pet.move === 'signature';
      /** The hit that counts: damage number, health bar, knockback and shake. */
      const land = () => {
        fx?.burst(enemyCenter, { color: colors, count: big ? 60 : 26, speed: big ? 460 : 320, size: big ? 5 : 4, gravity: 180, life: big ? 0.9 : 0.6, shape: kit!.element === 'crystal' ? 'confetti' : 'star' });
        if (kit!.element === 'fire') fx?.burst(enemyCenter, { color: ['#5A3A2A', '#8A5A3A'], count: big ? 12 : 5, speed: 90, size: 9, gravity: -40, life: 0.9, shape: 'smoke' });
        fx?.ring(enemyCenter, st.core, big ? 200 : 110, 0.45);
        if (big) later(100, () => fx?.ring(enemyCenter, st.hot, 280, 0.6));
        playSfx(big ? 'boom' : 'hit', snd);
        hitEnemy(big ? 2 : 1);
        impact('enemy', big ? 120 : 50, big ? 16 : 7, big ? 0.035 : 0);
        if (big) doFlash(st.glow);
        addFloater({ x: enemyCenter.x + es * 0.22, y: enemyCenter.y + es * 0.05 }, `-${pet.damage}`, st.core, big);
        if (big) later(120, () => addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.75 }, `${pet.name.toUpperCase()}!`, st.glow));
        setShown((sh) => ({ ...sh, enemyHp: state.enemyHp }));
      };
      /** A lighter hit on the way to the one that counts. */
      const chip = (p: Pt) => fx?.burst(p, { color: colors, count: 10, speed: 220, size: 3, gravity: 160, life: 0.4 });
      const ball = (to: Pt, size: number, dur: number, arc: number, onHit: () => void) =>
        fx?.projectile(petMouth, to, { color: st.core, size, duration: dur, arc, trail, trailShape }, onHit);
      const jitter = (r: number): Pt => ({ x: enemyCenter.x + (Math.random() - 0.5) * es * r, y: enemyCenter.y + (Math.random() - 0.5) * es * r });

      later(t0, () => {
        setPetActing(true);
        later(PET_SHOT_MS[kind] - 100, () => setPetActing(false));
        if (kind !== 'dash') setPetHop((n) => n + 1);

        if (kind === 'support') {
          if (pet.kind === 'heal') {
            playSfx('levelup', snd);
            fx?.rise(trainerCenter, '#84F1AE', 26);
            addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.4 }, `+${pet.heal}`, '#84F1AE', true);
            setShown((sh) => ({ ...sh, playerHp: state.playerHp }));
          } else if (pet.kind === 'shield') {
            playSfx('shield', snd);
            fx?.beam(petCenter, trainerCenter, st.glow, 0.35, 6);
            fx?.ring(trainerCenter, st.glow, 120, 0.7);
            fx?.ring(petCenter, st.core, 90, 0.6);
            fx?.burst(trainerCenter, { color: [st.glow, '#fff'], count: 20, speed: 200, size: 4, gravity: 0 });
            addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.55 }, 'Shield up', st.glow);
          } else {
            playSfx('select', snd);
            fx?.rise(petCenter, st.core, 18);
            fx?.ring(petCenter, st.glow, 80, 0.5);
            addFloater({ x: petCenter.x, y: petCenter.y - pw * 0.8 }, '+1 hint', st.glow);
          }
          return;
        }

        if (kind === 'ball') {
          playSfx('whoosh', snd);
          fx?.burst(petMouth, { color: colors, count: 10, speed: 120, size: 3, gravity: -20, life: 0.35 });
          ball(enemyCenter, kit!.element === 'star' ? 13 : 11, 0.38, kit!.element === 'star' ? 4 : 40, land);
        } else if (kind === 'volley') {
          playSfx('whoosh', snd);
          [0, 1, 2].forEach((i) => later(i * 130, () => ball(i === 2 ? enemyCenter : jitter(0.4), 9, 0.34, 20 + i * 45, i === 2 ? land : () => chip(enemyCenter))));
        } else if (kind === 'beam') {
          fx?.converge(petMouth, st.glow, 20, 80, 0.34);
          later(360, () => {
            playSfx('zap', snd);
            fx?.beam(petMouth, enemyCenter, st.core, 0.6, 20);
            fx?.beam(petMouth, enemyCenter, st.hot, 0.5, 7);
            for (let i = 1; i < 6; i += 1) {
              const t = i / 6;
              chip({ x: petMouth.x + (enemyCenter.x - petMouth.x) * t, y: petMouth.y + (enemyCenter.y - petMouth.y) * t });
            }
            later(80, land);
          });
        } else if (kind === 'stream') {
          // Flamethrower: a roaring stream of fireballs, licking smoke, and the big hit at the end.
          fx?.converge(petMouth, st.glow, 16, 60, 0.3);
          later(300, () => {
            playSfx('whoosh', snd);
            for (let i = 0; i < 14; i += 1) {
              later(i * 42, () => ball(jitter(0.35), 11 + Math.random() * 8, 0.3, 6 + Math.random() * 22, i === 13 ? land : () => chip(enemyCenter)));
            }
          });
        } else if (kind === 'bolt' || kind === 'chain') {
          const n = kind === 'chain' ? 3 : 1;
          for (let i = 0; i < n; i += 1) {
            later(i * 150, () => {
              playSfx('zap', snd);
              const to = i === n - 1 ? enemyCenter : jitter(0.5);
              fx?.beam(petMouth, to, st.glow, 0.22, 4);
              fx?.bolt(petMouth, to, st.core);
              later(50, () => fx?.bolt(petMouth, enemyCenter, st.hot));
              if (i === n - 1) later(90, land);
              else chip(enemyCenter);
            });
          }
        } else if (kind === 'thunder') {
          fx?.converge(petMouth, st.glow, 24, 90, 0.34);
          fx?.ring(petCenter, st.core, 70, 0.4);
          later(340, () => {
            playSfx('zap', snd);
            fx?.beam(petMouth, enemyCenter, st.glow, 0.3, 6);
            fx?.bolt(petMouth, enemyCenter, st.core);
            [-0.2, 0, 0.18].forEach((dx, i) => later(i * 70, () => fx?.bolt({ x: enemyCenter.x + es * dx, y: -20 }, enemyCenter, i === 1 ? st.hot : st.glow)));
            later(220, land);
          });
        } else if (kind === 'lash') {
          playSfx('whoosh', snd);
          fx?.beam(petMouth, enemyCenter, st.core, 0.2, 6);
          later(140, land);
        } else if (kind === 'dash') {
          // Mirage Strike: it blurs across the clearing and strikes from the shadows.
          setPetDash((n) => n + 1);
          playSfx('whoosh', snd);
          fx?.burst(petCenter, { color: [st.core, st.glow], count: 18, speed: 160, size: 8, gravity: -10, life: 0.7, shape: 'smoke' });
          later(280, land);
        } else if (kind === 'rain') {
          // Starfall: stars drop on the drifter one after another.
          fx?.rise(petCenter, st.core, 14);
          later(250, () => {
            for (let i = 0; i < 6; i += 1) {
              const to = i === 5 ? enemyCenter : jitter(0.6);
              later(i * 110, () => {
                const from = { x: to.x + (i - 2.5) * 14, y: -30 };
                fx?.beam(from, to, st.core, 0.3, 3);
                fx?.projectile(from, to, { color: i % 2 ? st.core : st.glow, size: 15, duration: 0.32, arc: 0, trail: colors, trailShape: 'star' }, i === 5 ? land : () => chip(to));
              });
            }
          });
        }
      });
    };

    /** The lock slams shut around the boss. */
    const sealLock = () => {
      playSfx('clank', snd);
      fx?.ring(enemyCenter, LOCK_COLOR, es * 0.7, 0.6);
      later(120, () => fx?.ring(enemyCenter, '#FFFFFF', es * 0.5, 0.5));
      doFlash('#9FC7EC');
      setShown((sh) => ({ ...sh, lock: true, enemyHp: state.enemyHp }));
      addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.95 }, 'LOGIC LOCK!', '#B9D6F2', true);
      setRibbon(`Logic Lock! ${state.lockNeed} right in a row breaks it`);
      later(2800, () => setRibbon(null));
    };
    /** A right answer against the lock: a bolt of light cracks it, and the last one shatters it. */
    const lockFx = () => {
      const top = { x: enemyCenter.x, y: enemyCenter.y - es * 0.95 };
      setCasting(true);
      later(300, () => setCasting(false));
      playSfx('cast', snd);
      fx?.projectile(wand, enemyCenter, { color: '#DCEBFA', size: 10, duration: 0.25, arc: 0, trail: ['#B9D6F2', '#FFFFFF'] }, () => {
        if (turn.lockBroken) {
          playSfx('shatter', snd);
          fx?.burst(enemyCenter, { color: ['#B9D6F2', '#FFFFFF', LOCK_COLOR], count: 44, speed: 460, size: 5, gravity: 420, life: 1, shape: 'confetti' });
          fx?.ring(enemyCenter, '#FFFFFF', es * 0.8, 0.6);
          doShake(16, 0.03);
          doFlash('#DCEBFA');
          hitEnemy(2);
          setShown((sh) => ({ ...sh, lock: false, enemyHp: state.enemyHp }));
          addFloater(top, 'LOCK SHATTERED!', '#B9D6F2', true);
          later(220, () => addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.3 }, `-${turn.shatter}`, '#8FE8FF', true));
          later(800, () => {
            playSfx('windup', snd);
            setRibbon('Memory Overload! Wrong answers now harden it');
          });
          later(3400, () => setRibbon(null));
        } else {
          playSfx('clank', snd);
          fx?.ring(enemyCenter, LOCK_COLOR, es * 0.55, 0.4);
          fx?.burst(enemyCenter, { color: ['#B9D6F2', '#FFFFFF'], count: 12, speed: 260, size: 3.5, gravity: 200 });
          addFloater(top, `CRACK ${turn.lockProgress}/${state.lockNeed}`, '#B9D6F2', true);
        }
      });
    };

    // When the wizard's own move is over (the enemy answers after this).
    let mainEnd = 0;

    if (turn.correct) {
      if (intent.kind === 'lock') {
        lockFx();
        mainEnd = turn.lockBroken ? 1300 : 500;
      } else if (intent.kind === 'spell') {
        const st = SPELL_STYLE[intent.spell];
        const crit = turn.bonuses.length >= 2;
        const baseDmg = turn.playerDamage;
        // The bar drops for the spell now and for the pet's move when that lands.
        // A hit that reaches half health stops there: the lock goes up.
        const hpAfterMain = turn.lockUp ? Math.max(state.enemyHp, shown.enemyHp - turn.playerDamage) : Math.max(0, shown.enemyHp - turn.playerDamage);
        // Damage number, bonus callouts and the health bar, all at the moment of impact.
        const showDamage = () => {
          addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.25 }, `-${baseDmg}`, intent.spell === 'nova' ? '#FFD76A' : intent.spell === 'bolt' ? '#8FE8FF' : '#84F1AE', true);
          if (crit) {
            later(120, () => addFloater({ x: enemyCenter.x, y: enemyCenter.y - es * 0.8 }, 'CRITICAL!', '#FFD76A', true));
            fx?.ring(enemyCenter, '#FFD76A', 210, 0.6);
            doShake(7, 0.02);
          }
          turn.bonuses.forEach((b, k) =>
            later(160 + k * 170, () => addFloater({ x: enemyCenter.x + (k % 2 ? 1 : -1) * es * 0.32, y: enemyCenter.y - es * 0.55 - k * 26 }, `${b.split('×')[0].trim().toUpperCase()}!`, '#3EEA80')),
          );
          setShown((sh) => ({ ...sh, enemyHp: hpAfterMain }));
          const top = { x: enemyCenter.x, y: enemyCenter.y - es * 0.95 };
          if (turn.hardened) later(60, () => addFloater({ x: top.x, y: top.y - 30 }, `HARDENED ×${(1 - 0.2 * turn.hardened).toFixed(1)}`, '#C9A8EA'));
          if (turn.lockUp) later(turn.pet?.damage ? 900 : 320, sealLock);
          if (turn.guarded) {
            playSfx('clank', snd);
            fx?.ring(enemyCenter, MOVE_INFO.guard.color, es * 0.55, 0.5);
            later(80, () => addFloater(top, 'GUARDED', '#B9D6F2', true));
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

      } else {
        // Guard: the wizard plants the staff and a ward rings them, ready for the hit.
        playSfx('shield', snd);
        fx?.converge(trainerCenter, '#8FC3F0', 26, 130, 0.45);
        later(320, () => {
          fx?.ring(trainerCenter, '#8FC3F0', th * 0.75, 0.6);
          fx?.ring(trainerCenter, '#FFFFFF', th * 0.55, 0.45);
          addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.55 }, 'GUARD UP', '#B9D6F2', true);
        });
        mainEnd = 700;
      }
      // Every right answer earns a charge, and a run of three earns a hint.
      if (turn.tokenGain > 0) later(520, () => addFloater({ x: trainerCenter.x + th * 0.35, y: trainerCenter.y - th * 0.15 }, `+${turn.tokenGain} charge`, '#F2C94C'));
      if (turn.hintEarned) later(760, () => addFloater({ x: trainerCenter.x - th * 0.35, y: trainerCenter.y - th * 0.8 }, 'HINT EARNED', '#84F1AE', true));

      if (intent.kind !== 'spell' && !turn.pet?.damage) setShown((sh) => ({ ...sh, enemyHp: state.enemyHp }));

      // Then the pet carries out its order.
      if (shot && turn.pet && kit) {
        petMoveFx(mainEnd + 200, shot);
        mainEnd += 200 + PET_SHOT_MS[shot];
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
      const top = { x: enemyCenter.x, y: enemyCenter.y - es * 0.95 };
      if (turn.timedOut) addFloater({ x: trainerCenter.x, y: trainerCenter.y - th * 0.6 }, 'TIME’S UP', '#F5B7A8', true);
      if (turn.lockReset) later(200, () => addFloater(top, 'LOCK RESET', '#B9D6F2', true));
      if (turn.counter) {
        later(250, () => addFloater(top, 'OVERLOAD BURST!', '#FF8A6B', true));
        doFlash('#C9A8EA');
      } else if (turn.overload > 0) {
        later(250, () => addFloater(top, `HARDENED ${turn.overload}/${OVERLOAD_MAX}`, '#C9A8EA', true));
        fx?.ring(enemyCenter, '#C9A8EA', es * 0.6, 0.45);
      }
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

  // An item was used: show what it did, and spend the real potion from the save.
  useEffect(() => {
    const use = state.itemUse;
    if (!use) return;
    const fx = fxRef.current;
    playSfx(use.id === 'charm' ? 'shield' : 'levelup', save.sound);
    const onPet = false;
    const at = onPet ? petCenter : trainerCenter;
    const h = onPet ? pw : th;
    const heals = use.id === 'potion' || use.id === 'mega';
    const text = heals ? `+${use.amount}` : use.id === 'cell' ? `+${use.amount} charge` : use.id === 'scroll' ? '+1 hint' : 'Shield up';
    fx?.rise(at, heals ? '#84F1AE' : use.id === 'cell' ? '#F2C94C' : '#B9D6F2', 22);
    fx?.ring(at, heals ? '#BBF7D2' : '#B9D6F2', 110, 0.6);
    addFloater({ x: at.x, y: at.y - h * 0.4 }, text, heals ? '#84F1AE' : use.id === 'cell' ? '#F2C94C' : '#B9D6F2', true);
    setShown((sh) => ({ ...sh, playerHp: state.playerHp, petHp: state.petHp }));
    spendItem(use.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.itemUse?.n]);
  const useItem = (id: ItemId) => {
    if (state.phase !== 'menu' || state.lock === 'up') return;
    dispatch({ type: 'item', id });
  };

  // The lock run is quick: after a right answer the next question opens on its own, with no explanation card in between.
  const chainLock = useRef(false);
  useEffect(() => {
    const t = state.turn;
    if (state.phase !== 'feedback' || !t || t.intent.kind !== 'lock' || !t.correct || t.lockBroken) return;
    chainLock.current = true;
    const id = window.setTimeout(() => dispatch({ type: 'next' }), reduce ? 400 : 1100);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.turn?.id]);
  useEffect(() => {
    if (state.phase === 'menu' && state.lock === 'up' && chainLock.current) {
      chainLock.current = false;
      act({ kind: 'lock' });
    } else chainLock.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);
  // Each lock question runs against the clock; running out counts as a miss.
  const lockQ = state.phase === 'question' && state.intent?.kind === 'lock';
  useEffect(() => {
    if (!lockQ) return;
    const id = window.setTimeout(() => dispatch({ type: 'answer', index: -1 }), LOCK_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [lockQ, state.asked.length]);

  // Boss phase changes get a ribbon, a rumble and a flash.
  useEffect(() => {
    // Half health is the Logic Lock's moment, which brings its own banner.
    if (phase > lastPhase.current && enemy.kind !== 'regular' && !(phase === 2 && state.lock === 'up')) {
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
      setShown({ enemyHp: state.enemyHp, playerHp: state.playerHp, petHp: state.petHp, lock: false });
      setReward(
        finishBattle({ enemyId: enemy.id, won: state.phase === 'won', rescued: state.rescued, history: state.history, askedIds: state.asked, elite, hp: state.playerHp }),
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
    if (bookLock) {
      playSfx('clank', save.sound);
      setLockNudge((n) => n + 1);
      return;
    }
    if (intent.kind === 'spell' && !canCast(state, intent.spell)) return;
    window.dispatchEvent(new CustomEvent('arena-guide-action', { detail: 'cast' }));
    const served = pickQuestion({
      enemy,
      difficulty: difficultyFor(intent, state),
      stats: save.topicStats,
      avoid: new Set([...state.asked, ...save.recentQuestionIds]),
      learned,
      books: booksForEnemy(enemy.id),
    });
    playSfx('select', save.sound);
    dispatch({ type: 'ask', intent, served, petMove: petOrder ?? undefined });
  };
  const orderPet = (id: PetMoveId) => {
    if (state.phase !== 'menu' || !petReady(state, id)) return;
    window.dispatchEvent(new CustomEvent('arena-guide-action', { detail: 'pet-order' }));
    playSfx('page', save.sound);
    setPetPick(id);
  };
  const answer = (index: number) => {
    if (state.phase === 'question') {
      window.dispatchEvent(new CustomEvent('arena-guide-action', { detail: 'answer' }));
      dispatch({ type: 'answer', index });
    }
  };

  // Low health: a reminder about potions at 30%, and an urgent prompt to retreat below 15%.
  // Potions only work on the map, so both point there. Retreating keeps the health the fight left you.
  const fighting = state.phase !== 'won' && state.phase !== 'lost';
  const hpShare = shown.playerHp / state.playerMaxHp;
  const hpBand: 'ok' | 'low' | 'critical' = !fighting ? 'ok' : hpShare < 0.15 ? 'critical' : hpShare <= 0.3 ? 'low' : 'ok';
  const retreat = () => {
    if (fighting) keepHp(state.playerHp);
    navigate('/arena');
  };
  const goToLibrary = () => {
    const missing = missingBooks(enemy.id, learned)[0];
    if (fighting) keepHp(state.playerHp);
    navigate(`/arena?library=1${missing ? `&book=${encodeURIComponent(missing)}` : ''}`);
  };

  keyHandler.current = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (state.phase === 'menu' && state.lock === 'up') {
      if (key === '1' || key === 'enter') {
        e.preventDefault();
        act({ kind: 'lock' });
      }
    } else if (state.phase === 'menu') {
      if (key === '1') act({ kind: 'spell', spell: 'spark' });
      else if (key === '2') act({ kind: 'spell', spell: 'bolt' });
      else if (key === '3') act({ kind: 'spell', spell: 'nova' });
      else if (key === '4') act({ kind: 'guard' });
      else if (key === 'q') orderPet('basic');
      else if (key === 'w') orderPet('skill');
      else if (key === 'e') orderPet('signature');
      else if (key === 'r' && hpBand === 'critical') retreat();
      else if (key === 'i') setItemsOpen((o) => !o);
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
  }, [state.phase, state.turnCount, showResult, fbStage]);

  // The grimoire: which spread is open, and what is written on its pages.
  const spread: Spread | null =
    state.phase === 'menu' && !intro
      ? 'menu'
      : (state.phase === 'question' || (state.phase === 'feedback' && fbStage === 'reveal')) && state.served && state.intent
        ? 'question'
        : state.phase === 'feedback' && fbStage === 'card' && state.turn && state.served
          ? 'result'
          : null;

  const questionPages =
    spread === 'question' && state.served && state.intent ? (
      <>
        <Page side="left">
          <p className="grim-label">{TOPICS[state.served.q.topic].label} · {intentLabel(state)}</p>
          <h2 className="grim-q">{state.served.q.prompt}</h2>
          {state.intent.kind === 'lock' && state.phase === 'question' && (
            <div className="hud-timer" key={state.asked.length} role="timer" aria-label={`${LOCK_SECONDS} seconds to answer`}>
              <span style={{ animationDuration: `${LOCK_SECONDS}s` }} />
            </div>
          )}
          {state.phase === 'question' && state.hints > 0 && state.eliminated.length === 0 && (
            <button type="button" className="grim-link" aria-keyshortcuts="h" onClick={() => dispatch({ type: 'hint' })}>
              <Lightbulb className="h-4 w-4" aria-hidden="true" /> Use a hint: cross out two wrong answers (H) · {state.hints} left
            </button>
          )}
          {state.phase === 'question' && state.hints === 0 && (
            <p className="mt-3 text-xs font-semibold text-[#6B5A44]">No hints yet. {HINT_STREAK - (state.streak % HINT_STREAK)} more right in a row earns one.</p>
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
          {state.turn.pet && kit && <p className="grim-note">{petLine(kit.name, state.turn.pet)}</p>}
          {!state.turn.correct && kit && state.petOrder && <p className="grim-note">{kit.name} held back: pets act on right answers</p>}
          {state.turn.petFainted && kit && <p className="grim-note">{kit.name} fainted and sits out the rest of the fight</p>}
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
  if (spread && spread !== 'menu') lastPages.current = spread === 'question' ? questionPages : resultPages;


  const streakOn = state.streak >= 2;
  // Bosses and mini-bosses call their heavy blow a turn early.
  const heavyNext = enemy.kind !== 'regular' && nextMove !== 'heavy' && upcomingMove(state) === 'heavy';

  // The ability cards next to the spell book.
  const AIM = { easy: 5, medium: 3, hard: 2 } as const;
  const abilities: Ability[] = [
    ...SPELLS.map((spell, i) => {
      const diff = difficultyFor({ kind: 'spell', spell: spell.id }, state);
      const ok = canCast(state, spell.id);
      const needs = spell.streak ? `Streak ${Math.min(state.streak, spell.streak)}/${spell.streak}` : `Needs ${spell.cost} charge`;
      return {
        key: String(i + 1),
        id: spell.id,
        name: spell.name,
        power: spell.damage,
        aim: AIM[diff],
        questions: spell.streak ?? spell.cost + 1,
        cost: spell.cost,
        streak: spell.streak,
        difficulty: DIFF_LABEL[diff],
        blurb: nextMove === 'guard' ? (spell.id === 'nova' ? `${spell.blurb} ${enemy.name}'s guard would soak 88% of it.` : `${spell.blurb} Halved by ${enemy.name}'s guard.`) : spell.blurb,
        ink: SPELL_INK[spell.id],
        disabled: !ok,
        note: ok ? undefined : needs,
      } satisfies Ability;
    }),
    {
      key: '4',
      id: 'guard',
      name: 'Guard',
      power: 0,
      aim: 5,
      questions: 1,
      cost: 0,
      difficulty: DIFF_LABEL.easy,
      blurb:
        nextMove === 'heavy'
          ? `Answer an easy question to block most of ${enemy.name}'s heavy blow. Still earns a charge.`
          : heavyNext
            ? `Answer an easy question to block 70% of this hit. ${enemy.name}'s heavy blow comes next turn: you may want Guard then.`
            : 'Answer an easy question to block 70% of the next hit. Still earns a charge and keeps your streak going.',
      ink: '#2F5E8A',
      disabled: false,
    },
  ];

  // The pet's order cards: every move of its line, with the ones a later form unlocks greyed out.
  const petCards: PetCard[] = kit
    ? [...kit.moves, ...kit.locked].map((m) => ({
        id: m.id,
        key: m.id === 'basic' ? 'Q' : m.id === 'skill' ? 'W' : 'E',
        name: m.name,
        kind: m.kind,
        power: m.power,
        cooldown: m.cooldown,
        rest: state.petCooldowns[m.id],
        unlockAt: m.stage > kit.stage ? STAGE_LEVEL[m.stage] : undefined,
        blurb: m.blurb,
      }))
    : [];
  const target = targetFor(state);

  return (
    <div ref={sceneRef} className="fixed inset-0 z-40 overflow-hidden bg-[#1A1320] text-ink">
      <motion.div className="absolute inset-0" animate={shakeCtl}>
        <BattleBackdrop mood={mood} region={region} scene={scene} custom={customArena} hd={hdArena} />

        {/* Contact shadows: a soft dark-purple oval right under each fighter's feet, on the ground, even when one hovers. */}
        {[
          { p: enemyFeet, w: es * 0.62 },
          { p: trainerFeet, w: tw * 0.6 },
          ...(petSnap && species ? [{ p: petFeet, w: pw * 0.6 }] : []),
        ].map(({ p, w }, i) => (
          <div key={i} className="pointer-events-none absolute rounded-[50%]" style={{ left: p.x - w / 2, top: p.y - w * 0.1, width: w, height: w * 0.2, background: 'radial-gradient(ellipse, rgba(20, 10, 40, 0.35) 0%, rgba(20, 10, 40, 0.35) 55%, rgba(20, 10, 40, 0) 100%)' }} aria-hidden="true" />
        ))}
        {/* The glowing ring under whoever's move it is. */}
        {actor && <ActorRing at={actor === 'enemy' ? enemyFeet : actor === 'pet' ? petFeet : trainerFeet} width={actor === 'enemy' ? es * 0.78 : actor === 'pet' ? pw * 1.05 : tw * 0.95} color={actor === 'enemy' ? '#FF7A5C' : '#7CF0B0'} />}

        {/* Enemy */}
        <div className="absolute" style={{ left: enemyFeet.x, top: enemyFeet.y - hover, width: es, height: es, transform: arena ? `translate(-50%, -${(enemyBottom * 100).toFixed(1)}%)` : 'translate(-50%, -94%)' }}>
          <motion.div
            className="h-full w-full"
            initial={reduce ? false : { y: -scene.h * 0.7, opacity: 0, scale: 0.7 }}
            animate={vanish ? { x: scene.w * 0.28, opacity: 0, scale: 0.85 } : { x: 0, y: 0, opacity: 1, scale: 1 }}
            transition={vanish ? { duration: 0.9, ease: 'easeIn' } : { type: 'spring', stiffness: 130, damping: 11, delay: 0.1 }}
          >
            <motion.div key={`lunge-${lunge}`} className="h-full w-full" animate={lunge > 0 && !reduce ? { x: [0, -es * 0.06, -scene.w * 0.2, -scene.w * 0.2, 0], y: [0, -es * 0.04, es * 0.3, es * 0.3, 0] } : { x: 0, y: 0 }} transition={{ duration: 0.55, times: [0, 0.2, 0.5, 0.62, 1], ease: 'easeInOut' }}>
              <motion.div key={`knock-${knock.n}`} className={`h-full w-full ${state.phase === 'lost' || hurtEnemy || SPRITES[`enemy-${enemy.id}-battle`] ? '' : 'arena-breathe'}`} animate={knock.n > 0 && !reduce ? { x: [0, knock.power, knock.power * 0.25, 0], rotate: [0, knock.power * 0.1, -knock.power * 0.03, 0] } : { x: 0, rotate: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
                {phase === 3 && !reduce && <div className="arena-aura absolute inset-[-8%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(150, 138, 129,0.55), transparent 65%)' }} />}
                {boss && !reduce && <div className="arena-aura absolute inset-[-12%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(62, 234, 128,0.45), transparent 66%)' }} />}
                {elite && !reduce && <div className="arena-aura absolute inset-[-14%] rounded-full" style={{ background: ELITE_AURA }} />}
                {telegraph && nextMove === 'heavy' && !reduce && <div className="arena-telegraph absolute inset-[-10%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(192, 80, 77, 0.55), transparent 64%)' }} />}
                {charging && !reduce && <div className="absolute inset-[-16%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(150, 138, 129,0.6), transparent 66%)' }} />}
                {charging && !reduce && (
                  <motion.span initial={{ scale: 0, y: 10 }} animate={{ scale: [0, 1.3, 1], y: 0 }} className="absolute left-1/2 -top-[6%] -translate-x-1/2 rounded-full border border-black/10 bg-[#968A81] px-3 text-2xl font-semibold text-[#FFFFFF]" aria-hidden="true">!</motion.span>
                )}
                <div className="h-full w-full" style={impactOn === 'enemy' ? { filter: 'brightness(0) invert(1)' } : undefined}>
                  <MonsterArt enemyId={enemy.id} size={es} pixelScale={SPRITES_ON ? k : undefined} hurt={hurtEnemy} charging={charging} attacking={lunging} />
                </div>
                {shown.lock && (
                  <div className="arena-guard pointer-events-none absolute inset-[-4%] rounded-[38%] border-[3px]" style={{ borderColor: LOCK_COLOR, background: 'repeating-linear-gradient(135deg, rgba(185,214,242,0.22) 0 6px, rgba(185,214,242,0.05) 6px 14px)', boxShadow: '0 0 28px rgba(127,176,222,0.7), inset 0 0 18px rgba(220,235,250,0.6)' }} aria-hidden="true" />
                )}
                {state.overload > 0 && !shown.lock && !reduce && (
                  <div className="arena-telegraph pointer-events-none absolute inset-[-8%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(138, 91, 184, 0.4), transparent 62%)' }} aria-hidden="true" />
                )}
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
              style={{ left: enemyFeet.x, top: enemyFeet.y - hover - es * (SPRITES[`enemy-${enemy.id}-battle`] && !mobSheet ? enemyBottom - (SPRITES[`enemy-${enemy.id}-battle`].ink?.[0] ?? 0.1) : 0.9) - 6 }}
              initial={reduce ? false : { y: 12, opacity: 0, scale: 0.6 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              aria-hidden="true"
            >
              {/* The pulse lives on the inner pill so it can't undo the outer offset. */}
              <div className="-translate-x-1/2 -translate-y-full">
                <span className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1 text-base font-semibold shadow-[0_6px_18px_-8px_rgba(0,0,0,0.6)] ${nextMove === 'heavy' && !reduce ? 'arena-telegraph' : ''}`} style={{ background: move.bg, borderColor: move.color, color: move.color }}>
                  <move.Icon className="h-4 w-4" /> {move.label}
                  {kit && !petFainted && <span className="text-sm font-bold opacity-80">→ {target === 'pet' ? kit.name : 'You'}</span>}
                </span>
                {heavyNext && state.lock !== 'up' && (
                  <span className="mx-auto mt-1 flex w-fit items-center gap-1 whitespace-nowrap rounded-full border-2 px-2 py-0.5 text-xs font-bold" style={{ background: MOVE_INFO.heavy.bg, borderColor: MOVE_INFO.heavy.color, color: MOVE_INFO.heavy.color }}>
                    <Hammer className="h-3 w-3" /> Heavy next turn
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trainer */}
        <div className="absolute" style={{ zIndex: 2, left: trainerFeet.x, top: trainerFeet.y, width: tw, height: th, transform: arena && hero ? 'translate(-50%, -97.4%)' : 'translate(-50%, -96%)' }}>
          <motion.div
            className="h-full w-full"
            animate={casting && !reduce ? { x: [0, tw * 0.18, 0], opacity: 1 } : state.phase === 'lost' && !reduce ? { x: 0, rotate: -12, y: 10, opacity: 1 } : hurtPlayer && !reduce ? { x: [0, -tw * 0.16, -tw * 0.06, -tw * 0.1, 0], y: [0, -tw * 0.03, 0, 0, 0], opacity: 1 } : { x: 0, rotate: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.4 }}
            initial={reduce ? false : { x: -scene.w * 0.3, opacity: 0 }}
          >
            <div className={`${hurtPlayer ? 'brightness-150 saturate-50' : ''} ${state.phase === 'lost' ? 'grayscale' : 'arena-breathe'}`}>
              <div style={impactOn === 'player' ? { filter: 'brightness(0) invert(1)' } : undefined}>
                <TrainerArt equipped={save.equipped} wizard={save.wizard} size={tw} pixelScale={SPRITES_ON ? k : undefined} casting={casting} hurt={hurtPlayer} />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Pet */}
        {petSnap && species && (
          <div className="absolute" style={{ zIndex: 1, left: petFeet.x, top: petFeet.y, width: pw, transform: 'translate(-50%, -94%)' }}>
            <motion.div key={`pet-${petHop}-${petDash}`} animate={petDash > 0 && !reduce ? { x: [0, enemyFeet.x - petFeet.x - es * 0.5, enemyFeet.x - petFeet.x - es * 0.5, 0], y: [0, -pw * 0.5, -pw * 0.15, 0], opacity: 1 } : petHop > 0 && !reduce ? { x: 0, y: [0, -pw * 0.35, 0, -pw * 0.18, 0], opacity: 1 } : { x: 0, y: 0, opacity: 1 }} transition={petDash > 0 ? { duration: 0.75, times: [0, 0.34, 0.55, 1], ease: 'easeInOut' } : { duration: 0.6 }} initial={reduce ? false : { x: -scene.w * 0.3, opacity: 0 }}>
              <motion.div
                className={state.phase === 'lost' || petFainted ? 'grayscale' : 'arena-hop'}
                animate={petFainted && !reduce ? { rotate: -80, y: pw * 0.3, opacity: 0.55 } : hurtPet && !reduce ? { x: [0, -pw * 0.2, -pw * 0.08, -pw * 0.12, 0], rotate: 0, y: 0, opacity: 1 } : { x: 0, rotate: 0, y: 0, opacity: petFainted ? 0.55 : 1 }}
                transition={{ duration: petFainted ? 0.6 : 0.4 }}
                style={{ transformOrigin: '50% 90%' }}
              >
                <div className={hurtPet ? 'brightness-150 saturate-50' : ''} style={impactOn === 'pet' ? { filter: 'brightness(0) invert(1)' } : undefined}>
                  <PetArt speciesId={petSnap.speciesId} stage={stageOf(petSnap.level)} shiny={petSnap.shiny} size={pw} pixelScale={SPRITES_ON ? k : undefined} anim={hurtPet ? 'hurt' : petActing ? 'attack' : 'idle'} />
                </div>
              </motion.div>
            </motion.div>
          </div>
        )}

        {/* Foliage and rocks along the edges, in front of the fighters (a painted arena brings its own). */}
        {arena && !customArena && !hdArena && <BattleForeground region={region} mobId={enemy.id} scene={scene} />}

        {/* Status plates on the ground under each fighter */}
        {state.phase !== 'won' && state.phase !== 'lost' && (
          <>
            <UnitPlate at={{ x: trainerFeet.x, y: trainerFeet.y + 8 }} width={plateW} name={save.wizard?.name || 'You'} level={trainer.level} hp={shown.playerHp} maxHp={state.playerMaxHp} tone="ally"
              tag={state.shield ? <span className="hud-note" style={{ color: '#2F6B4A' }}>Shield</span> : undefined}>
              <span className="hud-stat"><span className="hud-stat-k">Charge</span><Pips filled={state.tokens} total={MAX_TOKENS} color="#B8893A" label="Charge" /></span>
              <span className="hud-stat"><span className="hud-stat-k">Streak</span><Pips filled={Math.min(state.streak, HINT_STREAK)} total={HINT_STREAK} color="#2F8F57" label="Right answers in a row" /></span>
              <span className="hud-note" title={`${HINT_STREAK} right answers in a row earn a hint (up to ${MAX_HINTS})`} style={{ color: state.hints ? '#2F6B4A' : undefined }}>Hints {state.hints}</span>
            </UnitPlate>
            {petSnap && kit && (
              <UnitPlate at={{ x: petFeet.x, y: petFeet.y + 8 }} width={plateW * 0.9} name={kit.name} level={petSnap.level} tone="ally"
                tag={petFainted ? <span className="hud-note" style={{ color: '#8E2A2A' }}>Fainted</span> : undefined}>
                <span className="hud-elem" style={{ background: ELEMENT_STYLE[kit.element].core }}>{ELEMENT_STYLE[kit.element].label}</span>
                {!petFainted && petOrder && state.phase === 'menu' && <span className="hud-note min-w-0 truncate">{kit.moves.find((m) => m.id === petOrder)?.name}</span>}
              </UnitPlate>
            )}
            <UnitPlate at={{ x: enemyFeet.x, y: enemyFeet.y + 8 }} width={plateW * 1.1} name={enemy.name} level={enemyLevel} hp={shown.enemyHp} maxHp={state.enemyMaxHp} tone="foe"
              weakness={{ topic: enemy.weakness, label: TOPICS[enemy.weakness].label }}
              tag={boss ? <span className="hud-note" style={{ color: '#8A6A1E' }}>Boss</span> : enemy.kind === 'miniboss' ? <span className="hud-note" style={{ color: '#5B3A8C' }}>Mini-boss</span> : elite ? <span className="hud-note" style={{ color: '#8E2A2A' }}>Elite</span> : undefined}>
              {state.lock === 'up' ? (
                <span className="hud-note" style={{ color: '#2D4F8F' }}>Locked · {state.lockProgress}/{state.lockNeed}</span>
              ) : (
                <span className="hud-note" style={{ color: move.tint }}>Next: {move.label}{kit && !petFainted ? ` at ${target === 'pet' ? kit.name : 'you'}` : ''}</span>
              )}
              {heavyNext && state.lock !== 'up' && <span className="hud-note" style={{ color: '#8E2A2A' }}>Then: Heavy!</span>}
              {state.overload > 0 && <span className="hud-note" style={{ color: '#5B3A8C' }}>Overload {state.overloadStacks}/{OVERLOAD_MAX} · {state.overload} {state.overload === 1 ? 'turn' : 'turns'} left</span>}
            </UnitPlate>
          </>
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

      <div className="absolute right-3 top-3 z-[52] flex gap-2">
        <button type="button" onClick={toggleSound} aria-pressed={save.sound} aria-label={save.sound ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'} className="leather-btn flex h-9 w-9 items-center justify-center">
          {save.sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <button type="button" onClick={toggleMusic} aria-pressed={save.music} aria-label={save.music ? 'Music on. Turn music off' : 'Music off. Turn music on'} className={`leather-btn flex h-9 w-9 items-center justify-center ${save.music ? '' : 'opacity-60'}`}>
          <Music className="h-4 w-4" />
        </button>
        <button type="button" onClick={toggleFullscreen} aria-label="Toggle full screen" className="leather-btn flex h-9 w-9 items-center justify-center">
          <Maximize2 className="h-4 w-4" />
        </button>
        <button type="button" onClick={retreat} aria-label="Retreat to the map" className={`leather-btn flex h-9 items-center gap-1.5 px-3 text-sm font-bold ${hpBand === 'critical' ? 'hud-retreat-hot' : ''}`}>
          <LogOut className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Retreat</span>
        </button>
      </div>

      {hpBand !== 'ok' && state.phase === 'menu' && (
        <div className={`hud-alert ${hpBand === 'critical' ? 'is-urgent' : ''}`} role={hpBand === 'critical' ? 'alert' : 'status'}>
          <p className="hud-alert-k">{hpBand === 'critical' ? 'Retreat!' : 'Health low'}</p>
          <p className="hud-alert-t">
            {hpBand === 'critical'
              ? `${shown.playerHp} health left. One more hit could end this fight.`
              : `${shown.playerHp}/${state.playerMaxHp} health.`}{' '}
            {(save.potions ?? 0) > 0
              ? `Open Items (I) to drink a potion: you have ${state.bag.potion}, each restores ${POTION.heal}.`
              : `You have no potions. The Trader on Waystation Deck sells them for ${POTION.price} credits.`}
          </p>
          {hpBand === 'critical' && (
            <button type="button" className="hud-alert-go" onClick={retreat} aria-keyshortcuts="R">
              Retreat to the map (R)
            </button>
          )}
        </div>
      )}

      {/* Streak badge + ribbons */}
      <AnimatePresence>
        {streakOn && state.phase !== 'won' && state.phase !== 'lost' && (
          <motion.div key="streak" initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} className="pointer-events-none absolute left-1/2 top-[6.2rem] z-[52] -translate-x-1/2 sm:top-24">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-gradient-to-b from-[#84F1AE] to-[#1FB85A] px-4 py-1 text-base font-semibold text-[#062C18] shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
              <Flame className="h-5 w-5" aria-hidden="true" /> {state.streak} in a row{state.streak >= HINT_STREAK ? ' · Nova ready' : ' · BONUS'}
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
        {spread === 'menu' && !showResult && state.lock === 'up' && !chainLock.current && (
          <div className="hud-lock" role="group" aria-label="Logic Lock">
            <p className="hud-lock-k">Logic Lock</p>
            <p className="hud-lock-t">
              {enemy.name} has sealed itself. Answer {state.lockNeed} in a row, {LOCK_SECONDS} seconds each, to break it. A miss resets the run, and it hits back.
            </p>
            <div className="hud-lock-row">
              <Pips filled={state.lockProgress} total={state.lockNeed} color={LOCK_COLOR} label="Lock run" />
              <button type="button" className="hud-lock-go" data-autofocus="" aria-keyshortcuts="1 Enter" onClick={() => act({ kind: 'lock' })}>
                Start the run <span aria-hidden="true">(1)</span>
              </button>
            </div>
          </div>
        )}
        {spread === 'menu' && !showResult && state.lock !== 'up' && (
          <ItemsBar
            bag={state.bag}
            usable={{
              potion: state.playerHp < state.playerMaxHp,
              mega: state.playerHp < state.playerMaxHp,
              cell: state.tokens < MAX_TOKENS,
              scroll: state.hints < MAX_HINTS,
              charm: !state.shield,
            }}
            open={itemsOpen}
            onToggle={() => setItemsOpen((o) => !o)}
            onUse={useItem}
            buffs={save.buffs}
            high={scene.w < 1100}
          />
        )}
        {spread === 'menu' && !showResult && state.lock !== 'up' && (
          <SpellFan abilities={abilities} onCast={(id) => act(id === 'guard' ? { kind: 'guard' } : { kind: 'spell', spell: id })} compact={scene.w < 940} charge={state.tokens} maxCharge={MAX_TOKENS} locked={bookLock ?? undefined} nudge={lockNudge} onLibrary={goToLibrary} />
        )}
        {spread === 'menu' && !showResult && kit && !petFainted && state.lock !== 'up' && (
          <PetOrders petName={kit.name} element={kit.element} cards={petCards} order={petOrder} onOrder={orderPet} compact={scene.w < 940} stacked={scene.w < 640} />
        )}
        <Book spread={spread === 'menu' ? null : spread} opened onOpen={() => playSfx('select', save.sound)} onClose={() => {}} sceneW={scene.w} sceneH={scene.h} label={spread === 'question' ? 'Question' : 'Result'}>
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
  if (intent.kind === 'lock') return `Logic Lock ${state.lockProgress + 1}/${state.lockNeed} · ${DIFF_LABEL[state.served.q.difficulty]}`;
  return `Guard · ${DIFF_LABEL[state.served.q.difficulty]}`;
}

function petLine(name: string, pet: NonNullable<TurnResult['pet']>): string {
  if (pet.kind === 'attack') return `${name} used ${pet.name} for ${pet.damage} damage`;
  if (pet.kind === 'heal') return `${name} used ${pet.name} and healed you ${pet.heal}`;
  if (pet.kind === 'shield') return `${name} used ${pet.name}: the next hit is blocked`;
  return `${name} used ${pet.name}: +1 hint`;
}

function feedbackHeadline(state: BattleState, enemy: Enemy): string {
  const line = turnLine(state, enemy);
  return state.turn?.hintEarned ? `${line} Three in a row: you earned a hint.` : line;
}

function turnLine(state: BattleState, enemy: Enemy): string {
  const t = state.turn!;
  const total = t.playerDamage + (t.pet?.damage ?? 0);
  const victim = t.target === 'pet' ? (state.cfg.pet?.name ?? 'your pet') : 'you';
  if (t.correct) {
    if (t.lockBroken) return `The lock shattered for ${t.shatter} damage! ${enemy.name} falls into Memory Overload: for ${OVERLOAD_TURNS} turns, wrong answers harden it.`;
    if (t.intent.kind === 'lock') return `Crack! ${t.lockProgress} of ${state.lockNeed}.`;
    if (t.lockUp) return `${total} damage, and ${enemy.name} sealed itself in a Logic Lock. Answer ${state.lockNeed} in a row to break it.`;
    if (t.rescued) return `${total} damage! ${enemy.name} ran away, and the pet it guarded joins you.`;
    if (state.outcome === 'won') return `${total} damage! ${enemy.name} ran away!`;
    if (t.intent.kind === 'guard') return t.frozen || !t.enemyActed ? 'You raised your guard.' : t.blocked ? `Guarded, and your shield took the hit.` : `Guarded! ${enemy.name} only hits ${victim} for ${t.enemyDamage}.`;
    if (t.guarded) return t.intent.kind === 'spell' && t.intent.spell === 'nova' ? `${enemy.name}’s guard soaked your Nova: only ${t.playerDamage} damage.` : `Guarded: only ${t.playerDamage} damage.`;
    if (t.move === 'heavy') return `Staggered it mid-swing! ${t.playerDamage} damage.`;
    if (t.enemyActed && t.enemyDamage > 0) return `Direct hit! ${t.playerDamage} damage. ${enemy.name} hits ${victim === 'you' ? 'back' : victim} for ${t.enemyDamage}.`;
    return `Direct hit! ${t.playerDamage} damage.`;
  }
  if (t.counter) return `Memory Overload burst! ${enemy.name} hits ${victim} for ${t.enemyDamage}.`;
  if (t.lockReset || (t.intent.kind === 'lock' && t.enemyActed)) return `${t.timedOut ? 'Time ran out' : 'Wrong'}: the lock run resets, and ${enemy.name} hits ${victim} for ${t.enemyDamage}.`;
  if (t.overload > 0) return `Wrong, and ${enemy.name} hardens (${t.overload} of ${OVERLOAD_MAX}). It hits ${victim} for ${t.enemyDamage}.`;
  if (t.frozen) return `Your ability fizzled, but ${enemy.name} is frozen solid and can’t strike.`;
  if (t.blocked) return `Wrong, but your shield blocked ${enemy.name}’s hit.`;
  if (t.move === 'heavy') return `It was winding up: ${enemy.name} slams ${victim} for ${t.enemyDamage}.`;
  if (t.move === 'guard') return `Your ability fizzled, but ${enemy.name} was guarding: only ${t.enemyDamage} damage${victim === 'you' ? '' : ` to ${victim}`}.`;
  return `Your ability fizzled. ${enemy.name} hits ${victim} for ${t.enemyDamage}.`;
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
