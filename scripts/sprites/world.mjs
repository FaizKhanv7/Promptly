// Everything standing on the map, plus the painted ground and battle skies.
// Art is drawn at ten times its in-game size (a tile is 160 here), and grows
// upward from its footprint. The ground is one painting of the real map, so
// paths and the river are continuous curves instead of a visible tile grid.
import { Defs, INK, blob, box, crystal, curve, ell, eye, group, path, poly, shadow, shine, stroke } from './svg.mjs';

const C = {
  teal: ['#e0fff8', '#3fe0c6', '#0f8f94'],
  plum: ['#f6e0ff', '#b98af5', '#6b3fc0'],
  lime: ['#faffc0', '#b4e04a', '#4f9a2a'],
  ember: ['#fff0b0', '#ffae3a', '#d9481f'],
  ice: ['#dff1ff', '#6dbbff', '#3a53e0'],
};
const BIOME = [C.teal, C.plum, C.lime, C.ember, C.ice];
const METAL = ['#eef2f8', '#a3aec4', '#5a6484'];
const DARK = ['#5a5570', '#2f2a3e'];

const scene = (d, w, h, draw) => ({ defs: d, fw: w, fh: h, rows: [[draw()]] });

// ── Plants and rocks ─────────────────────────────────────────────────────
function treeFrame(d, biome, shape) {
  const r = BIOME[biome];
  let o = shadow(80, 228, 58, 9);
  o += path('M64 228Q72 186 72 158L90 158Q90 190 98 228Z', d.lin(['#a87a56', '#6b4630']));
  const spires = shape === 0 ? [[32, 176, 26, 92], [130, 180, 26, 104], [80, 178, 38, 170]] : [[54, 178, 34, 146], [112, 182, 32, 176]];
  for (const [x, y, w, h] of spires) o += crystal(d, x, y, w, h, r);
  for (const [x, y] of [[66, 96], [102, 124], [44, 132]]) o += ell(x, y, 3.5, 3.5, '#fff', { line: false });
  return o;
}
export function treeSheet() {
  const d = new Defs();
  return { defs: d, fw: 160, fh: 240, rows: [Array.from({ length: 10 }, (_, i) => treeFrame(d, Math.floor(i / 2), i % 2))] };
}
export function boulderSheet() {
  const d = new Defs();
  return {
    defs: d, fw: 160, fh: 160,
    rows: [BIOME.map((r) => shadow(80, 146, 62, 9) + blob([[18, 136], [28, 82], [76, 58], [132, 76], [146, 136], [112, 150], [44, 150]], d.rad(['#d9dcea', '#8f8fae', '#4f4a6b'])) + crystal(d, 52, 92, 17, 56, r, -6) + crystal(d, 96, 80, 12, 34, r, 6) + shine([[34, 118], [40, 96]], 6, 0.5))],
  };
}

