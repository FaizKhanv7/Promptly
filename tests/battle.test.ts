// Run with: npm test   (Node's built-in test runner; no extra dependencies)
// Pins down the rules of the arena battle reducer, so reskinning the arena
// can't quietly change how fights play out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIGN_STEPS, METER_MAX, battleReducer, canAlign, initBattle } from '../src/arena/lib/battle.ts';
import type { BattleConfig, BattleState, Intent, Served } from '../src/arena/lib/battle.ts';
import type { ArenaQuestion, Enemy } from '../src/arena/types.ts';

const enemy: Enemy = {
  id: 'test-enemy',
  zone: 'basics',
  kind: 'regular',
  name: 'Test Enemy',
  tagline: '',
  hp: 60,
  attack: 8,
  topics: ['fundamentals'],
  weakness: 'ethics',
  credits: 10,
  xp: 10,
};

const question: ArenaQuestion = {
  id: 'q1',
  zone: 'basics',
  topic: 'fundamentals',
  difficulty: 'easy',
  prompt: 'Which one?',
  choices: ['right', 'wrong a', 'wrong b', 'wrong c'],
  correctIndex: 0,
  explanation: 'Because.',
};

const served: Served = { q: question, order: [0, 1, 2, 3], correctDisplay: 0 };
const config = (over: Partial<BattleConfig> = {}): BattleConfig => ({
  enemy,
  petRole: null,
  petTopic: null,
  trainerLevel: 1,
  rescueLocked: false,
  ...over,
});

const SPARK: Intent = { kind: 'spell', spell: 'spark' };

/** Plays one full turn: pick an intent, answer it, return to the menu. */
function turn(state: BattleState, intent: Intent, index: number): BattleState {
  const asked = battleReducer(state, { type: 'ask', intent, served });
  const answered = battleReducer(asked, { type: 'answer', index });
  return battleReducer(answered, { type: 'next' });
}

test('a right answer damages the enemy and spends tokens', () => {
  const after = turn(initBattle(config()), SPARK, 0);
  assert.equal(after.enemyHp, 48);
  assert.equal(after.playerHp, after.playerMaxHp);
  assert.equal(after.tokens, 4);
  assert.equal(after.streak, 1);
  assert.equal(after.phase, 'menu');
});

test('a wrong answer does no damage and the enemy hits back', () => {
  const after = turn(initBattle(config()), SPARK, 1);
  assert.equal(after.enemyHp, 60);
  assert.equal(after.playerHp, after.playerMaxHp - 12);
  assert.equal(after.streak, 0);
});

test('answers on the weakness topic deal bonus damage', () => {
  const weak: Served = { ...served, q: { ...question, topic: 'ethics' } };
  const asked = battleReducer(initBattle(config()), { type: 'ask', intent: SPARK, served: weak });
  const answered = battleReducer(asked, { type: 'answer', index: 0 });
  assert.equal(answered.turn?.playerDamage, 15);
});

test('a third correct answer in a row gets the streak bonus', () => {
  let state = initBattle(config({ enemy: { ...enemy, hp: 500 } }));
  state = turn(state, SPARK, 0);
  state = turn(state, SPARK, 0);
  const asked = battleReducer(state, { type: 'ask', intent: SPARK, served });
  const answered = battleReducer(asked, { type: 'answer', index: 0 });
  assert.equal(answered.turn?.playerDamage, 18);
});

test('a spell cannot be cast without enough tokens', () => {
  const state = { ...initBattle(config()), tokens: 0 };
  assert.equal(battleReducer(state, { type: 'ask', intent: SPARK, served }), state);
});

test('reducing the enemy to zero wins the battle', () => {
  const after = turn(initBattle(config({ enemy: { ...enemy, hp: 10 } })), SPARK, 0);
  assert.equal(after.enemyHp, 0);
  assert.equal(after.phase, 'won');
});

test('reducing the player to zero loses the battle', () => {
  const state = { ...initBattle(config()), playerHp: 5 };
  const after = turn(state, SPARK, 1);
  assert.equal(after.playerHp, 0);
  assert.equal(after.phase, 'lost');
});

test('a rescue-locked enemy cannot be knocked out', () => {
  const after = turn(initBattle(config({ rescueLocked: true, enemy: { ...enemy, hp: 10 } })), SPARK, 0);
  assert.equal(after.enemyHp, 1);
  assert.equal(after.phase, 'menu');
});

