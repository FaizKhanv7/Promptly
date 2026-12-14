// Run with: npm test   (Node's built-in test runner; no extra dependencies)
// Free overworld movement: speed, diagonals, wall sliding and the pet following along.
import test from 'node:test';
import assert from 'node:assert/strict';
import { facingFor, followStep, inputVector, moveWithCollision, overlaps, PET_TRAIL_GAP, pushTrail, seedPetTrail, tileOf, trailPoint, type Trail } from '../src/arena/world/motion.ts';

/** A map from rows of text: '#' is solid, anything else is open. Outside the map is solid. */
const grid = (rows: string[]) => (x: number, y: number) => y < 0 || y >= rows.length || x < 0 || x >= rows[0].length || rows[y][x] === '#';
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

test('the pet starts clear of the wizard and keeps that spacing while idle', () => {
  for (const behind of ['up', 'down', 'left', 'right'] as const) {
    const trail = seedPetTrail({ x: 8, y: 6 }, behind);
    const pet = trail[1];
    assert.ok(near(Math.hypot(pet.x - 8, pet.y - 6), PET_TRAIL_GAP));
    assert.deepEqual(trailPoint(trail, PET_TRAIL_GAP), pet);
  }
});

test('a diagonal is normalized, so it is no faster than walking straight', () => {
  const v = inputVector(['up', 'right']);
  assert.ok(near(Math.hypot(v.x, v.y), 1));
  assert.ok(near(v.x, Math.SQRT1_2) && near(v.y, -Math.SQRT1_2));
  assert.deepEqual(inputVector(['left', 'right']), { x: 0, y: 0 });
  assert.deepEqual(inputVector([]), { x: 0, y: 0 });
});

test('distance scales with frame time, not frame count', () => {
  const open = grid(['..........', '..........', '..........']);
  let slow = { x: 1, y: 1 };
  let fast = { x: 1, y: 1 };
  for (let i = 0; i < 30; i++) slow = moveWithCollision(slow, { x: 1, y: 0 }, 4 / 30, open).p; // 30 fps for a second
  for (let i = 0; i < 120; i++) fast = moveWithCollision(fast, { x: 1, y: 0 }, 4 / 120, open).p; // 120 fps for a second
  assert.ok(near(slow.x, 5, 1e-3) && near(fast.x, 5, 1e-3));
});

test('a wall stops the player, and a diagonal into it slides along it', () => {
  const map = grid(['.....', '..#..', '.....', '.....']);
  const blocked = moveWithCollision({ x: 1, y: 1 }, { x: 1, y: 0 }, 1, map);
  assert.ok(blocked.p.x < 1.25, `x ${blocked.p.x}`);
  assert.deepEqual(blocked.hit, { x: 2, y: 1 });
  const slide = moveWithCollision({ x: 1, y: 2 }, { x: Math.SQRT1_2, y: -Math.SQRT1_2 }, 1, grid(['.....', '.....', '.....', '#####']));
  assert.ok(slide.p.x > 1.6, 'kept moving sideways');
});

test('the player never ends up inside a wall, even on a long frame', () => {
  const map = grid(['.#.', '.#.', '.#.']);
  const r = moveWithCollision({ x: 0, y: 1 }, { x: 1, y: 0 }, 5, map);
  assert.ok(!overlaps(r.p, map));
  assert.equal(tileOf(r.p).x, 0);
});

test('walking straight at a gap slightly off-centre nudges the player into it', () => {
  // A one-tile gap at row 1 in a wall at column 3.
  const map = grid(['...#...', '.......', '...#...']);
  let p = { x: 1, y: 1.3 };
  for (let i = 0; i < 60; i++) p = moveWithCollision(p, { x: 1, y: 0 }, 4 / 60, map).p;
  assert.ok(p.x > 3.5, `got through the gap (x ${p.x.toFixed(2)})`);
});

test('facing follows the stronger axis of travel', () => {
  assert.equal(facingFor({ x: 1, y: 0 }, 'down'), 'right');
  assert.equal(facingFor({ x: 0, y: -1 }, 'left'), 'up');
  assert.equal(facingFor({ x: Math.SQRT1_2, y: Math.SQRT1_2 }, 'down'), 'down');
  assert.equal(facingFor({ x: 0, y: 0 }, 'left'), 'left');
});

test('the pet walks the player’s trail a step behind, and never jumps', () => {
  let trail: Trail = [];
  for (let x = 0; x <= 5; x += 0.1) trail = pushTrail(trail, { x, y: 2 });
  const spot = trailPoint(trail, 1);
  assert.ok(near(spot.x, 4, 0.06) && near(spot.y, 2));
  const pet = followStep({ x: 0, y: 2 }, spot, 1 / 60, 6);
  assert.ok(pet.x > 0 && pet.x <= 6 / 60 + 1e-9, 'capped by its top speed');
  // The trail is trimmed, so it never grows without limit.
  for (let x = 5; x <= 50; x += 0.1) trail = pushTrail(trail, { x, y: 2 });
  assert.ok(trail.length < 80);
});
