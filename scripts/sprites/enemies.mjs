// Corrupted creatures and the two big fights. Regulars are 64x64 in battle
// and 24x24 on the map; recoloured variants share a sheet and use `hue`.
import { OUTLINE, Pix } from './canvas.mjs';
import { RAMPS } from './palette.mjs';
import { eyes } from './creatures.mjs';

const CRYST = RAMPS.berry;
const crystal = (p, x, y, w, h) => {
  p.poly([[x - w, y], [x, y - h], [x + w, y]], CRYST[3]);
  p.poly([[x - w, y], [x, y - h], [x, y]], CRYST[5]);
};

function blob(p, u, c, base, f, hurt) {
  const squash = [0, 1, 2, 1][f] * u;
  const rx = 25 * u + squash;
  const ry = 20 * u - squash;
  const cy = base - ry;
  p.ball(c, cy, rx, ry, RAMPS.plum, { bias: 0.14 });
  p.ellipse(c, base - 3 * u, rx * 1.05, 4 * u, RAMPS.plum[1]);
  for (const [dx, dy] of [[-0.6, -0.9], [0.1, -1.15], [0.65, -0.8]]) crystal(p, c + rx * dx, cy + ry * dy + 8 * u, 4 * u, 11 * u);
  p.ball(c - rx * 0.45, cy - ry * 0.4, 3.5 * u, 3 * u, RAMPS.ink.slice(4), { bias: 0.6 });
  eyes(p, c + 3 * u, cy - 1 * u, 9 * u, 4.4 * u, hurt);
  p.rect(c - 5 * u, cy + 10 * u, 16 * u, 2.6 * u, OUTLINE);
  for (const dx of [-3, 3, 8]) p.poly([[c + dx * u, cy + 10 * u], [c + (dx + 2.5) * u, cy + 15 * u], [c + (dx + 5) * u, cy + 10 * u]], OUTLINE);
}

function gremlin(p, u, c, base, f, hurt) {
  const lift = [0, 1, 2, 1][f] * u;
  const cy = base - 32 * u - lift;
  const G = RAMPS.moss;
  p.poly([[c - 13 * u, cy - 8 * u], [c - 31 * u, cy - 19 * u], [c - 16 * u, cy + 4 * u]], G[2]);
  p.poly([[c + 13 * u, cy - 8 * u], [c + 31 * u, cy - 19 * u], [c + 16 * u, cy + 4 * u]], G[3]);
  p.rect(c - 11 * u, base - 13 * u, 7 * u, 13 * u, G[1]).rect(c + 4 * u, base - 13 * u, 7 * u, 13 * u, G[1]);
  p.rect(c - 13 * u, base - 4 * u, 11 * u, 4 * u, RAMPS.ink[2]).rect(c + 3 * u, base - 4 * u, 11 * u, 4 * u, RAMPS.ink[2]);
  p.ball(c, cy + 18 * u, 15 * u, 15 * u, RAMPS.gold, { bias: 0.02 });
  p.rect(c - 12 * u, cy + 15 * u, 24 * u, 3 * u, RAMPS.ink[2]);
  p.ball(c, cy, 18 * u, 15 * u, G, { bias: 0.25 });
  eyes(p, c, cy - 1 * u, 8 * u, 4.6 * u, hurt);
  for (let i = -2; i <= 2; i++) p.poly([[c + (i * 4 - 2) * u, cy + 8 * u], [c + i * 4 * u, cy + 12 * u], [c + (i * 4 + 2) * u, cy + 8 * u]], RAMPS.ink[5]);
  // A stolen spanner.
  p.line(c + 16 * u, cy + 20 * u, c + 26 * u, cy + 4 * u, RAMPS.ink[3]).line(c + 17 * u, cy + 20 * u, c + 27 * u, cy + 4 * u, RAMPS.ink[4]);
  p.ball(c + 27 * u, cy + 2 * u, 4.5 * u, 4.5 * u, RAMPS.ink, { bias: 0.4 });
}

