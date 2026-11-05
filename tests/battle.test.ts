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
