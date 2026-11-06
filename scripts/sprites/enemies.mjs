// The eleven drifters. Each is its own creature with its own silhouette.
// All face left, toward the player. Regulars draw on a 256 canvas and the two
// big fights on 384. `f` is the frame: bob and squash for idle, a forward
// lunge and open mouth for attack, shut eyes for hurt.
import { Defs, INK, blob, box, crystal, ell, eye, group, path, poly, shadow, shine, stroke, curve } from './svg.mjs';

const look = [-0.8, 0.2];

function murkBlob(d, f) {
  const s = f.squash;
  const body = d.rad(['#d9a7f5', '#9150d6', '#4d2391']);
  const drip = d.lin(['#9150d6', '#5a2aa8']);
  let o = shadow(128, 234, 104, 14);
  o += blob([[34, 226], [28 - s * 4, 170], [52, 104 + s * 4], [100, 66 + s * 6], [162, 62 + s * 6], [212, 104 + s * 4], [230 + s * 4, 170], [224, 226], [190, 236], [168, 222], [146, 238], [112, 224], [84, 238], [58, 224]], body);
  o += crystal(d, 74, 94 + s * 5, 15, 40, ['#ffd0dc', '#ff5f8f', '#a81f5e'], -10) + crystal(d, 132, 74 + s * 6, 19, 52, ['#ffd0dc', '#ff5f8f', '#a81f5e'], 4) + crystal(d, 186, 98 + s * 5, 14, 36, ['#ffd0dc', '#ff5f8f', '#a81f5e'], 10);
  o += blob([[64, 226], [72, 204], [92, 216], [88, 238]], drip, { w: 0, line: false, opacity: 0.6 });
  o += eye(d, 88, 146, 27, { look, shut: f.hurt }) + eye(d, 158, 146, 27, { look, shut: f.hurt });
  o += f.open ? ell(122, 196, 34, 20, '#2b0f3f', { w: 6 }) + poly([[98, 186], [108, 202], [118, 182]], '#fff', { w: 3 }) + poly([[126, 180], [138, 200], [148, 184]], '#fff', { w: 3 })
    : stroke([[92, 192], [120, 202], [152, 190]], INK, 7);
  o += shine([[52, 150], [62, 118], [90, 94]], 9);
  return o;
}

function mireJelly(d, f) {
  const sway = f.t * 8;
  let o = shadow(128, 240, 66, 9);
  const skirt = d.lin(['#37e6c6', '#1a8fb5']);
  for (const [x, l, c] of [[66, 96, -14], [94, 118, 8], [122, 104, -10], [150, 122, 10], [178, 98, -8], [204, 84, 12]]) {
    o += path(curve([[x, 118], [x + c + sway, 118 + l * 0.45], [x - c - sway, 118 + l * 0.8], [x + c * 0.6, 118 + l]], false), 'none', { stroke: '#2a2030', w: 19 });
    o += path(curve([[x, 118], [x + c + sway, 118 + l * 0.45], [x - c - sway, 118 + l * 0.8], [x + c * 0.6, 118 + l]], false), 'none', { stroke: skirt, w: 11 });
  }
  const bell = d.rad(['#e4fff6', '#5ff0d0', '#1d9dc0'], 0.38, 0.28, 0.8);
  o += path(curve([[30, 128], [38, 70], [84, 30], [130, 22], [180, 30], [224, 72], [232, 128], [206, 142], [176, 130], [148, 144], [118, 130], [88, 144], [58, 130]]), bell);
  for (const [x, y, r] of [[70, 74, 10], [188, 66, 13], [150, 42, 8], [208, 104, 7]]) o += ell(x, y, r, r, '#ffe36e', { w: 4 });
  o += eye(d, 100, 92, 22, { look, shut: f.hurt }) + eye(d, 156, 92, 22, { look, shut: f.hurt });
  o += f.open ? ell(128, 124, 16, 11, '#0c4a63', { w: 5 }) : stroke([[116, 122], [128, 128], [142, 122]], INK, 6);
  o += shine([[52, 92], [66, 58], [96, 42]], 9);
  return o;
}

