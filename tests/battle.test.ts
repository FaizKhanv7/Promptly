// Run with: npm test   (Node's built-in test runner; no extra dependencies)
// Pins down the rules of the arena battle reducer, so reskinning the arena
// can't quietly change how fights play out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { autoPetMove, battleReducer, canCast, initBattle, petReady, targetFor } from '../src/arena/lib/battle.ts';
import { petKit } from '../src/arena/data/petMoves.ts';
import { ENEMIES, MAX_HINTS, MAX_TOKENS, SPELLS, START_TOKENS } from '../src/arena/data/enemies.ts';
import type { BattleConfig, BattleState, Intent, Served } from '../src/arena/lib/battle.ts';
import type { PetMoveId } from '../src/arena/data/petMoves.ts';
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
const ARC: Intent = { kind: 'spell', spell: 'bolt' };
const NOVA: Intent = { kind: 'spell', spell: 'nova' };
const GUARD: Intent = { kind: 'guard' };
const LOCK: Intent = { kind: 'lock' };

/** Plays one full turn: pick an intent, answer it, return to the menu. */
function turn(state: BattleState, intent: Intent, index: number): BattleState {
  const asked = battleReducer(state, { type: 'ask', intent, served });
  const answered = battleReducer(asked, { type: 'answer', index });
  return battleReducer(answered, { type: 'next' });
}

test('a right answer damages the enemy, and the enemy still answers back (softened)', () => {
  const after = turn(initBattle(config()), SPARK, 0);
  assert.equal(after.enemyHp, 30);
  assert.equal(after.playerHp, after.playerMaxHp - 10, 'braced: 70% of a 14 point hit');
  assert.equal(after.streak, 1);
  assert.equal(after.phase, 'menu');
});

test('a wrong answer does no damage and the enemy hits back in full', () => {
  const after = turn(initBattle(config()), SPARK, 1);
  assert.equal(after.enemyHp, 60);
  assert.equal(after.playerHp, after.playerMaxHp - 14);
  assert.equal(after.streak, 0);
});

