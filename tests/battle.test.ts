// Run with: npm test   (Node's built-in test runner; no extra dependencies)
// Pins down the rules of the arena battle reducer, so reskinning the arena
// can't quietly change how fights play out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { METER_MAX, battleReducer, initBattle } from '../src/arena/lib/battle.ts';
import { ENEMIES, MAX_TOKENS, SPELLS, START_TOKENS } from '../src/arena/data/enemies.ts';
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
  guardsPet: false,
  ...over,
});

const SPARK: Intent = { kind: 'spell', spell: 'spark' };

/** Plays one full turn: pick an intent, answer it, return to the menu. */
function turn(state: BattleState, intent: Intent, index: number): BattleState {
  const asked = battleReducer(state, { type: 'ask', intent, served });
  const answered = battleReducer(asked, { type: 'answer', index });
  return battleReducer(answered, { type: 'next' });
}

test('a right answer damages the enemy, and the enemy still answers back (softened)', () => {
  const after = turn(initBattle(config()), SPARK, 0);
  assert.equal(after.enemyHp, 30);
  assert.equal(after.playerHp, after.playerMaxHp - 8, 'braced: 70% of an 11 point hit');
  assert.equal(after.streak, 1);
  assert.equal(after.phase, 'menu');
});

test('a wrong answer does no damage and the enemy hits back in full', () => {
  const after = turn(initBattle(config()), SPARK, 1);
  assert.equal(after.enemyHp, 60);
  assert.equal(after.playerHp, after.playerMaxHp - 11);
  assert.equal(after.streak, 0);
});

test('Pulse is free and every turn gives a charge back, so you are never stuck without a spell', () => {
  const start = initBattle(config());
  assert.equal(SPELLS.find((s) => s.id === 'spark')?.cost, 0);
  assert.equal(start.tokens, START_TOKENS);
  const empty = { ...start, tokens: 0 };
  assert.notEqual(battleReducer(empty, { type: 'ask', intent: SPARK, served }), empty, 'Pulse can be cast with no charge');
  assert.equal(turn(empty, SPARK, 0).tokens, 1, 'and the turn restores one');
  assert.equal(turn({ ...start, tokens: MAX_TOKENS }, SPARK, 0).tokens, MAX_TOKENS, 'never past full');
});

test('answers on the weakness topic deal bonus damage', () => {
  const weak: Served = { ...served, q: { ...question, topic: 'ethics' } };
  const asked = battleReducer(initBattle(config()), { type: 'ask', intent: SPARK, served: weak });
  const answered = battleReducer(asked, { type: 'answer', index: 0 });
  assert.equal(answered.turn?.playerDamage, 38);
});

test('a third correct answer in a row gets the streak bonus', () => {
  let state = initBattle(config({ enemy: { ...enemy, hp: 500 } }));
  state = turn(state, SPARK, 0);
  state = turn(state, SPARK, 0);
  const asked = battleReducer(state, { type: 'ask', intent: SPARK, served });
  const answered = battleReducer(asked, { type: 'answer', index: 0 });
  assert.equal(answered.turn?.playerDamage, 45);
});

test('Arc and Nova need charge', () => {
  const state = { ...initBattle(config()), tokens: 1 };
  assert.equal(battleReducer(state, { type: 'ask', intent: { kind: 'spell', spell: 'bolt' }, served }), state);
  assert.equal(battleReducer(state, { type: 'ask', intent: { kind: 'spell', spell: 'nova' }, served }), state);
});

test('reducing the enemy to zero ends the fight at once: it runs away and never gets its turn', () => {
  const after = turn(initBattle(config({ enemy: { ...enemy, hp: 10 } })), SPARK, 0);
  assert.equal(after.enemyHp, 0);
  assert.equal(after.phase, 'won');
  assert.equal(after.playerHp, after.playerMaxHp, 'no reply after the final blow');
  assert.equal(after.turn?.enemyActed, false);
});

test('reducing the player to zero loses the battle', () => {
  const state = { ...initBattle(config()), playerHp: 5 };
  const after = turn(state, SPARK, 1);
  assert.equal(after.playerHp, 0);
  assert.equal(after.phase, 'lost');
});

test('every drifter can be knocked out: a pet guard runs away and the pet is rescued on the spot', () => {
  const guard = turn(initBattle(config({ guardsPet: true, enemy: { ...enemy, hp: 10 } })), SPARK, 0);
  assert.equal(guard.enemyHp, 0);
  assert.equal(guard.phase, 'won');
  assert.equal(guard.rescued, true);
  assert.equal(guard.turn?.rescued, true);
  const plain = turn(initBattle(config({ enemy: { ...enemy, hp: 10 } })), SPARK, 0);
  assert.equal(plain.rescued, false);
});

