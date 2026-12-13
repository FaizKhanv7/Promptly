// Run with: npm test   (Node's built-in test runner; no extra dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { guessGrid } from '../src/arena/lib/sheetGrid.ts';

test('a walk sheet is 4 rows, and its frames come out a sensible shape', () => {
  assert.deepEqual(guessGrid(128, 192, 'walk'), { cols: 4, rows: 4 }); // 32 x 48 frames
  assert.deepEqual(guessGrid(96, 192, 'walk'), { cols: 3, rows: 4 }); // 32 x 48 frames, 3 across
  assert.deepEqual(guessGrid(192, 192, 'walk'), { cols: 4, rows: 4 }); // 48 x 48 pet frames
});

test('a mob sheet is 2 or 3 rows of roughly square frames', () => {
  assert.deepEqual(guessGrid(256, 128, 'mob'), { cols: 4, rows: 2 });
  assert.deepEqual(guessGrid(192, 192, 'mob'), { cols: 3, rows: 3 });
});

test('a sidecar overrides the guess', () => {
  assert.deepEqual(guessGrid(256, 128, 'mob', { cols: 8 }), { cols: 8, rows: 2 });
  assert.deepEqual(guessGrid(128, 96, 'mob', { rows: ['idle', 'attack', 'hurt'] }), { cols: 4, rows: 3 });
});
