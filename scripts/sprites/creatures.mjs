// The six rescuable creatures, facing right on a 256 canvas. Evolution makes
// each one larger and adds parts, so all three stages read as one family.
import { Defs, INK, blob, box, crystal, ell, eye, group, path, poly, shadow, shine, stroke } from './svg.mjs';

const R = [1, 0.5];

function glimbug(d, st, f) {
  const shell = d.rad(['#b6f59a', '#2fbf7a', '#0f6b4f']);
  const head = d.rad(['#f7f5a0', '#c9c23a', '#6f6a17']);
  let o = '';
  for (const x of [66, 108, 150]) o += poly([[x, 186], [x - 10, 214], [x + 4, 214], [x + 12, 190]], '#3e3546', { w: 6 });
  o += ell(186, 148, 42, 40, head);
  o += stroke([[196, 112], [208, 78], [228, 66]], INK, 7) + ell(230, 62, 11, 11, d.rad(['#fff', '#ffcf3f', '#e08a1a']), { w: 5 });
  o += blob([[34, 150], [56, 92], [116, 70], [176, 94], [190, 150], [168, 192], [108, 200], [50, 192]], shell);
  o += stroke([[114, 74], [110, 198]], '#0f6b4f', 6);
  const spots = [[72, 118, 14], [76, 164, 12], [146, 118, 14], [146, 164, 12], [110, 96, 9], [52, 140, 8]].slice(0, 3 + st);
  for (const [x, y, r] of spots) o += ell(x, y, r, r, d.rad(['#fff7b0', '#ffc531', '#e0851a']), { w: 5 });
  o += eye(d, 178, 146, 17, { look: [0.8, 0], shut: f.hurt }) + eye(d, 212, 148, 14, { look: [0.8, 0], shut: f.hurt });
  o += shine([[54, 126], [68, 100], [96, 86]], 7);
  if (st === 2) o += crystal(d, 110, 76, 15, 42, ['#fff3b0', '#ffc531', '#c26a10']);
  return o;
}

function cinderpup(d, st, f) {
  const fur = d.rad(['#ffe0a0', '#f49a3c', '#b4501e']);
  const flame = d.lin(['#fff0a0', '#ffb030', '#ec4a2c']);
  const legsC = d.lin(['#f4a24a', '#a9501f']);
  let o = '';
  o += path('M60 130Q18 112 26 62Q34 84 46 78Q40 50 62 24Q66 58 84 62Q96 92 84 132Z', flame);
  for (const x of [72, 104, 156, 186]) o += box(x - 12, 160, 24, 56, 10, legsC, { w: 6 });
  for (const x of [72, 104, 156, 186]) o += ell(x, 214, 15, 8, '#fff0d8', { w: 5 });
  o += blob([[56, 138], [72, 106], [136, 98], [190, 110], [204, 148], [178, 180], [90, 182], [62, 172]], fur);
  o += poly([[144, 60], [136, 8], [182, 42]], fur) + poly([[202, 42], [240, 12], [234, 66]], fur);
  o += poly([[150, 48], [146, 22], [172, 42]], '#ff8a5a', { line: false }) + poly([[210, 44], [232, 26], [228, 56]], '#ff8a5a', { line: false });
  o += blob([[132, 92], [150, 50], [192, 38], [234, 54], [244, 100], [222, 134], [176, 142], [144, 128]], fur);
  o += ell(200, 118, 30, 20, '#fff0d8', { w: 5 }) + ell(214, 104, 10, 7, INK, { line: false });
  o += stroke([[196, 124], [206, 130], [220, 124]], INK, 5);
  o += eye(d, 170, 84, 16, { look: [0.8, 0], shut: f.hurt }) + eye(d, 218, 80, 14, { look: [0.8, 0], shut: f.hurt });
  if (st >= 1) for (const [x, y, h] of [[88, 104, 28], [120, 98, 34]]) o += path(`M${x - 13} ${y + 4}Q${x - 12} ${y - h * 0.6} ${x} ${y - h}Q${x + 12} ${y - h * 0.6} ${x + 13} ${y + 4}Z`, flame, { w: 5 });
  if (st === 2) o += box(118, 128, 76, 16, 8, d.lin(['#ffe28a', '#c9852a']), { w: 5 }) + ell(156, 136, 9, 9, '#ff5a4f', { w: 4 });
  return o;
}

