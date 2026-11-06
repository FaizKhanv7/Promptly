// Paints the whole map directly in palette pixels, 32 per tile. Turf gets
// clumped texture, roads are cobbles with natural edges, water has a shore,
// and everything standing on the map casts a shadow. Walking still follows
// tiles exactly; only the look is organic.
import { encodePng } from './png.mjs';
import { rgba } from './palette.mjs';

const TS = 32;

const LANDS = {
  plaza: { hi: '#cddf6c', light: '#91db69', base: '#1ebc73', dark: '#239063', deep: '#165a4c', tuft: 'grass' },
  farm: { hi: '#eaaded', light: '#a884f3', base: '#905ea9', dark: '#6b3e75', deep: '#45293f', tuft: 'grass' },
  park: { hi: '#fbff86', light: '#d5e04b', base: '#a2a947', dark: '#676633', deep: '#4c3e24', tuft: 'grass' },
  den: { hi: '#fbb954', light: '#e6904e', base: '#cd683d', dark: '#9e4539', deep: '#6e2727', tuft: 'crack' },
  core: { hi: '#4d9be6', light: '#4d65b4', base: '#484a77', dark: '#323353', deep: '#2e222f', tuft: 'rift' },
};
const STONE = {
  plaza: ['#c7dcd0', '#9babb2', '#7f708a', '#625565'],
  farm: ['#c7dcd0', '#9babb2', '#7f708a', '#45293f'],
  park: ['#c7dcd0', '#9babb2', '#7f708a', '#4c3e24'],
  den: ['#ab947a', '#966c6c', '#694f62', '#6e2727'],
  core: ['#7f708a', '#625565', '#3e3546', '#2e222f'],
};

// One step darker, for shadows.
const DARKER = new Map();
for (const l of Object.values(LANDS)) for (const [a, b] of [['hi', 'light'], ['light', 'base'], ['base', 'dark'], ['dark', 'deep']]) DARKER.set(l[a], l[b]);
for (const [a, b] of [['#c7dcd0', '#9babb2'], ['#9babb2', '#7f708a'], ['#7f708a', '#625565'], ['#625565', '#3e3546'], ['#fdcbb0', '#ab947a'], ['#ab947a', '#966c6c'], ['#966c6c', '#694f62'], ['#694f62', '#45293f'], ['#4d9be6', '#4d65b4'], ['#8fd3ff', '#4d9be6'], ['#4d65b4', '#484a77']]) DARKER.set(a, b);