function wisp(p, u, c, base, f, hurt) {
  const lift = [0, 2, 3, 2][f] * u;
  const cy = base - 34 * u - lift;
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + f * 0.78;
    p.ball(c + Math.cos(a) * 25 * u, cy + Math.sin(a) * 9 * u, 3 * u, 3 * u, RAMPS.olive.slice(1), { bias: 0.4 });
  }
  p.ball(c, cy, 20 * u, 20 * u, RAMPS.indigo, { bias: 0.28 });
  p.poly([[c - 19 * u, cy + 5 * u], [c - 9 * u, base - lift], [c - 2 * u, cy + 16 * u], [c + 7 * u, base - 4 * u - lift], [c + 19 * u, cy + 5 * u]], RAMPS.indigo[3]);
  p.poly([[c - 8 * u, cy - 19 * u], [c - 1 * u, cy - 33 * u], [c + 3 * u, cy - 22 * u], [c + 12 * u, cy - 30 * u], [c + 9 * u, cy - 17 * u]], RAMPS.olive[3]);
  eyes(p, c, cy - 2 * u, 8 * u, 4.6 * u, hurt);
  p.line(c - 7 * u, cy + 9 * u, c - 3 * u, cy + 7 * u, OUTLINE).line(c - 3 * u, cy + 7 * u, c + 2 * u, cy + 10 * u, OUTLINE).line(c + 2 * u, cy + 10 * u, c + 7 * u, cy + 8 * u, OUTLINE);
}

function thief(p, u, c, base, f, hurt) {
  const lift = [0, 1, 1, 0][f] * u;
  const cy = base - 44 * u - lift;
  // Sack of stolen charge cells.
  p.ball(c - 25 * u, cy + 22 * u, 15 * u, 16 * u, RAMPS.gold, { bias: 0 });
  p.ball(c - 30 * u, cy + 14 * u, 3.5 * u, 3.5 * u, RAMPS.teal.slice(3), { bias: 0.5 }).ball(c - 21 * u, cy + 20 * u, 3.5 * u, 3.5 * u, RAMPS.teal.slice(3), { bias: 0.5 });
  p.poly([[c - 20 * u, cy - 8 * u], [c + 20 * u, cy - 8 * u], [c + 28 * u, base], [c - 26 * u, base]], RAMPS.indigo[1]);
  p.poly([[c - 20 * u, cy - 8 * u], [c, cy - 8 * u], [c - 4 * u, base], [c - 26 * u, base]], RAMPS.indigo[2]);
  for (let x = -24; x < 28; x += 11) p.poly([[c + x * u, base], [c + (x + 5) * u, base - 8 * u], [c + (x + 10) * u, base]], RAMPS.ink[0]);
  p.ball(c, cy - 12 * u, 20 * u, 21 * u, RAMPS.indigo, { bias: 0.12 });
  p.poly([[c - 14 * u, cy - 28 * u], [c - 6 * u, cy - 46 * u], [c + 4 * u, cy - 29 * u]], RAMPS.indigo[2]);
  p.ellipse(c + 2 * u, cy - 9 * u, 14 * u, 12 * u, OUTLINE);
  eyes(p, c + 2 * u, cy - 11 * u, 6 * u, 3.4 * u, hurt);
  p.ellipse(c + 2 * u, cy + 6 * u, 13 * u, 3.5 * u, RAMPS.ember[2]).ellipse(c + 2 * u, cy + 5 * u, 11 * u, 1.5 * u, RAMPS.ember[3]);
  p.ball(c + 25 * u, cy + 16 * u, 7 * u, 7 * u, RAMPS.indigo, { bias: 0.25 });
  p.poly([[c + 29 * u, cy + 10 * u], [c + 36 * u, cy - 8 * u], [c + 34 * u, cy + 14 * u]], RAMPS.ink[5]);
}

