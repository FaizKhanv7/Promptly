// Ground tiles, 16x16. Each area of the map has its own turf; paths and the
// rift river are a base tile plus four edge strips, layered at runtime by
// src/arena/world/autotile.ts, so every combination of neighbours works
// without drawing all sixteen.
import { Pix, noise } from './canvas.mjs';
import { RAMPS } from './palette.mjs';

export const BIOMES = {
  plaza: { base: '#374e4a', dark: '#313638', tuft: '#547e64', glow: '#30e1b9', petal: '#8ff8e2' },
  farm: { base: '#45293f', dark: '#2e222f', tuft: '#6b3e75', glow: '#a884f3', petal: '#eaaded' },
  park: { base: '#165a4c', dark: '#313638', tuft: '#239063', glow: '#91db69', petal: '#cddf6c' },
  den: { base: '#6e2727', dark: '#45293f', tuft: '#9e4539', glow: '#fbb954', petal: '#f9c22b' },
  core: { base: '#323353', dark: '#2e222f', tuft: '#484a77', glow: '#4d9be6', petal: '#8fd3ff' },
};

function turf(b, variant) {
  const t = new Pix(16, 16).rect(0, 0, 16, 16, b.base);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      // Soft patches instead of per-pixel noise, which reads as TV static.
      const patch = Math.sin((x + variant * 3) / 3.1) + Math.sin((y + variant * 5) / 2.7);
      const n = noise(x, y, variant * 7 + 3);
      if (patch > 1.2 && n > 0.45) t.set(x, y, b.tuft);
      else if (patch < -1.2 && n > 0.55) t.set(x, y, b.dark);
    }
  }
  // Small tufts so the ground reads as turf.
  const tufts = 1 + variant;
  for (let i = 0; i < tufts; i++) {
    const x = 2 + Math.floor(noise(i, variant, 11) * 11);
    const y = 3 + Math.floor(noise(variant, i, 13) * 10);
    t.set(x, y, b.tuft).set(x + 2, y, b.tuft).set(x + 1, y - 1, b.tuft);
    t.set(x + 1, y, b.dark);
  }
  return t;
}

/** Glowing spores and small plants, drawn on top of turf. */
function bloom(b) {
  const t = new Pix(16, 16);
  for (const [x, y] of [[3, 4], [11, 3], [7, 10], [13, 12]]) {
    t.line(x, y + 1, x, y + 3, b.tuft);
    t.rect(x - 1, y - 1, 3, 3, b.glow).set(x, y, b.petal);
    t.set(x - 1, y - 1, null).set(x + 1, y + 1, null);
  }
  return t;
}

function walkway() {
  const [dark, mid, plate, light] = [RAMPS.ink[1], RAMPS.ink[2], RAMPS.ink[3], RAMPS.ink[4]];
  const t = new Pix(16, 16).rect(0, 0, 16, 16, plate);
  t.rect(0, 0, 16, 1, light).rect(0, 0, 1, 16, light);
  t.rect(0, 15, 16, 1, mid).rect(15, 0, 1, 16, mid);
  for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) t.set(x, y, dark);
  t.rect(6, 7, 4, 2, RAMPS.teal[2]).rect(6, 7, 4, 1, RAMPS.teal[4]);
  return t;
}

function edgeStrip(dir, colors) {
  const t = new Pix(16, 16);
  colors.forEach((c, i) => {
    if (dir === 'n') t.rect(0, i, 16, 1, c);
    if (dir === 's') t.rect(0, 15 - i, 16, 1, c);
    if (dir === 'w') t.rect(i, 0, 1, 16, c);
    if (dir === 'e') t.rect(15 - i, 0, 1, 16, c);
  });
  return t;
}

function riftWater(variant) {
  const r = RAMPS.indigo;
  const t = new Pix(16, 16).rect(0, 0, 16, 16, r[1]);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const wave = Math.sin((x + variant * 5) / 2.6 + y / 1.3) + Math.sin(y / 3.1 + x / 5);
      if (wave > 1.3) t.set(x, y, r[3]);
      else if (wave > 0.6) t.set(x, y, r[2]);
    }
  }
  for (let i = 0; i < 3; i++) t.set(Math.floor(noise(i, variant, 21) * 16), Math.floor(noise(variant, i, 23) * 16), RAMPS.teal[5]);
  return t;
}

function catwalk() {
  const [dark, mid, plate, light] = [RAMPS.ink[0], RAMPS.ink[1], RAMPS.ink[3], RAMPS.ink[4]];
  const t = new Pix(16, 16).rect(0, 0, 16, 16, plate);
  for (let x = 0; x < 16; x += 4) t.rect(x, 2, 1, 12, mid);
  t.rect(0, 0, 16, 2, dark).rect(0, 14, 16, 2, dark);
  t.rect(0, 1, 16, 1, RAMPS.gold[5]).rect(0, 14, 16, 1, RAMPS.gold[5]);
  t.rect(0, 3, 16, 1, light);
  return t;
}

export function buildTerrain() {
  const tiles = {};
  const rows = [];
  const add = (row, name, pix) => {
    (rows[row] ??= []).push(pix);
    tiles[name] = [rows[row].length - 1, row];
  };
  Object.entries(BIOMES).forEach(([id, b], row) => {
    for (let v = 0; v < 4; v++) add(row, `${id}-${v}`, turf(b, v));
    add(row, `${id}-bloom`, bloom(b));
  });
  const P = Object.keys(BIOMES).length;
  add(P, 'path', walkway());
  const pathEdge = [RAMPS.ink[0], RAMPS.ink[2]];
  for (const d of ['n', 'e', 's', 'w']) add(P, `path-${d}`, edgeStrip(d, pathEdge));
  const W = P + 1;
  add(W, 'water-0', riftWater(0));
  const bank = [RAMPS.ink[0], RAMPS.teal[4], RAMPS.teal[2]];
  for (const d of ['n', 'e', 's', 'w']) add(W, `water-${d}`, edgeStrip(d, bank));
  const B = W + 1;
  add(B, 'water-1', riftWater(1));
  add(B, 'bridge', catwalk());
  return { rows, tiles };
}