function shardHopper(d, f) {
  const G = ['#fff3b0', '#ffc531', '#c26a10'];
  const stone = d.lin(['#a79fc0', '#5d5478']);
  let o = shadow(128, 238, 92, 12);
  for (const [x, w] of [[74, 34], [150, 34]]) o += box(x, 192, w, 42, 14, stone);
  o += box(58, 226, 58, 14, 7, '#3c3454') + box(134, 226, 58, 14, 7, '#3c3454');
  o += poly([[36, 192], [52, 92], [120, 64], [204, 86], [226, 190], [168, 216], [84, 216]], d.lin(['#8d84aa', '#463d60']));
  o += poly([[36, 192], [52, 92], [120, 64], [112, 216], [84, 216]], d.lin(['#b9b1cf', '#6d6389']), { w: 0, line: false, opacity: 0.8 });
  o += crystal(d, 74, 94, 21, 62, G, -10) + crystal(d, 128, 74, 27, 70, G, 2) + crystal(d, 186, 92, 21, 58, G, 12);
  o += eye(d, 92, 136, 22, { look, shut: f.hurt, white: '#fff6c9' }) + eye(d, 152, 138, 22, { look, shut: f.hurt, white: '#fff6c9' });
  o += f.open ? poly([[94, 172], [156, 172], [146, 198], [104, 198]], '#2b1a36', { w: 6 }) + poly([[104, 173], [114, 188], [124, 173]], '#fff', { w: 3 }) + poly([[128, 173], [138, 188], [148, 173]], '#fff', { w: 3 })
    : stroke([[100, 182], [124, 176], [150, 184]], INK, 7);
  return o;
}

function scrapCrab(d, f) {
  const shell = d.rad(['#ffc47a', '#e0792f', '#8f3d22']);
  const metal = d.lin(['#dfe7ee', '#7f8ea3']);
  const dark = d.lin(['#5a5570', '#2f2a3e']);
  const lift = f.open ? 12 : f.t * 4;
  let o = shadow(128, 240, 104, 13);
  for (const s of [-1, 1]) {
    const X = (v) => 128 + s * v;
    o += poly([[X(52), 170], [X(95), 186], [X(106), 231], [X(95), 231], [X(82), 196], [X(44), 186]], dark, { w: 6 });
    o += poly([[X(43), 186], [X(76), 210], [X(78), 236], [X(67), 236], [X(61), 216], [X(33), 200]], dark, { w: 6 });
    o += poly([[X(63), 134], [X(92), 118], [X(90), 90], [X(66), 91], [X(64), 110], [X(44), 118]], shell, { w: 6 });
    o += group(`translate(0 ${-lift})`, path(`M${X(114)} 75Q${X(115)} 33 ${X(76)} 23L${X(86)} 59L${X(62)} 33Q${X(46)} 65 ${X(69)} 91Q${X(97)} 104 ${X(114)} 75Z`, shell, { w: 6 }));
  }
  o += blob([[43, 165], [50, 110], [128, 94], [206, 110], [213, 165], [195, 206], [128, 212], [61, 206]], shell, { w: 7 });
  o += poly([[60, 131], [106, 122], [111, 153], [67, 161]], metal, { w: 5 }) + poly([[146, 122], [196, 132], [189, 162], [143, 153]], metal, { w: 5 }) + poly([[108, 101], [150, 100], [148, 126], [111, 128]], dark, { w: 5 });
  for (const [x, y] of [[67, 137], [101, 131], [105, 148], [73, 155], [151, 131], [187, 139], [183, 156], [149, 148]]) o += ell(x, y, 2.5, 2.5, INK, { line: false });
  const gape = f.open ? 12 : 0;
  o += blob([[56, 172 - gape / 2], [128, 150 - gape], [200, 172 - gape / 2], [198, 202 + gape / 2], [128, 205 + gape], [58, 202 + gape / 2]], dark, { w: 6 });
  for (const x of [75, 98, 123, 148, 171]) o += poly([[x - 10, 167 - gape * 0.7], [x, 192 - gape * 0.3], [x + 10, 165 - gape * 0.7]], '#fff', { w: 4 });
  for (const x of [93, 163]) o += stroke([[x, 98], [x + (x < 128 ? -5 : 5), 65]], INK, 9);
  o += eye(d, 86, 53, 22, { look, shut: f.hurt, white: d.rad(['#fffbe0', '#f6c945']) }) + eye(d, 170, 53, 22, { look, shut: f.hurt, white: d.rad(['#fffbe0', '#f6c945']) });
  o += shine([[52, 140], [60, 118], [85, 107]], 5);
  return o;
}