// ── Buildings ────────────────────────────────────────────────────────────
function panes(d, x, y, w, h, c = C.teal) {
  return box(x, y, w, h, 6, d.lin([c[0], c[1], c[2]], 30), { w: 6 }) + poly([[x + 6, y + h - 8], [x + w * 0.5, y + 6], [x + w * 0.72, y + 6], [x + w * 0.24, y + h - 8]], '#fff', { line: false, opacity: 0.45 });
}
export function waystation() {
  const d = new Defs();
  return scene(d, 480, 560, () => {
    const wall = d.lin(['#f6f1e4', '#d6cdb8', '#a89d8a']);
    const roof = d.lin(['#6db7ff', '#3a73e0', '#27479e']);
    let o = shadow(240, 540, 226, 18);
    o += box(44, 262, 392, 276, 16, wall, { w: 9 });
    o += box(44, 500, 392, 38, 10, d.lin(['#9aa5bd', '#6b7690']), { w: 7 });
    o += path('M10 280Q240 -30 470 280Q240 240 10 280Z', roof, { w: 10 });
    o += path('M64 244Q240 30 416 244', 'none', { stroke: '#a9d8ff', w: 9, opacity: 0.8 });
    o += stroke([[240, 76], [240, 26]], INK, 11) + ell(240, 22, 18, 18, d.rad(['#fff', '#ffcf3f', '#ec6a2c']), { w: 7 });
    o += box(182, 344, 116, 194, 12, d.lin(['#3fd8c6', '#0f7f8a']), { w: 8 }) + stroke([[240, 346], [240, 536]], INK, 6) + ell(224, 442, 6, 6, '#ffe28a', { w: 3 }) + ell(256, 442, 6, 6, '#ffe28a', { w: 3 });
    o += panes(d, 76, 322, 80, 92) + panes(d, 324, 322, 80, 92);
    o += box(120, 268, 240, 44, 12, d.lin(['#3a4470', '#232a52']), { w: 7 });
    return o;
  });
}
export function kiosk() {
  const d = new Defs();
  return scene(d, 320, 400, () => {
    const wood = d.lin(['#d9a56e', '#9c6a42']);
    let o = shadow(160, 386, 150, 12);
    o += box(26, 220, 268, 160, 10, wood, { w: 8 });
    for (const x of [80, 134, 188, 242]) o += stroke([[x, 262], [x, 378]], '#7a4e30', 4);
    o += box(40, 196, 240, 70, 8, '#3a3050', { w: 7 });
    for (const [x, c] of [[86, C.teal], [160, C.plum], [234, C.ember]]) o += crystal(d, x, 256, 22, 46, c);
    o += box(18, 256, 284, 22, 8, d.lin(['#ffe28a', '#d99a2a']), { w: 7 });
    for (const [x, c] of [[12, '#ff6a5a'], [84, '#fff3d0'], [156, '#ff6a5a'], [228, '#fff3d0']]) o += path(`M${x} 70L${x + 80} 70L${x + 72} 190Q${x + 40} 214 ${x + 8} 190Z`, c, { w: 7 });
    o += box(4, 54, 312, 28, 10, d.lin(['#6b3fc0', '#3f2592']), { w: 8 });
    o += stroke([[48, 54], [48, 8]], INK, 10) + stroke([[272, 54], [272, 8]], INK, 10) + ell(160, 22, 44, 20, d.rad(['#fff', '#ffcf3f', '#ec6a2c']), { w: 7 });
    return o;
  });
}
export function breachDome() {
  const d = new Defs();
  return scene(d, 480, 560, () => {
    let o = shadow(240, 540, 226, 18);
    o += path('M34 420Q24 60 240 40Q456 60 446 420Z', d.rad(['#8b7bf0', '#4633a8', '#1f1760']), { w: 10 });
    o += box(14, 400, 452, 138, 18, d.lin(['#6d6390', '#2f2a4e']), { w: 9 });
    o += path('M170 538L170 430Q240 366 310 430L310 538Z', '#100c24', { w: 8 });
    o += path('M196 538L196 446Q240 408 284 446L284 538Z', d.rad(['#ffe05a', '#ff5a3a', '#7a1020'], 0.5, 0.7, 0.8), { line: false });
    o += path('M244 44L206 132L262 186L214 262L286 214L252 150L298 112Z', d.lin(['#fff4b0', '#ff7a3a', '#c21f2a']), { w: 6 });
    o += crystal(d, 96, 220, 30, 104, ['#ffd0dc', '#ff4f7b', '#8c1450'], -12) + crystal(d, 392, 190, 28, 96, ['#ffd0dc', '#ff4f7b', '#8c1450'], 12);
    o += shine([[86, 300], [100, 196], [168, 110]], 12, 0.35);
    return o;
  });
}

