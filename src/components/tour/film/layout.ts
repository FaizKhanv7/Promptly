// Where everything is at each moment of the film: particle shapes, token and
// word positions, and the guiding light. Pure math, no three.js, so the same
// code drives the picture and is checked by the tests.

import {
  CHAPTERS,
  ORB_LEAD,
  PLACE,
  SHATTER_AT,
  TRANSITS,
  TUNNEL,
  WORD_LIMIT,
  WORD_STEP,
  attentionFocus,
  cinemaChapter,
  easeOutBack,
  sampleCamera,
  smooth,
  tokenRevealAt,
  wordRevealAt,
  type Vec3,
} from "./timeline.ts";

export function seed(i: number, salt = 1) {
  const value = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/* ── Particle shapes ───────────────────────────────────────────────────── */

export const SHAPE_COUNT = 6;
/** Which shape the particle field holds in each chapter. */
export const SHAPE_OF = [0, 0, 1, 2, 2, 3, 4, 4, 5];
/** Seconds the field takes to fly into that chapter's shape. */
export const MORPH = [0, 0, 4.6, 5.6, 0, 4.2, 4.6, 0, 5.2];
export const TUNNEL_LENGTH = TUNNEL.rings * TUNNEL.gap + 6;

const spiral = (i: number, reach: number): Vec3 => {
  const r = 0.8 + Math.sqrt(seed(i, 21)) * reach;
  const theta = ((i % 3) * 2 * Math.PI) / 3 + r * 0.5 + (seed(i, 22) - 0.5) * 0.7;
  return [Math.cos(theta) * r, (seed(i, 23) - 0.5) * (1.6 - r / reach), Math.sin(theta) * r];
};
// The galaxy is tilted towards the camera's first view of it.
const tilt = (p: Vec3): Vec3 => {
  const c = Math.cos(0.5);
  const s = Math.sin(0.5);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};
const shell = (k: number, n: number, radius: number): Vec3 => {
  const y = 1 - (2 * (k + 0.5)) / n;
  const ring = Math.sqrt(1 - y * y);
  const angle = k * 2.39996323;
  return [Math.cos(angle) * ring * radius, y * radius, Math.sin(angle) * ring * radius];
};
const brain = (k: number, n: number): Vec3 => {
  const y = 1 - (2 * (k + 0.5)) / n;
  const angle = k * 2.39996323;
  const radius = Math.sqrt(1 - y * y);
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const fold = 0.13 * Math.sin(angle * 4 + y * 16) + 0.1 * Math.sin(angle * 7 - y * 21);
  const density = (0.85 + seed(k, 5) * 0.19) * 1.5;
  return [
    Math.sign(x) * (0.16 + Math.abs(x) * (3.5 + fold)) * density,
    (y * 2.4 + fold) * density,
    z * (2.4 + fold) * density,
  ];
};

/** World position of particle `k` in shape `shape`. */
export function shapePoint(shape: number, k: number, n: number): Vec3 {
  // The swarm replaces this with points on the real brain's surface (see Swarm).
  if (shape === 0) return shell(k, n, 3.1 + seed(k, 5) * 1.9);
  if (shape === 1)
    return add(PLACE.tokens, [(seed(k, 41) - 0.5) * 60, (seed(k, 42) - 0.5) * 28, -5 - seed(k, 43) * 34]);
  if (shape === 2) return add(PLACE.galaxy, tilt(spiral(k, 10)));
  if (shape === 3) {
    // z holds a 0..TUNNEL_LENGTH phase; the shader turns it into a flowing stream.
    const angle = seed(k, 31) * Math.PI * 2;
    const radius = TUNNEL.radius + 0.5 + seed(k, 33) * 2.6;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, seed(k, 32) * TUNNEL_LENGTH];
  }
  if (shape === 4) {
    // A wide, distant dome behind the answer, so the words stay clear of it.
    const p = shell(k, n, 20 + seed(k, 51) * 12);
    return add(PLACE.core, [p[0] * 1.5, p[1] * 0.75, -Math.abs(p[2]) - 8]);
  }
  return add(PLACE.core, brain(k, n));
}

