import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useJudgeGuide } from '../lib/judgeGuide';
import { prefersReducedMotion } from '../lib/motion';
import { translateText } from '../lib/pageTranslator';
import { useLearner } from '../lib/useLearner';

/*
 * The way into the AI Tour: the model reads the page you're on.
 *
 * Entering: nerve fibres grow out from where you clicked and the page goes dark
 * behind them. The page's own words stay lit as tokens, then stream into a
 * neural network, and the camera dives through it into the tour.
 *
 * Leaving: the network pulls back into a point and the page is there around it.
 *
 * Any click or key skips it. With reduced motion on, navigation is instant.
 * Crossings between the tour and Driftfall belong to ArenaTransition.
 */

type Dir = 'enter' | 'exit';
type Point = { x: number; y: number };
type Fibre = { x0: number; y0: number; x1: number; y1: number; from: number; to: number; width: number };
type Word = { text: string; x: number; y: number; w: number; h: number; font: string; spacing: string; far: number; wait: number; turn: number };
type Neuron = { x: number; y: number; z: number; r: number; phase: number };
type Axon = { a: number; b: number; bend: number; speed: number; offset: number };

const BLACK = '#000000';
const GREEN = '#3EEA80';
const MINT = '#BBF7D2';
const INK = '#E9FFF1';
const FONT = 'Figtree, system-ui, sans-serif';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ramp = (t: number, from: number, to: number) => clamp01((t - from) / (to - from));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const isArena = (path: string) => path === '/arena' || path.startsWith('/arena/');

/** Branching fibres from `origin`. `from`/`to` are distances along the branch, so it can be drawn as it grows. */
function growFibres(origin: Point, reach: number): Fibre[] {
  const out: Fibre[] = [];
  const edge = 60;
  // Each arm gets its own share, so the first ones can't use up the whole tree.
  let budget = 0;
  const grow = (x: number, y: number, angle: number, travelled: number, width: number, depth: number) => {
    while (travelled < reach && budget > 0) {
      if (x < -edge || y < -edge || x > window.innerWidth + edge || y > window.innerHeight + edge) return;
      budget--;
      const step = 22 + Math.random() * 34;
      angle += (Math.random() - 0.5) * 0.62;
      const nx = x + Math.cos(angle) * step;
      const ny = y + Math.sin(angle) * step;
      out.push({ x0: x, y0: y, x1: nx, y1: ny, from: travelled, to: travelled + step, width });
      travelled += step;
      x = nx;
      y = ny;
      width = Math.max(0.7, width * 0.95);
      if (depth < 3 && Math.random() < 0.2) {
        grow(x, y, angle + (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.5), travelled, width * 0.65, depth + 1);
      }
    }
  };
  const arms = 16;
  for (let i = 0; i < arms; i++) {
    budget = 90;
    grow(origin.x, origin.y, ((i + Math.random() * 0.6) / arms) * Math.PI * 2, 0, 4.2, 0);
  }
  return out;
}