function rustGremlin(d, f) {
  const skin = d.rad(['#b9ec7a', '#5fae48', '#2c6b3c']);
  const wrap = d.lin(['#b98352', '#6e4630']);
  const raise = f.open ? -30 : 0;
  let o = shadow(128, 240, 78, 11);
  o += box(84, 188, 30, 46, 12, skin) + box(142, 188, 30, 46, 12, skin);
  o += path('M72 240Q72 222 96 222L120 222L120 240Z', '#54402f', { w: 6 }) + path('M136 240L136 222L160 222Q186 222 186 240Z', '#54402f', { w: 6 });
  o += group(`rotate(${raise} 58 150)`, poly([[58, 156], [28, 130], [20, 86], [32, 86], [42, 116], [70, 136]], skin, { w: 6 }) + poly([[12, 92], [38, 62], [48, 70], [34, 96]], d.lin(['#d7dde6', '#7c889b']), { w: 6 }) + path('M50 56Q40 36 22 40L34 56L24 70Q42 74 50 56Z', d.lin(['#d7dde6', '#7c889b']), { w: 6 }));
  o += blob([[66, 140], [86, 122], [170, 122], [190, 140], [186, 198], [128, 208], [70, 198]], wrap);
  o += poly([[192, 148], [228, 170], [228, 186], [188, 170]], skin, { w: 6 });
  o += stroke([[80, 160], [176, 166]], '#3f2b22', 8) + box(116, 154, 24, 22, 4, '#e9bb4a', { w: 5 });
  o += poly([[58, 72], [8, 28], [24, 80], [52, 108]], skin) + poly([[200, 72], [248, 28], [232, 80], [204, 108]], skin);
  o += poly([[50, 74], [24, 50], [36, 80]], '#f5a9b8', { line: false }) + poly([[208, 74], [232, 50], [220, 80]], '#f5a9b8', { line: false });
  o += blob([[50, 90], [66, 40], [128, 24], [190, 40], [206, 90], [182, 130], [128, 142], [74, 130]], skin);
  o += eye(d, 98, 80, 25, { look, shut: f.hurt, white: '#fff58c' }) + eye(d, 160, 80, 25, { look, shut: f.hurt, white: '#fff58c' });
  o += ell(128, 106, 6, 4, '#2c6b3c', { line: false });
  o += f.open ? ell(124, 124, 28, 14, '#3a1420', { w: 6 }) + poly([[102, 116], [112, 130], [122, 113]], '#fff', { w: 3 }) : stroke([[100, 122], [128, 128], [158, 120]], INK, 7) + poly([[108, 124], [114, 136], [121, 126]], '#fff', { w: 3 }) + poly([[138, 126], [145, 136], [150, 123]], '#fff', { w: 3 });
  o += shine([[70, 76], [78, 54], [100, 42]], 7);
  return o;
}

