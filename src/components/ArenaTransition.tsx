import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { snapshotViewport } from '../lib/pixelSnapshot';
import { playSfx } from '../arena/lib/sfx';
import { ARENA_SAVE_KEY } from '../arena/lib/saveEvents';
import { accountStorageKey } from '../lib/accountStorage';
import { translateText } from '../lib/pageTranslator';

/*
 * The cutscene between the site and the Arena.
 *
 * Entering: the page you're on turns to pixels, crumbles away from where you
 * clicked, and Driftfall's world builds itself up out of tiles under the
 * game's title before the Arena opens through it.
 *
 * Leaving: the Arena pixelates and falls away onto paper, and the page you're
 * going to assembles itself out of those pixels before it sharpens into the
 * real thing.
 *
 * Any click or key skips it. With reduced motion on, navigation is instant.
 */

const isArenaPath = (p: string) => p === '/arena' || p.startsWith('/arena/');

const VOID = '#0B1020';
const PAPER = '#F4F2EC';
const INK = '#241C18';
const MARKER = '#F2EE9C';

// 5×7 pixel letters for the title.
const GLYPHS: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
};

type Dir = 'enter' | 'exit';
type Rgb = [number, number, number];
type Tile = { x: number; y: number; c: string; delay: number; a: number; b: number; s: number };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const rgb = ([r, g, b]: Rgb) => `rgb(${r},${g},${b})`;
const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
}

function arenaSoundOn() {
  try {
    const raw = window.localStorage.getItem(accountStorageKey(ARENA_SAVE_KEY));
    return Boolean(raw && JSON.parse(raw)?.sound);
  } catch {
    return false;
  }
}

/** Averages a snapshot down to one colour per cell. */
function sampleCells(snap: HTMLCanvasElement, cols: number, rows: number): Rgb[] {
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) return [];
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(snap, 0, 0, cols, rows);
  const d = x.getImageData(0, 0, cols, rows).data;
  const out: Rgb[] = [];
  for (let i = 0; i < cols * rows; i++) out.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  return out;
}

/** Driftfall at dusk, as a grid of tile colours. */
function arenaLandscape(cols: number, rows: number): Rgb[] {
  const out: Rgb[] = [];
  const sky: Rgb[] = [hex('#0E1530'), hex('#1A1C45'), hex('#2A2350'), hex('#43305F'), hex('#6A3E66')];
  const moon = { x: Math.round(cols * 0.78), y: Math.round(rows * 0.17), r: Math.max(1.6, rows * 0.06) };
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const y = row / rows;
      const x = col;
      const n = hash(col * 31 + row * 17);
      const far = 0.42 + 0.05 * Math.sin(x * 0.17) + 0.035 * Math.sin(x * 0.41 + 1.3);
      const hill = 0.6 + 0.045 * Math.sin(x * 0.11 + 2) + 0.025 * Math.sin(x * 0.29);
      const pathX = cols * 0.42 + Math.sin(y * 9) * cols * 0.06 * y;
      const pathW = Math.max(1, (y - hill) * cols * 0.18);
      const pond = ((col - cols * 0.8) / (cols * 0.13)) ** 2 + ((y - 0.82) / 0.07) ** 2;
      let c: Rgb;
      if (y > hill) {
        if (pond < 1) c = n < 0.12 ? hex('#8FD3F0') : pond > 0.75 ? hex('#25588A') : hex('#2F6FA8');
        else if (Math.abs(col - pathX) < pathW) c = Math.abs(col - pathX) > pathW - 1 ? hex('#A88550') : hex('#C9A86A');
        else if (y - hill < 1.2 / rows) c = hex('#7BC867');
        else c = n < 0.18 ? hex('#2F6E3B') : n > 0.94 ? hex('#F2EE9C') : hex('#3E8E4A');
      } else if (y > far) {
        c = n < 0.1 ? hex('#2C2852') : hex('#3B3566');
      } else {
        const d = Math.hypot(col - moon.x, (row - moon.y) * 1);
        if (d < moon.r) c = hex(MARKER);
        else if (d < moon.r + 1.2) c = hex('#8E7FA8');
        else {
          const band = Math.min(sky.length - 1, Math.floor(clamp01(y / far + (n - 0.5) * 0.12) * sky.length));
          const behindTitle = col > cols * 0.15 && col < cols * 0.85 && y > 0.12 && y < 0.46;
          c = n > 0.985 && y < far * 0.7 && !behindTitle ? [245, 245, 235] : sky[band];
        }
      }
      // A few trees on the hill line.
      const treeCol = [0.12, 0.2, 0.63, 0.9].map((f) => Math.round(cols * f));
      for (const tc of treeCol) {
        const base = Math.round((0.6 + 0.045 * Math.sin(tc * 0.11 + 2) + 0.025 * Math.sin(tc * 0.29)) * rows);
        const dx = Math.abs(col - tc);
        if (row < base && row >= base - 4 && dx <= (base - row <= 2 ? 1 : 0) && dx === 0) c = hex('#5A3A22');
        if (row < base - 1 && row >= base - 5 && dx <= 2 - Math.floor(Math.abs(row - (base - 3)) / 2)) c = n < 0.3 ? hex('#25592F') : hex('#2F6E3B');
      }
      out.push(c);
    }
  }
  return out;
}