test('aligning a weakened enemy rescues it and a wrong answer resets progress', () => {
  let state: BattleState = { ...initBattle(config({ rescueLocked: true })), enemyHp: 1 };
  assert.equal(canAlign(state), true);

  state = turn(state, { kind: 'align' }, 0);
  assert.equal(state.alignProgress, 1);
  state = turn(state, { kind: 'align' }, 1);
  assert.equal(state.alignProgress, 0);

  for (let i = 0; i < ALIGN_STEPS; i++) state = turn(state, { kind: 'align' }, 0);
  assert.equal(state.rescued, true);
  assert.equal(state.phase, 'won');
});

test('a tank pet raises a shield that blocks the next hit', () => {
  let state = initBattle(config({ petRole: 'tank', enemy: { ...enemy, hp: 500 } }));
  for (let i = 0; i < METER_MAX; i++) state = turn({ ...state, tokens: 5 }, SPARK, 0);
  assert.equal(state.shield, true);

  const hp = state.playerHp;
  state = turn({ ...state, tokens: 5 }, SPARK, 1);
  assert.equal(state.playerHp, hp);
  assert.equal(state.shield, false);
});

// ── Enemy moves: every turn the enemy shows what it is about to do ──

const withMoves = (over: Partial<Enemy>): BattleConfig => config({ enemy: { ...enemy, ...over } });

test('a plain enemy only strikes; a signature comes every other turn; a pattern cycles', async () => {
  const { moveFor } = await import('../src/arena/lib/battle.ts');
  assert.equal(moveFor(initBattle(config())), 'strike');
  const sig = initBattle(withMoves({ signature: 'drain' }));
  assert.deepEqual([0, 1, 2, 3].map((n) => moveFor({ ...sig, turnCount: n })), ['strike', 'drain', 'strike', 'drain']);
  const boss = initBattle(withMoves({ pattern: ['strike', 'heavy', 'guard'] }));
  assert.deepEqual([0, 1, 2, 3].map((n) => moveFor({ ...boss, turnCount: n })), ['strike', 'heavy', 'guard', 'strike']);
});

test('heavy: a miss hits twice as hard, a right answer staggers for ×1.5', () => {
  const heavy = initBattle(withMoves({ pattern: ['heavy'] }));
  const missed = turn(heavy, SPARK, 1);
  assert.equal(missed.playerHp, missed.playerMaxHp - 24);
  const hit = battleReducer(battleReducer(heavy, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(hit.turn?.playerDamage, 18);
  assert.ok(hit.turn?.bonuses.includes('Stagger ×1.5'));
});

test('guard: Pulse is halved, Nova breaks it, and a miss only grazes', () => {
  const guard = initBattle(withMoves({ pattern: ['guard'] }));
  const pulse = battleReducer(battleReducer(guard, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(pulse.turn?.playerDamage, 6);
  assert.equal(pulse.turn?.guarded, true);
  const nova = battleReducer(battleReducer(guard, { type: 'ask', intent: { kind: 'spell', spell: 'nova' }, served }), { type: 'answer', index: 0 });
  assert.equal(nova.turn?.playerDamage, 47);
  assert.equal(nova.turn?.guardBroken, true);
  const missed = turn(guard, SPARK, 1);
  assert.equal(missed.playerHp, missed.playerMaxHp - 6);
});

test('drain: a miss steals a charge and heals the enemy, never past full', () => {
  const start = initBattle(withMoves({ signature: 'drain' }));
  const fullMiss = turn({ ...start, turnCount: 1 }, SPARK, 1);
  assert.equal(fullMiss.enemyHp, 60, 'no healing at full health');
  assert.equal(fullMiss.tokens, start.tokens - 2, 'the Pulse charge, plus one stolen');
  const hurt = turn(start, SPARK, 0); // strike turn: 60 -> 48, tokens 5 -> 4
  const drained = battleReducer(battleReducer(hurt, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 1 });
  assert.equal(drained.turn?.move, 'drain');
  assert.equal(drained.turn?.enemyHeal, 6);
  assert.equal(drained.enemyHp, 54);
  assert.equal(drained.tokens, 2);
});

test('an Elite has more health, hits harder and asks harder questions', async () => {
  const { difficultyFor } = await import('../src/arena/lib/battle.ts');
  const elite = initBattle(config({ elite: true }));
  assert.equal(elite.enemyMaxHp, 90);
  assert.equal(turn(elite, SPARK, 1).playerHp, elite.playerMaxHp - 16);
  assert.equal(difficultyFor(SPARK, elite), 'medium');
  assert.equal(difficultyFor({ kind: 'spell', spell: 'nova' }, elite), 'hard');
  assert.equal(difficultyFor({ kind: 'recharge' }, elite), 'easy');
});