function surgeBot(d, f) {
  const hull = d.lin(['#fff3cf', '#f3c14b', '#b76b1e']);
  const arc = f.open ? 1 : (f.i % 2 ? 0.75 : 0.5);
  let o = shadow(128, 240, 66, 11);
  o += ell(128, 212, 28, 28, d.rad(['#6b6680', '#2f2a3e'], 0.4, 0.3, 0.9)) + ell(128, 212, 11, 11, '#c7ced8', { w: 5 });
  o += poly([[110, 180], [146, 180], [150, 202], [106, 202]], '#5d5875', { w: 6 });
  o += blob([[58, 108], [80, 74], [176, 74], [198, 108], [190, 170], [128, 188], [66, 170]], hull);
  o += box(78, 96, 100, 50, 24, '#27364d', { w: 6 });
  if (f.hurt) o += stroke([[96, 110], [114, 128]], '#ff5a4f', 7) + stroke([[114, 110], [96, 128]], '#ff5a4f', 7) + stroke([[142, 110], [160, 128]], '#ff5a4f', 7) + stroke([[160, 110], [142, 128]], '#ff5a4f', 7);
  else o += ell(106, 120, 13, 13, '#74f0ff', { line: false }) + ell(150, 120, 13, 13, '#74f0ff', { line: false }) + ell(102, 116, 5, 5, '#fff', { line: false }) + ell(146, 116, 5, 5, '#fff', { line: false });
  o += f.open ? stroke([[92, 158], [128, 170], [164, 158]], INK, 9) : box(106, 152, 44, 10, 5, INK, { line: false });
  // Tesla mast
  o += box(120, 46, 16, 32, 4, '#7d7a92', { w: 6 });
  o += ell(128, 34, 19, 19, d.rad(['#ffffff', '#74f0ff', '#2a8fe0']));
  // Coil arms with sparks
  for (const s of [-1, 1]) {
    const X = (v) => 128 + s * v;
    o += stroke([[X(66), 124], [X(92), 116], [X(104), 96]], INK, 15) + stroke([[X(66), 124], [X(92), 116], [X(104), 96]], '#f3c14b', 7);
    o += ell(X(106), 88, 13, 13, d.rad(['#fff', '#74f0ff', '#2a8fe0']));
    o += path(`M${X(112)} 66L${X(102)} 48L${X(118)} 44L${X(106)} 22`, 'none', { stroke: '#ffe94a', w: 6, opacity: arc });
  }
  return o;
}

function staticWisp(d, f) {
  const flame = d.lin(['#fdf9a8', '#58c7ff', '#3a53e0']);
  const y = -f.t * 10;
  let o = shadow(128, 240, 56, 9);
  let b = blob([[128, 18], [146, 54], [176, 40], [176, 80], [208, 76], [212, 126], [196, 180], [172, 200], [150, 226], [130, 204], [106, 232], [84, 200], [60, 184], [44, 130], [50, 80], [82, 86], [86, 44], [112, 58]], flame);
  b += blob([[128, 76], [162, 104], [170, 152], [128, 192], [86, 152], [94, 104]], d.rad(['#fff', '#b6e8ff', '#7cc4ff'], 0.5, 0.4, 0.8), { line: false, opacity: 0.9 });
  b += eye(d, 100, 128, 22, { look, shut: f.hurt, pupil: '#1c2a6b' }) + eye(d, 156, 128, 22, { look, shut: f.hurt, pupil: '#1c2a6b' });
  b += f.open ? ell(126, 170, 18, 13, '#1c2a6b', { w: 5 }) : stroke([[104, 168], [116, 160], [128, 170], [140, 160], [152, 168]], '#1c2a6b', 6);
  for (const [x, yy] of [[34, 56], [222, 42], [22, 164], [234, 176]]) b += path(`M${x} ${yy}l-12 16l10 2l-8 16l20 -22l-10 -2l8 -14z`, '#ffe94a', { w: 4 });
  return o + group(`translate(0 ${y})`, b);
}

function hissSerpent(d, f) {
  const sc = d.rad(['#ffd98f', '#ee7a2e', '#a32a3a'], 0.3, 0.25, 0.9);
  const belly = d.lin(['#fff2c0', '#ffd27a']);
  const head = f.open ? -14 : f.t * 4;
  let o = shadow(128, 240, 100, 12);
  o += ell(150, 206, 76, 32, sc) + ell(164, 170, 58, 28, sc);
  for (const [x, y] of [[92, 206], [120, 222], [160, 228], [200, 214], [218, 190], [128, 178], [168, 150]]) o += ell(x, y, 9, 6, '#a32a3a', { line: false, opacity: 0.6 });
  o += group(`translate(${head} 0)`,
    path(curve([[178, 160], [168, 104], [120, 90], [108, 118], [130, 126], [130, 168]]), sc) +
    path('M138 170Q150 128 124 102', 'none', { stroke: '#2a2030', w: 16 }) + path('M138 170Q150 128 124 102', 'none', { stroke: belly, w: 8 }) +
    poly([[160, 92], [212, 44], [206, 78], [240, 72], [212, 108], [174, 126]], d.lin(['#6be0d4', '#148c9b'], 40)) +
    stroke([[160, 94], [196, 74]], '#0d6673', 5) + stroke([[170, 108], [214, 92]], '#0d6673', 5) +
    blob([[34, 78], [62, 42], [118, 38], [168, 62], [176, 104], [136, 128], [76, 126], [38, 112]], sc) +
    (f.open
      ? path('M36 100Q70 98 120 120L100 150Q58 148 38 112Z', '#5a1020', {}) + poly([[52, 104], [58, 128], [68, 106]], '#fff', { w: 3 }) + poly([[80, 112], [86, 134], [96, 116]], '#fff', { w: 3 }) + path('M62 130Q40 138 22 128M22 128L10 120M22 128L12 136', 'none', { stroke: '#ff4f7b', w: 6 })
      : stroke([[40, 104], [76, 112], [116, 112]], INK, 6) + poly([[58, 106], [64, 126], [72, 108]], '#fff', { w: 3 })) +
    eye(d, 92, 72, 21, { look, shut: f.hurt, white: '#fff58c', pupil: '#2a2030' }) + eye(d, 136, 76, 15, { look, shut: f.hurt, white: '#fff58c', pupil: '#2a2030' }) +
    shine([[52, 70], [72, 54], [106, 50]], 6));
  return o;
}