/* ── Tokens ────────────────────────────────────────────────────────────── */

export const tokenColumns = (compact: boolean) => (compact ? 2 : 6);
const TOKEN_GAP = 2.6;

/** A token's place in the neat grid it first appears in. */
function tokenSlot(i: number, n: number, cols: number): Vec3 {
  const rows = Math.ceil(n / cols);
  const row = Math.floor(i / cols);
  const inRow = Math.min(cols, n - row * cols);
  return add(PLACE.tokens, [
    ((i % cols) - (inRow - 1) / 2) * TOKEN_GAP,
    ((rows - 1) / 2 - row) * 1.5,
    0,
  ]);
}

/** A token's place in the space of meaning: spread evenly around the
 *  galaxy's center (a sunflower spiral), so no two tokens' cards overlap. */
function tokenHome(i: number): Vec3 {
  const r = 2.4 * Math.sqrt(i + 0.6);
  const angle = i * 2.39996323 + 0.4;
  const p = tilt([Math.cos(angle) * r, 0, Math.sin(angle) * r]);
  return add(PLACE.galaxy, [p[0], p[1] + (seed(i, 71) - 0.5) * 0.8, p[2]]);
}

const TUNNEL_MOUTH: Vec3 = [0, 0, TUNNEL.z0 + 3];

type Pose = { pos: Vec3; scale: number; visible: boolean };
const HIDDEN: Pose = { pos: [0, 0, 0], scale: 0, visible: false };

export function tokenPose(i: number, n: number, cols: number, time: number): Pose {
  const reveal = tokenRevealAt(i);
  if (time < reveal) return HIDDEN;
  const slot = tokenSlot(i, n, cols);
  const home = tokenHome(i);
  const bob = Math.sin(time * 0.7 + i * 1.3) * 0.06;

  if (time < CHAPTERS[3].at) {
    const p = mix(PLACE.tokens, slot, smooth(time - reveal, 0, 0.6));
    return { pos: [p[0], p[1] + bob, p[2]], scale: easeOutBack((time - reveal) / 0.55), visible: true };
  }
  if (time < CHAPTERS[5].at) {
    const u = smooth(time, CHAPTERS[3].at + 0.6 + i * 0.14, CHAPTERS[3].at + 4.8 + i * 0.14);
    const p = mix(slot, home, u);
    const focused = attentionFocus(time, n) === i;
    return { pos: [p[0], p[1] + Math.sin(u * Math.PI) * 3 + bob, p[2]], scale: focused ? 1.28 : 1, visible: true };
  }
  const u = smooth(time, CHAPTERS[5].at + 0.3, CHAPTERS[5].at + 3.4);
  if (u >= 1) return HIDDEN;
  return { pos: mix(home, TUNNEL_MOUTH, u * u), scale: 1 - 0.85 * u, visible: true };
}

/** How strongly the focused token attends to another. Illustrative only. */
export const attentionWeight = (focus: number, other: number) => 0.12 + 0.88 * seed(focus * 31 + other, 77) ** 2;

/* ── Answer words ──────────────────────────────────────────────────────── */

export const wordColumns = (compact: boolean) => (compact ? 3 : 7);
export const wordLimit = (compact: boolean) => (compact ? 24 : WORD_LIMIT);
export const WORD_GAP = 2.4;
export const WORD_ROW = 0.82;
export const CORE_TOP: Vec3 = add(PLACE.core, [0, 3.5, 0]);

function wordSlot(i: number, n: number, cols: number): Vec3 {
  const rows = Math.ceil(n / cols);
  return add(PLACE.core, [((i % cols) - (cols - 1) / 2) * WORD_GAP, ((rows - 1) / 2 - Math.floor(i / cols)) * WORD_ROW - 0.5, 0]);
}

/** Whether a word is one of the few shown as "could be wrong". Illustrative. */
export const wordFlagged = (i: number) => seed(i, 91) < 0.3;