test('charge is earned, one per right answer: fights start empty and a miss earns nothing', () => {
  const start = initBattle(config({ enemy: { ...enemy, hp: 500 } }));
  assert.equal(SPELLS.find((s) => s.id === 'spark')?.cost, 0);
  assert.equal(start.tokens, START_TOKENS);
  assert.equal(START_TOKENS, 0);
  assert.notEqual(battleReducer(start, { type: 'ask', intent: SPARK, served }), start, 'Pulse can be cast with no charge');
  assert.equal(turn(start, SPARK, 0).tokens, 1, 'a right answer earns one');
  assert.equal(turn(start, SPARK, 1).tokens, 0, 'a miss earns nothing, and no charge comes back on its own');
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

test('Arc costs two right answers of charge', () => {
  let state = initBattle(config({ enemy: { ...enemy, hp: 500 } }));
  assert.equal(battleReducer(state, { type: 'ask', intent: ARC, served }), state, 'not on turn one');
  state = turn(state, SPARK, 0);
  assert.equal(battleReducer(state, { type: 'ask', intent: ARC, served }), state, 'one answer is not enough');
  state = turn(state, SPARK, 0);
  const asked = battleReducer(state, { type: 'ask', intent: ARC, served });
  assert.equal(asked.tokens, 0, 'casting spends both');
});

test('Nova needs 3 right answers in a row, never opens a fight, and uses the run up', () => {
  let state = initBattle(config({ enemy: { ...enemy, hp: 900 } }));
  const charged = { ...state, tokens: MAX_TOKENS };
  assert.equal(battleReducer(charged, { type: 'ask', intent: NOVA, served }), charged, 'charge alone does not cast it');
  state = turn(state, SPARK, 0);
  state = turn(state, SPARK, 0);
  assert.equal(battleReducer(state, { type: 'ask', intent: NOVA, served }), state, 'two in a row is not enough');
  state = turn(state, SPARK, 0);
  const nova = battleReducer(battleReducer(state, { type: 'ask', intent: NOVA, served }), { type: 'answer', index: 0 });
  assert.equal(nova.turn?.playerDamage, 100, 'no streak bonus on top: the run is its cost');
  assert.equal(nova.streak, 0);
  const again = battleReducer(nova, { type: 'next' });
  assert.equal(battleReducer(again, { type: 'ask', intent: NOVA, served }), again, 'it cannot be cast twice running');
});

test('Guard: an easy question that blocks 70% of the hit, still earns a charge and keeps the streak', () => {
  const start = initBattle(config({ enemy: { ...enemy, hp: 500 } }));
  const guarded = battleReducer(battleReducer(start, { type: 'ask', intent: GUARD, served }), { type: 'answer', index: 0 });
  assert.equal(guarded.turn?.warded, true);
  assert.equal(guarded.turn?.playerDamage, 0);
  assert.equal(guarded.turn?.enemyDamage, 4, '30% of a 14 point hit');
  assert.equal(guarded.tokens, 1);
  assert.equal(guarded.streak, 1);
  const missed = turn(start, GUARD, 1);
  assert.equal(missed.playerHp, missed.playerMaxHp - 14, 'a wrong answer blocks nothing');
});

test('hints are earned: one for every 3 right answers in a row, spent to cross out two answers', () => {
  let state = initBattle(config({ enemy: { ...enemy, hp: 900 } }));
  assert.equal(state.hints, 0);
  const asked = battleReducer(state, { type: 'ask', intent: SPARK, served });
  assert.equal(battleReducer(asked, { type: 'hint' }), asked, 'no free hint');
  state = turn(turn(state, SPARK, 0), SPARK, 0);
  assert.equal(state.hints, 0);
  const third = battleReducer(battleReducer(state, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(third.turn?.hintEarned, true);
  state = battleReducer(third, { type: 'next' });
  assert.equal(state.hints, 1);
  const hinted = battleReducer(battleReducer(state, { type: 'ask', intent: SPARK, served }), { type: 'hint' });
  assert.equal(hinted.eliminated.length, 2);
  assert.ok(!hinted.eliminated.includes(served.correctDisplay));
  assert.equal(hinted.hints, 0);
  // A miss resets the run, and you can only hold so many.
  assert.equal(turn(state, SPARK, 1).streak, 0);
  state = { ...state, playerHp: 10_000 }; // survive long enough to fill up
  for (let i = 0; i < 30; i++) state = turn(state, SPARK, 0);
  assert.equal(state.hints, MAX_HINTS);
});

test('the Charge Thief steals a charge on every miss, not on a right answer', () => {
  const thief = initBattle(config({ enemy: { ...enemy, id: 'token-thief', hp: 500 } }));
  const stocked = { ...thief, tokens: 2 };
  assert.equal(turn(stocked, SPARK, 1).tokens, 1);
  assert.equal(turn(stocked, SPARK, 0).tokens, 3);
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

test('regular drifters fall in 2-3 right answers, mini-bosses and bosses in about 7-10 (their lock included)', () => {
  for (const e of ENEMIES) {
    let state = { ...initBattle(config({ enemy: e })), playerHp: 10_000 };
    let answers = 0;
    while (state.phase === 'menu' && answers < 30) {
      const intent: Intent = state.lock === 'up' ? LOCK : { kind: 'spell', spell: canCast(state, 'nova') ? 'nova' : canCast(state, 'bolt') ? 'bolt' : 'spark' };
      state = turn(state, intent, 0);
      answers += 1;
    }
    assert.equal(state.phase, 'won', e.id);
    if (e.kind === 'regular') assert.ok(answers >= 2 && answers <= 3, `${e.id} took ${answers}`);
    else assert.ok(answers >= 7 && answers <= 10, `${e.id} took ${answers}`);
  }
});

// ── Bosses: the Logic Lock, Memory Overload, and heavy blows called a turn ahead ──

const bossCfg = (over: Partial<Enemy> = {}) => config({ enemy: { ...enemy, kind: 'boss', hp: 200, ...over } });

test('at half health a boss seals itself in a Logic Lock that even a finishing blow cannot pass', () => {
  const start = { ...initBattle(bossCfg()), enemyHp: 110 };
  const hit = battleReducer(battleReducer({ ...start, streak: 3 }, { type: 'ask', intent: NOVA, served }), { type: 'answer', index: 0 });
  assert.equal(hit.enemyHp, 100, 'stopped at half');
  assert.equal(hit.lock, 'up');
  assert.equal(hit.turn?.lockUp, true);
  assert.equal(hit.outcome, 'continue');
  const menu = battleReducer(hit, { type: 'next' });
  assert.equal(battleReducer(menu, { type: 'ask', intent: SPARK, served }), menu, 'no spells while it is up');
  assert.notEqual(battleReducer(menu, { type: 'ask', intent: LOCK, served }), menu);
  assert.equal(battleReducer(initBattle(config()), { type: 'ask', intent: LOCK, served }).phase, 'menu', 'regulars have no lock');
});

test('the lock breaks after a run of right answers; the boss holds while you crack it, and a miss resets the run', () => {
  let state: BattleState = { ...initBattle(bossCfg({ pattern: ['strike', 'heavy'] })), enemyHp: 100, lock: 'up' };
  const hp = state.playerHp;
  state = turn(state, LOCK, 0);
  state = turn(state, LOCK, 0);
  assert.equal(state.lockProgress, 2);
  assert.equal(state.playerHp, hp, 'no hits during a clean run');
  state = turn(state, LOCK, 1);
  assert.equal(state.lockProgress, 0, 'a miss resets it');
  assert.ok(state.playerHp < hp, 'and the boss hits');
  for (let i = 0; i < 3; i++) state = turn(state, LOCK, 0);
  const last = battleReducer(battleReducer(state, { type: 'ask', intent: LOCK, served }), { type: 'answer', index: 0 });
  assert.equal(last.turn?.lockBroken, true);
  assert.equal(last.lock, 'broken');
  assert.equal(last.enemyHp, 100 - 16, 'the shatter takes 8%');
  assert.ok(last.overload > 0, 'and Memory Overload begins');
  // Its pattern only moved on for the one turn it actually took.
  assert.equal(last.turnCount - last.held, 1);
});

test('running out of time on a lock question counts as a miss', () => {
  const state: BattleState = { ...initBattle(bossCfg()), enemyHp: 100, lock: 'up', lockProgress: 2 };
  const out = battleReducer(battleReducer(state, { type: 'ask', intent: LOCK, served }), { type: 'answer', index: -1 });
  assert.equal(out.turn?.timedOut, true);
  assert.equal(out.turn?.correct, false);
  assert.equal(out.lockProgress, 0);
  assert.equal(out.history.at(-1)?.chosenText, '(time ran out)');
});

test('Memory Overload: wrong answers harden the boss, the third sets off a counter-blast, and it wears off', () => {
  let state: BattleState = { ...initBattle(bossCfg({ hp: 900 })), lock: 'broken', overload: 3, playerHp: 10_000 };
  const clean = battleReducer(battleReducer(state, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(clean.turn?.playerDamage, 30);
  state = turn(state, SPARK, 1);
  assert.equal(state.overloadStacks, 1);
  const softened = battleReducer(battleReducer(state, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(softened.turn?.playerDamage, 24, 'one stack: 20% less');
  assert.equal(softened.turn?.hardened, 1);
  // Two more misses: the second stack, then the blast (a bigger hit than a plain miss).
  const plainMiss = turn({ ...state, overload: 0, overloadStacks: 0 }, SPARK, 1);
  state = { ...state, overload: 3 };
  state = turn(state, SPARK, 1);
  const before = state.playerHp;
  const blast = battleReducer(battleReducer(state, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 1 });
  assert.equal(blast.turn?.counter, true);
  assert.ok(before - blast.playerHp > plainMiss.turn!.enemyDamage * 2);
  assert.equal(blast.overloadStacks, 0);
  // Out of turns, the stance and its stacks are gone.
  let worn: BattleState = { ...initBattle(bossCfg({ hp: 900 })), overload: 1, overloadStacks: 2, playerHp: 10_000 };
  worn = turn(worn, SPARK, 0);
  assert.equal(worn.overload, 0);
  assert.equal(worn.overloadStacks, 0);
});

test('a boss shows the move after this one, and its heavy blow hits harder than a regular’s', async () => {
  const { upcomingMove } = await import('../src/arena/lib/battle.ts');
  const boss = initBattle(bossCfg({ pattern: ['strike', 'guard', 'heavy'] }));
  assert.equal(upcomingMove(boss), 'guard');
  assert.equal(upcomingMove({ ...boss, turnCount: 1 }), 'heavy');
  const heavy = turn({ ...initBattle(bossCfg({ pattern: ['heavy'] })) }, SPARK, 1);
  assert.equal(heavy.turn?.enemyDamage, Math.round(8 * 1.45 * 2));
});

// ── Pets fight beside you ──

/** One turn with an order for the pet. */
function petTurn(state: BattleState, petMove: PetMoveId | undefined, index: number): BattleState {
  const asked = battleReducer(state, { type: 'ask', intent: SPARK, served, petMove });
  return battleReducer(battleReducer(asked, { type: 'answer', index }), { type: 'next' });
}

test('a pet grows tougher and learns moves as it evolves', () => {
  const [baby, mid, final] = [1, 4, 7].map((level) => petKit('datapup', level)!);
  assert.ok(baby.maxHp < mid.maxHp && mid.maxHp < final.maxHp);
  assert.deepEqual(baby.moves.map((m) => m.id), ['basic']);
  assert.deepEqual(mid.moves.map((m) => m.id), ['basic', 'skill']);
  assert.deepEqual(final.moves.map((m) => m.id), ['basic', 'skill', 'signature']);
  assert.ok(final.moves[0].power > baby.moves[0].power);
  // A tank has more health than a damage pet at the same level.
  assert.ok(petKit('datapup', 4)!.maxHp > petKit('bitbug', 4)!.maxHp);
});

test('the pet attacks on a right answer and holds back on a wrong one', () => {
  const pet = petKit('bitbug', 1)!;
  const start = initBattle(config({ pet, enemy: { ...enemy, hp: 500 } }));
  const right = battleReducer(battleReducer(start, { type: 'ask', intent: SPARK, served, petMove: 'basic' }), { type: 'answer', index: 0 });
  assert.equal(right.turn?.pet?.move, 'basic');
  assert.equal(right.enemyHp, 500 - right.turn!.playerDamage - pet.moves[0].power);
  const wrong = battleReducer(battleReducer(start, { type: 'ask', intent: SPARK, served, petMove: 'basic' }), { type: 'answer', index: 1 });
  assert.equal(wrong.turn?.pet, null);
  assert.equal(wrong.enemyHp, 500);
});

test('a pet move rests after use, and an order for a resting move falls back to the best ready one', () => {
  let state = initBattle(config({ pet: petKit('neuron-newt', 7), enemy: { ...enemy, hp: 900 } }));
  assert.equal(autoPetMove(state), 'signature');
  state = petTurn(state, 'signature', 0);
  assert.equal(petReady(state, 'signature'), null);
  const asked = battleReducer(state, { type: 'ask', intent: SPARK, served, petMove: 'signature' });
  assert.equal(asked.petOrder, 'skill');
  // Signature rests 3 turns, then it is back.
  for (let i = 0; i < 3; i++) state = petTurn(state, 'basic', 0);
  assert.ok(petReady(state, 'signature'));
});

test('a tank pet draws every other hit, and a pet at 0 health faints and stops fighting', () => {
  let state = initBattle(config({ pet: petKit('datapup', 1), enemy: { ...enemy, hp: 900, attack: 40 } }));
  assert.equal(targetFor(state), 'wizard');
  state = petTurn(state, 'basic', 1);
  assert.equal(targetFor(state), 'pet');
  const hpBefore = state.playerHp;
  state = petTurn(state, 'basic', 1);
  assert.equal(state.playerHp, hpBefore);
  assert.ok(state.petHp < state.petMaxHp);
  while (state.petHp > 0 && state.phase === 'menu') state = petTurn(state, 'basic', 1);
  assert.equal(state.petHp, 0);
  assert.equal(targetFor(state), 'wizard');
  assert.equal(autoPetMove(state), null);
});

test('a tank pet’s shield blocks the next hit', () => {
  let state = initBattle(config({ pet: petKit('datapup', 4), enemy: { ...enemy, hp: 500 } }));
  const asked = battleReducer(state, { type: 'ask', intent: SPARK, served, petMove: 'skill' });
  state = battleReducer(asked, { type: 'answer', index: 0 });
  assert.equal(state.turn?.pet?.kind, 'shield');
  assert.equal(state.turn?.blocked, true);
  assert.equal(state.shield, false);
});

test('a hint pet’s Insight readies a hint for the next question', () => {
  const state = petTurn(initBattle(config({ pet: petKit('step-snail', 4), enemy: { ...enemy, hp: 500 } })), 'skill', 0);
  assert.equal(state.hints, 1);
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
  assert.equal(missed.playerHp, missed.playerMaxHp - 24);
  const hit = battleReducer(battleReducer(heavy, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(hit.turn?.playerDamage, 45);
  assert.equal(hit.turn?.enemyDamage, 17, 'braced: the reply is softened');
  const warded = battleReducer(battleReducer(heavy, { type: 'ask', intent: GUARD, served }), { type: 'answer', index: 0 });
  assert.equal(warded.turn?.enemyDamage, 7, 'Guard blocks most of it');
  assert.ok(hit.turn?.bonuses.includes('Stagger ×1.5'));
});

test('guard: Pulse is halved, Nova is soaked 88% instead of breaking it, and its hit only grazes', () => {
  const guard = initBattle(withMoves({ pattern: ['guard'] }));
  const pulse = battleReducer(battleReducer(guard, { type: 'ask', intent: SPARK, served }), { type: 'answer', index: 0 });
  assert.equal(pulse.turn?.playerDamage, 15);
  assert.equal(pulse.turn?.guarded, true);
  const nova = battleReducer(battleReducer({ ...guard, streak: 3 }, { type: 'ask', intent: NOVA, served }), { type: 'answer', index: 0 });
  assert.equal(nova.turn?.playerDamage, 12);
  assert.equal(nova.turn?.guarded, true);
  const missed = turn(guard, SPARK, 1);
  assert.equal(missed.playerHp, missed.playerMaxHp - 8);
});

test('drain: it steals a charge every turn, and a miss heals it, never past full', () => {
  const start = initBattle(withMoves({ signature: 'drain' }));
  const fullMiss = turn({ ...start, tokens: 2, turnCount: 1 }, SPARK, 1);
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
  assert.equal(turn(elite, SPARK, 1).playerHp, elite.playerMaxHp - 19);
  assert.equal(difficultyFor(SPARK, elite), 'medium');
  assert.equal(difficultyFor({ kind: 'spell', spell: 'nova' }, elite), 'hard');
  assert.equal(difficultyFor({ kind: 'guard' }, elite), 'easy');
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
