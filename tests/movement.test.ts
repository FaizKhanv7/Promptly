// Run with: npm test   (Node's built-in test runner; no extra dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { canStep } from '../src/arena/world/movement.ts';

const STEP = 230;

test('a step right after another is refused', () => {
  assert.equal(canStep(1000, 950, STEP), false);
  assert.equal(canStep(1000, 1000, STEP), false);
});

test('a step is allowed once the step time has passed', () => {
  assert.equal(canStep(1230, 1000, STEP), true);
  assert.equal(canStep(5000, 1000, STEP), true);
});

test('timer jitter does not drop a step while a key is held', () => {
  assert.equal(canStep(1215, 1000, STEP), true);
});

test('tapping as fast as possible never beats walking speed', () => {
  let last = -Infinity;
  let steps = 0;
  for (let now = 0; now < 2000; now += 16) {
    if (canStep(now, last, STEP)) {
      last = now;
      steps++;
    }
  }
  assert.ok(steps <= Math.ceil(2000 / (STEP - 30)), `took ${steps} steps`);
});
