// The explorer, placed pixel by pixel rather than converted from a drawing:
// a clean chibi shape with few parts, so each part can carry real detail.
// Layers stack in game so outfits show: body, jacket, head, hat and tool.
// `u` is pixels per design unit: 1 on the map (32x48), 2 in battle (64x96),
// where the extra resolution goes into finer shading and detail.
import { OUTLINE, Pix, sheet } from './canvas.mjs';
import { nearestHex } from './pixelate.mjs';

const SKIN = { light: '#fdcbb0', base: '#fca790', shade: '#e6904e', deep: '#cd683d' };
const HAIR = { light: '#cd683d', base: '#9e4539', shade: '#6e2727', deep: '#45293f' };
const PANTS = { light: '#4d65b4', base: '#484a77', shade: '#323353' };
const SHOE = { light: '#ffffff', base: '#c7dcd0', shade: '#9babb2', sole: '#7f708a' };

function mix(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const v = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f)));
  return nearestHex(`#${v.map((c) => c.toString(16).padStart(2, '0')).join('')}`);
}
const tones = (hex) => ({ light: mix(hex, 0.38), base: nearestHex(hex), shade: mix(hex, -0.3), deep: mix(hex, -0.55) });

const canvas = (u) => new Pix(32 * u, 48 * u);
/** Draws in design units, so one shape serves both sizes. */
const brush = (p, u) => (x, y, w, h, c) => p.rect(x * u, y * u, w * u, h * u, c);

const SWING = [0, 1, 0, -1];
const framePose = (dir, i) => ({ dir, swing: SWING[i], bob: i % 2 ? 1 : 0, i });

// ── Legs and shoes ───────────────────────────────────────────────────────
function shoe(R, x, y, w) {
  R(x, y, w, 3, SHOE.base);
  R(x, y, w, 1, SHOE.light);
  R(x, y + 2, w, 1, SHOE.sole);
}

function body(u, { dir, swing, bob }) {
  const p = canvas(u);
  const R = brush(p, u);
  const y = 36 + bob;
  if (dir === 'side') {
    const leg = (dx, c, s) => {
      R(13 + dx, y, 6, 6 - bob, c);
      R(13 + dx, y, 2, 6 - bob, s);
      shoe(R, 12 + dx, 42, 9);
    };
    leg(-swing * 3, PANTS.shade, PANTS.shade);
    leg(swing * 3, PANTS.base, PANTS.light);
    return p.outline();
  }
  const leg = (x, up, w) => {
    R(x, y, w, 6 - bob - up, PANTS.base);
    R(x, y, 1, 6 - bob - up, PANTS.light);
    R(x + w - 1, y, 1, 6 - bob - up, PANTS.shade);
    shoe(R, x - 1, 42 - up, w + 1);
  };
  leg(10, Math.max(0, swing) * 2, 5);
  leg(17, Math.max(0, -swing) * 2, 5);
  if (u === 2) for (const x of [10, 17]) p.rect((x + 1) * u, 39 * u, 3 * u, 1, PANTS.shade);
  return p.outline();
}

// ── Jacket ───────────────────────────────────────────────────────────────
function jacket(u, { dir, swing, bob }, hex, raised = 0) {
  const t = tones(hex);
  const p = canvas(u);
  const R = brush(p, u);
  const y = 23 + bob;
  const arm = (x, dy, base) => {
    R(x, y + 1 + dy, 3, 10, base);
    R(x, y + 8 + dy, 3, 2, t.deep);
    R(x, y + 11 + dy, 3, 2, SKIN.base);
  };
  if (dir === 'side') {
    R(11, y, 10, 13, t.base);
    R(11, y, 2, 13, t.shade);
    R(13, y, 7, 1, t.light);
    R(11, y + 11, 10, 2, t.deep);
    arm(14, swing * 1, t.light);
    R(14, y + 1 + swing, 1, 10, t.base);
    return p.outline();
  }
  if (raised) {
    // Throwing arm, lifted to the side with the lamp.
    R(23, y + 1 - raised, 7, 3, t.base);
    R(23, y + 1 - raised, 7, 1, t.light);
    R(28, y - 1 - raised, 3, 3, SKIN.base);
  } else {
    arm(22, -swing, t.shade);
  }
  arm(7, swing, t.base);
  R(10, y, 12, 13, t.base);
  R(10, y, 1, 13, t.light);
  R(20, y, 2, 13, t.shade);
  R(10, y + 11, 12, 2, t.deep);
  if (dir === 'down') {
    R(15, y + 2, 2, 11, t.deep);
    R(12, y, 8, 2, t.light);
    R(14, y, 4, 3, SKIN.base);
    if (u === 2) {
      p.rect(31, (y + 4) * u, 2, 18, '#fbb954'); // zip
      p.rect(23, (y + 8) * u, 6, 1, t.deep); // pockets
      p.rect(38, (y + 8) * u, 6, 1, t.deep);
      p.rect(23, (y + 8) * u + 1, 1, 5, t.shade);
      p.rect(43, (y + 8) * u + 1, 1, 5, t.deep);
    }
  } else {
    R(12, y, 8, 2, t.light);
    R(15, y + 3, 2, 8, t.shade);
  }
  return p.outline();
}