function echoBat(d, f) {
  const fur = d.rad(['#a5a6e8', '#5a52b8', '#2f2a72']);
  const wing = d.lin(['#6d5fc9', '#3c2f8c']);
  const flap = [0, -14, -24, -12][f.i % 4] * (f.hurt ? 0 : 1);
  let o = shadow(128, 240, 72, 10);
  for (const s of [-1, 1]) {
    const X = (v) => 128 + s * v;
    o += path(`M${X(50)} 112Q${X(90)} ${60 + flap} ${X(122)} ${48 + flap}Q${X(124)} ${108 + flap / 2} ${X(112)} ${156 + flap / 2}Q${X(96)} ${132 + flap / 2} ${X(86)} ${168 + flap / 3}Q${X(70)} ${142} ${X(56)} 170Z`, wing);
    o += stroke([[X(52), 118], [X(88), 96 + flap / 2], [X(120), 50 + flap]], '#c6c4f2', 4, { opacity: 0.8 });
    o += poly([[X(26), 76], [X(66), 8], [X(74), 78]], fur) + poly([[X(38), 70], [X(62), 26], [X(64), 72]], '#f5a9b8', { line: false });
  }
  o += blob([[66, 110], [82, 64], [128, 52], [174, 64], [190, 110], [176, 172], [128, 196], [80, 172]], fur);
  o += blob([[96, 140], [128, 128], [160, 140], [152, 180], [128, 190], [104, 180]], '#c9c8f3', { line: false, opacity: 0.8 });
  o += stroke([[104, 196], [100, 226]], INK, 9) + stroke([[152, 196], [156, 226]], INK, 9);
  o += eye(d, 100, 104, 22, { look, shut: f.hurt, white: '#ffef7a' }) + eye(d, 156, 104, 22, { look, shut: f.hurt, white: '#ffef7a' });
  o += poly([[120, 128], [128, 138], [136, 128]], '#2f2a72', { line: false });
  o += f.open ? ell(128, 158, 20, 18, '#2a0f30', { w: 5 }) + poly([[110, 148], [116, 164], [122, 148]], '#fff', { w: 3 }) + poly([[134, 148], [140, 164], [146, 148]], '#fff', { w: 3 })
    : stroke([[108, 150], [128, 158], [148, 150]], INK, 6) + poly([[114, 152], [118, 166], [124, 154]], '#fff', { w: 3 }) + poly([[132, 154], [138, 166], [142, 152]], '#fff', { w: 3 });
  // Sound rings
  const ring = f.i % 2 ? 1 : 0.6;
  o += stroke([[30, 90 + ring * 6], [18, 118], [30, 146 - ring * 6]], '#8ff8e2', 6, { opacity: ring }) + stroke([[14, 72], [-4, 118], [14, 164]], '#8ff8e2', 5, { opacity: ring * 0.55 });
  return o;
}