// ── Props ────────────────────────────────────────────────────────────────
const lampHead = (d, cx, cy, r, c) => ell(cx, cy, r * 1.7, r * 1.7, c[0], { line: false, opacity: 0.35 }) + ell(cx, cy, r, r, d.rad(['#fff', c[0], c[1]], 0.45, 0.4, 0.8), { w: 7 });
export function lamp() {
  const d = new Defs();
  return scene(d, 160, 320, () => shadow(80, 304, 44, 8) + box(66, 90, 28, 206, 8, d.lin(METAL), { w: 7 }) + box(40, 284, 80, 24, 9, d.lin(DARK), { w: 7 }) + path('M34 78Q80 110 126 78L116 62L44 62Z', d.lin(DARK), { w: 7 }) + lampHead(d, 80, 44, 28, C.teal));
}
export function relay() {
  const d = new Defs();
  return scene(d, 160, 400, () => shadow(80, 384, 56, 9) + poly([[30, 382], [68, 92], [92, 92], [130, 382]], d.lin(METAL), { w: 8 }) +
    stroke([[50, 300], [110, 300]], INK, 6) + stroke([[60, 210], [100, 210]], INK, 6) + stroke([[44, 340], [106, 260]], INK, 5) + stroke([[116, 340], [54, 260]], INK, 5) +
    box(36, 76, 88, 22, 8, d.lin(DARK), { w: 7 }) + lampHead(d, 80, 42, 26, C.ember));
}
export function planter() {
  const d = new Defs();
  return scene(d, 160, 160, () => shadow(80, 148, 56, 8) + path('M34 96L126 96L114 150L46 150Z', d.lin(['#e8976a', '#b35a3a']), { w: 7 }) + box(26, 84, 108, 22, 8, d.lin(['#f4b488', '#c96f4a']), { w: 7 }) +
    blob([[34, 88], [40, 40], [80, 20], [120, 40], [126, 88]], d.rad(['#c9f58a', '#3fbf6a', '#127a4f']), { w: 7 }) + ell(62, 56, 9, 9, '#ff7aa2', { w: 4 }) + ell(100, 66, 8, 8, '#ffe27a', { w: 4 }));
}
export function billboard() {
  const d = new Defs();
  return scene(d, 320, 320, () => shadow(160, 306, 118, 9) + box(58, 180, 22, 124, 6, d.lin(METAL), { w: 7 }) + box(240, 180, 22, 124, 6, d.lin(METAL), { w: 7 }) + box(10, 18, 300, 176, 18, d.lin(['#31406f', '#1c2348']), { w: 9 }) + box(26, 34, 268, 144, 12, 'none', { stroke: '#3fe0c6', w: 4 }));
}
export function solar() {
  const d = new Defs();
  return scene(d, 480, 320, () => {
    let o = shadow(240, 300, 200, 12);
    o += box(96, 210, 26, 88, 6, d.lin(METAL), { w: 7 }) + box(358, 210, 26, 88, 6, d.lin(METAL), { w: 7 });
    o += poly([[66, 40], [414, 40], [466, 232], [14, 232]], d.lin(['#6db7ff', '#3a73e0', '#27367e'], 30), { w: 9 });
    for (const t of [0.25, 0.5, 0.75]) o += stroke([[66 + 348 * t, 40], [14 + 452 * t, 232]], '#c8e4ff', 5);
    o += stroke([[42, 134], [438, 134]], '#c8e4ff', 5);
    o += poly([[90, 54], [150, 54], [110, 130], [56, 130]], '#fff', { line: false, opacity: 0.3 });
    return o;
  });
}
export function wreck() {
  const d = new Defs();
  return scene(d, 640, 560, () => {
    const hull = d.lin(METAL);
    let o = shadow(320, 540, 300, 18);
    o += path('M20 536Q24 300 96 200L180 76Q300 40 420 96Q560 176 612 312Q628 430 620 536Z', hull, { w: 10 });
    o += path('M180 76Q300 40 420 96L352 214Q250 172 180 208Z', d.lin(['#6db7ff', '#2f5ec2']), { w: 8 });
    o += path('M236 536Q246 396 324 372Q404 396 416 536Z', '#17132a', { w: 9 });
    for (const x of [120, 500]) o += panes(d, x - 34, 300, 68, 64);
    o += stroke([[70, 442], [224, 450]], '#5a6484', 6) + stroke([[432, 450], [596, 438]], '#5a6484', 6);
    o += path('M540 190L500 250L550 290L506 340', 'none', { stroke: INK, w: 8 });
    o += crystal(d, 64, 538, 28, 110, C.teal, -6) + crystal(d, 590, 538, 32, 132, C.teal, 8) + crystal(d, 130, 538, 18, 62, C.teal);
    return o;
  });
}
export function biodome() {
  const d = new Defs();
  return scene(d, 480, 400, () => {
    let o = shadow(240, 384, 216, 14);
    for (const [x, r] of [[140, 56], [240, 72], [344, 52]]) o += ell(x, 270, r, r, d.rad(['#d8ff9a', '#4fcf6a', '#127a4f']), { w: 7 });
    o += path('M34 340Q30 44 240 30Q450 44 446 340Z', d.lin(['#e0fff8', '#7ff0da']), { w: 9, opacity: 0.55 });
    o += stroke([[240, 30], [240, 340]], '#fff', 6, { opacity: 0.8 }) + stroke([[62, 180], [418, 180]], '#fff', 6, { opacity: 0.8 });
    o += shine([[86, 254], [104, 142], [170, 84]], 14, 0.65);
    o += box(18, 330, 444, 52, 14, d.lin(METAL), { w: 8 });
    return o;
  });
}
export function monolith() {
  const d = new Defs();
  return scene(d, 320, 320, () => shadow(160, 304, 118, 10) + poly([[56, 302], [84, 70], [176, 14], [236, 118], [264, 302]], d.lin(['#a79fc0', '#4f476b'], 30), { w: 9 }) +
    path('M168 72L128 146L186 200L146 296', 'none', { stroke: INK, w: 15 }) + path('M168 72L128 146L186 200L146 296', 'none', { stroke: '#ff5f8f', w: 6 }) + crystal(d, 250, 302, 24, 90, ['#ffd0dc', '#ff4f7b', '#8c1450'], 8));
}
export function gateSheet() {
  const d = new Defs();
  const frame = (open) => {
    let o = shadow(80, 228, 72, 8);
    if (!open) for (const y of [46, 92, 138, 184]) o += stroke([[24, y], [136, y]], '#ff7a3a', 9);
    if (!open) o += box(24, 32, 112, 170, 8, '#ff5a3a', { line: false, opacity: 0.22 });
    for (const x of [14, 146]) o += box(x - 14, 16, 28, 212, 8, d.lin(METAL), { w: 7 }) + ell(x, 16, 15, 15, d.rad(['#fff', open ? '#7ff06a' : '#ff5a3a', open ? '#1a9a4a' : '#a81f2a']), { w: 6 });
    return o;
  };
  return { defs: d, fw: 160, fh: 240, rows: [[frame(false), frame(true)]] };
}

