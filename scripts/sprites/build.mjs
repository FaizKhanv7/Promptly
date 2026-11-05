// Builds every arena sprite sheet into public/assets/arena/ and writes the
// manifest the game reads (src/arena/sprites/manifest.json).
//
//   npm run sprites         regenerate everything from code
//   npm run sprites:check   check that sheets on disk match the manifest
//
// Hand-drawn art replaces generated art by keeping the same file name and
// sheet layout. To stop the build overwriting a sheet, list it in KEEP.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sheet } from './canvas.mjs';
import { buildTerrain } from './terrain.mjs';
import { explorerBattle, explorerWorld } from './explorer.mjs';
import { SPECIES_IDS, creature } from './creatures.mjs';
import { ENEMY_ART, enemy, isBig } from './enemies.mjs';
import * as W from './world.mjs';

const KEEP = new Set([]);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'assets', 'arena');
mkdirSync(OUT, { recursive: true });

const manifest = { sprites: {}, backdrops: {}, terrain: null };

function write(file, pix) {
  const path = join(OUT, file);
  if (KEEP.has(file) && existsSync(path)) return;
  writeFileSync(path, pix.toPng());
}

/** rows: { animName: { frames: Pix[], fps } }, written top to bottom. */
function add(id, rows, { anchor, hand } = {}) {
  const names = Object.keys(rows);
  const pix = sheet(names.map((n) => rows[n].frames));
  const file = `${id}.png`;
  write(file, pix);
  const frame = rows[names[0]].frames[0];
  manifest.sprites[id] = {
    src: `/assets/arena/${file}`,
    frameW: frame.w,
    frameH: frame.h,
    sheetW: pix.w,
    sheetH: pix.h,
    ...(anchor ? { anchor } : {}),
    ...(hand ? { hand } : {}),
    anims: Object.fromEntries(names.map((n, row) => [n, { row, frames: rows[n].frames.length, fps: rows[n].fps ?? 0 }])),
  };
}

const still = (pix) => ({ still: { frames: [pix] } });
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

// Terrain
const terrain = buildTerrain();
write('terrain.png', sheet(terrain.rows.map((r) => r)));
manifest.terrain = { src: '/assets/arena/terrain.png', tile: 16, tiles: terrain.tiles };

// Player
add('player-world', {
  down: { frames: range(4, (f) => explorerWorld('down', f)), fps: 8 },
  up: { frames: range(4, (f) => explorerWorld('up', f)), fps: 8 },
  side: { frames: range(4, (f) => explorerWorld('side', f)), fps: 8 },
});
add('player-battle', {
  idle: { frames: range(4, (f) => explorerBattle('idle', f)), fps: 3 },
  cast: { frames: [explorerBattle('cast', 0), explorerBattle('cast', 1)], fps: 8 },
  hurt: { frames: [explorerBattle('hurt')] },
}, { hand: { x: 44 / 48, y: 36 / 72 } });

// Creatures: world and battle sheets per evolution stage
for (const id of SPECIES_IDS) {
  for (const stage of [0, 1, 2]) {
    add(`pet-${id}-${stage}-world`, { idle: { frames: range(4, (f) => creature(id, 24, stage, f)), fps: 4 } });
    add(`pet-${id}-${stage}-battle`, {
      idle: { frames: range(4, (f) => creature(id, 64, stage, f)), fps: 4 },
      hurt: { frames: [creature(id, 64, stage, 0, true)] },
    });
  }
}

// Enemies
for (const id of ENEMY_ART) {
  const big = isBig(id);
  add(`enemy-${id}-world`, { idle: { frames: range(4, (f) => enemy(id, big ? 40 : 24, f)), fps: 4 } });
  add(`enemy-${id}-battle`, {
    idle: { frames: range(4, (f) => enemy(id, big ? 96 : 64, f)), fps: 4 },
    hurt: { frames: [enemy(id, big ? 96 : 64, 0, true)] },
  });
}

// World objects
add('tree', { idle: { frames: range(10, (i) => W.crystalTree(Math.floor(i / 2), i % 2)) } });
add('boulder', { idle: { frames: range(5, (i) => W.boulder(i)) } });
add('building-lab', still(W.waystation()));
add('building-kiosk', still(W.kiosk()));
add('building-dome', still(W.breachDome()));
add('prop-lamp', still(W.lamp()));
add('prop-relay', still(W.relay()));
add('prop-planter', still(W.planter()));
add('prop-billboard', still(W.billboard()));
add('prop-solar', still(W.solar()));
add('prop-datacenter', still(W.wreck()));
add('prop-greenhouse', still(W.biodome()));
add('prop-ruin', still(W.monolith()));
add('gate', { idle: { frames: [W.gate(false), W.gate(true)] } });
add('npc-pip', { idle: { frames: range(4, W.guideDrone), fps: 4 } });
add('npc-vendor', { idle: { frames: range(4, W.vendor), fps: 3 } });
add('npc-tipbot', { idle: { frames: range(4, W.helperBot), fps: 3 } });
add('terminal', still(W.terminal()));
add('puzzle-power-grid', { idle: { frames: [W.generator(false), W.generator(true)] } });
add('puzzle-security-door', { idle: { frames: [W.securityDoor(false), W.securityDoor(true)] } });
add('puzzle-blackout', { idle: { frames: [W.hatch(false), W.hatch(true)] } });
add('chest', { idle: { frames: [W.cache(false), W.cache(true)] } });
add('pad', { idle: { frames: [W.pad(false), W.pad(true)] } });

// Battle backdrops
for (const mood of ['day', 'dusk', 'boss']) {
  write(`backdrop-${mood}.png`, W.backdrop(mood));
  manifest.backdrops[mood] = `/assets/arena/backdrop-${mood}.png`;
}

const path = join(ROOT, 'src', 'arena', 'sprites', 'manifest.json');
writeFileSync(path, JSON.stringify(manifest));
console.log(`Wrote ${Object.keys(manifest.sprites).length} sprites, ${Object.keys(manifest.backdrops).length} backdrops and the terrain sheet.`);
