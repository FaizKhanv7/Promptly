// Pure battle logic for the arena. A reducer with no randomness and no
// side effects, so every turn is reproducible and easy to reason about.
// Question selection (which is random) happens outside, in ./pick.ts, and
// arrives here as part of the `ask` action.
//
// Turn flow: your turn, then the enemy's, every time: pick an action (a spell
// or Guard) -> answer one question -> your attack resolves -> the enemy answers
// back (unless your attack just ended the fight) -> feedback -> back to the menu.
//   * Right answer: your spell lands, your pet carries out its order, you earn
//     a charge, the streak grows (every 3 in a row earns a hint), and you brace
//     for the reply, so the enemy's hit lands lighter.
//   * Wrong answer: your spell fizzles, your pet holds back, the streak ends,
//     and the enemy's full hit lands.
// Costs are counted in questions: Pulse is free, Arc spends 2 charge (two right
// answers' worth) and Nova needs 3 right answers in a row, which it uses up.
// The pet is a fighter with its own health. The enemy aims at the pet some
// turns (every other turn for a tank, which draws fire), and a pet at 0 health
// faints and sits out the rest of the fight.
// A drifter that reaches 0 health runs away (and, if it guarded a pet, the pet
// is rescued on the spot). Pulse is free, so there is always a spell to cast.
//
// Every turn the enemy also shows its next move (moveFor), so the player can
// answer it: a Heavy wind-up punishes a miss but can be staggered (or Guarded),
// a Guard halves Pulse and Arc and smothers almost all of a Nova, so it is the
// moment to build charge, and a Drain is the time to pick an easier question.
// Bosses and mini-bosses also show the move after that, so a heavy blow is
// announced a whole turn ahead (upcomingMove).
//
// Mini-bosses and bosses fight in two halves. At half health they seal
// themselves in a Logic Lock: no damage gets through until the player answers
// a quick run of questions in a row (LOCK_NEED, against a clock). A right answer
// cracks it and the boss holds its turn; a miss resets the run and the boss hits.
// When the lock shatters the boss goes into Memory Overload for a few turns:
// each wrong answer then hardens it (it takes less damage) and builds toward a
// counter-blast, so guessing your way through costs more than it did.

import { CHARGE_PER_RIGHT, ELITE, HINT_STREAK, MAX_HINTS, MAX_TOKENS, START_TOKENS, SPELLS } from '../data/enemies.ts';
import { FROST_TURNS, SURGE_MULT, VIGOR_HP, baseMaxHp } from '../data/trader.ts';
import { HEAL_AMOUNT, type ItemId } from '../data/items.ts';
import type { PetKit, PetMove, PetMoveId, PetMoveKind } from '../data/petMoves.ts';
import type { ArenaQuestion, Difficulty, Enemy, EnemyMove, PetRole, SpellId, TopicId } from '../types';

type BattlePhase = 'menu' | 'question' | 'feedback' | 'won' | 'lost';
/** A spell, Guard (answer an easy question to brace hard against this turn's hit), or a try at a boss's Logic Lock. */
export type Intent = { kind: 'spell'; spell: SpellId } | { kind: 'guard' } | { kind: 'lock' };
export type Served = { q: ArenaQuestion; order: number[]; correctDisplay: number };

export type BattleConfig = {
  enemy: Enemy;
  petRole: PetRole | null;
  petTopic: TopicId | null;
  trainerLevel: number;
  /** A regular drifter guarding a pet the player doesn't own yet: when it runs away, the pet is rescued. */
  guardsPet: boolean;
  /** An Elite rematch: more health, harder hits and harder questions. */
  elite?: boolean;
  /** Health carried in from the map (health only comes back with potions). Missing means full. */
  startHp?: number;
  /** Trader spells that are running: Power Surge, Iron Heart, Frostbind. */
  surge?: boolean;
  vigor?: boolean;
  frost?: boolean;
  /** The partner pet's fighting kit (health and moves for its stage). Missing means no pet fights. */
  pet?: PetKit | null;
  /** Items in the bag (Health Potions from the save, plus any spawned in). */
  bag?: Partial<Record<ItemId, number>>;
};