// ── People and interactables ─────────────────────────────────────────────
function traderFrame(d, t) {
  const y = t * 3;
  return shadow(80, 230, 50, 8) + box(48, 170, 26, 56, 10, d.lin(['#5a4a7a', '#332850']), { w: 6 }) + box(88, 170, 26, 56, 10, d.lin(['#5a4a7a', '#332850']), { w: 6 }) +
    blob([[36, 136 + y], [80, 118 + y], [124, 136 + y], [128, 190 + y], [80, 196 + y], [32, 190 + y]], d.lin(['#ffd27a', '#e08a2a', '#a9561e']), {}) + box(58, 150 + y, 44, 34, 6, d.lin(['#fff3d0', '#e7c79a']), { w: 5 }) +
    blob([[32, 78 + y], [44, 50 + y], [80, 42 + y], [116, 50 + y], [128, 78 + y], [112, 118 + y], [80, 124 + y], [48, 118 + y]], d.rad(['#e9b48e', '#b97a56', '#7a4a34'])) +
    path(`M50 96Q80 138 110 96Q118 138 80 142Q42 138 50 96Z`, '#f2efe6', { w: 5 }) + eye(d, 62, 82 + y, 10, { w: 4 }) + eye(d, 98, 82 + y, 10, { w: 4 }) +
    path(`M14 60Q80 ${16 + y} 146 60Q80 ${48 + y} 14 60Z`, d.lin(['#ff8a5a', '#c93a2c']), { w: 6 }) + path(`M40 50Q44 ${8 + y} 80 ${6 + y}Q116 ${8 + y} 120 50Z`, d.lin(['#ff8a5a', '#c93a2c']), { w: 6 });
}
function helperFrame(d, t) {
  const y = -t * 8;
  const body = d.lin(['#dff1ff', '#8fb8e8', '#4d6fb0']);
  return shadow(80, 230, 40, 7) + group(`translate(0 ${y})`,
    stroke([[80, 44], [80, 18]], INK, 8) + ell(80, 14, 11, 11, d.rad(['#fff', '#ffcf3f', '#ec6a2c']), { w: 5 }) +
    box(30, 44, 100, 84, 26, body, { w: 7 }) + box(44, 62, 72, 46, 16, '#27364d', { w: 5 }) + ell(64, 84, 10, 11, '#74f0ff', { line: false }) + ell(96, 84, 10, 11, '#74f0ff', { line: false }) +
    box(46, 132, 68, 54, 16, body, { w: 7 }) + ell(80, 158, 10, 10, d.rad(['#fff', '#3fe0c6', '#0f8f94']), { w: 4 }) + poly([[60, 188], [100, 188], [80, 216]], d.lin(['#74f0ff', '#2a8fe0']), { w: 5 }));
}
export const traderSheet = () => { const d = new Defs(); return { defs: d, fw: 160, fh: 240, rows: [[0, 0.5, 1, 0.5].map((t) => traderFrame(d, t))] }; };
export const helperSheet = () => { const d = new Defs(); return { defs: d, fw: 160, fh: 240, rows: [[0, 0.5, 1, 0.5].map((t) => helperFrame(d, t))] }; };

