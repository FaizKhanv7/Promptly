// Everything standing on the map: crystal trees, boulders, buildings, props,
// characters and interactables. Sizes are multiples of 16 so they line up
// with tiles; anything taller than its footprint grows upward.
import { OUTLINE, Pix, noise } from './canvas.mjs';
import { RAMPS } from './palette.mjs';

const { ink: M, teal: TL, gold: GD, ember: EM, indigo: IN, plum: PL, green: GR, berry: BR } = RAMPS;

// ── Plants and rocks ─────────────────────────────────────────────────────
const BIOME_CRYSTAL = [TL, PL, GR, EM, IN];

/** A crystal tree, 16x24. biome picks the colour, shape 0 or 1 the silhouette. */
export function crystalTree(biome, shape) {
  const p = new Pix(16, 24);
  const r = BIOME_CRYSTAL[biome];
  const glow = r[r.length - 1];
  const hi = r[r.length - 2];
  const mid = r[r.length - 3];
  const dark = r[r.length - 4] ?? r[0];
  p.rect(7, 18, 2, 5, M[1]).rect(7, 18, 1, 5, M[2]).rect(5, 22, 6, 1, M[1]);
  const spires = shape === 0 ? [[8, 19, 5, 18], [3, 18, 3, 10], [13, 18, 3, 12]] : [[6, 19, 4, 15], [11, 19, 4, 18]];
  for (const [x, base, w, h] of spires) {
    p.poly([[x - w, base], [x, base - h], [x + w, base]], mid);
    p.poly([[x - w, base], [x, base - h], [x, base]], hi);
    p.line(x, base - h + 1, x, base - 1, glow);
    p.line(x + 1, base - 2, x + w - 1, base - 1, dark);
  }
  return p.outline();
}

export function boulder(biome) {
  const p = new Pix(16, 16);
  p.ball(8, 10, 7, 5.5, M.slice(0, 5), { bias: 0.1 });
  const r = BIOME_CRYSTAL[biome];
  p.poly([[3, 10], [5, 3], [8, 9]], r[r.length - 2]).poly([[3, 10], [5, 3], [5, 10]], r[r.length - 1]);
  return p.outline();
}

// ── Buildings ────────────────────────────────────────────────────────────
function panelWall(p, x, y, w, h, ramp = M) {
  p.rect(x, y, w, h, ramp[3]).rect(x, y, w, 2, ramp[4]).rect(x, y + h - 3, w, 3, ramp[2]);
  for (let i = x + 7; i < x + w; i += 8) p.rect(i, y + 2, 1, h - 5, ramp[2]);
}

function door(p, x, y, w, h, color) {
  p.rect(x, y, w, h, M[0]).rect(x + 1, y + 1, w - 2, h - 1, color[1]).rect(x + w / 2, y + 1, 1, h - 1, M[0]);
  p.rect(x + 1, y + 1, w - 2, 1, color[3]);
}

function windowPane(p, x, y, w, h, ramp) {
  p.rect(x, y, w, h, M[0]).rect(x + 1, y + 1, w - 2, h - 2, ramp[2]).rect(x + 1, y + 1, w - 3, 1, ramp[4]);
}

/** Your base: a landed station pod. 48x56, footprint 3x2. */
export function waystation() {
  const p = new Pix(48, 56);
  panelWall(p, 3, 26, 42, 28);
  p.poly([[1, 27], [24, 6], [47, 27]], IN[3]).poly([[1, 27], [24, 6], [24, 27]], IN[4]);
  p.rect(1, 25, 46, 3, M[5]).rect(1, 28, 46, 1, M[1]);
  p.line(24, 6, 24, 0, M[3]).ball(24, 1, 2, 2, EM.slice(3), { bias: 0.4 });
  door(p, 18, 37, 12, 17, TL);
  windowPane(p, 6, 33, 9, 9, TL);
  windowPane(p, 33, 33, 9, 9, TL);
  p.rect(8, 16, 6, 7, M[2]).rect(9, 17, 4, 4, GD[4]);
  return p.outline();
}

