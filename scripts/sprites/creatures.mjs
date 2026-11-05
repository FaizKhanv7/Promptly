// The six obtainable creatures. Every part is sized from `u` (one unit is
// 1/64th of the frame), so one drawing serves the 24x24 world sprite and the
// 64x64 battle sprite. Stage 0-2 is the evolution: bigger, with more crystal.
import { OUTLINE, Pix } from './canvas.mjs';
import { RAMPS } from './palette.mjs';

const BOB = [0, 0, 1, 1];

export function eyes(p, cx, cy, gap, r, hurt, look = 1) {
  for (const x of [cx - gap, cx + gap]) {
    if (hurt) {
      p.line(x - r, cy - r, x + r, cy + r, OUTLINE).line(x + r, cy - r, x - r, cy + r, OUTLINE);
      continue;
    }
    p.ellipse(x, cy, r, r * 1.2, OUTLINE);
    if (r >= 2) {
      p.ellipse(x - r * 0.3 * look, cy - r * 0.35, r * 0.42, r * 0.42, RAMPS.ink[6]);
      p.set(x + r * 0.35, cy + r * 0.4, RAMPS.ink[4]);
    } else {
      p.set(x, cy - 1, RAMPS.ink[6]);
    }
  }
}

function shard(p, x, y, w, h, ramp) {
  p.poly([[x - w, y], [x, y - h], [x + w, y]], ramp[ramp.length - 3]);
  p.poly([[x - w, y], [x, y - h], [x, y]], ramp[ramp.length - 1]);
}

const legs = (p, xs, y, w, h, ramp) => xs.forEach((x) => p.rect(x - w / 2, y, w, h, ramp[1]).rect(x - w / 2, y, Math.max(1, w / 2), h, ramp[2]));

function glimbug(p, u, cx, base, s, stage, hurt) {
  const rx = 22 * u * s;
  const ry = 17 * u * s;
  const cy = base - ry - 3 * u;
  legs(p, [cx - rx * 0.7, cx - rx * 0.1, cx + rx * 0.5], base - 5 * u, 3 * u, 5 * u, RAMPS.ink);
  p.ball(cx + rx * 0.72, cy + ry * 0.2, rx * 0.5, ry * 0.62, RAMPS.olive, { bias: 0.15 });
  p.ball(cx - rx * 0.1, cy, rx, ry, RAMPS.green, { bias: 0.1 });
  p.line(cx - rx * 0.1, cy - ry, cx - rx * 0.1, cy + ry, RAMPS.green[1]);
  for (const [dx, dy] of [[-0.55, -0.3], [-0.5, 0.35], [0.28, -0.35], [0.3, 0.3]].slice(0, 2 + stage)) {
    p.ball(cx + rx * dx, cy + ry * dy, 3.5 * u, 3.5 * u, RAMPS.gold.slice(3), { bias: 0.4 });
  }
  const hx = cx + rx * 0.8;
  p.line(hx, cy - ry * 0.3, hx + 7 * u, cy - ry * 0.9, RAMPS.ink[1]).ellipse(hx + 7 * u, cy - ry * 0.9, 2 * u, 2 * u, RAMPS.gold[5]);
  eyes(p, hx + 1 * u, cy + ry * 0.1, 5 * u, 2.6 * u, hurt);
  if (stage === 2) shard(p, cx - rx * 0.1, cy - ry + 2 * u, 4 * u, 10 * u, RAMPS.gold);
}

function cinderpup(p, u, cx, base, s, stage, hurt) {
  const rx = 20 * u * s;
  const ry = 13 * u * s;
  const cy = base - ry - 8 * u * s;
  // Flame tail.
  const tx = cx - rx * 1.05;
  p.ball(tx, cy - ry * 0.6, 6 * u * s, 8 * u * s, RAMPS.ember, { bias: 0.25 });
  p.poly([[tx - 5 * u * s, cy - ry * 0.7], [tx + 1, cy - ry * (1.5 + stage * 0.2)], [tx + 5 * u * s, cy - ry * 0.7]], RAMPS.ember[4]);
  legs(p, [cx - rx * 0.62, cx - rx * 0.32, cx + rx * 0.3, cx + rx * 0.62], base - 11 * u * s, 5 * u, 11 * u * s, RAMPS.gold);
  p.ball(cx, cy, rx, ry, RAMPS.gold, { bias: 0.08 });
  const hx = cx + rx * 0.65;
  const hy = cy - ry * 0.75;
  const hr = 13 * u * s;
  p.poly([[hx - hr, hy - hr * 0.3], [hx - hr * 0.9, hy - hr * 1.45], [hx - hr * 0.1, hy - hr * 0.7]], RAMPS.ember[1]);
  p.poly([[hx + hr * 0.1, hy - hr * 0.7], [hx + hr * 0.9, hy - hr * 1.45], [hx + hr, hy - hr * 0.3]], RAMPS.ember[2]);
  p.ball(hx, hy, hr, hr * 0.9, RAMPS.gold, { bias: 0.22 });
  p.ball(hx + hr * 0.1, hy + hr * 0.45, hr * 0.5, hr * 0.32, RAMPS.skin.slice(3), { bias: 0.5 });
  p.ellipse(hx + hr * 0.1, hy + hr * 0.25, 1.8 * u, 1.3 * u, OUTLINE);
  eyes(p, hx, hy - hr * 0.08, hr * 0.42, 2.8 * u, hurt);
  if (stage >= 1) for (const dx of [-0.5, 0, 0.5]) shard(p, cx + rx * dx - 2, cy - ry + 2, 3 * u, 6 * u * (stage + 0.5), RAMPS.ember);
}