export function terminal() {
  const d = new Defs();
  return scene(d, 160, 240, () => shadow(80, 228, 52, 8) + box(58, 130, 44, 94, 8, d.lin(METAL), { w: 7 }) + box(34, 212, 92, 18, 8, d.lin(DARK), { w: 6 }) + box(14, 22, 132, 112, 14, d.lin(DARK), { w: 8 }) + box(26, 34, 108, 88, 8, d.lin(['#3fe0c6', '#0f7f8a']), { w: 5 }) + stroke([[40, 58], [102, 58]], '#e0fff8', 6) + stroke([[40, 78], [118, 78]], '#e0fff8', 6) + stroke([[40, 98], [84, 98]], '#e0fff8', 6));
}
export function chestSheet() {
  const d = new Defs();
  const wood = d.lin(['#d9a56e', '#9c6a42']);
  const band = d.lin(['#ffe28a', '#d99a2a']);
  const closed = shadow(80, 148, 66, 8) + box(14, 72, 132, 74, 10, wood, { w: 7 }) + path('M14 84Q14 32 80 30Q146 32 146 84Z', d.lin(['#e7b878', '#a96a35']), { w: 7 }) + box(66, 30, 28, 116, 4, band, { w: 6 }) + box(58, 70, 44, 34, 8, band, { w: 6 }) + ell(80, 88, 7, 7, INK, { line: false });
  const open = shadow(80, 148, 66, 8) + path('M14 64Q14 16 80 14Q146 16 146 64Z', d.lin(['#a96a35', '#7a4a28']), { w: 7 }) + box(22, 58, 116, 30, 4, '#1f1730', { w: 6 }) + crystal(d, 62, 86, 11, 26, C.teal) + crystal(d, 100, 86, 11, 22, C.ember) + box(14, 80, 132, 66, 10, wood, { w: 7 }) + box(66, 80, 28, 66, 4, band, { w: 6 });
  return { defs: d, fw: 160, fh: 160, rows: [[closed, open]] };
}
export function padSheet() {
  const d = new Defs();
  const pad = (on) => ell(80, 112, 72, 38, d.lin(DARK), { w: 7 }) + ell(80, 100, 72, 38, d.lin(METAL), { w: 7 }) + ell(80, 100, 52, 25, on ? d.rad(['#fff', '#3fe0c6', '#0f8f94'], 0.5, 0.5, 0.7) : '#5a5570', { w: 6 }) + (on ? ell(80, 100, 26, 12, '#fff', { line: false, opacity: 0.7 }) : '');
  return { defs: d, fw: 160, fh: 160, rows: [[pad(false), pad(true)]] };
}
export function generatorSheet() {
  const d = new Defs();
  const f = (fixed) => shadow(80, 228, 58, 8) + box(26, 96, 108, 128, 12, d.lin(METAL), { w: 8 }) + box(46, 122, 68, 64, 34, '#1f1a30', { w: 6 }) + ell(80, 154, 26, 26, fixed ? d.rad(['#fff', '#3fe0c6', '#0f8f94']) : d.rad(['#ffb08a', '#b82f2a', '#5a1020']), { w: 5 }) +
    stroke([[42, 96], [42, 36]], INK, 9) + stroke([[118, 96], [118, 36]], INK, 9) + (fixed ? stroke([[42, 34], [80, 22], [118, 34]], '#3fe0c6', 8) : path('M42 34L72 44L60 60M118 34L90 44L100 58', 'none', { stroke: '#ff7a3a', w: 6 }));
  return { defs: d, fw: 160, fh: 240, rows: [[f(false), f(true)]] };
}
export function doorSheet() {
  const d = new Defs();
  const f = (fixed) => {
    const panel = fixed ? d.lin(['#a8f5a0', '#2fae62']) : d.lin(['#c4c9dc', '#6b7290']);
    return shadow(80, 228, 66, 8) + box(10, 22, 140, 204, 12, d.lin(DARK), { w: 8 }) + box(28, 40, 104, 186, 6, panel, { w: 6 }) + stroke([[80, 40], [80, 224]], INK, 6) + box(50, 118, 60, 36, 8, '#1f1a30', { w: 5 }) +
      [62, 80, 98].map((x) => ell(x, 136, 7, 7, fixed ? '#7ff06a' : '#ff5a3a', { w: 3 })).join('');
  };
  return { defs: d, fw: 160, fh: 240, rows: [[f(false), f(true)]] };
}
export function hatchSheet() {
  const d = new Defs();
  const f = (fixed) => shadow(80, 228, 66, 8) + path('M12 226L12 110Q80 16 148 110L148 226Z', d.lin(METAL), { w: 8 }) + path('M38 226L38 122Q80 62 122 122L122 226Z', fixed ? d.rad(['#fff', '#ffcf3f', '#ec6a2c'], 0.5, 0.75, 0.9) : '#120e22', { w: 7 }) + (fixed ? '' : ell(66, 156, 6, 7, '#ff5f8f', { line: false }) + ell(96, 156, 6, 7, '#ff5f8f', { line: false }));
  return { defs: d, fw: 160, fh: 240, rows: [[f(false), f(true)]] };
}

