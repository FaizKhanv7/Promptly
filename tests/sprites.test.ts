// Run with: npm test   (Node's built-in test runner; no extra dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, snapScale, worldTileSize } from '../src/arena/sprites/scale.ts';
import { ENEMIES } from '../src/arena/data/enemies.ts';
import { SPECIES } from '../src/arena/data/pets.ts';
import { SHOP_ITEMS } from '../src/arena/data/shop.ts';

const load = (f: string) => JSON.parse(readFileSync(new URL(`../src/arena/sprites/${f}`, import.meta.url), 'utf8'));
const manifest = load('manifest.json');
manifest.sprites = { ...manifest.sprites, ...load('manifest.extra.json').sprites, ...load('manifest.mobs.json').sprites, ...load('manifest.hero.json').sprites, ...load('manifest.arenas.json').sprites, ...load('manifest.book.json').sprites, ...load('manifest.pets.json').sprites };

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

test('every enemy has idle, walk, attack and hurt states, in battle and in the world', () => {
  for (const e of ENEMIES) {
    for (const view of ['battle', 'world']) assert.deepEqual(Object.keys(manifest.sprites[`enemy-${e.id}-${view}`].anims), ['idle', 'walk', 'attack', 'hurt'], `${e.id} ${view}`);
  }
});

test('every mob and boss has idle, walk, attack and hurt frames', () => {
  for (const e of ENEMIES) {
    const big = e.kind !== 'regular';
    const b = manifest.sprites[`enemy-${e.id}-battle`];
    const w = manifest.sprites[`enemy-${e.id}-world`];
    assert.deepEqual([b.frameW, b.frameH, b.sheetW, b.sheetH], big ? [144, 144, 576, 576] : [128, 128, 512, 512], `${e.id} battle sheet`);
    assert.deepEqual([w.frameW, w.frameH, w.sheetW, w.sheetH], big ? [40, 40, 160, 160] : [24, 24, 96, 96], `${e.id} world sheet`);
    for (const def of [b, w]) assert.deepEqual(Object.values(def.anims).map((a: { row: number; frames: number }) => [a.row, a.frames]), [[0, 4], [1, 4], [2, 4], [3, 3]], e.id);
  }
});

test('every pet evolution has battle motion and four directional map views', () => {
  for (const species of SPECIES) for (const stage of [0, 1, 2]) for (const view of ['battle', 'world']) {
    const def = manifest.sprites[`pet-${species.id}-${stage}-${view}`];
    const frame = view === 'battle' ? 64 : 48;
    assert.deepEqual([def.frameW, def.frameH, def.sheetW, def.sheetH], [frame, frame, frame * 4, frame * 4]);
    assert.deepEqual(Object.keys(def.anims), view === 'battle' ? ['idle', 'walk', 'attack', 'hurt'] : ['down', 'left', 'right', 'up']);
    assert.deepEqual(Object.values(def.anims).map((a: { row: number; frames: number }) => [a.row, a.frames]), view === 'battle' ? [[0, 4], [1, 4], [2, 4], [3, 3]] : [[0, 4], [1, 4], [2, 4], [3, 4]]);
  }
});

test('the mobs without art are not in the game', () => {
  const ids = new Set(ENEMIES.map((e) => e.id));
  for (const gone of ['buzzword-blob', 'jargon-jelly', 'cinder-imp', 'dock-raccoon', 'coolant-axolotl']) assert.ok(!ids.has(gone), `${gone} should be gone`);
});

test('every spawn is a real enemy, and every enemy spawns once', async () => {
  const { ENTITIES } = await import('../src/arena/world/map.ts');
  const spawned = ENTITIES.filter((e) => e.type === 'enemy').map((e) => e.id);
  assert.equal(new Set(spawned).size, spawned.length, 'an enemy spawns twice');
  for (const id of spawned) assert.ok(ENEMIES.some((e) => e.id === id), `${id} spawns but is not an enemy`);
  for (const e of ENEMIES) assert.ok(spawned.includes(e.id), `${e.id} never spawns`);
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
  const { PADS, START, findPath } = await import('../src/arena/world/map.ts');
  const den = PADS.find((p) => p.id === 'pad-den')!;
  const core = PADS.find((p) => p.id === 'pad-core')!;
  assert.equal(findPath(START, den, { m: false, b: false }), null);
  assert.equal(findPath(START, core, { m: true, b: false }), null);
});

test('Frostspire and the Undercity can be reached on foot, over their bridges', async () => {
  const { GRID, PADS, START, findPath } = await import('../src/arena/world/map.ts');
  const closed = { m: false, b: false };
  for (const id of ['pad-frost', 'pad-under']) {
    const pad = PADS.find((p) => p.id === id)!;
    assert.ok(pad, `${id} exists`);
    const route = findPath(START, pad, closed);
    assert.ok(route, `can't walk to ${id}`);
    assert.ok(route!.length > 20, `${id} should be a real trip`);
  }
  assert.ok(GRID.some((row) => row.includes('span')), 'bridges over the void are walkable spans');
});

test('the Sanctum island sits behind the Breach gate, not around it', async () => {
  const { PADS, START, findPath } = await import('../src/arena/world/map.ts');
  const sanct = PADS.find((p) => p.id === 'pad-sanct')!;
  assert.equal(findPath(START, sanct, { m: false, b: false }), null);
  assert.equal(findPath(START, sanct, { m: true, b: false }), null); // the north gate alone doesn't help
  assert.ok(findPath(START, sanct, { m: false, b: true }), 'opening the Breach gate leads over the causeway');
});

test('you cannot walk into the void', async () => {
  const { GRID, inBounds, tileBlocked } = await import('../src/arena/world/map.ts');
  let voids = 0;
  for (let y = 0; y < GRID.length; y++) {
    for (let x = 0; x < GRID[y].length; x++) {
      if (GRID[y][x] === 'void') {
        voids++;
        assert.ok(tileBlocked(x, y, { m: true, b: true }), `void at ${x},${y} must block`);
      }
    }
  }
  assert.ok(voids > 1000 && inBounds(0, 0));
});