/** What the pet did this turn. */
export type PetAction = { move: PetMoveId; name: string; kind: PetMoveKind; damage: number; heal: number };
export type Target = 'wizard' | 'pet';

export type HistoryEntry = {
  qid: string;
  topic: TopicId;
  prompt: string;
  correct: boolean;
  chosenText: string;
  correctText: string;
  explanation: string;
  sourceId?: string;
};

export type TurnResult = {
  id: number;
  correct: boolean;
  intent: Intent;
  playerDamage: number;
  enemyDamage: number;
  heal: number;
  blocked: boolean;
  tokenLoss: number;
  tokenGain: number;
  bonuses: string[];
  /** The pet's move, when you answered right and it was able to fight. */
  pet: PetAction | null;
  /** Who the enemy's hit was aimed at. */
  target: Target;
  /** The pet fainted this turn. */
  petFainted: boolean;
  /** The drifter ran away this turn, taking the pet it guarded into the party. */
  rescued: boolean;
  /** The enemy took its turn after yours (false when your attack ended the fight). */
  enemyActed: boolean;
  /** You answered right, so the enemy's hit was softened. */
  braced: boolean;
  /** The move the enemy made this turn. */
  move: EnemyMove;
  /** A right answer into the enemy's Guard: Pulse and Arc halved, Nova cut by GUARD_VS_NOVA. */
  guarded: boolean;
  /** You Guarded and answered right, so the enemy's hit was mostly blocked. */
  warded: boolean;
  /** This answer completed a run of HINT_STREAK and earned a hint. */
  hintEarned: boolean;
  /** Health a Drain took back. */
  enemyHeal: number;
  /** Frostbind held the enemy this turn, so it could not attack. */
  frozen?: boolean;
  /** Time ran out on a Logic Lock question (counts as wrong). */
  timedOut: boolean;
  /** The boss sealed itself in its Logic Lock this turn. */
  lockUp: boolean;
  /** Right answers so far in the run against the lock, after this answer. */
  lockProgress: number | null;
  /** A miss reset the run against the lock. */
  lockReset: boolean;
  /** This answer broke the lock, and the shatter did this much damage. */
  lockBroken: boolean;
  shatter: number;
  /** Memory Overload: its stacks after this answer (each softens your damage), and whether it fired its counter-blast. */
  overload: number;
  counter: boolean;
  /** Overload stacks that softened your damage this turn. */
  hardened: number;
};

export type BattleState = {
  cfg: BattleConfig;
  phase: BattlePhase;
  outcome: 'continue' | 'won' | 'lost';
  playerMaxHp: number;
  playerHp: number;
  /** Enemy turns still frozen by Frostbind. */
  frozen: number;
  enemyMaxHp: number;
  enemyHp: number;
  tokens: number;
  streak: number;
  petHp: number;
  petMaxHp: number;
  /** Turns each pet move still has to rest. */
  petCooldowns: Record<PetMoveId, number>;
  /** The order given to the pet for the question being answered. */
  petOrder: PetMoveId | null;
  /** Items left, and the latest one used (n counts uses, so the screen can react to each). */
  bag: Record<ItemId, number>;
  itemUse: { id: ItemId; n: number; amount: number } | null;
  shield: boolean;
  /** Hints in hand: earned one per HINT_STREAK right answers in a row (or from a hint pet's Insight). */
  hints: number;
  /** The Logic Lock: none (regular drifters), ready (not reached yet), up, or broken. */
  lock: 'none' | 'ready' | 'up' | 'broken';
  lockProgress: number;
  lockNeed: number;
  /** Memory Overload: turns of the stance left, and stacks built by wrong answers. */
  overload: number;
  overloadStacks: number;
  /** Answers the enemy sat out (right answers against its lock), so its move pattern does not skip ahead. */
  held: number;
  served: Served | null;
  intent: Intent | null;
  eliminated: number[];
  selected: number | null;
  rescued: boolean;
  turn: TurnResult | null;
  turnCount: number;
  asked: string[];
  history: HistoryEntry[];
};