const hash = (x, y, s = 0) => {
  let n = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(s + 1, 982451653);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
function vn(x, y, s) {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const f = (t) => t * t * (3 - 2 * t);
  const [u, v] = [f(x - x0), f(y - y0)];
  const a = hash(x0, y0, s) * (1 - u) + hash(x0 + 1, y0, s) * u;
  const b = hash(x0, y0 + 1, s) * (1 - u) + hash(x0 + 1, y0 + 1, s) * u;
  return a * (1 - v) + b * v;
}
const fbm = (x, y, s) => vn(x, y, s) * 0.6 + vn(x * 2.3, y * 2.3, s + 1) * 0.28 + vn(x * 5, y * 5, s + 2) * 0.12;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;

export function paintGround({ GRID, MAP_W, MAP_H, districtAt, riverX, ENTITIES, BUILDINGS, PROPS }) {
  const W = MAP_W * TS;
  const H = MAP_H * TS;
  const px = new Array(W * H);
  const set = (x, y, c) => {
    if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c;
  };
  const get = (x, y) => px[y * W + x];

  /** A soft 0-1 field from a tile mask, so shapes get rounded, natural edges. */
  const field = (test) => {
    const g = new Float32Array((MAP_W + 2) * (MAP_H + 2));
    const at = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? 0 : test(x, y) ? 1 : 0);
    for (let y = -1; y <= MAP_H; y++) {
      for (let x = -1; x <= MAP_W; x++) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += at(x + dx, y + dy) * (dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1);
        g[(y + 1) * (MAP_W + 2) + x + 1] = sum / 16;
      }
    }
    return (px_, py_) => {
      const fx = px_ / TS - 0.5;
      const fy = py_ / TS - 0.5;
      const [x0, y0] = [Math.floor(fx), Math.floor(fy)];
      const [u, v] = [fx - x0, fy - y0];
      const s = (x, y) => g[(Math.max(-1, Math.min(MAP_H, y)) + 1) * (MAP_W + 2) + Math.max(-1, Math.min(MAP_W, x)) + 1];
      return (s(x0, y0) * (1 - u) + s(x0 + 1, y0) * u) * (1 - v) + (s(x0, y0 + 1) * (1 - u) + s(x0 + 1, y0 + 1) * u) * v;
    };
  };

  /** Distance in pixels to the centre line through a set of joined tiles, for even-width paths. */
  const lineDistance = (test) => {
    const on = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && test(x, y);
    return (px_, py_) => {
      const [tx, ty] = [Math.floor(px_ / TS), Math.floor(py_ / TS)];
      let best = Infinity;
      for (let y = ty - 1; y <= ty + 1; y++) {
        for (let x = tx - 1; x <= tx + 1; x++) {
          if (!on(x, y)) continue;
          const [ax, ay] = [(x + 0.5) * TS, (y + 0.5) * TS];
          best = Math.min(best, Math.hypot(px_ - ax, py_ - ay));
          // A step to the right or down covers every link between tiles.
          if (on(x + 1, y) && px_ >= ax && px_ <= ax + TS) best = Math.min(best, Math.abs(py_ - ay));
          if (on(x, y + 1) && py_ >= ay && py_ <= ay + TS) best = Math.min(best, Math.abs(px_ - ax));
        }
      }
      return best;
    };
  };

  /** The nearest area to a tile, so the river, cliffs and map edge belong to the land beside them. */
  const areaNear = (tx, ty) => {
    const [cx, cy] = [Math.max(1, Math.min(MAP_W - 2, tx)), Math.max(1, Math.min(MAP_H - 2, ty))];
    const side = cy > 0 && cx > riverX(cy) ? 1 : -1;
    for (const r of [0, 1, 2, 3]) {
      for (const [dx, dy] of [[0, 0], [side * r, 0], [0, r], [0, -r], [side * r, r], [side * r, -r]]) {
        const d = districtAt(cx + dx, cy + dy);
        if (d) return d.id;
      }
    }
    return 'plaza';
  };
  const landAt = (x, y) => {
    const j = (s) => (vn(x / 34, y / 34, s) - 0.5) * 70;
    let tx = Math.floor((x + j(1)) / TS);
    const ty = Math.floor((y + j(2)) / TS);
    // The river is a hard border: the land on each bank stays on its own side.
    const river = riverX(Math.max(1, Math.min(MAP_H - 2, Math.floor(y / TS))));
    if (x / TS <= river + 1) tx = Math.min(tx, 33);
    else tx = Math.max(tx, 35);
    return areaNear(tx, ty);
  };

  // ── Turf ───────────────────────────────────────────────────────────────
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const l = LANDS[landAt(x, y)];
      // Mostly one colour, with soft patches: too much contrast reads as camouflage.
      const v = fbm(x / 46, y / 40, 7) + bayer(x, y) * 0.05;
      set(x, y, v < 0.33 ? l.dark : v > 0.66 ? l.light : l.base);
    }
  }

  const stamps = {
    grass(x, y, l) {
      for (const [dx, dy, c] of [[0, 0, l.light], [0, -1, l.hi], [-2, 0, l.light], [-2, -1, l.light], [-3, -2, l.hi], [2, 0, l.light], [2, -1, l.light], [3, -2, l.hi]]) set(x + dx, y + dy, c);
    },
    crack(x, y, l) {
      let [cx, cy] = [x, y];
      for (let i = 0; i < 9; i++) {
        set(cx, cy, l.deep);
        cx += 1;
        cy += hash(x, y, i) > 0.5 ? 1 : -1;
      }
    },
    rift(x, y, l) {
      let [cx, cy] = [x, y];
      for (let i = 0; i < 8; i++) {
        set(cx, cy, l.hi);
        set(cx, cy + 1, l.deep);
        cx += 1;
        cy += hash(x, y, i) > 0.55 ? 1 : 0;
      }
    },
    pebble(x, y, l) {
      for (const [dx, dy, c] of [[0, 0, l.hi], [1, 0, l.light], [2, 0, l.light], [0, 1, l.light], [1, 1, l.dark], [2, 1, l.dark]]) set(x + dx, y + dy, c);
    },
    bloom(x, y, petal, heart) {
      for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [-1, 0], [1, 0], [0, 1]]) set(x + dx, y + dy, petal);
      set(x, y, heart);
      set(x - 1, y + 3, '#165a4c');
      set(x, y + 3, '#165a4c');
    },
  };
  const BLOOMS = { plaza: ['#f68181', '#fbff86'], farm: ['#fbff86', '#fb6b1d'], park: ['#f04f78', '#fbff86'], den: ['#fbff86', '#e83b3b'], core: ['#8ff8e2', '#ffffff'] };

  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      const kind = GRID[ty][tx];
      if (kind === 'water' || kind === 'cliff') continue;
      const id = areaNear(tx, ty);
      const l = LANDS[id];
      const count = 1 + Math.floor(hash(tx, ty, 3) * 3);
      for (let i = 0; i < count; i++) {
        const sx = tx * TS + 5 + Math.floor(hash(tx, ty, 10 + i) * 22);
        const sy = ty * TS + 6 + Math.floor(hash(tx, ty, 20 + i) * 22);
        if (hash(tx, ty, 30 + i) < 0.12) stamps.pebble(sx, sy, l);
        else stamps[l.tuft](sx, sy, l);
      }
      if (kind === 'flowers') {
        for (let i = 0; i < 4; i++) stamps.bloom(tx * TS + 5 + Math.floor(hash(tx, ty, 40 + i) * 22), ty * TS + 5 + Math.floor(hash(tx, ty, 50 + i) * 20), ...BLOOMS[id]);
      }
    }
  }

  // ── Roads, with a small paved court around the station and each pad ────
  const courts = [[9.5, 33.4, 1.5], ...ENTITIES.filter((e) => e.type === 'pad').map((e) => [e.x + 0.5, e.y + 0.5, 0.95])];
  const roadLine = lineDistance((x, y) => ['path', 'gateM', 'gateB', 'bridge'].includes(GRID[y][x]));
  const roadEdge = (x, y) => {
    const wobble = (vn(x / 15, y / 15, 31) - 0.5) * 7;
    let d = roadLine(x, y) - 15 - wobble;
    for (const [cx, cy, r] of courts) d = Math.min(d, Math.hypot(x - cx * TS, y - cy * TS) - r * TS - wobble);
    return d;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = roadEdge(x, y);
      if (d > 2) continue;
      const id = landAt(x, y);
      const s = STONE[id];
      if (d > 0) {
        set(x, y, s[3]);
        continue;
      }
      const row = Math.floor(y / 9);
      const col = Math.floor((x + (row % 2) * 7) / 14);
      const [cx, cy] = [(x + (row % 2) * 7) % 14, y % 9];
      if (cx === 13 || cy === 8) set(x, y, s[2]);
      else set(x, y, hash(col, row, 5) < 0.6 ? s[0] : s[1]);
    }
  }
  // Grass creeping over road edges softens the line.
  for (let i = 0; i < 2600; i++) {
    const [x, y] = [Math.floor(hash(i, 1, 9) * W), Math.floor(hash(i, 2, 9) * H)];
    const v = roadEdge(x, y);
    if (v > -2 && v < 2) stamps[LANDS[landAt(x, y)].tuft === 'grass' ? 'grass' : 'pebble'](x, y, LANDS[landAt(x, y)]);
  }

  // ── Water ──────────────────────────────────────────────────────────────
  const water = field((x, y) => GRID[y][x] === 'water' || GRID[y][x] === 'bridge');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = water(x, y) + (vn(x / 13, y / 13, 41) - 0.5) * 0.16;
      if (v < 0.4) continue;
      if (v < 0.45) {
        set(x, y, '#ab947a');
        continue;
      }
      if (v < 0.48) {
        set(x, y, '#694f62');
        continue;
      }
      const foam = v < 0.52 && hash(Math.floor(x / 4), Math.floor(y / 3), 3) > 0.25;
      const ripple = Math.sin(y / 2.4 + vn(x / 30, y / 40, 44) * 16) > 0.93 && hash(Math.floor(x / 9), Math.floor(y / 5), 6) > 0.72;
      let c = v < 0.6 ? '#8fd3ff' : v + bayer(x, y) * 0.1 < 0.82 ? '#4d9be6' : '#4d65b4';
      if (ripple) c = c === '#4d65b4' ? '#4d9be6' : '#8fd3ff';
      set(x, y, foam ? '#ffffff' : c);
    }
  }

  // ── Cliffs: a rock face with a lit lip and a dark foot ─────────────────
  const rise = 18;
  const cliffLine = lineDistance((x, y) => GRID[y][x] === 'cliff');
  const isCliff = (x, y) => {
    const width = 19 + (vn(x / 9, y / 9, 51) - 0.5) * 9;
    return cliffLine(x, y) < width || cliffLine(x, y - rise) < width;
  };
  const gateAt = (x, y) => {
    const [tx, ty] = [Math.floor(x / TS), Math.floor(y / TS)];
    return GRID[ty]?.[tx] === 'gateM' || GRID[ty]?.[tx] === 'gateB' || GRID[ty - 1]?.[tx] === 'gateM' || GRID[ty + 1]?.[tx] === 'gateB';
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!isCliff(x, y) || gateAt(x, y)) continue;
      const above = y > 3 && isCliff(x, y - 4);
      const below = y < H - 4 && isCliff(x, y + 4);
      const strata = vn(x / 18, y / 5, 53) + bayer(x, y) * 0.1;
      let c = strata < 0.4 ? '#625565' : strata < 0.62 ? '#7f708a' : '#9babb2';
      if (!above) c = hash(Math.floor(x / 5), y, 1) > 0.3 ? '#c7dcd0' : '#9babb2';
      if (!below) c = '#3e3546';
      set(x, y, c);
    }
  }

  // ── Bridges ────────────────────────────────────────────────────────────
  for (let ty = 0; ty < MAP_H; ty++) {
    const xs = [];
    for (let tx = 0; tx < MAP_W; tx++) if (GRID[ty][tx] === 'bridge') xs.push(tx);
    if (!xs.length) continue;
    const [x0, x1] = [xs[0] * TS - 14, (xs[xs.length - 1] + 1) * TS + 14];
    const [y0, y1] = [ty * TS + 2, ty * TS + 30];
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const plank = Math.floor(x / 6);
        const seam = x % 6 === 5;
        const t = hash(plank, ty, 2);
        let c = seam ? '#6e2727' : t < 0.4 ? '#cd683d' : t < 0.8 ? '#9e4539' : '#e6904e';
        if (y < y0 + 3 || y >= y1 - 3) c = y === y0 || y === y1 - 1 ? '#45293f' : '#6e2727';
        set(x, y, c);
      }
    }
    for (let x = x0; x < x1; x += 20) for (const py of [y0 - 2, y1 - 3]) for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) set(x + i, py + j, i === 0 ? '#e6904e' : '#6e2727');
  }

  // ── Shadows, last, so they fall across everything ─────────────────────
  const shade = (cx, cy, rx, ry) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H || ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
        const c = get(x, y);
        if (DARKER.has(c)) set(x, y, DARKER.get(c));
      }
    }
  };
  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      if (GRID[ty][tx] === 'tree') shade(tx * TS + 20, ty * TS + 29, 26, 9);
      if (GRID[ty][tx] === 'rock') shade(tx * TS + 18, ty * TS + 28, 17, 6);
    }
  }
  for (const b of [...BUILDINGS, ...PROPS]) shade((b.x + b.w / 2) * TS + 8, (b.y + b.h) * TS - 2, (b.w * TS) / 2 + 8, 10);

  // ── To PNG ─────────────────────────────────────────────────────────────
  const cache = new Map();
  const out = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const c = px[i];
    let v = cache.get(c);
    if (!v) cache.set(c, (v = rgba(c)));
    out.set(v, i * 4);
  }
  return encodePng(W, H, out);
}
