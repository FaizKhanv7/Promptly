// The explorer, drawn in stackable layers so outfits show in game: body,
// jacket, head, hat and tool. World frames are 160x240 (down, up, side, four
// walk frames each); battle poses are 240x360 (idle, cast, hurt).
import { Defs, INK, blob, box, ell, eye, group, path, poly, stroke } from './svg.mjs';

const SKIN = ['#ffd9bd', '#f2a97d', '#c9754f'];
const PANTS = ['#4a5bb0', '#2b3070'];
const BOOT = ['#a9714a', '#5e3926'];
const HAIR = ['#6b3b2a', '#3a1f1c'];

function hexShade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => mix(v).toString(16).padStart(2, '0')).join('')}`;
}
export const ramp = (hex) => [hexShade(hex, 0.45), hex, hexShade(hex, -0.42)];

const WALK = [0, 1, 0, -1];

function worldPose(dir, i) {
  const swing = WALK[i];
  return { dir, swing, bob: i % 2 ? -4 : 0 };
}

// ── World layers ─────────────────────────────────────────────────────────
function bodyWorld(d, { dir, swing, bob }) {
  const pants = d.lin(PANTS);
  const boot = d.lin(BOOT);
  let o = ell(80, 232, 42, 7, '#000', { line: false, opacity: 0.22 });
  if (dir === 'side') {
    const leg = (dx, c) => box(68 + dx, 168 + bob, 26, 46, 10, c, { w: 6 }) + box(66 + dx, 208 + bob * 0.3, 40, 22, 9, boot, { w: 6 });
    return o + leg(-swing * 16, d.lin(['#39437f', '#20244f'])) + leg(swing * 16, pants);
  }
  const leg = (x, dy) => box(x - 15, 168 + bob, 30, 46 - dy, 11, pants, { w: 6 }) + box(x - 19, 206 + bob * 0.3 - dy, 38, 24, 10, boot, { w: 6 });
  o += leg(58, Math.max(0, swing) * 8) + leg(102, Math.max(0, -swing) * 8);
  return o;
}

function jacketWorld(d, { dir, swing, bob }, c) {
  const main = d.lin([c[0], c[1], c[2]]);
  const y = bob;
  if (dir === 'side') {
    return blob([[50, 128 + y], [84, 112 + y], [116, 124 + y], [120, 182 + y], [50, 186 + y]], main) +
      group(`rotate(${swing * 18} 84 130)`, box(70, 126 + y, 26, 60, 12, d.lin([c[0], c[1]]), { w: 6 }) + ell(83, 192 + y, 12, 11, SKIN[0], { w: 5 }));
  }
  const arm = (x, s) => box(x - 12, 130 + y + s * 5, 24, 54, 12, main, { w: 6 }) + ell(x, 190 + y + s * 5, 12, 11, SKIN[0], { w: 5 });
  return arm(32, swing) + arm(128, -swing) + blob([[40, 134 + y], [80, 116 + y], [120, 134 + y], [124, 184 + y], [80, 192 + y], [36, 184 + y]], main) +
    (dir === 'down' ? stroke([[80, 130 + y], [80, 188 + y]], c[2], 5) + box(92, 150 + y, 18, 16, 3, c[2], { line: false, opacity: 0.6 }) : '');
}

function headWorld(d, { dir, bob }, blink) {
  const y = bob;
  const skin = d.rad([SKIN[0], SKIN[1], SKIN[2]], 0.4, 0.3, 0.9);
  const hair = d.rad(['#a0603f', HAIR[0], HAIR[1]]);
  const pack = d.lin(['#e7b878', '#a96a35']);
  const scarf = d.lin(['#ff8a5a', '#d63a2c']);
  if (dir === 'up') {
    return box(46, 116 + y, 68, 62, 16, pack, { w: 6 }) + box(46, 138 + y, 68, 8, 3, '#7a4a28', { line: false }) +
      ell(80, 156 + y, 10, 10, d.rad(['#fff', '#ffcf3f', '#e08a1a']), { w: 5 }) +
      blob([[42, 112 + y], [80, 100 + y], [118, 112 + y], [112, 126 + y], [48, 126 + y]], scarf) +
      blob([[22, 72 + y], [36, 26 + y], [80, 12 + y], [124, 26 + y], [138, 72 + y], [120, 112 + y], [80, 120 + y], [40, 112 + y]], hair);
  }
  if (dir === 'side') {
    return box(24, 124 + y, 32, 56, 12, pack, { w: 6 }) + ell(36, 150 + y, 8, 8, d.rad(['#fff', '#ffcf3f', '#e08a1a']), { w: 4 }) +
      blob([[48, 112 + y], [84, 102 + y], [118, 112 + y], [112, 128 + y], [50, 128 + y]], scarf) + poly([[50, 112 + y], [16, 126 + y], [24, 146 + y], [54, 126 + y]], scarf, { w: 6 }) +
      blob([[24, 72 + y], [38, 26 + y], [84, 12 + y], [130, 28 + y], [142, 72 + y], [124, 112 + y], [80, 120 + y], [40, 112 + y]], hair) +
      blob([[72, 46 + y], [120, 40 + y], [146, 62 + y], [140, 100 + y], [116, 116 + y], [84, 112 + y], [68, 84 + y]], skin) +
      path(`M60 22Q112 8 142 44Q118 40 100 54Q90 44 74 62Q64 48 60 22Z`, hair) +
      (blink ? stroke([[110, 74 + y], [126, 74 + y]], INK, 5) : eye(d, 118, 76 + y, 11, { look: [0.8, 0], w: 4 })) +
      ell(100, 98 + y, 8, 5, '#ff9a8a', { line: false, opacity: 0.6 }) + stroke([[116, 100 + y], [128, 98 + y]], INK, 4);
  }
  return blob([[42, 110 + y], [80, 100 + y], [118, 110 + y], [114, 128 + y], [46, 128 + y]], scarf) +
    blob([[20, 72 + y], [34, 26 + y], [80, 12 + y], [126, 26 + y], [140, 72 + y], [122, 112 + y], [80, 120 + y], [38, 112 + y]], hair) +
    blob([[32, 74 + y], [46, 48 + y], [80, 42 + y], [114, 48 + y], [128, 74 + y], [112, 108 + y], [80, 116 + y], [48, 108 + y]], skin) +
    path(`M30 66Q42 20 80 16Q118 20 130 66Q112 44 96 54Q84 40 66 54Q46 44 30 66Z`, hair) +
    (blink ? stroke([[50, 78 + y], [64, 78 + y]], INK, 5) + stroke([[96, 78 + y], [110, 78 + y]], INK, 5) : eye(d, 58, 78 + y, 11, { w: 4 }) + eye(d, 102, 78 + y, 11, { w: 4 })) +
    ell(44, 94 + y, 8, 5, '#ff9a8a', { line: false, opacity: 0.6 }) + ell(116, 94 + y, 8, 5, '#ff9a8a', { line: false, opacity: 0.6 }) +
    stroke([[72, 100 + y], [80, 104 + y], [88, 100 + y]], INK, 4);
}

function hatArt(d, id, color, dir, y) {
  const c = ramp(color);
  const main = d.lin(c);
  const side = dir === 'side';
  const cx = side ? 86 : 80;
  switch (id) {
    case 'hat-crown':
      return poly([[cx - 42, 44 + y], [cx - 48, -2 + y], [cx - 22, 20 + y], [cx, -8 + y], [cx + 22, 20 + y], [cx + 48, -2 + y], [cx + 42, 44 + y]], d.lin(['#fff0a8', '#ffc531', '#c26a10']), { w: 6 }) +
        (dir === 'up' ? '' : ell(cx, 30 + y, 8, 8, d.rad(['#fff', '#74f0ff', '#1e9bd0']), { w: 4 }) + ell(cx - 28, 32 + y, 5, 5, '#ff5a7a', { w: 3 }) + ell(cx + 28, 32 + y, 5, 5, '#ff5a7a', { w: 3 }));
    case 'hat-beanie':
      return path(`M${cx - 54} 54Q${cx - 54} ${6 + y} ${cx} ${4 + y}Q${cx + 54} ${6 + y} ${cx + 54} 54Z`, main, { w: 6 }) + box(cx - 58, 44 + y, 116, 22, 10, d.lin([c[1], c[2]]), { w: 6 }) + ell(cx, 2 + y, 14, 14, d.rad(['#fff', c[0], c[1]]), { w: 5 });
    case 'hat-hood':
      return path(`M${cx - 62} 100Q${cx - 74} ${8 + y} ${cx} ${2 + y}Q${cx + 74} ${8 + y} ${cx + 62} 100Q${cx + 44} ${40 + y} ${cx} ${36 + y}Q${cx - 44} ${40 + y} ${cx - 62} 100Z`, main, { w: 6 });
    case 'hat-jester':
      return path(`M${cx - 50} 56Q${cx - 66} ${18 + y} ${cx - 86} ${30 + y}Q${cx - 44} ${-12 + y} ${cx} ${6 + y}Q${cx + 44} ${-12 + y} ${cx + 86} ${30 + y}Q${cx + 66} ${18 + y} ${cx + 50} 56Z`, main, { w: 6 }) + ell(cx - 86, 34 + y, 9, 9, '#ffcf3f', { w: 4 }) + ell(cx + 86, 34 + y, 9, 9, '#ffcf3f', { w: 4 });
    default: // Explorer goggles
      if (dir === 'up') return box(cx - 58, 34 + y, 116, 14, 6, '#4a3a55', { w: 6 });
      return box(cx - 58, 30 + y, 116, 13, 6, '#4a3a55', { w: 6 }) + ell(side ? cx + 22 : cx - 22, 34 + y, 18, 16, d.rad(['#fff4b0', '#ffb030', '#c9551e']), { w: 6 }) + (side ? '' : ell(cx + 22, 34 + y, 18, 16, d.rad(['#fff4b0', '#ffb030', '#c9551e']), { w: 6 }));
  }
}

function toolWorld(d, { dir, swing, bob }, color) {
  const c = ramp(color);
  if (dir === 'up') return '';
  const x = dir === 'side' ? 90 + swing * 12 : 132;
  const y = 192 + bob + (dir === 'side' ? 0 : swing * -5);
  return stroke([[x, y], [x, y + 10]], '#5a5570', 4) + box(x - 9, y + 8, 18, 20, 5, d.rad(['#fff', c[0], c[1]], 0.5, 0.4, 0.8), { w: 5 });
}

// ── Battle layers ────────────────────────────────────────────────────────
function battlePose(pose, i) {
  return { pose, t: pose === 'idle' ? [0, 0.5, 1, 0.5][i] : 0, lift: pose === 'cast' ? (i ? 1 : 0.6) : 0, hurt: pose === 'hurt' };
}
const bodyY = (p) => p.t * 3;

function bodyBattle(d, p) {
  const pants = d.lin(PANTS);
  const boot = d.lin(BOOT);
  const pack = d.lin(['#e7b878', '#a96a35']);
  const leg = (x) => box(x - 22, 244, 44, 84, 16, pants, { w: 7 }) + box(x - 28, 312, 56, 34, 13, boot, { w: 7 });
  const y = bodyY(p);
  return ell(120, 346, 92, 11, '#000', { line: false, opacity: 0.22 }) +
    box(24, 150 + y, 62, 96, 18, pack, { w: 7 }) + box(24, 188 + y, 62, 10, 3, '#7a4a28', { line: false }) + ell(46, 150 + y, 18, 18, d.rad(['#fff', '#ffcf3f', '#e08a1a']), { w: 6 }) +
    leg(92) + leg(150);
}

function jacketBattle(d, p, c) {
  const main = d.lin([c[0], c[1], c[2]]);
  const y = bodyY(p);
  const back = box(46, 170 + y, 42, 100, 20, main, { w: 7 }) + ell(66, 276 + y, 20, 18, SKIN[0], { w: 6 });
  const torso = blob([[60, 178 + y], [120, 148 + y], [182, 178 + y], [188, 262 + y], [120, 274 + y], [54, 262 + y]], main) + stroke([[120, 164 + y], [120, 270 + y]], c[2], 6) + box(136, 214 + y, 30, 24, 4, c[2], { line: false, opacity: 0.6 });
  const front = p.lift
    ? group(`rotate(${-82 * p.lift} 170 186)`, box(150, 176 + y, 42, 92, 20, main, { w: 7 }) + ell(171, 272 + y, 20, 18, SKIN[0], { w: 6 }))
    : box(150, 174 + y, 42, 96, 20, main, { w: 7 }) + ell(171, 276 + y, 20, 18, SKIN[0], { w: 6 });
  return back + torso + front;
}

function headBattle(d, p) {
  const skin = d.rad([SKIN[0], SKIN[1], SKIN[2]], 0.4, 0.3, 0.9);
  const hair = d.rad(['#a0603f', HAIR[0], HAIR[1]]);
  const y = bodyY(p);
  const scarf = d.lin(['#ff8a5a', '#d63a2c']);
  return group(`translate(0 ${y})`,
    blob([[70, 158], [120, 142], [172, 158], [166, 182], [76, 182]], scarf) + poly([[80, 170], [44, 192], [58, 222], [92, 184]], scarf, { w: 6 }) +
    blob([[32, 92], [52, 34], [120, 14], [188, 34], [208, 92], [184, 146], [120, 160], [56, 146]], hair) +
    blob([[62, 96], [78, 60], [134, 52], [190, 62], [206, 96], [186, 138], [136, 152], [84, 140]], skin) +
    path('M56 96Q68 28 130 22Q196 28 208 92Q180 62 158 76Q140 54 112 74Q84 60 56 96Z', hair) +
    (p.hurt ? stroke([[92, 96], [116, 112]], INK, 7) + stroke([[116, 96], [92, 112]], INK, 7) + stroke([[156, 96], [180, 112]], INK, 7) + stroke([[180, 96], [156, 112]], INK, 7) : eye(d, 104, 104, 17, { look: [0.7, 0], w: 5 }) + eye(d, 168, 104, 17, { look: [0.7, 0], w: 5 })) +
    ell(84, 126, 12, 7, '#ff9a8a', { line: false, opacity: 0.6 }) + ell(190, 124, 11, 7, '#ff9a8a', { line: false, opacity: 0.6 }) +
    (p.hurt ? ell(136, 134, 10, 7, '#8a2f2c', { w: 4 }) : stroke([[124, 132], [138, 138], [152, 131]], INK, 5)));
}

function hatBattle(d, id, color, p) {
  // World hats are drawn on a 160-wide head. Battle heads are 1.45x larger and sit a little right.
  return group(`translate(${15 + (id === 'hat-pointy' ? 8 : 0)} ${-2 + bodyY(p)}) scale(1.5)`, hatArt(d, id, color, 'down', 0));
}

function toolBattle(d, p, color) {
  const c = ramp(color);
  const y = bodyY(p);
  const x = p.lift ? 216 : 172;
  const yy = p.lift ? 176 : 286;
  return stroke([[x, yy + y], [x, yy + 12 + y]], '#5a5570', 5) + box(x - 14, yy + 10 + y, 28, 32, 8, d.rad(['#fff', c[0], c[1]], 0.5, 0.4, 0.8), { w: 6 }) +
    (p.lift ? ell(x, yy + 26 + y, 34 * p.lift, 34 * p.lift, c[0], { line: false, opacity: 0.45 }) : '');
}

// ── Sheets ───────────────────────────────────────────────────────────────
const WORLD_DIRS = ['down', 'up', 'side'];

function worldSheet(draw) {
  const d = new Defs();
  return { defs: d, fw: 160, fh: 240, rows: WORLD_DIRS.map((dir) => [0, 1, 2, 3].map((i) => draw(d, worldPose(dir, i)))) };
}
function battleSheet(draw) {
  const d = new Defs();
  const rows = [[0, 1, 2, 3].map((i) => draw(d, battlePose('idle', i))), [0, 1].map((i) => draw(d, battlePose('cast', i))), [draw(d, battlePose('hurt', 0))]];
  return { defs: d, fw: 240, fh: 360, rows };
}

export const layerSheets = {
  world: {
    body: () => worldSheet(bodyWorld),
    head: () => worldSheet((d, p) => headWorld(d, p, false)),
    jacket: (color) => worldSheet((d, p) => jacketWorld(d, p, ramp(color))),
    hat: (id, color) => worldSheet((d, p) => hatArt(d, id, color, p.dir, p.bob)),
    tool: (color) => worldSheet((d, p) => toolWorld(d, p, color)),
  },
  battle: {
    body: () => battleSheet(bodyBattle),
    head: () => battleSheet(headBattle),
    jacket: (color) => battleSheet((d, p) => jacketBattle(d, p, ramp(color))),
    hat: (id, color) => battleSheet((d, p) => hatBattle(d, id, color, p)),
    tool: (color) => battleSheet((d, p) => toolBattle(d, p, color)),
  },
};