/** Words on screen right now, where they sit and how they look. */
function wordsOnScreen(ignore: Element, origin: Point, max: number): Word[] {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const found: Word[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let visited = 0;
  for (let node = walker.nextNode(); node && visited < 4000; node = walker.nextNode()) {
    visited++;
    const text = node.nodeValue ?? '';
    const el = node.parentElement;
    if (!text.trim() || !el || ignore.contains(el) || el.closest('script, style, noscript')) continue;
    const box = el.getBoundingClientRect();
    if (box.bottom < 0 || box.top > vh || box.right < 0 || box.left > vw || box.width < 2) continue;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const cs = getComputedStyle(el);
    for (const match of text.matchAll(/\S{1,18}/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const r = range.getBoundingClientRect();
      if (r.width < 4 || r.left < 0 || r.right > vw || r.top < 0 || r.bottom > vh) continue;
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const px = parseFloat(cs.fontSize);
      found.push({
        text: match[0],
        x,
        y,
        w: r.width,
        h: Math.min(r.height, px * 1.1),
        font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,
        spacing: cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing,
        far: Math.hypot(x - origin.x, y - origin.y),
        // Headlines go first, so they're gone before the title comes up.
        wait: px > 28 ? Math.random() * 60 : 80 + Math.random() * 380,
        turn: (Math.random() - 0.5) * 1.6,
      });
    }
  }
  // Thin a busy page out evenly rather than keeping only the top of it.
  for (let i = found.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [found[i], found[j]] = [found[j], found[i]];
  }
  return found.slice(0, max);
}

const DEEP = 15;

/** Neurons in a long tunnel with a clear middle, each wired to its nearest neighbours. */
function growNetwork(count: number): { neurons: Neuron[]; axons: Axon[] } {
  const neurons: Neuron[] = Array.from({ length: count }, (_, i) => {
    const angle = i * 2.39996 + Math.random() * 0.5;
    const radius = 0.5 + Math.pow(Math.random(), 0.75) * 2.1;
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: 1 + (i / count) * DEEP + Math.random() * 0.4,
      r: 0.028 + Math.random() * 0.05,
      phase: Math.random() * Math.PI * 2,
    };
  });
  const axons: Axon[] = [];
  neurons.forEach((n, a) => {
    neurons
      .map((m, b) => ({ b, d: Math.hypot(m.x - n.x, m.y - n.y, (m.z - n.z) * 0.8) }))
      .filter(({ b, d }) => b > a && d < 1.7)
      .sort((p, q) => p.d - q.d)
      .slice(0, 3)
      .forEach(({ b }) => axons.push({ a, b, bend: (Math.random() - 0.5) * 0.5, speed: 0.0005 + Math.random() * 0.0009, offset: Math.random() }));
  });
  return { neurons, axons };
}

/** A soft green light, drawn once and stamped everywhere. */
function glowSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const x = c.getContext('2d');
  if (!x) return c;
  const g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, 'rgba(233,255,241,1)');
  g.addColorStop(0.12, 'rgba(187,247,210,.95)');
  g.addColorStop(0.3, 'rgba(62,234,128,.42)');
  g.addColorStop(0.62, 'rgba(62,234,128,.1)');
  g.addColorStop(1, 'rgba(62,234,128,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 96, 96);
  return c;
}

type RunOptions = {
  dir: Dir;
  origin: Point;
  /** False when the route already changed (browser back/forward): start from the dark. */
  fromClick: boolean;
  go: () => void;
  isReady: () => boolean;
  host: HTMLDivElement;
  onDone: () => void;
};

// In ms. `hold` is where the clock waits for the next page to be ready.
const ENTER = { nav: 980, hold: 2700, dive: 2700, open: 3400, end: 4300 };
const EXIT = { nav: 380, hold: 480, end: 1350 };