function drawWord(ctx: CanvasRenderingContext2D, word: string, cx: number, cy: number, px: number, now: number, start: number, color: string, shadow: string) {
  const letters = word.split('');
  const width = letters.length * 6 * px - px;
  let x0 = Math.round(cx - width / 2);
  const y0 = Math.round(cy - (7 * px) / 2);
  letters.forEach((ch, i) => {
    const glyph = GLYPHS[ch];
    const t = clamp01((now - (start + i * 70)) / 180);
    if (glyph && t > 0) {
      const s = 1 + (1 - easeOutCubic(t)) * 0.9;
      const lx = x0 + 2.5 * px;
      const ly = y0 + 3.5 * px;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(s, s);
      ctx.globalAlpha = clamp01(t * 2) * ctx.globalAlpha;
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (glyph[r][c] !== '#') continue;
          const gx = (c - 2.5) * px;
          const gy = (r - 3.5) * px;
          ctx.fillStyle = shadow;
          ctx.fillRect(gx + Math.max(2, px * 0.35), gy + Math.max(2, px * 0.35), px, px);
          ctx.fillStyle = color;
          ctx.fillRect(gx, gy, px, px);
        }
      }
      ctx.restore();
    }
    x0 += 6 * px;
  });
}

type RunOptions = {
  dir: Dir;
  origin: { x: number; y: number };
  /** False when the route already changed (browser back/forward): start mid-way. */
  fromClick: boolean;
  go: () => void;
  isReady: () => boolean;
  host: HTMLDivElement;
  onDone: () => void;
};