function chargeThief(d, f) {
  const cloak = d.lin(['#4b5fc2', '#262a7a', '#17153f']);
  const hood = d.rad(['#6f83e6', '#34389c', '#1a1a55']);
  const sack = d.rad(['#e7b878', '#a96a35', '#6c3b22']);
  const lunge = f.open ? 16 : 0;
  let o = shadow(190, 362, 150, 16);
  o += blob([[252, 228], [316, 196], [364, 240], [356, 320], [296, 344], [240, 320]], sack);
  o += stroke([[260, 214], [288, 204], [312, 206]], '#6c3b22', 12);
  for (const [x, y] of [[286, 256], [320, 284], [282, 306]]) o += ell(x, y, 15, 15, d.rad(['#fff', '#74f0ff', '#1e9bd0']), { w: 5 });
  o += path('M108 150Q90 280 54 356L92 340L120 362L152 338L188 364L222 338L258 360L290 346Q256 256 246 150Z', cloak, { w: 8 });
  o += poly([[150, 170], [186, 170], [206, 340], [136, 340]], '#17153f', { line: false, opacity: 0.45 });
  o += box(112, 234, 132, 20, 8, d.lin(['#d9a24a', '#8a5a22']), { w: 7 }) + box(162, 228, 34, 32, 6, '#ffe28a', { w: 6 });
  o += blob([[78, 142], [100, 62], [158, 22], [212, 22], [270, 78], [284, 150], [236, 200], [130, 204]], hood, { w: 8 });
  o += poly([[176, 26], [228, -4], [214, 44]], hood, { w: 8 });
  o += blob([[106, 150], [128, 84], [176, 66], [232, 84], [252, 150], [226, 186], [136, 188]], '#0f0e2c', { w: 7 });
  if (f.hurt) o += stroke([[132, 118], [156, 134]], '#ff5a4f', 8) + stroke([[156, 118], [132, 134]], '#ff5a4f', 8) + stroke([[196, 118], [220, 134]], '#ff5a4f', 8) + stroke([[220, 118], [196, 134]], '#ff5a4f', 8);
  else o += poly([[126, 120], [166, 130], [150, 146], [130, 140]], '#7dfff0', { w: 0, line: false }) + poly([[226, 120], [188, 130], [204, 146], [224, 140]], '#7dfff0', { w: 0, line: false }) + ell(150, 134, 5, 5, '#fff', { line: false }) + ell(200, 134, 5, 5, '#fff', { line: false });
  o += path('M126 176Q178 206 232 176L226 158Q178 182 132 158Z', d.lin(['#ff7a5a', '#b82f3a']), { w: 6 });
  // Dagger arm
  o += group(`translate(${-lunge * 2} ${-lunge})`,
    blob([[110, 204], [60, 218], [34, 246], [50, 268], [120, 252]], cloak, { w: 7 }) +
    ell(36, 252, 15, 14, '#17153f', { w: 6 }) +
    poly([[30, 240], [-2, 168], [46, 228]], d.lin(['#fff', '#9eb2c8'], 30), { w: 6 }) + box(22, 226, 34, 11, 5, '#d9a24a', { w: 5 }));
  return o;
}