export function wordPose(i: number, n: number, cols: number, time: number): Pose & { doubt: number; spin: number } {
  const reveal = wordRevealAt(i);
  const limits = CHAPTERS[7].at;
  const finale = CHAPTERS[8].at;
  if (time < reveal || time > finale + 2.6) return { ...HIDDEN, doubt: 0, spin: 0 };
  const slot = wordSlot(i, n, cols);
  let pos = mix(CORE_TOP, slot, smooth(time - reveal, 0, 0.5));
  let scale = easeOutBack((time - reveal) / 0.5);
  let spin = 0;
  if (time > limits) {
    const shake = smooth(time, limits, limits + 0.8) * (1 - smooth(time, limits + 2.4, limits + 4.5) * 0.7);
    const tick = Math.floor(time * 14);
    const drift = smooth(time, limits + 3, limits + 10);
    const away: Vec3 = [seed(i, 93) - 0.5, seed(i, 94) - 0.5, seed(i, 95) * 0.8];
    pos = [
      pos[0] + (seed(tick + i * 7, 96) - 0.5) * 0.22 * shake + away[0] * drift * 2.2,
      pos[1] + (seed(tick + i * 7, 97) - 0.5) * 0.12 * shake + away[1] * drift * 1.5,
      pos[2] + away[2] * drift * 1.8,
    ];
    spin = (seed(i, 98) - 0.5) * drift * 0.5;
  }
  if (time > finale) scale *= 1 - smooth(time, finale + 0.4, finale + 2.6);
  const doubt = wordFlagged(i) ? smooth(time, limits + 1.4 + seed(i, 92) * 2.6, limits + 2.2 + seed(i, 92) * 2.6) : 0;
  return { pos, scale, visible: true, doubt, spin };
}

/** Index of the word being generated right now, or -1 outside that scene. */
export function currentWord(time: number, n: number) {
  if (time < wordRevealAt(0) - 1 || time >= CHAPTERS[7].at) return -1;
  return Math.min(n - 1, Math.max(0, Math.floor((time - wordRevealAt(0)) / WORD_STEP)));
}

/* ── The guiding light ─────────────────────────────────────────────────── */

function orbHome(time: number, n: number, cols: number): Vec3 {
  const chapter = cinemaChapter(time);
  if (chapter <= 1) return PLACE.origin;
  if (chapter === 2) {
    if (time < SHATTER_AT || !n) return add(PLACE.tokens, [0, 1.7, 0.6]);
    const last = Math.min(n - 1, Math.max(0, Math.floor((time - tokenRevealAt(0)) / 0.5)));
    return add(tokenSlot(last, n, cols), [0, 0.95, 0.4]);
  }
  if (chapter === 3) return add(PLACE.galaxy, [0, 0.4, 0]);
  if (chapter === 4) {
    const focus = attentionFocus(time, n);
    return focus < 0 ? add(PLACE.galaxy, [0, 0.4, 0]) : add(tokenHome(focus), [0, 0, -0.7]);
  }
  if (chapter === 5) return TUNNEL_MOUTH;
  if (chapter === 8) return mix(CORE_TOP, PLACE.core, smooth(time, CHAPTERS[8].at + 0.5, CHAPTERS[8].at + 5));
  return CORE_TOP;
}

/** Where the guiding light is: leading the camera in transit, resting at each stop. */
export function orbPose(time: number, n: number, cols: number): { pos: Vec3; glow: number } {
  const lead = sampleCamera(time + ORB_LEAD).pos;
  const leading = TRANSITS.reduce(
    (most, [a, b]) => Math.max(most, smooth(time, a, a + 1) * (1 - smooth(time, b - 1.2, b))),
    0,
  );
  const pos = mix(orbHome(time, n, cols), [lead[0], lead[1] - 0.25, lead[2]], leading);
  const chapter = cinemaChapter(time);
  const flicker = chapter === 7 ? 0.45 + 0.4 * seed(Math.floor(time * 11), 7) : 1;
  const born = chapter === 0 ? 0.1 : chapter === 1 ? smooth(time, CHAPTERS[1].at + 0.5, CHAPTERS[1].at + 1.4) : 1;
  return { pos, glow: flicker * born };
}