function runCutscene(o: RunOptions) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cell = Math.max(12, Math.min(26, Math.round(w / 58)));
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const sound = arenaSoundOn();
  const enter = o.dir === 'enter';

  // What's on screen now, before the overlay covers it.
  const before = o.fromClick ? snapshotViewport(4, o.host) : null;
  const beforeCells = before ? sampleCells(before, cols, rows) : [];

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;';
  o.host.appendChild(canvas);
  o.host.style.display = 'block';
  o.host.style.opacity = '1';
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    o.go();
    o.onDone();
    return () => {};
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const maxDist = Math.hypot(Math.max(o.origin.x, w - o.origin.x), Math.max(o.origin.y, h - o.origin.y));
  const crumble: Tile[] = beforeCells.map((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cell;
    const y = row * cell;
    const d = Math.hypot(x + cell / 2 - o.origin.x, y + cell / 2 - o.origin.y) / maxDist;
    return {
      x,
      y,
      c: rgb(c),
      delay: 260 + d * 420 + hash(i) * 90,
      a: ((x - o.origin.x) / maxDist) * 380 + (hash(i + 7) - 0.5) * 160, // horizontal speed
      b: -80 - hash(i + 3) * 320, // upward kick
      s: (hash(i + 11) - 0.5) * 9, // spin
    };
  });

  // Timeline, in ms. Entering is a little longer: it's the show.
  const T = enter
    ? { nav: 600, bg: 260, title: 1500, gate: 6200, outStart: 6200, end: 7000 }
    : { nav: 500, bg: 260, title: 650, gate: 1150, outStart: 2250, end: 2750 };
  const startAt = o.fromClick ? 0 : enter ? 800 : 650;

  // Entering: the world that builds up.
  let land: Tile[] = [];
  if (enter) {
    land = arenaLandscape(cols, rows).map((c, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return { x: col * cell, y: row * cell, c: rgb(c), delay: 800 + ((rows - 1 - row) / rows) * 720 + hash(col) * 160, a: 0, b: 0, s: 0 };
    });
  }

  // While the title holds: flowers in the grass and wind across the valley.
  const u = Math.max(3, Math.round(cell / 3));
  type Flower = { x: number; y: number; petal: string; tall: number; phase: number };
  const flowers: Flower[] = [];
  type Gust = { y: number; speed: number; len: number; off: number; amp: number; leaf: string | null };
  const gusts: Gust[] = [];
  if (enter) {
    const grass = rgb(hex('#3E8E4A'));
    const petals = ['#F29CB8', '#F4F2EC', MARKER, '#C9B6F2', '#F2A46B'];
    const cap = Math.max(10, Math.round(cols / 3));
    // Scatter them over the whole meadow, not just its top edge.
    const order = land.map((_, i) => i).sort((a, b) => hash(a * 3 + 101) - hash(b * 3 + 101));
    for (const i of order) {
      if (flowers.length >= cap) break;
      const row = Math.floor(i / cols);
      if (row < rows * 0.7 || row >= rows - 1 || land[i].c !== grass) continue;
      if (flowers.some((f) => Math.abs(f.x - (land[i].x + cell / 2)) < cell * 2 && Math.abs(f.y - (land[i].y + cell)) < cell * 2)) continue;
      flowers.push({ x: land[i].x + cell / 2, y: land[i].y + cell, petal: petals[Math.floor(hash(i + 41) * petals.length)], tall: 3 + Math.floor(hash(i + 59) * 3), phase: hash(i + 77) * Math.PI * 2 });
    }
    for (let i = 0; i < 20; i++) {
      gusts.push({
        y: h * (0.08 + hash(i + 200) * 0.84),
        speed: 0.32 + hash(i + 210) * 0.38,
        len: 3 + Math.floor(hash(i + 220) * 6),
        off: hash(i + 230) * (w + 400),
        amp: 6 + hash(i + 240) * 18,
        leaf: hash(i + 250) < 0.3 ? ['#F29CB8', '#7BC867', MARKER][i % 3] : null,
      });
    }
  }

  // Wind distance travelled so far. Accumulated per frame so a gust speeds the
  // streaks up and easing off slows them, but they never run backwards.
  let windPos = 0;
  let windClock = startAt;

  // Leaving: the page being returned to, sampled once it has rendered.
  let after: HTMLCanvasElement | null = null;
  let assemble: Tile[] = [];
  const takeAfter = () => {
    after = snapshotViewport(4, o.host);
    const paper = hex(PAPER);
    assemble = sampleCells(after, cols, rows)
      .map((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const diff = Math.abs(c[0] - paper[0]) + Math.abs(c[1] - paper[1]) + Math.abs(c[2] - paper[2]);
        return { x: col * cell, y: row * cell, c: rgb(c), delay: 1150 + (row / rows) * 520 + hash(i) * 160, a: diff, b: h * (0.5 + hash(i + 5) * 0.5), s: (hash(i + 9) - 0.5) * 3 };
      })
      .filter((t) => t.a > 18);
  };

  let navigated = false;
  const navigate = () => {
    if (navigated) return;
    navigated = true;
    o.go();
  };
  if (!o.fromClick) navigated = true;

  // A virtual clock that can wait at the gate until the next page is ready.
  let clock = startAt;
  let last = performance.now();
  let gateWait = 0;
  let raf = 0;
  let skipped = false;
  let finished = false;
  let soundStage = 0;

  const finish = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    navigate();
    o.host.style.transition = 'opacity .22s ease-out';
    o.host.style.opacity = '0';
    window.setTimeout(() => {
      canvas.remove();
      o.host.style.display = 'none';
      o.host.style.transition = '';
      o.onDone();
    }, 230);
  };

  const pixelated = (snap: HTMLCanvasElement, size: number) => {
    const tw = Math.max(1, Math.round(w / size));
    const th = Math.max(1, Math.round(h / size));
    const tmp = document.createElement('canvas');
    tmp.width = tw;
    tmp.height = th;
    const tx = tmp.getContext('2d');
    if (!tx) return;
    tx.imageSmoothingEnabled = true;
    tx.drawImage(snap, 0, 0, tw, th);
    ctx.drawImage(tmp, 0, 0, w, h);
  };

  // Rotate-and-move for one tile, cheaper than save/translate/rotate/restore.
  const spin = (x: number, y: number, a: number) => {
    const c = Math.cos(a) * dpr;
    const s = Math.sin(a) * dpr;
    ctx.setTransform(c, s, -s, c, x * dpr, y * dpr);
  };

  const frame = (nowReal: number) => {
    // Real time, so a slow machine drops frames instead of slowing the scene.
    const dt = Math.min(200, nowReal - last);
    last = nowReal;
    // Hold at the gate until the destination has rendered (at most 2.5 s).
    if (clock < T.gate && clock + dt >= T.gate && !o.isReady() && gateWait < 2500) {
      gateWait += dt;
      clock = T.gate - 0.01;
    } else {
      clock += dt;
    }
    const t = clock;

    if (!navigated && t >= T.nav) navigate();
    if (sound && soundStage === 0 && t >= 260) {
      soundStage = 1;
      playSfx('whoosh', true);
    }
    if (sound && soundStage === 1 && t >= T.title) {
      soundStage = 2;
      playSfx(enter ? 'encounter' : 'select', true);
    }
    if (!enter && !after && t >= T.gate) takeAfter();

    ctx.globalAlpha = 1;
    ctx.fillStyle = enter ? VOID : PAPER;
    ctx.fillRect(0, 0, w, h);

    // 1. The current screen, pixelating.
    if (before && t < 260) {
      const size = t < 90 ? Math.max(4, cell / 3) : t < 180 ? Math.max(6, cell / 2) : cell;
      pixelated(before, size);
    } else if (crumble.length) {
      // 2. …and crumbling away, outward from where you clicked.
      for (const p of crumble) {
        const k = (t - p.delay) / 1000;
        if (k <= 0) {
          ctx.fillStyle = p.c;
          ctx.fillRect(p.x, p.y, cell, cell);
          continue;
        }
        const y = p.y + p.b * k + 0.5 * 2600 * k * k;
        if (y > h + cell) continue;
        const x = p.x + p.a * k;
        const sz = cell * Math.max(0.35, 1 - k * 0.9);
        spin(x + cell / 2, y + cell / 2, p.s * k);
        ctx.fillStyle = p.c;
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (enter) {
      // 3. Driftfall builds itself, bottom row first.
      const out = t >= T.outStart ? t - T.outStart : -1;
      for (let i = 0; i < land.length; i++) {
        const p = land[i];
        const k = clamp01((t - p.delay) / 300);
        if (k <= 0) continue;
        let size = cell;
        if (out >= 0) {
          // 5. …then opens from the centre to show the real Arena.
          const d = Math.hypot(p.x + cell / 2 - w / 2, p.y + cell / 2 - h / 2) / Math.hypot(w / 2, h / 2);
          const q = clamp01((out - d * 460) / 240);
          if (q >= 1) continue;
          size = cell * (1 - easeOutCubic(q));
        }
        const yOff = (1 - easeOutBack(k)) * -cell * 3;
        let c = p.c;
        // Stars twinkle once the sky is up.
        if (c === 'rgb(245,245,235)' && t > 1700 && hash(i + Math.floor(t / 260)) > 0.6) c = 'rgb(140,140,170)';
        ctx.globalAlpha = clamp01(k * 2.5);
        ctx.fillStyle = c;
        ctx.fillRect(p.x + (cell - size) / 2, p.y + yOff + (cell - size) / 2, size, size);
      }
      ctx.globalAlpha = 1;
      // 4. The hold: flowers sway and wind blows through while the title is up.
      const fade = t >= T.outStart ? 1 - clamp01((t - T.outStart) / 200) : 1;
      const amb = clamp01((t - 1900) / 600) * fade;
      if (amb > 0) {
        const gust = Math.max(0, Math.sin(t * 0.0011 - 1)) * 1.2;
        windPos += Math.max(0, t - windClock) * (1 + gust * 0.6);
        windClock = t;
        ctx.globalAlpha = amb;
        for (const f of flowers) {
          const sway = Math.sin(t * 0.0026 + f.phase) * 0.9 + gust;
          // Stem, bending more towards the top.
          ctx.fillStyle = '#2B6B35';
          for (let j = 0; j < f.tall; j++) {
            const dx = Math.round((sway * j) / f.tall) * u;
            ctx.fillRect(f.x - u / 2 + dx, f.y - (j + 1) * u, u, u);
          }
          const lean = Math.round((sway * 1) / f.tall) * u;
          ctx.fillStyle = '#7BC867';
          ctx.fillRect(f.x + u / 2 + lean, f.y - 2 * u, u, u);
          // Head: four petals round a yellow centre.
          const hx = f.x - u / 2 + Math.round(sway) * u;
          const hy = f.y - (f.tall + 2) * u;
          ctx.fillStyle = f.petal;
          ctx.fillRect(hx, hy - u, u, u);
          ctx.fillRect(hx - u, hy, u, u);
          ctx.fillRect(hx + u, hy, u, u);
          ctx.fillRect(hx, hy + u, u, u);
          ctx.fillStyle = f.petal === MARKER ? '#F2A46B' : '#F2D54A';
          ctx.fillRect(hx, hy, u, u);
        }
        // Wind: short streaks that drift right, rising and falling as they go.
        for (const g of gusts) {
          const travel = (windPos * g.speed + g.off) % (w + 400);
          const x = Math.round((travel - 200) / u) * u;
          const y = Math.round((g.y + Math.sin(travel * 0.012) * g.amp) / u) * u;
          if (g.leaf) {
            ctx.globalAlpha = amb * 0.95;
            ctx.fillStyle = g.leaf;
            const flip = Math.floor(travel / 40) % 2;
            ctx.fillRect(x, y, u * (flip ? 2 : 1), u * (flip ? 1 : 2));
            continue;
          }
          for (let k = 0; k < g.len; k++) {
            ctx.globalAlpha = amb * 0.7 * (1 - k / g.len);
            ctx.fillStyle = '#E8E4F2';
            // Each tail pixel sits where the head was a moment ago, on the same wave.
            const ty = Math.round((g.y + Math.sin((travel - k * u) * 0.012) * g.amp) / u) * u;
            ctx.fillRect(x - k * u, ty, u, u);
          }
        }
        ctx.globalAlpha = 1;
      }

      // 5. The title.
      if (fade > 0 && t >= T.title) {
        const px = Math.max(4, Math.floor(Math.min(w * 0.72, 900) / 54));
        const small = Math.max(3, Math.round(px * 0.45));
        const titleY = h * 0.36;
        ctx.globalAlpha = fade;
        drawWord(ctx, 'WELCOME TO', w / 2, titleY - 3.5 * px - 2.6 * px - 3.5 * small, small, t, T.title, '#E8E4F2', '#1A1230');
        drawWord(ctx, 'DRIFTFALL', w / 2, titleY, px, t, T.title + 650, MARKER, '#1A1230');
        const sub = clamp01((t - (T.title + 1600)) / 400);
        if (sub > 0) {
          ctx.globalAlpha = fade * sub;
          ctx.fillStyle = '#E8E4F2';
          ctx.font = `600 ${Math.max(13, Math.round(px * 1.15))}px Figtree, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(translateText('ENTERING DRIFTFALL'), w / 2, titleY + px * 6.5);
        }
        ctx.globalAlpha = 1;
      }
    } else {
      // 3. Leaving: the page you're going to rebuilds, pixel by pixel.
      for (const p of assemble) {
        const k = clamp01((t - p.delay) / 420);
        if (k <= 0) continue;
        const e = easeOutCubic(k);
        const y = p.y + (1 - e) * p.b;
        spin(p.x + cell / 2, y + cell / 2, p.s * (1 - e));
        ctx.fillStyle = p.c;
        ctx.fillRect(-cell / 2, -cell / 2, cell, cell);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 4. Sharpen into the real page.
      if (after && t >= T.outStart) {
        const q = (t - T.outStart) / 160;
        pixelated(after, q < 1 ? Math.max(6, cell / 2) : Math.max(3, cell / 4));
        if (q >= 1 && !skipped) {
          skipped = true;
          finish();
          return;
        }
      }
    }

    // A quiet hint that this can be skipped.
    if (t > 500 && t < T.outStart) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = enter ? '#E8E4F2' : INK;
      ctx.font = '500 13px Figtree, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(translateText('Click or press any key to skip'), w - 20, h - 18);
      ctx.globalAlpha = 1;
    }

    if (t >= T.end) {
      finish();
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const skip = (e: Event) => {
    if (e instanceof KeyboardEvent && (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta')) return;
    e.preventDefault();
    e.stopPropagation();
    finish();
  };
  o.host.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', skip, true);

  return () => {
    o.host.removeEventListener('pointerdown', skip);
    window.removeEventListener('keydown', skip, true);
    cancelAnimationFrame(raf);
  };
}

export default function ArenaTransition() {
  const navigate = useNavigate();
  const location = useLocation();
  const host = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const running = useRef(false);
  const prevPath = useRef(location.pathname);
  const cleanup = useRef<() => void>(() => {});

  const start = (dir: Dir, origin: { x: number; y: number }, fromClick: boolean, to?: string) => {
    if (!host.current || running.current) return;
    running.current = true;
    if (status.current) status.current.textContent = dir === 'enter' ? 'Entering Driftfall' : 'Leaving Driftfall';
    const isReady = () =>
      dir === 'enter'
        ? Boolean(document.querySelector('[data-arena-shell]'))
        : !document.querySelector('[data-arena-shell]') && !document.querySelector('#main-content > [role="status"]');
    cleanup.current = runCutscene({
      dir,
      origin,
      fromClick,
      host: host.current,
      isReady,
      go: () => {
        if (to) navigate(to);
      },
      onDone: () => {
        running.current = false;
        cleanup.current();
        cleanup.current = () => {};
        if (status.current) status.current.textContent = '';
      },
    });
  };

  // Links that cross into or out of the Arena play the cutscene first.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || running.current) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const fromArena = isArenaPath(window.location.pathname);
      if (fromArena === isArenaPath(url.pathname) || prefersReducedMotion()) return;
      e.preventDefault();
      e.stopPropagation();
      start(fromArena ? 'exit' : 'enter', { x: e.clientX || window.innerWidth / 2, y: e.clientY || window.innerHeight / 2 }, true, url.pathname + url.search + url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Crossings that didn't come from a link (back button, code): play the second half.
  useLayoutEffect(() => {
    const from = prevPath.current;
    prevPath.current = location.pathname;
    if (from === location.pathname || running.current || prefersReducedMotion()) return;
    const was = isArenaPath(from);
    const now = isArenaPath(location.pathname);
    if (was !== now) start(now ? 'enter' : 'exit', { x: window.innerWidth / 2, y: window.innerHeight / 2 }, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => () => cleanup.current(), []);

  return (
    <div ref={host} data-cutscene className="fixed inset-0 z-[100] hidden cursor-pointer select-none">
      <p ref={status} role="status" className="sr-only" />
    </div>
  );
}