function voltnewt(d, st, f) {
  const skin = d.rad(['#b4fff0', '#26d0b8', '#0c7a8c']);
  let o = '';
  o += path('M60 158Q10 150 18 96Q24 66 54 72Q36 84 44 108Q50 128 86 126Z', skin);
  for (const x of [84, 156]) o += box(x - 13, 170, 26, 44, 10, skin, { w: 6 }) + ell(x + 8, 214, 19, 8, '#b4fff0', { w: 5 });
  o += blob([[46, 152], [76, 118], [140, 112], [186, 124], [196, 162], [160, 190], [82, 192]], skin);
  for (const [x, y] of [[92, 138], [120, 132], [148, 136]]) o += ell(x, y, 8, 8, d.rad(['#fffbe0', '#ffe94a', '#e0a11a']), { w: 4 });
  const fx = 138;
  for (const [a, b, c] of [[fx + 14, 70, 116], [fx + 8, 92, 96], [fx + 12, 118, 116]]) o += stroke([[a, b], [a - 26, b - 20 + (c > 100 ? 0 : 6)], [a - 44, b - 8]], INK, 13) + stroke([[a, b], [a - 26, b - 20 + (c > 100 ? 0 : 6)], [a - 44, b - 8]], '#ffcf3f', 6);
  o += blob([[138, 96], [150, 54], [196, 40], [240, 62], [248, 106], [214, 134], [160, 134]], skin);
  o += eye(d, 186, 86, 20, { look: [0.8, 0], shut: f.hurt }) + eye(d, 228, 84, 15, { look: [0.8, 0], shut: f.hurt });
  o += stroke([[192, 118], [214, 124], [238, 114]], INK, 6);
  o += shine([[158, 70], [176, 54], [200, 48]], 6);
  if (st >= 1) o += path('M26 92l-10 -24l22 8l-2 -24l20 28l-16 2z', '#ffe94a', { w: 5 });
  if (st === 2) o += crystal(d, 112, 118, 15, 48, ['#fff8c0', '#ffe94a', '#d0901a']);
  return o;
}

function prismferret(d, st, f) {
  const fur = d.rad(['#f4c8ff', '#b872e6', '#6b2fa8']);
  const shards = ['#d7f3ff', '#6dc4ff', '#3a53e0'];
  let o = '';
  o += blob([[66, 148], [20, 118], [12, 158], [40, 186], [84, 184]], d.rad(['#fff', '#d9a6f5', '#8a4fc2']));
  for (const x of [88, 170]) o += box(x - 12, 170, 24, 44, 10, fur, { w: 6 }) + ell(x + 6, 214, 17, 8, '#f4c8ff', { w: 5 });
  o += blob([[58, 158], [84, 124], [150, 116], [188, 128], [196, 166], [166, 190], [84, 192]], fur);
  for (let i = 0; i <= st + 1; i++) o += crystal(d, 86 + i * 26, 128 - (i % 2) * 4, 12, 34 + st * 8, shards, i - 1);
  o += ell(166, 54, 17, 17, fur) + ell(226, 56, 15, 15, fur);
  o += ell(166, 54, 8, 8, '#ffb3cf', { line: false }) + ell(226, 56, 7, 7, '#ffb3cf', { line: false });
  o += blob([[146, 100], [156, 58], [196, 44], [238, 60], [246, 102], [222, 132], [168, 132]], fur);
  o += ell(204, 114, 25, 15, '#fff0fb', { w: 5 }) + ell(214, 104, 7, 5, INK, { line: false });
  o += eye(d, 178, 84, 15, { look: [0.8, 0], shut: f.hurt }) + eye(d, 222, 82, 13, { look: [0.8, 0], shut: f.hurt });
  o += shine([[160, 72], [176, 58], [196, 54]], 6);
  return o;
}