/** The shop: an open stall. 32x40, footprint 2x1. */
export function kiosk() {
  const p = new Pix(32, 40);
  panelWall(p, 3, 22, 26, 17, RAMPS.tan);
  p.rect(5, 24, 22, 7, M[0]).rect(6, 25, 20, 6, M[1]);
  for (const x of [8, 14, 20]) p.ball(x + 1, 28, 2, 2, TL.slice(2), { bias: 0.4 });
  p.rect(3, 31, 26, 2, GD[3]);
  p.rect(2, 8, 28, 13, GD[2]);
  for (let x = 2; x < 30; x += 8) p.rect(x, 8, 4, 13, GD[4]);
  p.rect(2, 21, 28, 1, M[0]);
  for (let x = 2; x < 30; x += 4) p.rect(x, 21, 2, 2, x % 8 === 2 ? GD[4] : GD[2]);
  p.rect(4, 0, 2, 8, M[3]).rect(26, 0, 2, 8, M[3]).rect(4, 2, 24, 5, M[1]).rect(6, 3, 20, 3, TL[3]);
  return p.outline();
}

/** The boss's lair: a cracked reactor dome. 48x56, footprint 3x2. */
export function breachDome() {
  const p = new Pix(48, 56);
  p.ball(24, 30, 22, 24, [M[0], IN[1], IN[2], IN[3], BR[3]], { bias: 0.18 });
  p.rect(0, 40, 48, 16, null);
  panelWall(p, 2, 40, 44, 14, RAMPS.plum);
  door(p, 17, 38, 14, 16, BR);
  p.line(24, 8, 19, 18, OUTLINE).line(19, 18, 26, 24, OUTLINE).line(26, 24, 21, 33, OUTLINE).line(26, 24, 34, 28, OUTLINE);
  p.line(25, 8, 20, 18, EM[3]).line(20, 18, 27, 24, EM[3]);
  p.poly([[8, 25], [11, 10], [16, 22]], BR[4]).poly([[34, 21], [38, 8], [42, 24]], BR[3]);
  return p.outline();
}

// ── Props ────────────────────────────────────────────────────────────────
export function lamp() {
  const p = new Pix(16, 32);
  p.rect(7, 8, 2, 22, M[2]).rect(7, 8, 1, 22, M[3]).rect(4, 28, 8, 3, M[1]).rect(4, 28, 8, 1, M[3]);
  p.rect(3, 5, 10, 2, M[3]).rect(4, 7, 8, 1, M[1]);
  p.ball(8, 3, 3.5, 3, TL.slice(3), { bias: 0.4 });
  return p.outline();
}

export function relay() {
  const p = new Pix(16, 40);
  p.poly([[3, 38], [7, 8], [9, 8], [13, 38]], M[2]).poly([[3, 38], [7, 8], [8, 8], [8, 38]], M[3]);
  for (let y = 14; y < 36; y += 6) p.rect(8 - (y - 8) / 6, y, (y - 8) / 3, 1, M[1]);
  p.rect(2, 8, 12, 2, M[4]);
  p.ball(8, 4, 3.5, 3.5, EM.slice(2), { bias: 0.4 });
  return p.outline();
}

export function planter() {
  const p = new Pix(16, 16);
  p.rect(3, 10, 10, 5, M[2]).rect(3, 10, 10, 1, M[4]).rect(3, 14, 10, 1, M[1]);
  p.ball(8, 6, 5, 5, GR.slice(1), { bias: 0.15 });
  p.set(6, 4, GR[5]).set(10, 7, GD[5]).set(7, 8, GD[5]);
  return p.outline();
}

/** A holo-sign, 32x32. The tip text is drawn over it at runtime. */
export function billboard() {
  const p = new Pix(32, 32);
  p.rect(5, 18, 2, 13, M[2]).rect(25, 18, 2, 13, M[2]);
  p.rect(1, 2, 30, 17, M[1]).rect(2, 3, 28, 15, IN[1]).rect(2, 3, 28, 1, TL[3]).rect(2, 17, 28, 1, TL[1]);
  return p.outline();
}

