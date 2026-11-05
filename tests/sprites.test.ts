// Run with: npm test   (Node's built-in test runner; no extra dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, snapScale, worldTileSize } from '../src/arena/sprites/scale.ts';
import { ENEMIES } from '../src/arena/data/enemies.ts';
import { SHOP_ITEMS } from '../src/arena/data/shop.ts';

const manifest = JSON.parse(readFileSync(new URL('../src/arena/sprites/manifest.json', import.meta.url), 'utf8'));

test('snapScale gives the nearest whole scale and never below 1', () => {
  assert.equal(snapScale(150, 64), 2);
  assert.equal(snapScale(10, 64), 1);
});

test('desktop tiles are exact multiples of the 32 pixel art tile', () => {
  for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]]) assert.equal(worldTileSize(w, h, 72, 44) % 32, 0);
});

test('tablets get a comfortable zoom, not tiny tiles', () => {
  assert.equal(worldTileSize(768, 1024, 72, 44), 64);
});

test('worldTileSize is always a multiple of the tile and covers the viewport', () => {
  for (const [w, h] of [[390, 844], [768, 1024], [1280, 720], [1920, 1080], [3840, 2160], [5120, 1440]]) {
    const T = worldTileSize(w, h, 72, 44);
    assert.equal(T % TILE, 0, `${w}x${h} gave ${T}`);
    assert.ok(T * 72 >= w, `${w}x${h} leaves a side margin at ${T}`);
    assert.ok(T * 44 >= h, `${w}x${h} leaves a bottom margin at ${T}`);
  }
});

test('every enemy has its own artwork', () => {
  const files = ENEMIES.map((e) => manifest.sprites[`enemy-${e.id}-battle`]?.src);
  assert.ok(files.every(Boolean), 'an enemy has no sprite');
  assert.equal(new Set(files).size, ENEMIES.length);
});

test('every enemy has idle, attack and hurt animations', () => {
  for (const e of ENEMIES) assert.deepEqual(Object.keys(manifest.sprites[`enemy-${e.id}-battle`].anims), ['idle', 'attack', 'hurt']);
});

test('every shop item has a layer in the world and in battle', () => {
  const layer = { hat: 'hat', robe: 'jacket', wand: 'tool' } as const;
  for (const item of SHOP_ITEMS) {
    for (const view of ['world', 'battle']) assert.ok(manifest.sprites[`player-${view}-${layer[item.slot]}-${item.id}`], `missing ${item.id} in ${view}`);
  }
});

test('Pip is never a sprite: the mascot image is the only Pip', () => {
  assert.equal(manifest.sprites['npc-pip'], undefined);
});

test('everything on the map can be reached, with the gates open', async () => {
  const { ENTITIES, START, findPath } = await import('../src/arena/world/map.ts');
  for (const e of ENTITIES) assert.ok(findPath(START, { x: e.x, y: e.y }, { m: true, b: true }), `can't reach ${e.type} ${e.id}`);
});

test('late areas stay locked behind their gates', async () => {
  const { START, findPath } = await import('../src/arena/world/map.ts');
  assert.equal(findPath(START, { x: 48, y: 6 }, { m: false, b: false }), null);
  assert.equal(findPath(START, { x: 62, y: 34 }, { m: true, b: false }), null);
});