function voltnewt(p, u, cx, base, s, stage, hurt) {
  const rx = 21 * u * s;
  const ry = 10 * u * s;
  const cy = base - ry - 5 * u;
  // Tail curling up behind.
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    p.ball(cx - rx * (0.8 + 0.45 * t), cy + ry * 0.2 - ry * 1.6 * t * t, (5.5 - 3.6 * t) * u * s, (5.5 - 3.6 * t) * u * s, RAMPS.teal, { bias: 0.15 });
  }
  legs(p, [cx - rx * 0.55, cx + rx * 0.45], base - 7 * u, 5 * u, 7 * u, RAMPS.teal);
  p.ball(cx, cy, rx, ry, RAMPS.teal, { bias: 0.2 });
  for (const dx of [-0.5, -0.1, 0.3]) p.ball(cx + rx * dx, cy - ry * 0.45, 2.5 * u, 2.5 * u, RAMPS.olive.slice(2), { bias: 0.5 });
  const hx = cx + rx * 0.8;
  const hy = cy - ry * 0.6;
  const hr = 12 * u * s;
  for (const a of [-0.8, -0.2, 0.4]) {
    p.line(hx - hr * 0.6, hy, hx - hr * (1.2 + (stage ? 0.3 : 0)), hy + hr * a, RAMPS.olive[3]);
  }
  p.ball(hx, hy, hr, hr * 0.85, RAMPS.teal, { bias: 0.28 });
  eyes(p, hx + 1 * u, hy - hr * 0.1, hr * 0.42, 2.8 * u, hurt);
  p.line(hx - hr * 0.3, hy + hr * 0.45, hx + hr * 0.45, hy + hr * 0.45, RAMPS.teal[1]);
  if (stage === 2) shard(p, cx, cy - ry + 2, 5 * u, 13 * u, RAMPS.olive);
}

function prismferret(p, u, cx, base, s, stage, hurt) {
  const rx = 23 * u * s;
  const ry = 9 * u * s;
  const cy = base - ry - 6 * u;
  p.ball(cx - rx * 1.05, cy - ry * 0.1, 8 * u * s, 6 * u * s, RAMPS.plum, { bias: 0.25 });
  legs(p, [cx - rx * 0.6, cx + rx * 0.5], base - 8 * u, 5 * u, 8 * u, RAMPS.plum);
  p.ball(cx, cy, rx, ry, RAMPS.plum, { bias: 0.2 });
  const hx = cx + rx * 0.82;
  const hy = cy - ry * 1.05;
  const hr = 10.5 * u * s;
  p.ball(hx - hr * 0.8, hy - hr * 0.8, 3.5 * u, 3.5 * u, RAMPS.rose, { bias: 0.3 });
  p.ball(hx + hr * 0.75, hy - hr * 0.8, 3.5 * u, 3.5 * u, RAMPS.rose, { bias: 0.3 });
  p.ball(hx, hy, hr, hr * 0.92, RAMPS.plum, { bias: 0.3 });
  p.ball(hx, hy + hr * 0.45, hr * 0.56, hr * 0.38, RAMPS.rose.slice(3), { bias: 0.5 });
  eyes(p, hx, hy - hr * 0.1, hr * 0.42, 2.6 * u, hurt);
  for (let i = 0; i <= stage + 1; i++) shard(p, cx - rx * 0.55 + i * 11 * u, cy - ry + 3, 3.5 * u, (8 + stage * 3) * u, RAMPS.indigo);
}