// ── Head ─────────────────────────────────────────────────────────────────
function head(u, { dir, bob, hurt }) {
  const p = canvas(u);
  const R = brush(p, u);
  const y = bob;
  const cx = 15.5 * u;
  const cy = (12.5 + y) * u;
  const skull = (c, x = cx, rx = 10.2 * u) => p.ellipse(x, cy, rx, 10 * u, c);

  if (dir === 'up') {
    skull(HAIR.base);
    R(8, 4 + y, 13, 2, HAIR.light);
    R(6, 15 + y, 20, 4, HAIR.shade);
    R(10, 19 + y, 12, 2, HAIR.shade);
    if (u === 2) for (const x of [12, 16, 20]) p.rect(x * u, (10 + y) * u, 1, 12 * u, HAIR.shade);
    return p.outline();
  }
  if (dir === 'side') {
    skull(HAIR.base, 15 * u);
    p.ellipse(19 * u, (14 + y) * u, 7.2 * u, 7.6 * u, SKIN.base);
    R(13, 8 + y, 5, 12, HAIR.base);
    R(14, 3 + y, 11, 5, HAIR.base);
    R(15, 4 + y, 7, 1, HAIR.light);
    R(21, 13 + y, 3, 5, OUTLINE);
    R(21, 13 + y, 1, 2, '#ffffff');
    R(16, 18 + y, 2, 1, '#f68181');
    R(22, 20 + y, 2, 1, SKIN.deep);
    return p.outline();
  }
  // Face first, then hair sitting over it.
  skull(SKIN.base);
  R(7, 9 + y, 18, 3, SKIN.light);
  R(11, 21 + y, 10, 1, '#ed8099');
  // Hair: a simple cap with a side-swept fringe.
  p.ellipse(cx, (8 + y) * u, 10.4 * u, 6.2 * u, HAIR.base);
  R(5, 8 + y, 3, 8, HAIR.base);
  R(24, 8 + y, 3, 8, HAIR.shade);
  p.poly([[6 * u, (10 + y) * u], [22 * u, (9 + y) * u], [13 * u, (14 + y) * u]], HAIR.base);
  R(9, 4 + y, 9, 1, HAIR.light);
  R(8, 5 + y, 3, 1, HAIR.light);
  R(20, 6 + y, 4, 5, HAIR.shade);
  if (u === 2) {
    for (const [x, yy, l] of [[14, 6, 6], [18, 7, 5], [26, 8, 7], [32, 9, 6]]) p.rect(x, (yy + y) * u, 1, l, HAIR.shade);
    p.rect(20, (5 + y) * u + 1, 10, 1, HAIR.light);
  }
  // Eyes do most of the character.
  if (hurt) {
    for (const x of [10, 18]) {
      p.line(x * u, (15 + y) * u, (x + 3) * u, (18 + y) * u, OUTLINE);
      p.line((x + 3) * u, (15 + y) * u, x * u, (18 + y) * u, OUTLINE);
    }
    R(15, 19 + y, 2, 2, SKIN.deep);
  } else {
    for (const x of [10, 19]) {
      R(x, 13 + y, 3, 5, OUTLINE);
      if (u === 2) {
        p.rect(x * u, (16 + y) * u, 6, 4, '#0b8a8f');
        p.rect(x * u, (13 + y) * u, 3, 3, '#ffffff');
        p.rect((x + 2) * u, (17 + y) * u, 2, 2, '#30e1b9');
      } else {
        R(x, 13 + y, 1, 2, '#ffffff');
        R(x + 2, 17 + y, 1, 1, '#0b8a8f');
      }
    }
    R(15, 20 + y, 2, 1, SKIN.deep);
  }
  R(8, 18 + y, 2, 1, '#f68181');
  R(22, 18 + y, 2, 1, '#f68181');
  return p.outline();
}