// ── The painted ground ───────────────────────────────────────────────────
const noise = (x, y, s = 0) => {
  let n = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(s + 1, 982451653);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
const LANDS = {
  plaza: ['#7be39b', '#55cf80', '#a8f0ba', '#ff7aa2'],
  farm: ['#c3aef5', '#a68be8', '#dccdff', '#ffe27a'],
  park: ['#d4ec74', '#b4d94e', '#ecf8a4', '#ffa24a'],
  den: ['#f4b078', '#e58f55', '#fbd0a2', '#ff5f4f'],
  core: ['#6d74d9', '#5157bd', '#9298ec', '#74f0ff'],
};

/** One painting of the map at `px` per tile. */
export function groundSvg({ GRID, MAP_W, MAP_H, DISTRICTS, districtAt }, px) {
  const W = MAP_W * px;
  const H = MAP_H * px;
  let lands = '';
  for (const t of DISTRICTS) {
    const [a, b] = LANDS[t.id];
    lands += `<rect x="${t.x1 * px - px}" y="${t.y1 * px - px}" width="${(t.x2 - t.x1 + 3) * px}" height="${(t.y2 - t.y1 + 3) * px}" fill="${a}"/>`;
    for (let i = 0; i < 14; i++) {
      const x = (t.x1 + noise(i, 1, t.x1) * (t.x2 - t.x1)) * px;
      const y = (t.y1 + noise(i, 2, t.y1) * (t.y2 - t.y1)) * px;
      lands += `<ellipse cx="${x | 0}" cy="${y | 0}" rx="${(3 + noise(i, 3) * 4) * px | 0}" ry="${(1.4 + noise(i, 4) * 2) * px | 0}" fill="${b}"/>`;
    }
  }
  const tile = (x, y, grow) => `<rect x="${x * px - grow}" y="${y * px - grow}" width="${px + grow * 2}" height="${px + grow * 2}"/>`;
  let road = '';
  let water = '';
  let planks = '';
  let decals = '';
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const k = GRID[y][x];
      if (k === 'path' || k === 'gateM' || k === 'gateB') {
        road += tile(x, y, 0);
      } else if (k === 'water' || k === 'bridge') {
        water += tile(x, y, 0);
        if (k === 'bridge') planks += tile(x, y, 0);
      } else {
        const land = LANDS[districtAt(x, y)?.id ?? 'plaza'];
        const px0 = (x + noise(x, y, 3) * 0.8) * px;
        const py0 = (y + noise(x, y, 4) * 0.8) * px;
        const roll = noise(x, y, 5);
        if (k === 'flowers') {
          for (let i = 0; i < 4; i++) {
            const fx = (x + noise(x, y, 10 + i)) * px;
            const fy = (y + noise(x, y, 20 + i)) * px;
            decals += `<circle cx="${fx | 0}" cy="${fy | 0}" r="${px * 0.15}" fill="${land[3]}" stroke="#2e222f" stroke-width="${px * 0.04}"/><circle cx="${fx | 0}" cy="${fy | 0}" r="${px * 0.06}" fill="#fbff86"/>`;
          }
        } else if (roll > 0.72) {
          decals += `<path d="M${px0 | 0} ${py0 | 0}q${px * 0.04} ${-px * 0.26} ${px * 0.13} ${-px * 0.3}q0 ${px * 0.16} ${px * 0.06} ${px * 0.26}q${px * 0.06} ${-px * 0.2} ${px * 0.16} ${-px * 0.24}q-${px * 0.04} ${px * 0.14} ${px * 0.04} ${px * 0.28}z" fill="${land[2]}"/>`;
        } else if (roll < 0.06) {
          decals += `<ellipse cx="${px0 | 0}" cy="${py0 | 0}" rx="${px * 0.15}" ry="${px * 0.09}" fill="${land[1]}"/>`;
        }
      }
    }
  }
  const pebbles = [];
  for (let i = 0; i < 260; i++) pebbles.push(`<ellipse cx="${(noise(i, 7) * W) | 0}" cy="${(noise(i, 8) * H) | 0}" rx="${px * 0.2}" ry="${px * 0.09}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>
<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${px * 0.55}"/></filter>
<linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7dcd0"/><stop offset="1" stop-color="#b2ba90"/></linearGradient>
<linearGradient id="deep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3fd8ee"/><stop offset=".5" stop-color="#2a8fe0"/><stop offset="1" stop-color="#3fd8ee"/></linearGradient>
<clipPath id="roadclip">${road}</clipPath><clipPath id="waterclip">${water}</clipPath></defs>
<rect width="${W}" height="${H}" fill="${LANDS.plaza[0]}"/><g filter="url(#soft)">${lands}</g>
<g fill="#2e222f" opacity=".25" transform="translate(0 ${px * 0.09})">${road}</g><g fill="#625565" stroke="#625565" stroke-width="${px * 0.16}" stroke-linejoin="round">${road}</g><g fill="#c7dcd0">${road}</g>
<g clip-path="url(#roadclip)" fill="#92a984" opacity=".9">${pebbles.join('')}</g>
<g fill="#1f6fa0" stroke="#1f6fa0" stroke-width="${px * 0.15}" stroke-linejoin="round">${water}</g><g fill="#4d9be6">${water}</g>
<g clip-path="url(#waterclip)" stroke="#bff4ff" stroke-width="${px * 0.05}" fill="none" stroke-linecap="round" opacity=".8">${Array.from({ length: 60 }, (_, i) => `<path d="M${(noise(i, 11) * W) | 0} ${(i / 60 * H) | 0}q${px * 0.2} ${px * 0.12} ${px * 0.4} 0"/>`).join('')}</g>
<g fill="#b98351" stroke="#2a2030" stroke-width="${px * 0.07}">${planks}</g>
${decals}</svg>`;
}