function shiftling(p, u, cx, base, s, stage, hurt) {
  const r = 17 * u * s;
  const cy = base - r - 4 * u;
  // Spiral tail.
  for (let i = 0; i < 26; i++) {
    const a = i * 0.42;
    const d = (13 - i * 0.38) * u * s;
    p.ellipse(cx - r - 6 * u * s + Math.cos(a) * d, cy + r * 0.45 + Math.sin(a) * d, 2.3 * u, 2.3 * u, i % 6 < 3 ? RAMPS.rose[3] : RAMPS.rose[4]);
  }
  legs(p, [cx - r * 0.45, cx + r * 0.45], base - 6 * u, 5 * u, 6 * u, RAMPS.rose);
  p.ball(cx, cy, r, r * 0.95, RAMPS.rose, { bias: 0.22 });
  p.poly([[cx - r * 0.7, cy - r * 0.65], [cx - r * 0.2, cy - r * (1.35 + stage * 0.1)], [cx + r * 0.3, cy - r * 0.85]], RAMPS.berry[2]);
  for (const dy of [-0.35, 0.15, 0.6]) p.line(cx - r * 0.65, cy + r * dy, cx - r * 0.15, cy + r * (dy + 0.1), RAMPS.rose[2]);
  // One large turret eye is what makes a chameleon read at 24px.
  const ex = cx + r * 0.42;
  p.ball(ex, cy - r * 0.15, 8 * u, 8 * u, RAMPS.olive, { bias: 0.25 });
  if (hurt) p.line(ex - 4 * u, cy - r * 0.15 - 4 * u, ex + 4 * u, cy - r * 0.15 + 4 * u, OUTLINE).line(ex + 4 * u, cy - r * 0.15 - 4 * u, ex - 4 * u, cy - r * 0.15 + 4 * u, OUTLINE);
  else p.ellipse(ex + 2 * u, cy - r * 0.15, 3.2 * u, 3.8 * u, OUTLINE).ellipse(ex + 1 * u, cy - r * 0.15 - 1.5 * u, 1.3 * u, 1.3 * u, RAMPS.ink[6]);
  if (stage === 2) shard(p, cx - r * 0.2, cy - r * 1.05, 4 * u, 11 * u, RAMPS.teal);
}

function orbsnail(p, u, cx, base, s, stage, hurt) {
  const r = 17 * u * s;
  const footH = 9 * u;
  p.ball(cx + 3 * u, base - footH * 0.6, 26 * u * s, footH * 0.75, RAMPS.olive, { bias: 0.2 });
  const hx = cx + 21 * u * s;
  const hy = base - footH - 8 * u * s;
  p.rect(hx - 5 * u, hy, 10 * u, footH + 8 * u * s, RAMPS.olive[2]).rect(hx - 5 * u, hy, 4 * u, footH + 8 * u * s, RAMPS.olive[3]);
  p.ball(hx, hy, 8 * u * s, 7 * u * s, RAMPS.olive, { bias: 0.25 });
  for (const dx of [-3, 3]) p.line(hx + dx * u, hy - 5 * u, hx + dx * 1.7 * u, hy - 13 * u, RAMPS.olive[1]).ellipse(hx + dx * 1.7 * u, hy - 13 * u, 1.8 * u, 1.8 * u, RAMPS.gold[5]);
  eyes(p, hx + 1 * u, hy, 3.5 * u, 1.9 * u, hurt);
  const cy = base - r - footH * 0.5;
  p.ball(cx - 6 * u, cy, r, r, RAMPS.indigo, { bias: 0.28 });
  for (let i = 0; i < 44; i++) {
    const a = i * 0.34;
    const d = (i / 44) * r * 0.8;
    p.set(cx - 6 * u + Math.cos(a) * d, cy + Math.sin(a) * d, RAMPS.indigo[5]);
  }
  p.ball(cx - 6 * u, cy, 4.5 * u, 4.5 * u, RAMPS.teal.slice(3), { bias: 0.45 });
  if (stage >= 1) shard(p, cx - 6 * u, cy - r + 2, 4 * u, 8 * u * stage, RAMPS.teal);
}

const SPECIES = {
  bitbug: glimbug,
  datapup: cinderpup,
  'neuron-newt': voltnewt,
  'format-ferret': prismferret,
  'role-chameleon': shiftling,
  'step-snail': orbsnail,
};
export const SPECIES_IDS = Object.keys(SPECIES);

/** Size is 24 (world) or 64 (battle). */
export function creature(id, size, stage, frame, hurt = false) {
  const p = new Pix(size, size);
  const u = size / 64;
  const s = [0.76, 0.88, 1][stage];
  SPECIES[id](p, u, size / 2, size - 2 - (BOB[frame] && size === 64 ? 1 : 0), s, stage, hurt);
  // At 24px a sub-pixel bob vanishes, so the idle shifts a whole pixel instead.
  const out = new Pix(size, size).blit(p, 0, size === 24 ? BOB[frame] * -1 : 0);
  return out.outline();
}
