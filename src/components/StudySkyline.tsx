import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion } from 'framer-motion';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as RKeyboardEvent,
  type PointerEvent as RPointerEvent,
} from 'react';
import { Building2, Flame, Grid2x2, Star, Trophy, type LucideIcon } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';

/**
 * A year of study, as a heatmap that stands up into a city.
 *
 * Flat, it's a grid of days, deeper green for busier days. Switch to Skyline
 * and the grid tilts back and turns while every day rises into a block as tall
 * as its count, a wave running from the oldest week to today. Drag sideways to
 * walk round it. Point at a day to read it; point at a streak and only its
 * days stay lit. Arrow keys move day by day when the chart has focus.
 */

type Props = {
  title?: string;
  /** Activity per day, oldest first, the last one being today. */
  data: number[];
  /** What one of them is called, and many. */
  noun?: [string, string];
  defaultSkyline?: boolean;
  className?: string;
};

const PALETTE: [string, string, string, string, string] = ['#EEF1EF', '#C9E8C9', '#8CC98F', '#5C9C63', '#2F6B3A'];
const EMPTY = '#EEF1EF';
const INK = '#241C18';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY = 86400000;

type Cell = { w: number; d: number; v: number; date: Date; lvl: number };
type Pt = [number, number];

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k >= 1 ? c + (255 - c) * (k - 1) : c * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
const mix = (a: string, b: string, t: number) => {
  if (t <= 0.001) return a;
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
};
const inPoly = (x: number, y: number, p: Pt[]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
};
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const longDate = (d: Date) => `${WD[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;

export default function StudySkyline({ title = 'Your study year', data, noun = ['activity', 'activities'], defaultSkyline = false, className = '' }: Props) {
  const { reduceMotion } = useAccessibility();
  const reduce = !!useReducedMotion() || reduceMotion;
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const tipEl = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { margin: '100px' });
  const [end] = useState(() => new Date());
  const [sky, setSky] = useState(defaultSkyline);
  const [w, setW] = useState(900);
  const [hover, setHover] = useState<number | null>(null);
  const [streak, setStreak] = useState<'long' | 'now' | 'best' | null>(null);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.getBoundingClientRect().width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = w < 600;
  const tiny = w < 400;
  const WEEKS = narrow ? 26 : 53;

  // ── The grid of days ──────────────────────────────────────────────────
  const { cells, total, longest, current, best } = useMemo(() => {
    const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    const count = (WEEKS - 1) * 7 + endDay.getDay() + 1;
    const start = new Date(endDay.getTime() - (count - 1) * DAY);
    const vals = data.slice(-count);
    while (vals.length < count) vals.unshift(0);
    const sorted = vals.filter((v) => v > 0).sort((a, b) => a - b);
    const q = (f: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * f))] ?? 1;
    const cut = [q(0.25), q(0.5), q(0.75)];
    const cells: Cell[] = vals.map((v, i) => ({
      w: Math.floor(i / 7),
      d: i % 7,
      v,
      date: new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
      lvl: v <= 0 ? 0 : v <= cut[0] ? 1 : v <= cut[1] ? 2 : v <= cut[2] ? 3 : 4,
    }));
    let best = { from: 0, to: -1 };
    let run = 0;
    for (let i = 0; i < cells.length; i++) {
      run = cells[i].v > 0 ? run + 1 : 0;
      if (run > best.to - best.from + 1) best = { from: i - run + 1, to: i };
    }
    // The current streak runs up to today, or up to yesterday if today has nothing yet.
    const lastDay = cells.length > 0 && cells[cells.length - 1].v === 0 ? cells.length - 2 : cells.length - 1;
    let cur = 0;
    for (let i = lastDay; i >= 0 && cells[i].v > 0; i--) cur++;
    let top = 0;
    for (let i = 1; i < cells.length; i++) if (cells[i].v > cells[top].v) top = i;
    return {
      cells,
      total: vals.reduce((a, b) => a + b, 0),
      longest: best,
      current: { from: lastDay - cur + 1, to: cur > 0 ? lastDay : lastDay - 1 },
      best: top,
    };
  }, [data, end, WEEKS]);
  const max = useMemo(() => Math.max(1, ...cells.map((c) => c.v)), [cells]);

  const inStreak = (i: number) =>
    streak === 'long' ? i >= longest.from && i <= longest.to : streak === 'now' ? i >= current.from && i <= current.to : streak === 'best' ? i === best && cells[best].v > 0 : true;

  // ── Camera ────────────────────────────────────────────────────────────
  const P = useMotionValue(defaultSkyline ? 1 : 0); // 0 flat, 1 skyline
  const yaw = useMotionValue(0); // extra turn from dragging, degrees
  const flatH = useMemo(() => {
    const left = narrow ? 26 : 32;
    const pitch = (Math.min(w, 1100) - (narrow ? 32 : 48) - left) / WEEKS;
    return Math.round(pitch * 7 + 30);
  }, [w, narrow, WEEKS]);
  const skyH = narrow ? Math.round(Math.min(280, (w - 32) * 0.56 + 34)) : 330;
  const H = useMotionValue(defaultSkyline ? skyH : flatH);
  useEffect(() => {
    const update = () => H.set(flatH + (skyH - flatH) * ease(Math.min(1, P.get() * 1.4)));
    update();
    return P.on('change', update);
  }, [P, H, flatH, skyH]);

  const toggle = (to: boolean) => {
    if (to === sky) return;
    setSky(to);
    setHover(null);
    if (reduce) {
      P.set(to ? 1 : 0);
      yaw.set(0);
      return;
    }
    animate(P, to ? 1 : 0, { duration: to ? 1.9 : 1.1, ease: to ? [0.33, 0, 0.2, 1] : [0.5, 0, 0.3, 1] });
    if (!to) animate(yaw, 0, { duration: 1.1, ease: [0.5, 0, 0.3, 1] });
  };

  // ── Drawing ───────────────────────────────────────────────────────────
  const geom = useRef<{ tops: Pt[][]; sides: Pt[][][]; order: number[] }>({ tops: [], sides: [], order: [] });
  const state = useRef({ hover, streakOn: streak != null, inStreak, cells, max, WEEKS, narrow });
  state.current = { hover, streakOn: streak != null, inStreak, cells, max, WEEKS, narrow };
  const glow = useRef<number[]>([]);
  const lift = useRef<number[]>([]);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv || !inView) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;
    let last = performance.now();
    const t0 = performance.now();
    const font = getComputedStyle(cv).fontFamily || 'system-ui, sans-serif';
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = state.current;
      const cw = cv.clientWidth;
      const ch = cv.clientHeight;
      if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
        cv.width = Math.round(cw * dpr);
        cv.height = Math.round(ch * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const p = P.get();
      const e = ease(p);
      // A top-down view that tilts back and turns as p goes to 1.
      const a = ((-14 * e + yaw.get() * e) * Math.PI) / 180;
      const b = (52 * e * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const cb = Math.cos(b);
      const sb = Math.sin(b);
      const Wk = st.WEEKS;
      const gx = Wk / 2;
      const gy = 3.5;
      const proj = (x: number, y: number, z: number): Pt => {
        const X = x - gx;
        const Y = y - gy;
        const xr = X * ca - Y * sa;
        const yr = X * sa + Y * ca;
        return [xr, yr * cb - z * sb];
      };
      const depth = (x: number, y: number) => (x - gx) * sa + (y - gy) * ca;
      // Fit the ground and the tallest block in the box, leaving room for labels.
      const zMax = 4.9 * e;
      const corners = [proj(0, 0, 0), proj(Wk, 0, 0), proj(0, 7, 0), proj(Wk, 7, 0), proj(0, 0, zMax), proj(Wk, 0, zMax), proj(0, 7, zMax), proj(Wk, 7, zMax)];
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const [x, y] of corners) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      const padL = st.narrow ? 26 : 32;
      const padB = 22;
      const S = Math.min((cw - padL - 4) / (x1 - x0), (ch - padB - 6) / (y1 - y0));
      const ox = padL + (cw - padL - 4 - (x1 - x0) * S) / 2 - x0 * S;
      const oy = 4 + (ch - padB - 6 - (y1 - y0) * S) / 2 - y0 * S;
      const scr = (x: number, y: number, z: number): Pt => {
        const [u, v] = proj(x, y, z);
        return [ox + u * S, oy + v * S];
      };

      // The ground's shadow, once standing.
      if (e > 0.02) {
        const g = [scr(-0.4, -0.4, 0), scr(Wk + 0.4, -0.4, 0), scr(Wk + 0.4, 7.4, 0), scr(-0.4, 7.4, 0)];
        ctx.save();
        ctx.globalAlpha = 0.6 * e;
        ctx.fillStyle = '#F4F2EC';
        ctx.shadowColor = 'rgba(36,28,24,.18)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
        ctx.beginPath();
        g.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const cells = st.cells;
      const n = cells.length;
      if (glow.current.length !== n) glow.current = cells.map(() => 1);
      if (lift.current.length !== n) lift.current = cells.map(() => 0);
      const order = cells.map((_, i) => i).sort((i, j) => depth(cells[i].w + 0.5, cells[i].d + 0.5) - depth(cells[j].w + 0.5, cells[j].d + 0.5));
      const tops: Pt[][] = new Array(n);
      const sides: Pt[][][] = new Array(n);
      const gap = 0.16 + 0.04 * e;
      const appear = reduce ? 1 : Math.min(1, (now - t0) / 700);
      // Light from the upper left of the city.
      const faces: [number, number, number][] = [
        [1, 0, 0.74],
        [-1, 0, 0.9],
        [0, 1, 0.62],
        [0, -1, 0.95],
      ];
      for (const i of order) {
        const c = cells[i];
        const want = st.streakOn ? (st.inStreak(i) ? 1 : 0.12) : st.hover != null ? (i === st.hover ? 1 : 0.82) : 1;
        glow.current[i] += (want - glow.current[i]) * Math.min(1, dt * 10);
        lift.current[i] += ((i === st.hover ? 1 : 0) - lift.current[i]) * Math.min(1, dt * 12);
        // The rise runs as a wave from the oldest week to today.
        const wave = ease(p * 1.45 - (c.w / Wk) * 0.45);
        const hgt = (c.v > 0 ? 0.3 + (c.v / st.max) * 4.6 : 0.06) * wave + lift.current[i] * 0.35 * e;
        const xa = c.w + gap / 2;
        const xb = c.w + 1 - gap / 2;
        const ya = c.d + gap / 2;
        const yb = c.d + 1 - gap / 2;
        const top: Pt[] = [scr(xa, ya, hgt), scr(xb, ya, hgt), scr(xb, yb, hgt), scr(xa, yb, hgt)];
        tops[i] = top;
        const gl = glow.current[i] * appear;
        const base = mix(PALETTE[c.lvl], EMPTY, 1 - gl);
        sides[i] = [];
        ctx.globalAlpha = appear;
        if (hgt > 0.02 && e > 0.01) {
          for (const [nx, ny, k] of faces) {
            if (nx * sa + ny * ca <= 0.001) continue;
            const q: Pt[] =
              nx === 1
                ? [scr(xb, ya, hgt), scr(xb, yb, hgt), scr(xb, yb, 0), scr(xb, ya, 0)]
                : nx === -1
                  ? [scr(xa, yb, hgt), scr(xa, ya, hgt), scr(xa, ya, 0), scr(xa, yb, 0)]
                  : ny === 1
                    ? [scr(xb, yb, hgt), scr(xa, yb, hgt), scr(xa, yb, 0), scr(xb, yb, 0)]
                    : [scr(xa, ya, hgt), scr(xb, ya, hgt), scr(xb, ya, 0), scr(xa, ya, 0)];
            sides[i].push(q);
            const g = ctx.createLinearGradient(q[0][0], q[0][1], q[3][0], q[3][1]);
            g.addColorStop(0, shade(base, k));
            g.addColorStop(1, shade(base, k * 0.8));
            ctx.fillStyle = g;
            ctx.beginPath();
            q.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.closePath();
            ctx.fill();
          }
        }
        // The top: rounded while it's a flat tile, crisp once it's a roof.
        const r = (2.6 * (1 - e) + 0.6) * Math.min(1, S / 14);
        const cx = (top[0][0] + top[2][0]) / 2;
        const cy = (top[0][1] + top[2][1]) / 2;
        ctx.fillStyle = shade(base, 1 + 0.08 * e);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineJoin = 'round';
        ctx.lineWidth = r * 2;
        const span = Math.max(1, Math.hypot(top[2][0] - top[0][0], top[2][1] - top[0][1]));
        const ins = Math.min(0.45, (2.83 * r) / span);
        ctx.beginPath();
        top.forEach(([x, y], j) => {
          const px = x + (cx - x) * ins;
          const py = y + (cy - y) * ins;
          if (j) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (e > 0.2 && c.v > 0) {
          ctx.globalAlpha = gl * 0.55 * e;
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(top[3][0], top[3][1]);
          ctx.lineTo(top[0][0], top[0][1]);
          ctx.lineTo(top[1][0], top[1][1]);
          ctx.stroke();
        }
        if (i === st.hover) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          top.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      geom.current = { tops, sides, order };

      // Month and weekday labels, laid on the ground so they travel with it.
      ctx.fillStyle = '#8A8076';
      ctx.font = `${st.narrow ? 10 : 11}px ${font}`;
      ctx.textBaseline = 'middle';
      let lastMonth = -1;
      for (const c of cells) {
        if (c.d !== 0 && !(c.w === 0 && c.d === cells[0].d)) continue;
        const m = c.date.getMonth();
        if (m === lastMonth) continue;
        lastMonth = m;
        if (c.w > Wk - 2) continue;
        const [x, y] = scr(c.w + 0.1, 7.75 + 0.25 * e, 0);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1 - 0.25 * e;
        ctx.fillText(MON[m], x, y);
      }
      ctx.textAlign = 'right';
      for (const d of [1, 3, 5]) {
        const [x, y] = scr(-0.35, d + 0.5, 0);
        ctx.globalAlpha = 1 - 0.6 * e;
        ctx.fillText(WD[d], x - 2, y);
      }
      ctx.globalAlpha = 1;

      // Keep the label pinned over the day it's reading.
      const hv = st.hover;
      if (hv != null && tops[hv]) {
        const tp = tops[hv];
        const tx = (tp[0][0] + tp[1][0] + tp[2][0] + tp[3][0]) / 4;
        const ty = Math.min(tp[0][1], tp[1][1], tp[2][1], tp[3][1]);
        tipEl.current?.style.setProperty('transform', `translate(${tx}px, ${ty - 8}px) translate(-50%, -100%)`);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [inView, P, yaw, reduce]);

  // ── Pointing and dragging ─────────────────────────────────────────────
  const pickAt = (x: number, y: number) => {
    const { tops, sides, order } = geom.current;
    for (let k = order.length - 1; k >= 0; k--) {
      const i = order[k];
      if (tops[i] && inPoly(x, y, tops[i])) return i;
      for (const q of sides[i] ?? []) if (inPoly(x, y, q)) return i;
    }
    return null;
  };
  const drag = useRef<{ x: number; yaw: number; id: number; moved: boolean; t: number; v: number } | null>(null);
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    const dg = drag.current;
    if (dg && dg.id === e.pointerId && sky) {
      const dx = e.clientX - dg.x;
      if (Math.abs(dx) > 3) dg.moved = true;
      if (dg.moved) {
        const now = performance.now();
        const ny = Math.max(-40, Math.min(40, dg.yaw + dx * 0.32));
        dg.v = ((ny - yaw.get()) / Math.max(1, now - dg.t)) * 1000;
        dg.t = now;
        yaw.set(ny);
        setHover(null);
        return;
      }
    }
    if (e.pointerType === 'mouse' || !sky) setHover(pickAt(e.clientX - r.left, e.clientY - r.top));
  };
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (!sky) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, yaw: yaw.get(), id: e.pointerId, moved: false, t: performance.now(), v: 0 };
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const dg = drag.current;
    drag.current = null;
    if (!dg || dg.id !== e.pointerId) return;
    if (dg.moved) {
      const to = Math.max(-40, Math.min(40, yaw.get() + dg.v * 0.18));
      if (reduce) yaw.set(to);
      else animate(yaw, to, { type: 'spring', velocity: dg.v, stiffness: 90, damping: 20 });
    } else {
      const r = boxRef.current?.getBoundingClientRect();
      if (r) setHover(pickAt(e.clientX - r.left, e.clientY - r.top));
    }
  };
  const onKey = (e: RKeyboardEvent<HTMLDivElement>) => {
    const n = cells.length;
    let i = hover ?? n - 1;
    if (e.key === 'ArrowLeft') i -= 7;
    else if (e.key === 'ArrowRight') i += 7;
    else if (e.key === 'ArrowUp') i -= 1;
    else if (e.key === 'ArrowDown') i += 1;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = n - 1;
    else if (e.key === 'Escape') return setHover(null);
    else return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const hc = hover != null ? cells[hover] : null;
  const days = (a: { from: number; to: number }) => Math.max(0, a.to - a.from + 1);
  const bestCell = cells[best];
  const chips: { id: 'long' | 'now' | 'best'; Icon: LucideIcon; tint: string; label: string; value: string }[] = [
    { id: 'now', Icon: Flame, tint: 'text-[#E8772E]', label: 'Current streak', value: `${days(current)} ${days(current) === 1 ? 'day' : 'days'}` },
    { id: 'long', Icon: Trophy, tint: 'text-[#D9A400]', label: 'Longest streak', value: `${days(longest)} ${days(longest) === 1 ? 'day' : 'days'}` },
    { id: 'best', Icon: Star, tint: 'text-[#5C9C63]', label: 'Busiest day', value: bestCell && bestCell.v > 0 ? `${bestCell.v} on ${MON[bestCell.date.getMonth()]} ${bestCell.date.getDate()}` : 'None yet' },
  ];
  const span = narrow ? 'in the last six months' : 'in the last year';

  return (
    <div ref={rootRef} className={`relative w-full overflow-hidden rounded-3xl border border-[#E3E8E4] bg-white text-[#241C18] ${narrow ? 'p-4' : 'p-6'} ${className}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`truncate font-semibold tracking-tight ${narrow ? 'text-lg' : 'text-xl'}`}>{title}</h2>
          <p className="truncate text-sm text-[#7A6D61]">
            {total > 0 ? (
              <>
                <b className="font-semibold tabular-nums text-[#241C18]">{total.toLocaleString('en-US')}</b> {total === 1 ? noun[0] : noun[1]} {span}
              </>
            ) : (
              'Finish a lesson step and today’s square fills in.'
            )}
          </p>
        </div>
        <div role="radiogroup" aria-label="View" className="relative flex shrink-0 rounded-full bg-[#F4F2EC] p-[3px]">
          {[
            { on: false, label: 'Grid', Icon: Grid2x2 },
            { on: true, label: 'Skyline', Icon: Building2 },
          ].map((o) => {
            const active = o.on === sky;
            return (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                onClick={() => toggle(o.on)}
                onKeyDown={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                    e.preventDefault();
                    toggle(!sky);
                    (e.currentTarget.parentElement?.children[sky ? 0 : 1] as HTMLElement | undefined)?.focus();
                  }
                }}
                className={`relative z-0 flex items-center gap-1.5 rounded-full px-3 py-[5px] text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#5C9C63]/60 ${active ? 'text-[#241C18]' : 'text-[#7A6D61] hover:text-[#241C18]'}`}
              >
                {active && (
                  <motion.span
                    layoutId={`${uid}-seg`}
                    className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_1px_2px_rgba(36,28,24,.14),0_3px_8px_-2px_rgba(36,28,24,.12)]"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }}
                  />
                )}
                <o.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tiny ? <span className="sr-only">{o.label}</span> : o.label}
              </button>
            );
          })}
        </div>
      </header>

      <motion.div
        ref={boxRef}
        tabIndex={0}
        role="img"
        aria-label={`${title}: ${total} ${noun[1]} ${span}. Use the arrow keys to read each day.`}
        className={`relative mt-4 select-none rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-[#5C9C63]/50 ${sky ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'} touch-pan-y`}
        style={{ height: H }}
        onPointerMove={onMove}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && !drag.current && setHover(null)}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
      >
        <canvas ref={cvRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        <div ref={tipEl} className="pointer-events-none absolute left-0 top-0 z-10">
          <AnimatePresence>
            {hc && (
              <motion.div
                key="tip"
                className="keep-white whitespace-nowrap rounded-xl bg-[#241C18] px-2.5 py-1.5 text-white shadow-[0_8px_20px_-8px_rgba(36,28,24,.5)]"
                initial={reduce ? false : { opacity: 0, y: 4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.14 }}
              >
                <span className="block text-[13px] font-semibold tabular-nums">{hc.v === 0 ? 'Nothing logged' : `${hc.v} ${hc.v === 1 ? noun[0] : noun[1]}`}</span>
                <span className="block text-[11px] text-white/60">{longDate(hc.date)}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className={`mt-4 flex flex-wrap items-center gap-2 ${narrow ? '' : 'justify-between'}`}>
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => {
            const on = streak === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                aria-label={`${c.label}: ${c.value}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setStreak(c.id)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setStreak(null)}
                onFocus={() => setStreak(c.id)}
                onBlur={() => setStreak(null)}
                onClick={() => setStreak((s) => (s === c.id ? null : c.id))}
                className={`flex items-center gap-2 rounded-full py-1.5 pl-2 pr-3 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#5C9C63]/60 ${on ? 'keep-white bg-[#241C18] text-white' : 'bg-[#F4F2EC] text-[#241C18] hover:bg-[#ECE8DF]'}`}
              >
                <span className={`grid h-5 w-5 place-items-center rounded-full ${c.tint} ${on ? 'bg-white/15' : 'bg-white'}`}>
                  <c.Icon className="h-3 w-3" aria-hidden="true" />
                </span>
                {!tiny && <span className={on ? 'text-white/70' : 'text-[#7A6D61]'}>{c.label}</span>}
                <span className="font-semibold tabular-nums">{tiny ? `${c.label.split(' ')[0]} ${c.value}` : c.value}</span>
              </button>
            );
          })}
        </div>
        {!narrow && (
          <div className="flex items-center gap-1.5 text-xs text-[#7A6D61]" aria-hidden="true">
            Less
            {PALETTE.map((c) => (
              <span key={c} className="h-[11px] w-[11px] rounded-[3px]" style={{ background: c }} />
            ))}
            More
          </div>
        )}
      </div>
    </div>
  );
}