// ── Hats ─────────────────────────────────────────────────────────────────
function hat(u, id, hex, { dir, bob }) {
  const p = canvas(u);
  const R = brush(p, u);
  const t = tones(hex);
  const y = bob;
  const side = dir === 'side';
  switch (id) {
    case 'hat-crown': {
      const g = { light: '#fbff86', base: '#f9c22b', shade: '#f79617' };
      R(8, 2 + y, 16, 4, g.base);
      R(8, 5 + y, 16, 1, g.shade);
      for (const x of [8, 14, 20]) {
        R(x, y, 4, 2, g.base);
        R(x + 1, y - 1, 2, 1, g.light);
      }
      R(8, 2 + y, 16, 1, g.light);
      if (dir !== 'up') R(14, 3 + y, 4, 2, '#e83b3b');
      return p.outline();
    }
    case 'hat-rift': {
      // A band of dark metal with three violet rift crystals; the middle one glows.
      R(8, 3 + y, 16, 3, '#3e3546');
      R(8, 3 + y, 16, 1, '#625565');
      for (const [x, h] of [[8, 3], [14, 5], [21, 3]]) {
        R(x, 3 + y - h, 3, h, t.base);
        R(x, 3 + y - h, 1, h, t.light);
        R(x + 2, 3 + y - h + 1, 1, h - 1, t.shade);
      }
      if (dir !== 'up') R(15, 4 + y, 2, 1, '#30e1b9');
      return p.outline();
    }
    case 'hat-beanie':
      p.ellipse(15.5 * u, (7 + y) * u, 11 * u, 6.5 * u, t.base);
      R(5, 8 + y, 22, 4, t.deep);
      R(5, 8 + y, 22, 1, t.shade);
      for (let x = 7; x < 26; x += 3) R(x, 9 + y, 1, 3, t.shade);
      R(9, 3 + y, 8, 1, t.light);
      return p.outline();
    case 'hat-hood':
      if (side) {
        p.ellipse(13 * u, (11 + y) * u, 10 * u, 10 * u, t.base);
        R(8, 4 + y, 8, 1, t.light);
      } else if (dir === 'up') {
        p.ellipse(15.5 * u, (11 + y) * u, 11 * u, 11 * u, t.base);
        R(9, 4 + y, 12, 1, t.light);
      } else {
        for (const [x, w] of [[4, 4], [24, 4]]) R(x, 8 + y, w, 13, t.shade);
        p.ellipse(15.5 * u, (7 + y) * u, 11.5 * u, 6.4 * u, t.base);
        R(9, 2 + y, 10, 1, t.light);
      }
      return p.outline();
    case 'hat-jester':
      R(7, 6 + y, 18, 3, t.deep);
      p.poly([[6 * u, (7 + y) * u], [15 * u, (7 + y) * u], [3 * u, (-1 + y) * u]], t.base);
      p.poly([[16 * u, (7 + y) * u], [26 * u, (7 + y) * u], [29 * u, (-1 + y) * u]], t.shade);
      p.rect(2 * u, (y - 1) * u, 3 * u, 3 * u, '#f9c22b');
      p.rect(27 * u, (y - 1) * u, 3 * u, 3 * u, '#f9c22b');
      return p.outline();
    default: {
      // Explorer goggles: one strap and a pair of lenses.
      R(5, 5 + y, 22, 1, '#3e3546');
      if (dir === 'up') return p.outline();
      const lens = (x) => {
        R(x, 3 + y, 5, 4, '#3e3546');
        R(x + 1, 4 + y, 3, 2, '#fbb954');
        R(x + 1, 4 + y, 1, 1, '#fbff86');
      };
      if (side) lens(18);
      else {
        lens(10);
        lens(17);
      }
      return p.outline();
    }
  }
}

// ── Tool ─────────────────────────────────────────────────────────────────
function tool(u, hex, { dir, swing, bob }, raised = 0) {
  const t = tones(hex);
  const p = canvas(u);
  if (dir === 'up') return p;
  const R = brush(p, u);
  const [x, y] = raised ? [27, 16 + bob - raised] : dir === 'side' ? [15, 37 + bob + swing] : [22, 37 + bob - swing];
  R(x, y, 4, 5, t.base);
  R(x, y, 4, 1, t.deep);
  R(x + 1, y + 1, 2, 3, '#fbff86');
  R(x + 1, y - 1, 2, 1, t.deep);
  if (raised) for (const [dx, dy] of [[-3, 1], [6, 1], [1, -4], [1, 7], [-2, -2], [5, -2], [-2, 5], [5, 5]]) R(x + dx, y + dy, 1, 1, t.light);
  return p.outline();
}

// ── Sheets ───────────────────────────────────────────────────────────────
const DIRS = ['down', 'up', 'side'];
const worldRows = (draw) => DIRS.map((dir) => [0, 1, 2, 3].map((i) => draw(1, framePose(dir, i), 0)));

function battleRows(draw) {
  const idle = [0, 0, 1, 1].map((bob) => draw(2, { dir: 'down', swing: 0, bob }, 0));
  const cast = [3, 5].map((raised) => draw(2, { dir: 'down', swing: 0, bob: 0 }, raised));
  return [idle, cast, [draw(2, { dir: 'down', swing: 0, bob: 1, hurt: true }, 0)]];
}

export const layerSheets = {
  world: {
    body: () => sheet(worldRows((u, f) => body(u, f))),
    head: () => sheet(worldRows((u, f) => head(u, f))),
    jacket: (hex) => sheet(worldRows((u, f) => jacket(u, f, hex))),
    hat: (id, hex) => sheet(worldRows((u, f) => hat(u, id, hex, f))),
    tool: (hex) => sheet(worldRows((u, f) => tool(u, hex, f))),
  },
  battle: {
    body: () => sheet(battleRows((u, f) => body(u, f))),
    head: () => sheet(battleRows((u, f) => head(u, f))),
    jacket: (hex) => sheet(battleRows((u, f, r) => jacket(u, f, hex, r))),
    hat: (id, hex) => sheet(battleRows((u, f) => hat(u, id, hex, f))),
    tool: (hex) => sheet(battleRows((u, f, r) => tool(u, hex, f, r))),
  },
};