function warden(p, u, c, base, f, hurt) {
  const lift = [0, 1, 2, 1][f] * u;
  const cy = base - 62 * u - lift;
  const M = RAMPS.ink;
  // Fractured halo behind the head.
  for (let i = 0; i < 18; i++) {
    if (i % 5 === 4) continue;
    const a = (i / 18) * Math.PI * 2 + f * 0.1;
    p.ball(c + Math.cos(a) * 42 * u, cy - 26 * u + Math.sin(a) * 42 * u, 3.5 * u, 3.5 * u, RAMPS.ember.slice(2), { bias: 0.4 });
  }
  // Legs.
  for (const s of [-1, 1]) {
    p.poly([[c + s * 6 * u, cy + 34 * u], [c + s * 30 * u, cy + 34 * u], [c + s * 38 * u, base], [c + s * 8 * u, base]], M[1]);
    p.poly([[c + s * 12 * u, cy + 42 * u], [c + s * 28 * u, cy + 42 * u], [c + s * 32 * u, base - 8 * u], [c + s * 14 * u, base - 8 * u]], M[2]);
    p.ball(c + s * 54 * u, cy + 26 * u, 15 * u, 26 * u, RAMPS.ink, { bias: 0.08 });
    p.ball(c + s * 58 * u, cy + 56 * u, 17 * u, 14 * u, RAMPS.ink, { bias: 0.12 });
    for (const dx of [-8, 0, 8]) p.poly([[c + s * (58 + dx - 3) * u, cy + 66 * u], [c + s * (58 + dx) * u, cy + 76 * u], [c + s * (58 + dx + 3) * u, cy + 66 * u]], RAMPS.ember[3]);
    p.ball(c + s * 44 * u, cy - 7 * u, 19 * u, 15 * u, RAMPS.indigo, { bias: 0.2 });
    p.poly([[c + s * 36 * u, cy - 18 * u], [c + s * 52 * u, cy - 40 * u], [c + s * 54 * u, cy - 14 * u]], CRYST[4]);
  }
  // Torso with a cracked reactor heart.
  p.poly([[c - 38 * u, cy - 18 * u], [c + 38 * u, cy - 18 * u], [c + 26 * u, cy + 40 * u], [c - 26 * u, cy + 40 * u]], M[2]);
  p.poly([[c - 38 * u, cy - 18 * u], [c, cy - 18 * u], [c, cy + 40 * u], [c - 26 * u, cy + 40 * u]], M[3]);
  p.rect(c - 25 * u, cy + 30 * u, 50 * u, 6 * u, RAMPS.indigo[3]);
  p.ball(c, cy + 9 * u, 16 * u, 16 * u, RAMPS.ember, { bias: 0.28 });
  p.ball(c, cy + 9 * u, 7 * u, 7 * u, [RAMPS.ember[4], RAMPS.ember[5], RAMPS.ink[6]], { bias: 0.5 });
  p.line(c - 12 * u, cy + 1 * u, c - 2 * u, cy + 10 * u, OUTLINE).line(c - 2 * u, cy + 10 * u, c - 6 * u, cy + 21 * u, OUTLINE).line(c - 2 * u, cy + 10 * u, c + 11 * u, cy + 6 * u, OUTLINE);
  // Head.
  p.poly([[c - 22 * u, cy - 48 * u], [c + 22 * u, cy - 48 * u], [c + 17 * u, cy - 14 * u], [c - 17 * u, cy - 14 * u]], M[3]);
  p.poly([[c - 22 * u, cy - 48 * u], [c, cy - 48 * u], [c, cy - 14 * u], [c - 17 * u, cy - 14 * u]], M[4]);
  p.poly([[c - 22 * u, cy - 48 * u], [c - 33 * u, cy - 70 * u], [c - 8 * u, cy - 48 * u]], CRYST[3]);
  p.poly([[c + 22 * u, cy - 48 * u], [c + 33 * u, cy - 70 * u], [c + 8 * u, cy - 48 * u]], CRYST[4]);
  p.rect(c - 16 * u, cy - 38 * u, 32 * u, 11 * u, OUTLINE);
  if (hurt) {
    p.line(c - 13 * u, cy - 36 * u, c - 5 * u, cy - 29 * u, RAMPS.ink[6]).line(c - 5 * u, cy - 36 * u, c - 13 * u, cy - 29 * u, RAMPS.ink[6]);
    p.line(c + 5 * u, cy - 36 * u, c + 13 * u, cy - 29 * u, RAMPS.ink[6]).line(c + 13 * u, cy - 36 * u, c + 5 * u, cy - 29 * u, RAMPS.ink[6]);
  } else {
    p.rect(c - 13 * u, cy - 35 * u, 9 * u, 5 * u, RAMPS.ember[3]).rect(c + 4 * u, cy - 35 * u, 9 * u, 5 * u, RAMPS.ember[3]);
    p.rect(c - 11 * u, cy - 34 * u, 4 * u, 2 * u, RAMPS.ember[5]).rect(c + 6 * u, cy - 34 * u, 4 * u, 2 * u, RAMPS.ember[5]);
  }
  for (let i = -2; i <= 2; i++) p.rect(c + (i * 6 - 1.5) * u, cy - 23 * u, 3 * u, 5 * u, OUTLINE);
}

const KINDS = { 'buzzword-blob': blob, 'data-gremlin': gremlin, 'static-sprite': wisp, 'token-thief': thief, 'jargon-jester': warden };
export const ENEMY_ART = Object.keys(KINDS);
export const isBig = (id) => id === 'token-thief' || id === 'jargon-jester';

/** Regulars are 24 or 64; the big two are 40 or 96. */
export function enemy(id, size, frame, hurt = false) {
  const p = new Pix(size, size);
  const u = size / (isBig(id) ? 160 : 72);
  KINDS[id](p, u, size / 2, size - 2, frame, hurt);
  return p.outline();
}
