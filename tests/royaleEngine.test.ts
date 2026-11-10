// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/lib/gameLogic.ts';
import { MATCH_SECONDS, MAX_ENERGY, RIVER_Y, BRIDGE_X } from '../src/data/royaleCards.ts';
import {
  createEngine,
  stepEngine,
  playCard,
  handOf,
  crowns,
  addEnergy,
  PLAYER_MIN_Y,
  type Engine,
} from '../src/lib/royaleEngine.ts';

const fresh = (seed = 7): { e: Engine; rand: () => number } => {
  const rand = mulberry32(seed);
  return { e: createEngine(rand), rand };
};

const indexOfKind = (e: Engine, kind: 'troop' | 'spell') => handOf(e, 'player').findIndex((id) => (kind === 'troop' ? !['increased-tokens', 'overfit', 'fine-tune'].includes(id) : ['increased-tokens', 'overfit', 'fine-tune'].includes(id)));

test('a fresh engine starts with four cards in hand, a queue of eight and 3 energy each', () => {
  const { e } = fresh();
  assert.equal(handOf(e, 'player').length, 4);
  assert.equal(e.queues.player.length, 8);
  assert.equal(new Set(e.queues.player).size, 8);
  assert.equal(e.energy.player, 3);
  assert.equal(e.winner, null);
});

test('energy is capped at the maximum', () => {
  const { e } = fresh();
  addEnergy(e, 'player', 100);
  assert.equal(e.energy.player, MAX_ENERGY);
});

test('troops can only be dropped on the player half and cost energy', () => {
  const { e } = fresh();
  addEnergy(e, 'player', 10);
  const i = indexOfKind(e, 'troop');
  assert.ok(i >= 0, 'hand should contain a troop');
  assert.equal(playCard(e, 'player', i, 20, 30), false, 'cannot drop on the bot side');
  assert.equal(e.units.length, 0);
  const before = e.energy.player;
  assert.equal(playCard(e, 'player', i, 20, PLAYER_MIN_Y + 10), true);
  assert.ok(e.energy.player < before);
  assert.ok(e.units.length >= 1);
  assert.equal(e.queues.player.length, 8, 'played card cycles to the back of the queue');
});

test('cannot play a card without enough energy', () => {
  const { e } = fresh();
  e.energy.player = 0;
  assert.equal(playCard(e, 'player', 0, 20, 120), false);
  assert.equal(e.units.length, 0);
});

test('a troop dropped in a lane walks over the bridge and attacks the lane tower', () => {
  const { e, rand } = fresh();
  addEnergy(e, 'player', 10);
  e.energy.bot = 0;
  e.botTimer = 9999; // keep the bot quiet
  const i = indexOfKind(e, 'troop');
  playCard(e, 'player', i, BRIDGE_X.left, PLAYER_MIN_Y + 8);
  let crossed = false;
  for (let t = 0; t < 120 * 40; t++) {
    stepEngine(e, 1 / 60, rand);
    if (e.units.some((u) => u.side === 'player' && u.y < RIVER_Y - 8)) crossed = true;
    if (e.towers.botLeft.hp < e.towers.botLeft.maxHp) break;
    if (e.units.every((u) => u.side !== 'player')) break;
  }
  assert.ok(crossed || e.towers.botLeft.hp < e.towers.botLeft.maxHp, 'unit should reach the other side');
});

test('destroying the king tower wins the match immediately', () => {
  const { e, rand } = fresh();
  e.towers.botKing.hp = 0;
  e.towers.botKing.alive = false;
  stepEngine(e, 0.1, rand);
  assert.equal(e.winner, 'player');
  assert.equal(crowns(e, 'player'), 1);
});

test('when time runs out the side with more crowns wins, then more tower health, else a draw', () => {
  const a = fresh();
  a.e.towers.botLeft.alive = false;
  a.e.towers.botLeft.hp = 0;
  a.e.time = MATCH_SECONDS;
  stepEngine(a.e, 0.1, a.rand);
  assert.equal(a.e.winner, 'player');

  const b = fresh();
  b.e.towers.playerLeft.hp = 100;
  b.e.time = MATCH_SECONDS;
  stepEngine(b.e, 0.1, b.rand);
  assert.equal(b.e.winner, 'bot', 'equal crowns, player has less tower health');

  const c = fresh();
  c.e.time = MATCH_SECONDS;
  stepEngine(c.e, 0.1, c.rand);
  assert.equal(c.e.winner, 'draw');
});

test('a whole simulated match always ends, and the bot plays cards', () => {
  const { e, rand } = fresh(11);
  let botPlays = 0;
  let last = e.units.length;
  for (let t = 0; t < 60 * (MATCH_SECONDS + 5) && !e.winner; t++) {
    stepEngine(e, 1 / 60, rand);
    const count = e.units.filter((u) => u.side === 'bot').length;
    if (count > last) botPlays++;
    last = count;
  }
  assert.ok(e.winner, 'match should finish');
  assert.ok(botPlays > 0, 'the bot should deploy troops');
});
