// Pure battle logic for the arena. A reducer with no randomness and no
// side effects, so every turn is reproducible and easy to reason about.
// Question selection (which is random) happens outside, in ./pick.ts, and
// arrives here as part of the `ask` action.
//
// Turn flow: your turn, then the enemy's, every time: pick an action (spell /
// recharge) -> answer one question -> your attack resolves -> the enemy answers
// back (unless your attack just ended the fight) -> feedback -> back to the menu.
//   * Right answer: your spell lands, the streak and pet meter grow, and you
//     brace for the reply, so the enemy's hit lands lighter.
//   * Wrong answer: your spell fizzles and you take the enemy's full hit.
// A drifter that reaches 0 health runs away (and, if it guarded a pet, the pet
// is rescued on the spot). Pulse is free and every turn restores a charge, so
// there is always a spell to cast.
//
// Every turn the enemy also shows its next move (moveFor), so the player can
// answer it: a Heavy wind-up punishes a miss but can be staggered, a Guard
// is broken only by Nova and is a safe moment to recharge, and a Drain is the
// time to pick an easier question.

import { ELITE, MAX_TOKENS, RECHARGE_AMOUNT, REGEN_PER_TURN, START_TOKENS, SPELLS } from '../data/enemies.ts';
import { FROST_TURNS, SURGE_MULT, VIGOR_HP, baseMaxHp } from '../data/trader.ts';
import type { ArenaQuestion, Difficulty, Enemy, EnemyMove, PetRole, SpellId, TopicId } from '../types';

type BattlePhase = 'menu' | 'question' | 'feedback' | 'won' | 'lost';
export type Intent = { kind: 'spell'; spell: SpellId } | { kind: 'recharge' };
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
};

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
  assist: string | null;
  /** The drifter ran away this turn, taking the pet it guarded into the party. */
  rescued: boolean;
  /** The enemy took its turn after yours (false when your attack ended the fight). */
  enemyActed: boolean;
  /** You answered right, so the enemy's hit was softened. */
  braced: boolean;
  /** The move the enemy made this turn. */
  move: EnemyMove;
  /** A right answer into a Guard with Pulse or Arc: half damage. */
  guarded: boolean;
  /** Nova broke a Guard. */
  guardBroken: boolean;
  /** Health a Drain took back. */
  enemyHeal: number;
  /** Frostbind held the enemy this turn, so it could not attack. */
  frozen?: boolean;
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
  meter: number;
  shield: boolean;
  hintAvailable: boolean;
  freeFifty: boolean;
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
  | { type: 'ask'; intent: Intent; served: Served }
  | { type: 'answer'; index: number }
  | { type: 'hint' }
  | { type: 'next' };

export const METER_MAX = 3;

const enemyHpFor = (cfg: BattleConfig) => Math.round(cfg.enemy.hp * (cfg.elite ? ELITE.hp : 1));

