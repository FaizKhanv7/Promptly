// Builds every arena sprite sheet into public/assets/arena/ and writes the
// manifest the game reads (src/arena/sprites/manifest.json). Sprites are drawn
// as vectors, then pixelate.mjs turns them into palette pixel art.
//
//   npm run sprites         regenerate everything from code
//   npm run sprites:check   check that sheets on disk match the manifest
//
// Hand-drawn art replaces generated art by keeping the same file name and
// sheet layout. To stop the build overwriting a sheet, list it in KEEP.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILDINGS, ENTITIES, GRID, MAP_H, MAP_W, PROPS, districtAt, riverX } from '../../src/arena/world/map.ts';
import { SHOP_ITEMS } from '../../src/arena/data/shop.ts';
import { sheetSvg } from './svg.mjs';
import { pixelate } from './pixelate.mjs';
import { layerSheets } from './explorer.mjs';
import * as W from './world.mjs';
import { paintGround } from './ground.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'assets', 'arena');
mkdirSync(OUT, { recursive: true });
// The world ground and the island prop sheets come from tilegen/overworld.py
// (`python generate_overworld.py --export-game`), so this build must not overwrite them.
const EXTRA = JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.extra.json'), 'utf8'));
// Mobs are cut from supplied art by scripts/mobs/build_mobs.py, so this build neither draws nor deletes them.
const MOBS = JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.mobs.json'), 'utf8'));
const HERO = JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.hero.json'), 'utf8'));
const ARENAS = JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.arenas.json'), 'utf8'));
const PETS = JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.pets.json'), 'utf8'));
const BOOK = JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.book.json'), 'utf8'));
const KEEP = new Set(['ground.png', ...Object.values(EXTRA.sprites).map((s) => s.src.split('/').pop()), ...Object.values(MOBS.sprites).map((s) => s.src.split('/').pop()), ...Object.values(HERO.sprites).map((s) => s.src.split('/').pop()), ...Object.values(ARENAS.sprites).map((s) => s.src.split('/').pop()), ...Object.values(BOOK.sprites).map((s) => s.src.split('/').pop()), ...Object.values(PETS.sprites).map((s) => s.src.split('/').pop())]);
for (const f of readdirSync(OUT)) if (!KEEP.has(f)) rmSync(join(OUT, f));

const manifest = { sprites: {}, backdrops: {}, ground: '/assets/arena/ground.png' };

/** Saves one drawing at a pixel size and returns the path the game loads. */
function write(name, svg, w, h, ss) {
  const file = `${name}.png`;
  if (!(KEEP.has(file) && existsSync(join(OUT, file)))) writeFileSync(join(OUT, file), pixelate(svg, w, h, ss));
  return `/assets/arena/${file}`;
}

/**
 * Registers a sprite. frameW/H are layout sizes: map art uses game units
 * (a tile is 16, drawn with 2 art pixels per unit), battle art is 1:1.
 */
function entry(id, src, frameW, frameH, rows, anims, hand) {
  const cols = Math.max(...rows.map((r) => r.length));
  manifest.sprites[id] = { src, frameW, frameH, sheetW: frameW * cols, sheetH: frameH * rows.length, ...(hand ? { hand } : {}), anims };
}

const one = { still: { row: 0, frames: 1, fps: 0 } };

/** A map object: `unit` source units per game unit, two art pixels per game unit. */
function add(id, sheet, unit = 10, anims = undefined, density = 2, name = id) {
  const fw = sheet.fw / unit;
  const fh = sheet.fh / unit;
  const cols = Math.max(...sheet.rows.map((r) => r.length));
  const src = write(name, sheetSvg(sheet.defs, sheet.fw, sheet.fh, sheet.rows), fw * cols * density, fh * sheet.rows.length * density);
  entry(id, src, fw, fh, sheet.rows, anims ?? (sheet.rows[0].length > 1 ? { idle: { row: 0, frames: sheet.rows[0].length, fps: 0 } } : one));
}