type BattleAction =
  | { type: 'ask'; intent: Intent; served: Served; petMove?: PetMoveId }
  | { type: 'answer'; index: number }
  | { type: 'hint' }
  | { type: 'item'; id: ItemId }
  | { type: 'next' };

const NO_COOLDOWNS: Record<PetMoveId, number> = { basic: 0, skill: 0, signature: 0 };

const enemyHpFor = (cfg: BattleConfig) => Math.round(cfg.enemy.hp * (cfg.elite ? ELITE.hp : 1));

/** The Logic Lock goes up at this share of health. */
export const LOCK_AT = 0.5;
/** Right answers in a row that break it, and the seconds each one gets. */
export const LOCK_NEED: Record<Enemy['kind'], number> = { regular: 0, miniboss: 3, boss: 4 };
export const LOCK_SECONDS = 12;
/** What the shattering lock takes off the boss, as a share of its health. */
const LOCK_SHATTER = 0.08;
/** Memory Overload: how long it lasts, how many stacks set off the counter-blast, and what each stack does. */
export const OVERLOAD_TURNS = 3;
export const OVERLOAD_MAX = 3;
export const OVERLOAD_DEFENSE = 0.2;
const OVERLOAD_BURST = 2.2;

type Pacing = Pick<BattleState, 'cfg' | 'turnCount'> & { held?: number };

/** The move the enemy makes this turn: bosses cycle their pattern, regulars alternate a strike with their signature. */
export function moveFor(state: Pacing): EnemyMove {
  const { enemy } = state.cfg;
  const n = state.turnCount - (state.held ?? 0);
  if (enemy.pattern?.length) return enemy.pattern[n % enemy.pattern.length];
  if (enemy.signature) return n % 2 === 1 ? enemy.signature : 'strike';
  return 'strike';
}

/** The move after this one, which bosses and mini-bosses show a turn early (so a heavy blow never comes unannounced). */
export function upcomingMove(state: Pacing): EnemyMove {
  return moveFor({ ...state, turnCount: state.turnCount + 1 });
}

export function initBattle(cfg: BattleConfig): BattleState {
  const base = baseMaxHp(cfg.trainerLevel);
  const bonus = cfg.vigor ? VIGOR_HP : 0;
  const max = base + bonus;
  const hp = Math.max(1, Math.min(base, Math.round(cfg.startHp ?? base))) + bonus;
  return {
    cfg,
    phase: 'menu',
    outcome: 'continue',
    playerMaxHp: max,
    playerHp: hp,
    frozen: cfg.frost ? FROST_TURNS : 0,
    enemyMaxHp: enemyHpFor(cfg),
    enemyHp: enemyHpFor(cfg),
    tokens: START_TOKENS,
    streak: 0,
    petHp: cfg.pet?.maxHp ?? 0,
    petMaxHp: cfg.pet?.maxHp ?? 0,
    petCooldowns: NO_COOLDOWNS,
    petOrder: null,
    bag: { potion: 0, mega: 0, cell: 0, scroll: 0, charm: 0, ...cfg.bag },
    itemUse: null,
    shield: false,
    hints: 0,
    lock: cfg.enemy.kind === 'regular' ? 'none' : 'ready',
    lockProgress: 0,
    lockNeed: LOCK_NEED[cfg.enemy.kind],
    overload: 0,
    overloadStacks: 0,
    held: 0,
    served: null,
    intent: null,
    eliminated: [],
    selected: null,
    rescued: false,
    turn: null,
    turnCount: 0,
    asked: [],
    history: [],
  };
}

/** 1 = normal, 2 = below half health, 3 = rage (below 30%). Only bosses and mini-bosses escalate. */
export function phaseOf(state: Pick<BattleState, 'enemyHp' | 'enemyMaxHp' | 'cfg'>): 1 | 2 | 3 {
  if (state.cfg.enemy.kind === 'regular') return 1;
  const ratio = state.enemyHp / state.enemyMaxHp;
  return ratio <= 0.3 ? 3 : ratio <= 0.5 ? 2 : 1;
}