/** The move the enemy makes this turn: bosses cycle their pattern, regulars alternate a strike with their signature. */
export function moveFor(state: Pick<BattleState, 'cfg' | 'turnCount'>): EnemyMove {
  const { enemy } = state.cfg;
  if (enemy.pattern?.length) return enemy.pattern[state.turnCount % enemy.pattern.length];
  if (enemy.signature) return state.turnCount % 2 === 1 ? enemy.signature : 'strike';
  return 'strike';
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
    meter: 0,
    shield: false,
    hintAvailable: cfg.petRole === 'hint',
    freeFifty: cfg.enemy.kind !== 'regular',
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
const HIT_REGULAR = 1.35;
const HIT_BOSS = 1.1;
const HEAVY_MULT = 1.7;
/** Answering right braces you for the reply. */
const BRACE = 0.7;
const PHASE_ATTACK: Record<1 | 2 | 3, number> = { 1: 1, 2: 1.25, 3: 1.5 };
const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * Mobs are meant to be easy: a regular drifter never asks a hard question (unless it's an Elite).
 * Bosses are meant to be hard: they ask one tier harder from the start and two below half health.
 * The mini-boss asks one tier harder below half health, and Elites always do.
 */
export function difficultyFor(intent: Intent, state: BattleState): Difficulty {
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

export function canCast(state: BattleState, spell: SpellId): boolean {
  const def = SPELLS.find((s) => s.id === spell);
  return !!def && state.tokens >= def.cost;
}

export function battleReducer(state: BattleState, action: BattleAction): BattleState {
  switch (action.type) {
    case 'ask': {
      if (state.phase !== 'menu') return state;
      const { intent, served } = action;
      let tokens = state.tokens;
      if (intent.kind === 'spell') {
        const def = SPELLS.find((s) => s.id === intent.spell);
        if (!def || tokens < def.cost) return state;
        tokens -= def.cost;
      }
      return {
        ...state,
        phase: 'question',
        intent,
        served,
        tokens,
        eliminated: [],
        selected: null,
        turn: null,
        asked: [...state.asked, served.q.id],
      };
    }

    case 'hint': {
      if (state.phase !== 'question' || !state.served) return state;
      if (!state.hintAvailable && !state.freeFifty) return state;
      if (state.eliminated.length > 0) return state;
      const wrong = state.served.order.map((_, i) => i).filter((i) => i !== state.served!.correctDisplay);
      const start = state.turnCount % wrong.length;
      const eliminated = [wrong[start], wrong[(start + 1) % wrong.length]];
      return state.hintAvailable
        ? { ...state, eliminated, hintAvailable: false }
        : { ...state, eliminated, freeFifty: false };
    }

    case 'answer': {
      if (state.phase !== 'question' || !state.served || !state.intent) return state;
      if (state.selected !== null || state.eliminated.includes(action.index)) return state;

      const { cfg, served, intent } = state;
      const correct = action.index === served.correctDisplay;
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
        assist: null,
        rescued: false,
        enemyActed: false,
        braced: false,
        move: moveFor(state),
        guarded: false,
        guardBroken: false,
        enemyHeal: 0,
      };
      const entry: HistoryEntry = {
        qid: q.id,
        topic: q.topic,
        prompt: q.prompt,
        correct,
        chosenText: q.choices[served.order[action.index]],
        correctText: q.choices[q.correctIndex],
        explanation: q.explanation,
        sourceId: q.sourceId,
      };

      let { enemyHp, playerHp, tokens, streak, meter, shield, hintAvailable } = state;
      let frozen = state.frozen;
      let rescued = state.rescued;
      let outcome: BattleState['outcome'] = 'continue';
      const phase = phaseOf(state);

      if (correct) {
        const streakBefore = streak;
        streak += 1;
        if (cfg.petRole) meter = Math.min(METER_MAX, meter + 1);

        if (intent.kind === 'spell') {
          const def = SPELLS.find((s) => s.id === intent.spell)!;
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
          if (streakBefore >= 2) {
            mult *= 1.5;
            turn.bonuses.push('Streak ×1.5');
          }
          // Answering the enemy's move.
          if (turn.move === 'heavy') {
            mult *= 1.5;
            turn.bonuses.push('Stagger ×1.5');
          } else if (turn.move === 'guard') {
            if (intent.spell === 'nova') {
              mult *= 1.3;
              turn.guardBroken = true;
              turn.bonuses.push('Guard break ×1.3');
            } else {
              mult *= 0.5;
              turn.guarded = true;
            }
          }
          turn.playerDamage = Math.round(def.damage * mult);
        } else {
          const gained = Math.min(MAX_TOKENS, tokens + RECHARGE_AMOUNT) - tokens;
          tokens += gained;
          turn.tokenGain = gained;
        }

        // Pet assist fires when the meter fills.
        if (cfg.petRole && meter >= METER_MAX) {
          meter = 0;
          if (cfg.petRole === 'damage') {
            turn.playerDamage += 15;
            turn.assist = 'Pet strike! +15 damage';
          } else if (cfg.petRole === 'tank') {
            shield = true;
            turn.assist = 'Pet shield raised';
          } else if (cfg.petRole === 'healer') {
            const healed = Math.min(15, state.playerMaxHp - playerHp);
            playerHp += healed;
            turn.heal = healed;
            turn.assist = 'Pet heal';
          } else {
            hintAvailable = true;
            turn.assist = 'Pet hint ready';
          }
        }

        if (turn.playerDamage > 0) {
          enemyHp -= turn.playerDamage;
          if (enemyHp <= 0) {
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
      }

      // The enemy's half of the turn: it always answers back, unless your attack just ended the fight.
      if (outcome === 'continue') {
        const moveMult = turn.move === 'heavy' ? HEAVY_MULT : turn.move === 'guard' ? 0.6 : 1;
        const coef = cfg.enemy.kind === 'regular' ? HIT_REGULAR : HIT_BOSS;
        let dmg = cfg.enemy.attack * (cfg.elite ? ELITE.attack : 1) * coef * PHASE_ATTACK[phase] * moveMult;
        if (correct) {
          dmg *= BRACE; // you saw it coming
          turn.braced = true;
        }
        if (cfg.petRole === 'tank') dmg *= 0.75;
        dmg = Math.max(1, Math.round(dmg));
        turn.enemyActed = true;
        if (frozen > 0) {
          frozen -= 1;
          turn.frozen = true;
        } else if (shield) {
          shield = false;
          turn.blocked = true;
        } else {
          playerHp = Math.max(0, playerHp - dmg);
          turn.enemyDamage = dmg;
        }
        if ((cfg.enemy.id === 'token-thief' || turn.move === 'drain') && tokens > 0) {
          tokens -= 1;
          turn.tokenLoss = 1;
        }
        if (turn.move === 'drain' && !correct) {
          const heal = Math.min(Math.round(state.enemyMaxHp * 0.08), state.enemyMaxHp - enemyHp);
          enemyHp += heal;
          turn.enemyHeal = heal;
        }
        if (playerHp <= 0) outcome = 'lost';
      }
      // Every turn restores a charge, so Arc and Nova come back round on their own.
      if (outcome === 'continue' && tokens < MAX_TOKENS) tokens = Math.min(MAX_TOKENS, tokens + REGEN_PER_TURN);

      return {
        ...state,
        phase: 'feedback',
        outcome,
        selected: action.index,
        enemyHp,
        playerHp,
        frozen,
        tokens,
        streak,
        meter,
        shield,
        hintAvailable,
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
        selected: null,
        eliminated: [],
      };
    }
  }
}
