// Run with: npm test   (Node's built-in test runner; no extra dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, snapScale, worldTileSize } from '../src/arena/sprites/scale.ts';
import { tileLayers } from '../src/arena/world/autotile.ts';

const manifest = JSON.parse(readFileSync(new URL('../src/arena/sprites/manifest.json', import.meta.url), 'utf8'));

test('snapScale gives the nearest whole scale and never below 1', () => {
  assert.equal(snapScale(150, 64), 2);
  assert.equal(snapScale(200, 64), 3);
  assert.equal(snapScale(10, 64), 1);
});

test('worldTileSize is always a multiple of the tile and covers the viewport', () => {
  for (const [w, h] of [[390, 844], [768, 1024], [1280, 720], [1920, 1080], [3840, 2160], [5120, 1440]]) {
    const T = worldTileSize(w, h, 72, 44);
    assert.equal(T % TILE, 0, `${w}x${h} gave ${T}`);
    assert.ok(T * 72 >= w, `${w}x${h} leaves a side margin at ${T}`);
    assert.ok(T * 44 >= h, `${w}x${h} leaves a bottom margin at ${T}`);
  }
});

test('a path gets an edge strip only on sides that face open ground', () => {
  assert.deepEqual(tileLayers('path', { n: 'grass', e: 'path', s: 'tree', w: 'path' }, 3, 4, 'park', 0.1), ['park-0', 'path', 'path-n', 'path-s']);
});

test('the river bank follows dry neighbours, and a bridge is not a bank', () => {
  assert.deepEqual(tileLayers('water', { n: 'water', e: 'grass', s: 'bridge', w: 'water' }, 2, 2, 'park', 0.5), ['water-0', 'water-e']);
  assert.deepEqual(tileLayers('bridge', {}, 2, 3, 'park', 0.5), ['water-1', 'bridge']);
});

test('every tile the map can ask for exists in the terrain sheet', () => {
  const kinds = ['grass', 'flowers', 'tree', 'rock', 'building', 'path', 'gateM', 'gateB', 'water', 'bridge'] as const;
  for (const biome of ['plaza', 'farm', 'park', 'den', 'core']) {
    for (const kind of kinds) {
      for (const roll of [0, 0.3, 0.6, 0.99]) {
        const near = { n: 'grass', e: 'grass', s: 'grass', w: 'grass' } as const;
        for (const name of tileLayers(kind, near, 1, 2, biome, roll)) assert.ok(name in manifest.terrain.tiles, `missing ${name}`);
      }
    }
  }
});