export function solar() {
  const p = new Pix(48, 32);
  p.rect(8, 22, 3, 9, M[2]).rect(37, 22, 3, 9, M[2]);
  p.poly([[6, 6], [42, 6], [47, 24], [1, 24]], M[1]);
  for (let i = 0; i < 4; i++) {
    const x = 8 + i * 8;
    p.poly([[x, 7], [x + 7, 7], [x + 5 + i * 1.6 - 3, 23], [x - 4 + i * 1.6 - 3 + 1, 23]], i % 2 ? IN[3] : IN[4]);
  }
  p.line(4, 15, 44, 15, M[4]);
  return p.outline();
}

/** A wrecked ship hull. Replaces the data centres. 64x56, footprint 4x3. */
export function wreck() {
  const p = new Pix(64, 56);
  p.poly([[2, 54], [6, 26], [20, 8], [46, 12], [60, 30], [62, 54]], M[2]);
  p.poly([[2, 54], [6, 26], [20, 8], [30, 10], [24, 54]], M[3]);
  p.poly([[20, 8], [30, 10], [24, 26], [8, 26]], M[4]);
  p.rect(2, 44, 60, 10, M[1]);
  for (const [x, y] of [[32, 24], [44, 28]]) windowPane(p, x, y, 8, 8, TL);
  p.poly([[20, 54], [24, 40], [31, 36], [37, 42], [41, 54]], M[0]);
  p.ball(53, 22, 6, 6, BR.slice(1, 5), { bias: 0.1 });
  for (let i = 0; i < 40; i++) p.set(4 + noise(i, 1, 3) * 56, 42 + noise(i, 2, 3) * 11, noise(i, 3, 3) > 0.5 ? GD[1] : M[3]);
  p.poly([[8, 54], [10, 42], [15, 54]], TL[4]).poly([[46, 54], [50, 36], [55, 54]], TL[3]);
  return p.outline();
}

/** A sealed biodome. Replaces the greenhouses. 48x40, footprint 3x2. */
export function biodome() {
  const p = new Pix(48, 40);
  p.ball(24, 26, 21, 22, [IN[1], TL[1], TL[2], TL[3], TL[4]], { bias: 0.22 });
  p.rect(0, 33, 48, 7, null);
  for (const x of [13, 24, 35]) p.ball(x, 27, 5, 6, GR.slice(2), { bias: 0.2 });
  p.rect(2, 33, 44, 5, M[2]).rect(2, 33, 44, 1, M[4]);
  p.line(24, 5, 24, 32, TL[5]).line(8, 12, 40, 12, TL[4]);
  return p.outline();
}

export function monolith() {
  const p = new Pix(32, 32);
  p.poly([[6, 30], [9, 7], [17, 2], [22, 12], [25, 30]], M[1]).poly([[6, 30], [9, 7], [17, 2], [14, 30]], M[2]);
  p.line(16, 9, 12, 16, BR[3]).line(12, 16, 17, 21, BR[3]).line(17, 21, 14, 28, BR[4]);
  p.poly([[23, 30], [25, 21], [29, 30]], BR[3]);
  return p.outline();
}

export function gate(open) {
  const p = new Pix(16, 24);
  p.rect(0, 2, 3, 21, M[2]).rect(0, 2, 1, 21, M[4]).rect(13, 2, 3, 21, M[2]).rect(13, 2, 1, 21, M[3]);
  p.rect(0, 0, 3, 3, open ? GR[4] : EM[3]).rect(13, 0, 3, 3, open ? GR[4] : EM[3]);
  if (!open) for (let y = 4; y < 22; y += 3) p.rect(3, y, 10, 1, EM[y % 2 ? 2 : 3]);
  return p.outline();
}

// ── Characters and interactables ─────────────────────────────────────────
/** The guide: a small hover-drone. Frames bob. 16x24. */
export function guideDrone(frame) {
  const p = new Pix(16, 24);
  const y = 3 + [0, 1, 2, 1][frame];
  p.ball(8, y + 7, 7, 7, M.slice(1), { bias: 0.34 });
  p.rect(3, y + 5, 10, 4, M[0]).rect(5, y + 6, 2, 2, TL[4]).rect(9, y + 6, 2, 2, TL[4]);
  p.rect(7, y - 2, 2, 3, M[2]).set(8, y - 3, EM[4]);
  p.rect(4, y + 15, 8, 1, frame % 2 ? TL[3] : TL[5]);
  return p.outline();
}