function breachWarden(d, f) {
  const plate = d.lin(['#d2d8e6', '#7f8aa6', '#3f4663']);
  const dark = d.lin(['#57506f', '#242033']);
  const cry = ['#ffd0dc', '#ff4f7b', '#8c1450'];
  const core = d.rad(['#ffffff', '#ffe05a', '#ff6a2a', '#b81f2a'], 0.45, 0.4, 0.75);
  const arm = f.open ? -34 : 0;
  let o = shadow(192, 366, 170, 16);
  // Broken halo of orbiting shards
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + f.i * 0.18;
    o += crystal(d, 192 + Math.cos(a) * 166, 136 + Math.sin(a) * 120, 8, 22, ['#fff0c8', '#ff9a3a', '#c23a1e'], 2);
  }
  for (const s of [-1, 1]) {
    const X = (v) => 192 + s * v;
    o += poly([[X(26), 262], [X(106), 262], [X(120), 340], [X(128), 364], [X(36), 364], [X(44), 340]], dark);
    o += poly([[X(48), 284], [X(100), 284], [X(108), 336], [X(52), 336]], plate, { w: 6 });
    const lift = s === -1 ? arm : 0;
    o += group(`translate(0 ${lift})`,
      blob([[X(102), 120], [X(150), 104], [X(182), 142], [X(174), 220], [X(136), 238], [X(108), 196]], plate) +
      blob([[X(120), 226], [X(176), 214], [X(192), 268], [X(164), 312], [X(118), 300], [X(106), 256]], d.rad(['#e9edf5', '#8b95b0', '#4b5272'])) +
      poly([[X(124), 298], [X(136), 330], [X(146), 304]], '#ffb347', { w: 6 }) + poly([[X(150), 294], [X(166), 326], [X(170), 286]], '#ffb347', { w: 6 }) +
      crystal(d, X(136), 110, 19, 66, cry, s * 16));
  }
  o += poly([[86, 110], [298, 110], [268, 276], [116, 276]], plate, { w: 9 });
  o += poly([[86, 110], [192, 110], [192, 276], [116, 276]], '#fff', { line: false, opacity: 0.22 });
  o += box(112, 252, 160, 22, 7, d.lin(['#5a7fe0', '#2c3f96']), { w: 7 });
  o += ell(192, 182, 56, 56, dark, { w: 8 }) + ell(192, 182, 42, 42, core, { w: 6 });
  o += stroke([[160, 150], [186, 178], [176, 214]], INK, 6) + stroke([[186, 178], [226, 168]], INK, 6);
  // Head
  o += poly([[126, 28], [258, 28], [246, 110], [138, 110]], plate, { w: 9 });
  o += poly([[126, 28], [192, 28], [192, 110], [138, 110]], '#fff', { line: false, opacity: 0.22 });
  o += crystal(d, 132, 34, 19, 34, cry, -24) + crystal(d, 252, 34, 19, 34, cry, 24);
  o += box(142, 50, 100, 30, 8, '#17131f', { w: 7 });
  if (f.hurt) o += stroke([[154, 56], [172, 74]], '#fff', 7) + stroke([[172, 56], [154, 74]], '#fff', 7) + stroke([[212, 56], [230, 74]], '#fff', 7) + stroke([[230, 56], [212, 74]], '#fff', 7);
  else o += box(152, 58, 32, 13, 6, '#ff7a3a', { line: false }) + box(200, 58, 32, 13, 6, '#ff7a3a', { line: false }) + box(158, 60, 14, 6, 3, '#fff4b0', { line: false }) + box(206, 60, 14, 6, 3, '#fff4b0', { line: false });
  for (let i = -2; i <= 2; i++) o += box(192 + i * 18 - 6, f.open ? 90 : 88, 12, f.open ? 18 : 14, 3, INK, { line: false });
  return o;
}

const SPRITES = {
  'buzzword-blob': murkBlob,
  'jargon-jelly': mireJelly,
  'bit-blob': shardHopper,
  'data-gremlin': scrapCrab,
  'cache-gremlin': rustGremlin,
  'overflow-gremlin': surgeBot,
  'static-sprite': staticWisp,
  'noise-sprite': hissSerpent,
  'echo-sprite': echoBat,
  'token-thief': chargeThief,
  'jargon-jester': breachWarden,
};

export const ENEMY_IDS = Object.keys(SPRITES);
export const isBig = (id) => id === 'token-thief' || id === 'jargon-jester';

const IDLE = [0, 0.5, 1, 0.5];

/** Rows: idle (4 frames), attack (2), hurt (1). */
export function enemySheet(id) {
  const big = isBig(id);
  const size = big ? 384 : 256;
  const d = new Defs();
  const draw = SPRITES[id];
  const pose = (f) => {
    const t = f.t ?? 0;
    const lean = f.open ? -size * 0.04 : f.hurt ? size * 0.03 : 0;
    const dy = f.squash === undefined ? 0 : 0;
    // Idle breathing: squash slightly from the feet.
    const sy = 1 - t * 0.022;
    const sx = 1 + t * 0.014;
    const rot = f.hurt ? 5 : f.open ? -4 : 0;
    const base = size - 18;
    return group(`translate(${size / 2 + lean} ${base + dy}) rotate(${rot}) scale(${sx} ${sy}) translate(${-size / 2} ${-base})`, draw(d, { squash: t, t, i: f.i, open: !!f.open, hurt: !!f.hurt }));
  };
  const rows = [
    IDLE.map((t, i) => pose({ t, i })),
    [pose({ t: 0, i: 0, open: true }), pose({ t: 0.5, i: 1, open: true })],
    [pose({ t: 0, i: 0, hurt: true })],
  ];
  return { defs: d, size, rows };
}