/** How hard the enemy hits, as a share of its attack stat. Bosses get more turns, so each hit is a little lighter. */
const HIT_REGULAR = 1.75;
const HIT_BOSS = 1.45;
const HEAVY_MULT = 1.7;
/** A boss's heavy blow is bigger, since it is announced a turn ahead. */
const HEAVY_BOSS = 2;
/** Answering right braces you for the reply. */
const BRACE = 0.7;
/** Guarding and answering right lets only this share of the hit through. */
export const WARD = 0.3;
/** How much of a Nova an enemy's Guard lets through (it soaks 88%), and of Pulse, Arc and pet attacks. */
export const GUARD_VS_NOVA = 0.12;
export const GUARD_VS_OTHER = 0.5;
const PHASE_ATTACK: Record<1 | 2 | 3, number> = { 1: 1, 2: 1.25, 3: 1.5 };
const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * Mobs are meant to be easy: a regular drifter never asks a hard question (unless it's an Elite).
 * Bosses are meant to be hard: they ask one tier harder from the start and two below half health.
 * The mini-boss asks one tier harder below half health, and Elites always do.
 */
export function difficultyFor(intent: Intent, state: BattleState): Difficulty {
  // The lock run is quick: easy for a mini-boss, medium for a boss (one more for an Elite).
  if (intent.kind === 'lock') return DIFFICULTY_ORDER[Math.min((state.cfg.enemy.kind === 'boss' ? 1 : 0) + (state.cfg.elite ? 1 : 0), 2)];
  const base: Difficulty =
    intent.kind === 'spell'
      ? (SPELLS.find((s) => s.id === intent.spell)?.difficulty ?? 'easy')
      : 'easy';
  if (intent.kind !== 'spell') return base;
  const { enemy, elite } = state.cfg;
  const hurt = phaseOf(state) >= 2;
  const harder = (elite ? 1 : 0) + (enemy.kind === 'boss' ? (hurt ? 2 : 1) : enemy.kind === 'miniboss' && hurt ? 1 : 0);
  const cap = enemy.kind === 'regular' && !elite ? 1 : 2;
  return DIFFICULTY_ORDER[Math.min(DIFFICULTY_ORDER.indexOf(base) + harder, cap)];
}

/** The pet is in the fight and still standing. */
/** The pet is in the fight. It has no health of its own: it never gets hit and never faints. */
export const petUp = (state: Pick<BattleState, 'cfg'>) => !!state.cfg.pet;

/** A move the pet knows, can use now, and is not resting. */
export function petReady(state: Pick<BattleState, 'cfg' | 'petHp' | 'petCooldowns'>, id: PetMoveId): PetMove | null {
  if (!petUp(state)) return null;
  const move = state.cfg.pet!.moves.find((m) => m.id === id);
  return move && state.petCooldowns[id] <= 0 ? move : null;
}

/** The order a pet takes when the player gives none: its strongest ready move. */
export function autoPetMove(state: Pick<BattleState, 'cfg' | 'petHp' | 'petCooldowns'>): PetMoveId | null {
  if (!petUp(state)) return null;
  return (['signature', 'skill', 'basic'] as const).find((id) => petReady(state, id)) ?? null;
}

/** Who the enemy aims at: always the wizard, since the pet has no health to lose. */
export function targetFor(_state?: unknown): Target {
  return 'wizard';
}

export function canCast(state: Pick<BattleState, 'tokens' | 'streak'>, spell: SpellId): boolean {
  const def = SPELLS.find((s) => s.id === spell);
  return !!def && state.tokens >= def.cost && state.streak >= (def.streak ?? 0);
}

export function battleReducer(state: BattleState, action: BattleAction): BattleState {
  switch (action.type) {
    case 'ask': {
      if (state.phase !== 'menu') return state;
      const { intent, served } = action;
      // While the lock is up, breaking it is the only thing to do; there is nothing to break otherwise.
      if (state.lock === 'up' ? intent.kind !== 'lock' : intent.kind === 'lock') return state;
      // The pet sits out the lock run.
      const petOrder = intent.kind === 'lock' ? null : action.petMove && petReady(state, action.petMove) ? action.petMove : autoPetMove(state);
      let tokens = state.tokens;
      if (intent.kind === 'spell') {
        const def = SPELLS.find((s) => s.id === intent.spell);
        if (!def || !canCast(state, intent.spell)) return state;
        tokens -= def.cost;
      }
      return {
        ...state,
        phase: 'question',
        intent,
        served,
        tokens,
        petOrder,
        eliminated: [],
        selected: null,
        turn: null,
        asked: [...state.asked, served.q.id],
      };
    }

    // Using an item is a free action: it takes no question and does not use up the turn.
    case 'item': {
      if (state.phase !== 'menu' || state.lock === 'up' || (state.bag[action.id] ?? 0) < 1) return state;
      let { playerHp, petHp, tokens, hints, shield } = state;
      let amount = 0;
      if (action.id === 'potion' || action.id === 'mega') {
        amount = Math.min(HEAL_AMOUNT[action.id], state.playerMaxHp - playerHp);
        playerHp += amount;
      } else if (action.id === 'cell') {
        amount = Math.min(MAX_TOKENS, tokens + 2) - tokens;
        tokens += amount;
      } else if (action.id === 'scroll') {
        amount = Math.min(MAX_HINTS, hints + 1) - hints;
        hints += amount;
      } else {
        if (shield) return state;
        shield = true;
        amount = 1;
      }
      if (amount <= 0) return state;
      return { ...state, playerHp, petHp, tokens, hints, shield, bag: { ...state.bag, [action.id]: state.bag[action.id] - 1 }, itemUse: { id: action.id, n: (state.itemUse?.n ?? 0) + 1, amount } };
    }

    case 'hint': {
      if (state.phase !== 'question' || !state.served) return state;
      if (state.hints < 1 || state.eliminated.length > 0) return state;
      const wrong = state.served.order.map((_, i) => i).filter((i) => i !== state.served!.correctDisplay);
      const start = state.turnCount % wrong.length;
      const eliminated = [wrong[start], wrong[(start + 1) % wrong.length]];
      return { ...state, eliminated, hints: state.hints - 1 };
    }

    case 'answer': {
      if (state.phase !== 'question' || !state.served || !state.intent) return state;
      if (state.selected !== null || state.eliminated.includes(action.index)) return state;

      const { cfg, served, intent } = state;
      const correct = action.index === served.correctDisplay;
      const lockTurn = intent.kind === 'lock';
      const q = served.q;
      const turn: TurnResult = {
        id: state.turnCount + 1,
        correct,
        intent,
        playerDamage: 0,
        enemyDamage: 0,
        heal: 0,
        blocked: false,
        tokenLoss: 0,
        tokenGain: 0,
        bonuses: [],
        pet: null,
        target: targetFor(state),
        petFainted: false,
        rescued: false,
        enemyActed: false,
        braced: false,
        move: moveFor(state),
        guarded: false,
        warded: false,
        hintEarned: false,
        enemyHeal: 0,
        timedOut: action.index < 0,
        lockUp: false,
        lockProgress: null,
        lockReset: false,
        lockBroken: false,
        shatter: 0,
        overload: state.overloadStacks,
        counter: false,
        hardened: 0,
      };
      const entry: HistoryEntry = {
        qid: q.id,
        topic: q.topic,
        prompt: q.prompt,
        correct,
        chosenText: action.index < 0 ? '(time ran out)' : q.choices[served.order[action.index]],
        correctText: q.choices[q.correctIndex],
        explanation: q.explanation,
        sourceId: q.sourceId,
      };

      let { enemyHp, playerHp, petHp, tokens, streak, shield, hints, lock, lockProgress, overload, overloadStacks, held } = state;
      // Memory Overload stacks harden the boss against everything you throw this turn.
      const hardened = overload > 0 ? overloadStacks : 0;
      const softened = 1 - OVERLOAD_DEFENSE * hardened;
      // Every move rests one turn less; a move used this turn starts its rest below.
      const petCooldowns = { ...state.petCooldowns };
      for (const id of Object.keys(petCooldowns) as PetMoveId[]) petCooldowns[id] = Math.max(0, petCooldowns[id] - 1);
      let frozen = state.frozen;
      let rescued = state.rescued;
      let outcome: BattleState['outcome'] = 'continue';
      const phase = phaseOf(state);

      if (correct) {
        const streakBefore = streak;
        const def = intent.kind === 'spell' ? SPELLS.find((s) => s.id === intent.spell)! : null;
        // Nova spends the run it needed; anything else adds to it, and every HINT_STREAK in a row earns a hint.
        if (def?.streak) streak = 0;
        else {
          streak += 1;
          if (streak % HINT_STREAK === 0 && hints < MAX_HINTS) {
            hints += 1;
            turn.hintEarned = true;
          }
        }
        const gained = Math.min(MAX_TOKENS, tokens + CHARGE_PER_RIGHT) - tokens;
        tokens += gained;
        turn.tokenGain = gained;

        if (lockTurn) {
          lockProgress += 1;
          turn.lockProgress = lockProgress;
          if (lockProgress >= state.lockNeed) {
            // It shatters, takes a chunk of health with it, and the boss falls into Memory Overload.
            lock = 'broken';
            lockProgress = 0;
            turn.lockBroken = true;
            turn.shatter = Math.min(enemyHp - 1, Math.round(state.enemyMaxHp * LOCK_SHATTER));
            enemyHp -= turn.shatter;
            overload = OVERLOAD_TURNS;
            overloadStacks = 0;
            turn.overload = 0;
          }
        } else if (def) {
          let mult = 1 + 0.03 * (cfg.trainerLevel - 1);
          if (cfg.surge) {
            mult *= SURGE_MULT;
            turn.bonuses.push('Power Surge ×1.5');
          }
          if (q.topic === cfg.enemy.weakness) {
            mult *= 1.25;
            turn.bonuses.push('Weakness hit ×1.25');
          }
          if (cfg.petTopic && q.topic === cfg.petTopic) {
            mult *= 1.2;
            turn.bonuses.push('Pet affinity ×1.2');
          }
          // Nova already cashes in the run, so the streak bonus is for the others.
          if (streakBefore >= 2 && !def.streak) {
            mult *= 1.5;
            turn.bonuses.push('Streak ×1.5');
          }
          // Answering the enemy's move.
          if (turn.move === 'heavy') {
            mult *= 1.5;
            turn.bonuses.push('Stagger ×1.5');
          } else if (turn.move === 'guard') {
            mult *= def.id === 'nova' ? GUARD_VS_NOVA : GUARD_VS_OTHER;
            turn.guarded = true;
          }
          if (hardened) {
            mult *= softened;
            turn.hardened = hardened;
          }
          turn.playerDamage = Math.round(def.damage * mult);
        } else {
          turn.warded = true;
        }

        // Then the pet carries out its order. A Guard halves its attacks too, and a heavy wind-up does not stagger for it.
        const order = state.petOrder ? petReady(state, state.petOrder) : null;
        if (order) {
          const action: PetAction = { move: order.id, name: order.name, kind: order.kind, damage: 0, heal: 0 };
          if (order.kind === 'attack') {
            let mult = 1;
            if (cfg.surge) mult *= SURGE_MULT;
            if (turn.move === 'guard') mult *= GUARD_VS_OTHER;
            mult *= softened;
            action.damage = Math.round(order.power * mult);
          } else if (order.kind === 'heal') {
            action.heal = Math.min(order.power, state.playerMaxHp - playerHp);
            playerHp += action.heal;
            turn.heal = action.heal;
          } else if (order.kind === 'shield') {
            shield = true;
          } else {
            hints = Math.min(MAX_HINTS, hints + 1);
          }
          petCooldowns[order.id] = order.cooldown;
          turn.pet = action;
        }

        const dealt = turn.playerDamage + (turn.pet?.damage ?? 0);
        if (dealt > 0) {
          enemyHp -= dealt;
          // Half health: the lock slams shut, and nothing gets past it, not even a finishing blow.
          const gate = Math.ceil(state.enemyMaxHp * LOCK_AT);
          if (lock === 'ready' && enemyHp <= gate) {
            enemyHp = gate;
            lock = 'up';
            lockProgress = 0;
            turn.lockUp = true;
          } else if (enemyHp <= 0) {
            enemyHp = 0;
            outcome = 'won';
            if (cfg.guardsPet) {
              rescued = true;
              turn.rescued = true;
            }
          }
        }
      } else {
        streak = 0; // the spell fizzles
        if (lockTurn) {
          turn.lockReset = lockProgress > 0;
          lockProgress = 0;
          turn.lockProgress = 0;
        }
        // In Memory Overload every miss hardens the boss, and the third sets off its counter-blast.
        if (overload > 0) {
          overloadStacks += 1;
          if (overloadStacks >= OVERLOAD_MAX) {
            turn.counter = true;
            overloadStacks = 0;
          }
          turn.overload = overloadStacks;
        }
      }

      // The enemy's half of the turn: it always answers back, unless your attack just ended the fight, or you are working
      // through its lock (a right answer there and it holds).
      const holds = lockTurn && correct;
      if (holds) held += 1;
      if (outcome === 'continue' && !holds) {
        const heavyMult = cfg.enemy.kind === 'regular' ? HEAVY_MULT : HEAVY_BOSS;
        const moveMult = (turn.move === 'heavy' ? heavyMult : turn.move === 'guard' ? 0.6 : 1) * (turn.counter ? OVERLOAD_BURST : 1);
        const coef = cfg.enemy.kind === 'regular' ? HIT_REGULAR : HIT_BOSS;
        let dmg = cfg.enemy.attack * (cfg.elite ? ELITE.attack : 1) * coef * PHASE_ATTACK[phase] * moveMult;
        if (correct) {
          dmg *= turn.warded ? WARD : BRACE; // you saw it coming
          turn.braced = true;
        }
        dmg = Math.max(1, Math.round(dmg));
        turn.enemyActed = true;
        if (frozen > 0) {
          frozen -= 1;
          turn.frozen = true;
        } else if (shield) {
          shield = false;
          turn.blocked = true;
        } else if (turn.target === 'pet') {
          petHp = Math.max(0, petHp - dmg);
          turn.enemyDamage = dmg;
          turn.petFainted = petHp === 0;
        } else {
          playerHp = Math.max(0, playerHp - dmg);
          turn.enemyDamage = dmg;
        }
        // The Charge Thief steals on every miss; a Drain steals whatever you answer.
        if (((cfg.enemy.id === 'token-thief' && !correct) || turn.move === 'drain') && tokens > 0) {
          tokens -= 1;
          turn.tokenLoss = 1;
        }
        if (turn.move === 'drain' && !correct) {
          const heal = Math.min(Math.round(state.enemyMaxHp * 0.08), state.enemyMaxHp - enemyHp);
          enemyHp += heal;
          turn.enemyHeal = heal;
        }
        if (playerHp <= 0) outcome = 'lost';
        // The stance wears off after its turns.
        if (overload > 0) {
          overload -= 1;
          if (overload === 0) overloadStacks = 0;
        }
      }

      return {
        ...state,
        phase: 'feedback',
        outcome,
        selected: action.index,
        enemyHp,
        playerHp,
        petHp,
        petCooldowns,
        frozen,
        tokens,
        streak,
        shield,
        hints,
        lock,
        lockProgress,
        overload,
        overloadStacks,
        held,
        rescued,
        turn,
        turnCount: state.turnCount + 1,
        history: [...state.history, entry],
      };
    }

    case 'next': {
      if (state.phase !== 'feedback') return state;
      return {
        ...state,
        phase: state.outcome === 'won' ? 'won' : state.outcome === 'lost' ? 'lost' : 'menu',
        served: null,
        intent: null,
        petOrder: null,
        selected: null,
        eliminated: [],
      };
    }
  }
}