// Explorer layers
const WORLD_ANIMS = { down: { row: 0, frames: 4, fps: 8 }, up: { row: 1, frames: 4, fps: 8 }, side: { row: 2, frames: 4, fps: 8 } };
const BATTLE_ANIMS = { idle: { row: 0, frames: 4, fps: 3 }, cast: { row: 1, frames: 2, fps: 8 }, hurt: { row: 2, frames: 1, fps: 0 } };
const HAND = { x: 0.92, y: 0.5 };
for (const [view, anims, fw, fh] of [['world', WORLD_ANIMS, 16, 24], ['battle', BATTLE_ANIMS, 64, 96]]) {
  const L = layerSheets[view];
  const put = (name, pix) => {
    const id = `player-${view}-${name}`;
    writeFileSync(join(OUT, `${id}.png`), pix.toPng());
    manifest.sprites[id] = { src: `/assets/arena/${id}.png`, frameW: fw, frameH: fh, sheetW: fw * 4, sheetH: fh * 3, anims };
  };
  put('body', L.body());
  put('head', L.head());
  for (const item of SHOP_ITEMS) {
    if (item.slot === 'hat') put(`hat-${item.id}`, L.hat(item.id, item.color));
    if (item.slot === 'robe') put(`jacket-${item.id}`, L.jacket(item.color));
    if (item.slot === 'wand') put(`tool-${item.id}`, L.tool(item.color));
  }
}
manifest.sprites['player-battle-body'].hand = HAND;

// Creatures and enemies each get a sheet per size, drawn from one design.
const sizedSheet = (name, s, wu, b, anims) => {
  const cols = 4;
  const rows = s.rows.length;
  const svg = sheetSvg(s.defs, s.size, s.size, s.rows);
  entry(`${name}-world`, write(`${name}-world`, svg, wu * 2 * cols, wu * 2 * rows), wu, wu, s.rows, anims);
  entry(`${name}-battle`, write(`${name}-battle`, svg, b * cols, b * rows), b, b, s.rows, anims);
};
// Pets are cut from supplied art by scripts/pets/build_pets.py (three evolution stages each), so this build neither draws nor deletes them.

// World objects
add('tree', W.treeSheet());
add('boulder', W.boulderSheet());
add('building-lab', W.waystation());
add('building-kiosk', W.kiosk());
add('building-dome', W.breachDome());
add('prop-lamp', W.lamp());
add('prop-relay', W.relay());
add('prop-planter', W.planter());
add('prop-billboard', W.billboard());
add('prop-solar', W.solar());
add('prop-datacenter', W.wreck());
add('prop-greenhouse', W.biodome());
add('prop-ruin', W.monolith());
add('gate', W.gateSheet());
add('npc-vendor', W.traderSheet(), 10, { idle: { row: 0, frames: 4, fps: 3 } });
add('npc-tipbot', W.helperSheet(), 10, { idle: { row: 0, frames: 4, fps: 3 } });
add('terminal', W.terminal());
add('chest', W.chestSheet());
add('pad', W.padSheet());
add('puzzle-power-grid', W.generatorSheet());
add('puzzle-security-door', W.doorSheet());
add('puzzle-blackout', W.hatchSheet());

// The map and battle skies
if (!KEEP.has('ground.png')) writeFileSync(join(OUT, 'ground.png'), paintGround({ GRID, MAP_W, MAP_H, districtAt, riverX, ENTITIES, BUILDINGS, PROPS }));
for (const mood of ['day', 'dusk', 'boss']) manifest.backdrops[mood] = write(`backdrop-${mood}`, W.backdropSvg(mood), 640, 360, 3);

writeFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.json'), JSON.stringify(manifest));
console.log(`Wrote ${Object.keys(manifest.sprites).length} sprites, ${Object.keys(manifest.backdrops).length} backdrops and the ground.`);