function shiftling(d, st, f) {
  const skin = d.rad(['#ffd7e2', '#f26a93', '#a32a66']);
  let o = '';
  o += path('M70 176Q18 196 14 152Q12 118 46 118Q70 120 66 146Q62 164 44 156Q32 150 40 138', 'none', { stroke: INK, w: 26 });
  o += path('M70 176Q18 196 14 152Q12 118 46 118Q70 120 66 146Q62 164 44 156Q32 150 40 138', 'none', { stroke: '#f26a93', w: 13 });
  for (const x of [98, 158]) o += box(x - 12, 180, 24, 36, 10, skin, { w: 6 }) + ell(x + 6, 216, 17, 7, '#ffd7e2', { w: 5 });
  o += blob([[64, 140], [84, 88], [136, 68], [192, 84], [212, 138], [190, 186], [128, 198], [80, 186]], skin);
  o += poly([[98, 80], [136, 16 - st * 6], [176, 76]], d.lin(['#ff6aa0', '#b81f6a']));
  for (const [x, y] of [[92, 130], [118, 158], [148, 172]]) o += ell(x, y, 10, 7, '#5bd8a6', { w: 4, opacity: 0.9 });
  o += ell(166, 124, 36, 36, d.rad(['#fbffb0', '#c7e23a', '#6f9a1a']));
  o += f.hurt ? stroke([[150, 110], [182, 138]], INK, 8) + stroke([[182, 110], [150, 138]], INK, 8) : ell(178, 124, 17, 19, INK, { line: false }) + ell(172, 116, 6, 6, '#fff', { line: false });
  o += stroke([[196, 172], [212, 164]], INK, 6);
  o += shine([[84, 126], [94, 100], [116, 88]], 7);
  if (st === 2) o += crystal(d, 136, 26, 13, 26, ['#d7fff4', '#30e1b9', '#0b8a8f']);
  return o;
}

function orbsnail(d, st, f) {
  const foot = d.lin(['#fff3a6', '#d5c23a', '#8f8a20'], 90);
  const orb = d.rad(['#e8f6ff', '#6d8fff', '#2c2f96']);
  let o = '';
  o += path('M18 212Q24 188 62 186L170 186Q188 150 190 118Q190 96 214 96Q240 96 240 122Q240 150 222 186Q212 214 180 216L34 218Q18 218 18 212Z', foot);
  for (const s of [-1, 1]) {
    o += stroke([[214 + s * 8, 100], [214 + s * 14, 60]], INK, 8) + ell(214 + s * 15, 56, 11, 11, d.rad(['#fff', '#ffcf3f', '#e08a1a']), { w: 5 });
  }
  o += eye(d, 202, 126, 13, { look: [0.8, 0], shut: f.hurt }) + eye(d, 228, 126, 11, { look: [0.8, 0], shut: f.hurt });
  o += stroke([[206, 150], [216, 156], [228, 150]], INK, 5);
  o += ell(98, 122, 78, 78, orb, { w: 7 });
  o += stroke([[98, 124], [118, 116], [122, 92], [98, 76], [66, 88], [54, 122], [70, 160], [112, 170], [150, 146], [160, 112]], '#d7e6ff', 5, { opacity: 0.8 });
  o += ell(98, 122, 20, 20, d.rad(['#fff', '#8ff8e2', '#0eaf9b']), { w: 5 });
  o += shine([[40, 100], [52, 72], [80, 58]], 8);
  if (st >= 1) o += crystal(d, 98, 50, 15, 22 + st * 12, ['#d7fff4', '#30e1b9', '#0b8a8f']);
  if (st === 2) o += crystal(d, 150, 72, 10, 26, ['#d7fff4', '#30e1b9', '#0b8a8f'], 8) + crystal(d, 44, 80, 10, 24, ['#d7fff4', '#30e1b9', '#0b8a8f'], -8);
  return o;
}

const SPECIES = { bitbug: glimbug, datapup: cinderpup, 'neuron-newt': voltnewt, 'format-ferret': prismferret, 'role-chameleon': shiftling, 'step-snail': orbsnail };
export const SPECIES_IDS = Object.keys(SPECIES);

/** Rows: idle (4 frames), hurt (1). */
export function creatureSheet(id, stage) {
  const d = new Defs();
  const size = 256;
  const s = [0.72, 0.86, 1][stage];
  const pose = (t, hurt) => {
    const base = 232;
    const sy = s * (1 - t * 0.035);
    const sx = s * (1 + t * 0.022);
    return shadow(128, 234, 92 * s, 12) + group(`translate(128 ${base}) rotate(${hurt ? -6 : 0}) scale(${sx} ${sy}) translate(-128 -${216})`, SPECIES[id](d, stage, { hurt }));
  };
  return { defs: d, size, rows: [[0, ...R, 1].map((t) => pose(t === 1 ? 1 : t, false)).slice(0, 4), [pose(0, true)]] };
}
