import test from 'node:test';
import assert from 'node:assert/strict';
import { treeFallAt } from '../src/arena/world/treeFall.ts';

test('broadleaf and blossom frames shed their own colors', () => {
  assert.equal(treeFallAt('tree-green', 0)?.kind, 'leaf');
  assert.equal(treeFallAt('tree-green', 6)?.kind, 'petal');
  assert.equal(treeFallAt('tree-shard', 7)?.kind, 'petal');
  assert.equal(treeFallAt('tree-amber', 2)?.kind, 'leaf');
  assert.equal(treeFallAt('tree-tundra', 6)?.kind, 'leaf');
});

test('mushrooms release spores and evergreens stay clear', () => {
  assert.equal(treeFallAt('tree-shard', 2)?.kind, 'spore');
  assert.equal(treeFallAt('tree-shard', 3)?.kind, 'spore');
  for (const [sheet, frames] of [
    ['tree-green', [4, 5, 9]],
    ['tree-shard', [0, 1, 5, 6]],
    ['tree-tundra', [0, 1, 2, 3, 4, 5]],
    ['tree-sanctum', [0, 1, 2, 3, 5]],
    ['tree-ember', [0, 4]],
    ['tree-breach', [0, 5]],
  ] as const) for (const frame of frames) assert.equal(treeFallAt(sheet, frame), null, `${sheet} frame ${frame}`);
});