export function vendor(frame) {
  const p = new Pix(16, 24);
  const y = 2 + (frame > 1 ? 1 : 0);
  p.rect(5, 19, 2, 4, M[1]).rect(9, 19, 2, 4, M[1]);
  p.rect(4, y + 9, 8, 9, GD[2]).rect(5, y + 10, 6, 3, GD[4]).rect(3, y + 10, 1, 5, GD[3]).rect(12, y + 10, 1, 5, GD[2]);
  p.rect(3, y, 10, 9, EM[1]).rect(4, y + 3, 8, 6, RAMPS.skin[2]).rect(5, y + 5, 2, 2, OUTLINE).rect(9, y + 5, 2, 2, OUTLINE);
  p.rect(2, y + 1, 12, 2, EM[2]).rect(1, y + 2, 14, 1, EM[3]);
  return p.outline();
}

export function helperBot(frame) {
  const p = new Pix(16, 24);
  const y = 4 + (frame > 1 ? 1 : 0);
  p.rect(5, 18, 2, 5, M[2]).rect(9, 18, 2, 5, M[2]).rect(4, 22, 3, 1, M[1]).rect(9, 22, 3, 1, M[1]);
  p.rect(4, y + 7, 8, 8, IN[3]).rect(5, y + 8, 6, 2, IN[5]);
  p.rect(3, y, 10, 7, M[4]).rect(4, y + 2, 8, 3, M[0]).rect(5, y + 3, 2, 1, TL[4]).rect(9, y + 3, 2, 1, TL[4]);
  p.rect(7, y - 3, 2, 3, M[3]).set(8, y - 4, GD[5]);
  return p.outline();
}

export function terminal() {
  const p = new Pix(16, 24);
  p.rect(5, 12, 6, 11, M[2]).rect(5, 12, 2, 11, M[3]).rect(3, 21, 10, 2, M[1]);
  p.rect(1, 2, 14, 11, M[1]).rect(2, 3, 12, 9, TL[1]).rect(3, 5, 7, 1, TL[4]).rect(3, 7, 9, 1, TL[3]).rect(3, 9, 5, 1, TL[3]);
  return p.outline();
}

export function cache(open) {
  const p = new Pix(16, 16);
  p.rect(1, 7, 14, 8, M[2]).rect(1, 7, 14, 1, M[4]).rect(1, 13, 14, 2, M[1]);
  if (open) {
    p.rect(2, 3, 12, 4, M[1]).rect(3, 4, 10, 3, M[0]);
  } else {
    p.rect(1, 3, 14, 5, M[3]).rect(1, 3, 14, 1, M[5]).rect(6, 6, 4, 4, GD[5]).rect(7, 7, 2, 2, GD[3]);
    p.rect(2, 11, 4, 1, TL[4]).rect(10, 11, 4, 1, TL[4]);
  }
  return p.outline();
}

export function pad(active) {
  const p = new Pix(16, 16);
  p.ellipse(8, 9, 7, 5, M[1]).ellipse(8, 8, 7, 5, M[3]).ellipse(8, 8, 5, 3.4, active ? TL[3] : M[2]).ellipse(8, 8, 3, 2, active ? TL[5] : M[1]);
  return p.outline();
}

// ── Puzzle rooms: frame 0 broken, frame 1 repaired ───────────────────────
export function generator(fixed) {
  const p = new Pix(16, 24);
  p.rect(2, 8, 12, 15, M[2]).rect(2, 8, 4, 15, M[3]).rect(2, 21, 12, 2, M[1]);
  p.rect(5, 11, 6, 6, M[0]).ball(8, 14, 2.5, 2.5, fixed ? TL.slice(3) : EM.slice(0, 3), { bias: 0.4 });
  p.line(3, 8, 3, 3, M[3]).line(12, 8, 12, 3, M[3]);
  p.line(3, 3, 12, 3, fixed ? TL[4] : M[1]);
  if (!fixed) p.line(9, 3, 7, 6, EM[3]).line(7, 6, 10, 8, EM[3]);
  return p.outline();
}