function runCutscene(o: RunOptions) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = w / 2;
  const cy = h / 2;
  const size = Math.max(w, h);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const enter = o.dir === 'enter';
  const T = enter ? ENTER : EXIT;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    o.go();
    o.onDone();
    return () => {};
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const reach = Math.hypot(Math.max(o.origin.x, w - o.origin.x), Math.max(o.origin.y, h - o.origin.y));
  const reading = enter && o.fromClick;
  const words = reading ? wordsOnScreen(o.host, o.origin, w < 768 ? 45 : 90) : [];
  const fibres = reading ? growFibres(o.origin, reach * 1.12) : [];
  const { neurons, axons } = growNetwork(w < 768 ? 130 : 210);
  const glow = glowSprite();

  o.host.appendChild(canvas);
  o.host.style.display = 'block';
  o.host.style.opacity = '1';

  // How far the fibres have grown, and the dark following behind them.
  const grown = (t: number) => Math.pow(ramp(t, 0, 860), 1.35) * reach * 1.12;
  const darkAt = (t: number) => Math.pow(ramp(t, 170, 960), 1.35) * reach * 1.1;
  /** When the dark reaches a point `far` from the click. */
  const reachedAt = (far: number) => 170 + Math.pow(far / (reach * 1.1), 1 / 1.35) * 790;

  // The title resolves letter by letter out of noise, each letter in its own slot.
  const title = translateText('AI Tour');
  const lead = translateText('Going inside the model');
  const titleSize = Math.max(52, Math.min(132, w * 0.115));
  const titleFont = `700 ${titleSize}px ${FONT}`;
  ctx.font = titleFont;
  const simple = /^[ -ɏ]+$/.test(title);
  const total = ctx.measureText(title).width;
  const letters = simple
    ? Array.from(title, (ch, i) => {
        const left = ctx.measureText(title.slice(0, i)).width;
        return { ch, x: left + (ctx.measureText(title.slice(0, i + 1)).width - left) / 2 - total / 2 };
      })
    : [{ ch: title, x: 0 }];
  const NOISE = 'aeionrstl0123456789<>/{}#';

  let navigated = !o.fromClick;
  const navigate = () => {
    if (navigated) return;
    navigated = true;
    o.go();
  };

  let clock = o.fromClick ? 0 : enter ? 960 : 420;
  // Runs even while the clock waits, so the network never freezes.
  let ambient = 0;
  let last = performance.now();
  let waited = 0;
  let settled = 0;
  let raf = 0;
  let finished = false;
  let hideTimer = 0;

  const finish = (fade = 220) => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    navigate();
    o.host.style.transition = `opacity ${fade}ms ease-out`;
    o.host.style.opacity = '0';
    hideTimer = window.setTimeout(() => {
      canvas.remove();
      o.host.style.display = 'none';
      o.host.style.transition = '';
      o.onDone();
    }, fade + 10);
  };

  /** The network seen from `camera`, at `strength` 0 to 1. `rush` stretches neurons into streaks. */
  const drawNetwork = (camera: number, strength: number, rush: number) => {
    if (strength <= 0) return;
    const spin = ambient * 0.00006 + camera * 0.05;
    const cos = Math.cos(spin);
    const sin = Math.sin(spin);
    const lens = size * 0.62;
    const project = (n: Neuron, at = camera) => {
      const d = n.z - at;
      const s = lens / Math.max(0.08, d);
      return { x: cx + (n.x * cos - n.y * sin) * s, y: cy + (n.x * sin + n.y * cos) * s, s, d };
    };
    const seen = neurons.map((n) => project(n));
    // Far neurons sit in fog; ones about to pass the camera fade so they don't pop.
    const light = (d: number) => (d <= 0.12 ? 0 : clamp01((d - 0.12) / 0.5) * clamp01(1.25 - d / 8.5));

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const axon of axons) {
      const a = seen[axon.a];
      const b = seen[axon.b];
      const l = Math.min(light(a.d), light(b.d)) * strength;
      if (l < 0.02) continue;
      const mx = (a.x + b.x) / 2 + (b.y - a.y) * axon.bend;
      const my = (a.y + b.y) / 2 - (b.x - a.x) * axon.bend;
      ctx.globalAlpha = l * 0.42;
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = Math.min(3, 0.5 + (a.s + b.s) * 0.0016);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.stroke();
      // A signal running along the axon.
      const k = (ambient * axon.speed + axon.offset) % 1;
      const q = 1 - k;
      const px = q * q * a.x + 2 * q * k * mx + k * k * b.x;
      const py = q * q * a.y + 2 * q * k * my + k * k * b.y;
      const r = Math.min(26, 5 + (a.s + b.s) * 0.011);
      ctx.globalAlpha = l * 0.9 * Math.sin(k * Math.PI);
      ctx.drawImage(glow, px - r, py - r, r * 2, r * 2);
    }
    neurons.forEach((n, i) => {
      const p = seen[i];
      const l = light(p.d) * strength;
      if (l < 0.02) return;
      const r = Math.min(size * 0.12, n.r * p.s * (1 + 0.14 * Math.sin(ambient * 0.004 + n.phase)) * 1.7);
      if (p.x < -r || p.x > w + r || p.y < -r || p.y > h + r) return;
      if (rush > 0.02) {
        const tail = project(n, camera - rush * 0.5);
        const streak = ctx.createLinearGradient(tail.x, tail.y, p.x, p.y);
        streak.addColorStop(0, 'rgba(62,234,128,0)');
        streak.addColorStop(1, 'rgba(132,241,174,.9)');
        ctx.globalAlpha = l * Math.min(0.7, rush);
        ctx.strokeStyle = streak;
        ctx.lineWidth = Math.min(2.5, r * 0.1);
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.globalAlpha = l;
      ctx.drawImage(glow, p.x - r, p.y - r, r * 2, r * 2);
    });
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  const drawFibres = (t: number) => {
    const length = grown(t);
    const fade = 1 - ramp(t, 900, 1700);
    if (fade <= 0) return;
    ctx.lineCap = 'round';
    // A dark sheath shows up on the light page; the green core shows up on the dark.
    for (const [color, extra, alpha] of [['#062C18', 3, 0.9], [GREEN, 0, 1]] as const) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * fade;
      for (const f of fibres) {
        if (f.from > length) continue;
        const k = clamp01((length - f.from) / (f.to - f.from));
        ctx.lineWidth = f.width + extra;
        ctx.beginPath();
        ctx.moveTo(f.x0, f.y0);
        ctx.lineTo(f.x0 + (f.x1 - f.x0) * k, f.y0 + (f.y1 - f.y0) * k);
        ctx.stroke();
      }
    }
    // Growing tips glow.
    ctx.globalCompositeOperation = 'lighter';
    for (const f of fibres) {
      if (f.from > length || f.to < length || f.width < 1.2) continue;
      const k = (length - f.from) / (f.to - f.from);
      const x = f.x0 + (f.x1 - f.x0) * k;
      const y = f.y0 + (f.y1 - f.y0) * k;
      ctx.drawImage(glow, x - 13, y - 13, 26, 26);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  const drawWords = (t: number) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const word of words) {
      const lit = t - reachedAt(word.far);
      if (lit <= 0) continue;
      // Lit in place first, then drawn into the network along a curve.
      const away = clamp01((t - 980 - word.wait) / 900);
      if (away >= 1) continue;
      const pull = away * away * away;
      const angle = pull * word.turn;
      const dx = (word.x - cx) * (1 - pull);
      const dy = (word.y - cy) * (1 - pull);
      const x = cx + dx * Math.cos(angle) - dy * Math.sin(angle);
      const y = cy + dx * Math.sin(angle) + dy * Math.cos(angle);
      const scale = 1 - pull * 0.94;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const alpha = clamp01(lit / 120) * (1 - ramp(away, 0.82, 1));
      // Each word becomes one token: a box closes around it.
      const box = clamp01((lit - 120) / 260);
      if (box > 0) {
        ctx.globalAlpha = alpha * box * 0.75;
        ctx.strokeStyle = GREEN;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(-word.w / 2 - 4, -word.h / 2 - 2, word.w + 8, word.h + 4, 5);
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = lit < 220 ? INK : MINT;
      ctx.font = word.font;
      ctx.letterSpacing = word.spacing;
      ctx.fillText(word.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  const drawTitle = (t: number) => {
    const shown = ramp(t, 1500, 1720);
    // On the dive the camera passes through the title.
    const pass = ramp(t, ENTER.dive, ENTER.dive + 620);
    if (shown <= 0 || pass >= 1) return;
    const scale = 1 + pass * pass * 5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fade = shown * (1 - smooth(pass));
    // A pool of dark keeps the letters readable over the network.
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, titleSize * 3.6);
    pool.addColorStop(0, 'rgba(0,0,0,.78)');
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = fade;
    ctx.fillStyle = pool;
    ctx.fillRect(-titleSize * 3.6, -titleSize * 3.6, titleSize * 7.2, titleSize * 7.2);
    letters.forEach(({ ch, x }, i) => {
      const at = 1620 + i * 75;
      const settledIn = ramp(t, at, at + 160);
      const noisy = simple && settledIn <= 0 && ch !== ' ';
      ctx.font = titleFont;
      ctx.globalAlpha = fade * (noisy ? 0.4 : 0.55 + 0.45 * settledIn);
      ctx.fillStyle = noisy ? GREEN : INK;
      ctx.fillText(noisy ? NOISE[Math.floor(ambient / 55 + i * 7) % NOISE.length] : ch, x, 0);
    });
    ctx.globalAlpha = fade * ramp(t, 2050, 2300);
    ctx.fillStyle = MINT;
    ctx.font = `500 ${Math.max(16, titleSize * 0.2)}px ${FONT}`;
    ctx.fillText(lead, 0, titleSize * 0.86);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  const drawEnter = (t: number) => {
    // The dark spreads behind the fibres, then opens from the middle onto the tour.
    if (t < 960) {
      const r = darkAt(t);
      if (r > 0) {
        const g = ctx.createRadialGradient(o.origin.x, o.origin.y, Math.max(0, r - 130), o.origin.x, o.origin.y, r);
        g.addColorStop(0, BLACK);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      ctx.fillStyle = BLACK;
      ctx.fillRect(0, 0, w, h);
      const open = smooth(ramp(t, ENTER.open, ENTER.end - 60));
      if (open > 0) {
        const r = open * Math.hypot(cx, cy) * 1.7;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, BLACK);
        g.addColorStop(0.45, BLACK);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    const dive = ramp(t, ENTER.dive, ENTER.end);
    const camera = ambient * 0.00022 + dive * dive * dive * (DEEP + 1.5);
    drawNetwork(camera, smooth(ramp(t, 760, 1700)) * (1 - ramp(t, ENTER.end - 320, ENTER.end)), dive * dive * 2.2);
    drawFibres(t);
    drawWords(t);
    drawTitle(t);
  };

  const drawExit = (t: number) => {
    const dark = smooth(ramp(t, 0, 340));
    const close = ramp(t, EXIT.hold, EXIT.end);
    // Shrinks onto the middle, and the next page is already there around it.
    const r = (1 - easeOut(close)) * Math.hypot(cx, cy) * 1.08;
    ctx.save();
    if (close > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0.01, r), 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.globalAlpha = dark;
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    // Backing out: the camera runs the tunnel in reverse.
    const back = smooth(ramp(t, 0, EXIT.end));
    drawNetwork((1 - back) * 9 - back * 3, dark, 0.5 * (1 - back));
    ctx.restore();
    if (close > 0 && close < 1) {
      ctx.globalAlpha = 1 - close * 0.4;
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  };

  const frame = (now: number) => {
    // Real time, so a slow machine drops frames instead of slowing the scene.
    const dt = Math.min(200, now - last);
    const real = now - last;
    last = now;
    ambient += dt;
    // Hold until the next page has rendered, plus a beat for its first heavy frames (at most 3 s).
    if (clock < T.hold && clock + dt >= T.hold && waited < 3000) {
      waited += real;
      settled = o.isReady() ? settled + dt : 0;
      clock = settled > 160 ? T.hold : T.hold - 0.01;
    } else clock += dt;

    if (!navigated && clock >= T.nav) navigate();
    ctx.clearRect(0, 0, w, h);
    if (enter) drawEnter(clock);
    else drawExit(clock);

    // A quiet hint that this can be skipped.
    if (enter && clock > 1100 && clock < ENTER.dive) {
      ctx.globalAlpha = 0.7 * ramp(clock, 1100, 1400);
      ctx.fillStyle = MINT;
      ctx.font = `500 14px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(translateText('Click or press any key to skip'), w - 20, h - 18);
      ctx.globalAlpha = 1;
    }

    if (clock >= T.end) {
      finish(60);
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const skip = (e: Event) => {
    if (e instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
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
    window.clearTimeout(hideTimer);
    canvas.remove();
  };
}

export default function TourTransition() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // New visitors are sent to the tour's info page instead, so that isn't a crossing.
  const learner = useLearner();
  const judging = useJudgeGuide().active;
  const open = Boolean(learner) || judging;
  const openRef = useRef(open);
  openRef.current = open;
  const host = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const running = useRef(false);
  const prev = useRef(pathname);
  const cleanup = useRef<() => void>(() => {});

  const start = (dir: Dir, origin: Point, fromClick: boolean, to?: string) => {
    if (!host.current || running.current) return;
    running.current = true;
    if (status.current) status.current.textContent = dir === 'enter' ? 'Entering the AI Tour' : 'Leaving the AI Tour';
    cleanup.current = runCutscene({
      dir,
      origin,
      fromClick,
      host: host.current,
      isReady: () =>
        dir === 'enter'
          ? Boolean(document.querySelector('.cinema canvas, .cinema .cinema-entry'))
          : !document.querySelector('.cinema') && !document.querySelector('#main-content > [role="status"]'),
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

  // Links into or out of the tour play the cutscene first.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || running.current || !openRef.current) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      const here = window.location.pathname;
      if (url.origin !== window.location.origin || isArena(here) || isArena(url.pathname)) return;
      const leaving = here === '/tour';
      if (leaving === (url.pathname === '/tour') || prefersReducedMotion()) return;
      e.preventDefault();
      e.stopPropagation();
      // A link opened with the keyboard has no pointer position: start from the link itself.
      const box = a.getBoundingClientRect();
      const origin = e.detail ? { x: e.clientX, y: e.clientY } : { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      start(leaving ? 'exit' : 'enter', origin, true, url.pathname + url.search + url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Crossings that didn't come from a link (back button, code): play the second half.
  useLayoutEffect(() => {
    const from = prev.current;
    prev.current = pathname;
    if (from === pathname || running.current || !open || isArena(from) || isArena(pathname) || prefersReducedMotion()) return;
    if ((from === '/tour') !== (pathname === '/tour')) {
      start(pathname === '/tour' ? 'enter' : 'exit', { x: window.innerWidth / 2, y: window.innerHeight / 2 }, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => () => cleanup.current(), []);

  return (
    <div ref={host} data-cutscene translate="no" className="fixed inset-0 z-[100] hidden cursor-pointer select-none">
      <p ref={status} role="status" className="sr-only" />
    </div>
  );
}