// ── Battle skies, 1280x720 ───────────────────────────────────────────────
const SKY = {
  day: { sky: ['#7fd8ff', '#b9f0ff', '#e6fff0'], hill: ['#6fe0a6', '#3fbf85'], ground: ['#8ff0a8', '#4fcf80'], far: '#a4d8f0', cry: C.teal, planet: ['#fff', '#ffd98a', '#f08a5a'] },
  dusk: { sky: ['#5a3fb8', '#e05a8a', '#ffc27a'], hill: ['#a0489c', '#6b2f86'], ground: ['#f4a06a', '#d9704a'], far: '#c86ab0', cry: C.ember, planet: ['#fff', '#ffb0c8', '#d94a8a'] },
  boss: { sky: ['#1a1240', '#4a1f7a', '#c23a5a'], hill: ['#33206a', '#1f1450'], ground: ['#4a3296', '#2c1f6e'], far: '#5a2f8a', cry: { 0: '#ffd0dc', 1: '#ff4f7b', 2: '#8c1450', length: 3, map: null }, planet: ['#ffe05a', '#ff6a2a', '#a81f2a'] },
};

export function backdropSvg(mood) {
  const s = SKY[mood];
  const d = new Defs();
  const cry = mood === 'boss' ? ['#ffd0dc', '#ff4f7b', '#8c1450'] : s.cry;
  let o = `<rect width="1280" height="720" fill="${d.lin(s.sky)}"/>`;
  for (let i = 0; i < (mood === 'day' ? 0 : 70); i++) o += `<circle cx="${(noise(i, 1, 9) * 1280) | 0}" cy="${(noise(i, 2, 9) * 300) | 0}" r="${1 + noise(i, 3, 9) * 2.4}" fill="#fff" opacity=".85"/>`;
  // A shattered moon: the big landmark that says this isn't a normal world.
  let m = '';
  m += ell(960, 150, 96, 96, d.rad(s.planet), { w: 7 });
  m += path('M900 96L952 150L926 210M952 150L1022 142', 'none', { w: 6 });
  for (const [x, y, r] of [[838, 66, 16], [1076, 96, 12], [1090, 230, 18], [824, 214, 10]]) m += blob([[x - r, y], [x, y - r], [x + r, y - r * 0.2], [x + r * 0.4, y + r]], d.rad(s.planet), { w: 5 });
  o += group('translate(-300 -24)', m);
  // Floating islands
  for (const [x, y, sc] of [[210, 170, 1], [560, 110, 0.6]]) {
    o += group(`translate(${x} ${y}) scale(${sc})`, path('M-130 0Q0 -36 130 0Q86 40 44 96Q10 66 -18 110Q-60 60 -130 0Z', d.lin(['#b8a7d0', '#6b5a90']), { w: 7 }) + path('M-138 4Q0 -44 138 4Q60 26 0 22Q-70 26 -138 4Z', d.lin(s.ground), { w: 7 }));
  }
  o += path('M0 380L0 300Q200 240 420 310Q640 250 860 300Q1080 250 1280 310L1280 380Z', s.far, { line: false });
  o += path('M0 430L0 340Q160 300 330 356Q560 300 780 358Q1010 300 1280 350L1280 430Z', d.lin(s.hill), { w: 7 });
  for (const [x, w, h] of [[120, 30, 120], [190, 22, 74], [1120, 34, 138], [1190, 24, 86], [640, 18, 58]]) o += crystal(d, x, 372, w, h, cry);
  o += `<rect y="404" width="1280" height="316" fill="${d.lin(s.ground)}"/>`;
  o += path('M0 404Q320 388 640 404T1280 404', 'none', { stroke: s.hill[1], w: 8 });
  for (let i = 0; i < 46; i++) {
    const x = (noise(i, 5, 2) * 1280) | 0;
    const y = (430 + noise(i, 6, 2) * 280) | 0;
    o += `<path d="M${x} ${y}q4 -20 12 -24q0 12 5 20q6 -14 15 -18q-4 12 3 22z" fill="#fff" opacity=".22"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">${d}${o}</svg>`;
}