export function securityDoor(fixed) {
  const p = new Pix(16, 24);
  p.rect(1, 3, 14, 20, M[1]).rect(3, 5, 10, 18, fixed ? GR[1] : M[2]).rect(3, 5, 4, 18, fixed ? GR[2] : M[3]);
  p.rect(7, 5, 2, 18, M[0]).rect(1, 3, 14, 1, M[4]);
  p.rect(5, 13, 6, 4, M[0]);
  for (let i = 0; i < 3; i++) p.set(6 + i * 2, 14, fixed ? GR[4] : EM[3]).set(6 + i * 2, 15, fixed ? GR[4] : EM[2]);
  return p.outline();
}

export function hatch(fixed) {
  const p = new Pix(16, 24);
  p.poly([[1, 23], [1, 10], [8, 4], [15, 10], [15, 23]], M[2]).poly([[1, 23], [1, 10], [8, 4], [8, 23]], M[3]);
  p.rect(4, 12, 8, 11, fixed ? GD[3] : M[0]);
  if (fixed) p.ball(8, 16, 2.5, 3, GD.slice(3), { bias: 0.5 });
  else p.set(6, 15, BR[3]).set(10, 15, BR[3]);
  return p.outline();
}

// ── Battle backdrops, 320x180 ───────────────────────────────────────────
const MOODS = {
  day: { sky: [IN[1], IN[2], IN[3], TL[2]], ground: RAMPS.moss, star: TL[5], shard: TL },
  dusk: { sky: [PL[1], PL[2], BR[2], EM[3]], ground: PL, star: GD[5], shard: BR },
  boss: { sky: [M[0], BR[0], BR[1], EM[1]], ground: [M[0], BR[0], EM[0], EM[1]], star: EM[4], shard: EM },
};

export function backdrop(mood) {
  const { sky, ground, star, shard } = MOODS[mood];
  const p = new Pix(320, 180);
  const horizon = 88;
  for (let y = 0; y < horizon; y++) {
    const t = (y / horizon) * (sky.length - 1);
    const band = Math.floor(t);
    for (let x = 0; x < 320; x++) {
      const dither = t - band > 0.5 && (x + y) % 2 === 0 ? 1 : 0;
      p.set(x, y, sky[Math.min(sky.length - 1, band + dither)]);
    }
  }
  for (let i = 0; i < 60; i++) p.set(noise(i, 0, 31) * 320, noise(i, 1, 31) * 70, star);
  // A broken planet hanging in the sky.
  p.ball(238, 38, 26, 26, [sky[0], sky[2], shard[shard.length - 3], shard[shard.length - 2]], { bias: 0.1 });
  p.line(218, 26, 240, 42, sky[0]).line(240, 42, 232, 62, sky[0]).line(240, 42, 262, 44, sky[0]);
  // Two layers of far crystal spires.
  for (let i = 0; i < 22; i++) {
    const x = noise(i, 5, 7) * 340 - 10;
    const h = 16 + noise(i, 6, 7) * 34;
    const w = 6 + noise(i, 7, 7) * 9;
    p.poly([[x - w, horizon + 2], [x, horizon - h], [x + w, horizon + 2]], sky[1]);
  }
  for (let i = 0; i < 12; i++) {
    const x = noise(i, 8, 9) * 340 - 10;
    const h = 10 + noise(i, 9, 9) * 24;
    const w = 5 + noise(i, 3, 9) * 8;
    p.poly([[x - w, horizon + 3], [x, horizon - h], [x + w, horizon + 3]], sky[0]);
    p.line(x, horizon - h + 2, x + w * 0.4, horizon, shard[shard.length - 3]);
  }
  p.rect(0, horizon, 320, 180 - horizon, ground[1]);
  for (let y = horizon; y < 180; y++) {
    for (let x = 0; x < 320; x++) {
      const n = noise(x, y, 41);
      if (n > 0.994) p.set(x, y, ground[3]);
      else if (n < 0.012) p.set(x, y, ground[2]);
    }
  }
  p.rect(0, horizon, 320, 2, ground[3]);
  return p;
}