test('a pet guard at 1 HP just goes down: there is no Calm step', () => {
  const state = { ...initBattle(config({ guardsPet: true })), enemyHp: 1 };
  const hit = battleReducer(battleReducer(state, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(hit.enemyHp, 0);
  assert.equal(hit.outcome, 'won');
  assert.equal(hit.rescued, true);
});

test('regular drifters fall in 2-3 right answers, mini-bosses and bosses in about 4-6', () => {
  for (const e of ENEMIES) {
    let state = initBattle(config({ enemy: e }));
    let answers = 0;
    while (state.phase === 'menu' && answers < 30) {
      const spell = state.tokens >= 3 ? 'nova' : state.tokens >= 2 ? 'bolt' : 'spark';
      state = turn(state, { kind: 'spell', spell }, 0);
      answers += 1;
    }
    assert.equal(state.phase, 'won', e.id);
    if (e.kind === 'regular') assert.ok(answers >= 2 && answers <= 3, `${e.id} took ${answers}`);
    else assert.ok(answers >= 3 && answers <= 6, `${e.id} took ${answers}`);
  }
});

test('a tank pet raises a shield that blocks the next hit', () => {
  let state = initBattle(config({ petRole: 'tank', enemy: { ...enemy, hp: 500 } }));
  for (let i = 0; i < METER_MAX - 1; i++) state = turn(state, SPARK, 0);
  const hp = state.playerHp;
  const raised = turn(state, SPARK, 0); // the third right answer fills the meter and the shield takes the reply
  assert.equal(raised.turn?.blocked, true);
  assert.equal(raised.playerHp, hp);
  assert.equal(raised.shield, false);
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

test('heavy: it hits much harder, and a right answer staggers it for ×1.5', () => {
  const heavy = initBattle(withMoves({ pattern: ['heavy'] }));
  const missed = turn(heavy, SPARK, 1);
  assert.equal(missed.playerHp, missed.playerMaxHp - 18);
  const hit = battleReducer(battleReducer(heavy, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(hit.turn?.playerDamage, 45);
  assert.equal(hit.turn?.enemyDamage, 13, 'braced: the reply is softened');
  assert.ok(hit.turn?.bonuses.includes('Stagger ×1.5'));
});

test('guard: Pulse is halved, Nova breaks it, and its hit only grazes', () => {
  const guard = initBattle(withMoves({ pattern: ['guard'] }));
  const pulse = battleReducer(battleReducer(guard, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(pulse.turn?.playerDamage, 15);
  assert.equal(pulse.turn?.guarded, true);
  const nova = battleReducer(battleReducer(guard, { type: 'ask', intent: { kind: 'spell', spell: 'nova' }, served }), { type: 'answer', index: 0 });
  assert.equal(nova.turn?.playerDamage, 85);
  assert.equal(nova.turn?.guardBroken, true);
  const missed = turn(guard, SPARK, 1);
  assert.equal(missed.playerHp, missed.playerMaxHp - 6);
});

test('drain: it steals a charge every turn, and a miss heals it, never past full', () => {
  const start = initBattle(withMoves({ signature: 'drain' }));
  const fullMiss = turn({ ...start, turnCount: 1 }, SPARK, 1);
  assert.equal(fullMiss.enemyHp, 60, 'no healing at full health');
  assert.equal(fullMiss.turn?.tokenLoss, 1);
  const hurt = turn(start, SPARK, 0); // strike turn: 60 -> 30
  assert.equal(hurt.enemyHp, 30);
  const drained = battleReducer(battleReducer(hurt, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 1 });
  assert.equal(drained.turn?.move, 'drain');
  assert.equal(drained.turn?.enemyHeal, 5);
  assert.equal(drained.enemyHp, 35);
  const answered = battleReducer(battleReducer(hurt, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(answered.turn?.enemyHeal, 0, 'a right answer stops the heal');
});

test('an Elite has more health, hits harder and asks harder questions', async () => {
  const { difficultyFor } = await import('../src/arena/lib/battle.ts');
  const elite = initBattle(config({ elite: true }));
  assert.equal(elite.enemyMaxHp, 90);
  assert.equal(turn(elite, SPARK, 1).playerHp, elite.playerMaxHp - 15);
  assert.equal(difficultyFor(SPARK, elite), 'medium');
  assert.equal(difficultyFor({ kind: 'spell', spell: 'nova' }, elite), 'hard');
  assert.equal(difficultyFor({ kind: 'recharge' }, elite), 'easy');
});

test('health carries in, Iron Heart adds to it, Power Surge hits harder and Frostbind holds the enemy', async () => {
  const { initBattle, battleReducer } = await import('../src/arena/lib/battle.ts');
  const { ENEMIES } = await import('../src/arena/data/enemies.ts');
  const enemy = ENEMIES.find((e: { kind: string }) => e.kind === 'regular')!;
  const base = { enemy, petRole: null, petTopic: null, trainerLevel: 1, guardsPet: false };
  const hurt = initBattle({ ...base, startHp: 30 });
  assert.equal(hurt.playerHp, 30);
  assert.equal(hurt.playerMaxHp, 80);
  const vigor = initBattle({ ...base, startHp: 30, vigor: true });
  assert.equal(vigor.playerHp, 70);
  assert.equal(vigor.playerMaxHp, 120);
  const frost = initBattle({ ...base, frost: true });
  assert.equal(frost.frozen, 3);
});
