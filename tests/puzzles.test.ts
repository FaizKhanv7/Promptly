// Run with: npm test   (Node's built-in test runner; no extra dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES, PUZZLE_IDS, advance, blackoutCorrect, buildClaim, isSolved, litAnswers } from '../src/arena/lib/puzzles.ts';

test('power grid: right answers advance, wrong answers knock one relay out, never below zero', () => {
  assert.equal(advance('power-grid', 2, true), 3);
  assert.equal(advance('power-grid', 2, false), 1);
  assert.equal(advance('power-grid', 0, false), 0);
});

test('security door: one wrong call resets every pin', () => {
  assert.equal(advance('security-door', 3, true), 4);
  assert.equal(advance('security-door', 3, false), 0);
});

test('blackout: a wrong pick holds your place', () => {
  assert.equal(advance('blackout', 2, false), 2);
});

test('every puzzle can be solved and progress never overshoots', () => {
  for (const id of PUZZLE_IDS) {
    let progress = 0;
    for (let i = 0; i < PUZZLES[id].steps + 3; i++) progress = advance(id, progress, true);
    assert.equal(progress, PUZZLES[id].steps);
    assert.equal(isSolved(id, progress), true);
    assert.equal(isSolved(id, progress - 1), false);
  }
});

test('a claim shows the right answer only when it is true', () => {
  const order = [2, 0, 3, 1];
  assert.deepEqual(buildClaim(order, 1, true, 0.5), { display: 1, isTrue: true });
  for (const roll of [0, 0.3, 0.6, 0.99]) {
    const claim = buildClaim(order, 1, false, roll);
    assert.equal(claim.isTrue, false);
    assert.notEqual(claim.display, 1);
  }
});

test('the lamp lights two answers and hides the right one when asked to', () => {
  for (const roll of [0, 0.3, 0.6, 0.99]) {
    for (let correct = 0; correct < 4; correct++) {
      const shown = litAnswers(4, correct, true, roll);
      assert.equal(new Set(shown).size, 2);
      assert.ok(shown.includes(correct));

      const hidden = litAnswers(4, correct, false, roll);
      assert.equal(new Set(hidden).size, 2);
      assert.ok(!hidden.includes(correct));
    }
  }
});

test('blackout picks: the dark is right only when the answer is unlit', () => {
  assert.equal(blackoutCorrect(1, [0, 1], 1), true);
  assert.equal(blackoutCorrect(1, [0, 1], 0), false);
  assert.equal(blackoutCorrect(1, [0, 1], 'dark'), false);
  assert.equal(blackoutCorrect(3, [0, 1], 'dark'), true);
});
