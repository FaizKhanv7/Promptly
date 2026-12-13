// Canvas particle engine for spell effects, impacts, confetti and ambient
// drifting leaves. One canvas per scene; the loop only runs while something
// is alive (or ambient mode is on), so idle screens cost nothing.
//
// Everything respects reduced motion: when `reduce` is set the effect
// methods do nothing (projectiles resolve instantly so game logic that
// waits on a hit still runs).

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { UI_FONT } from '../../lib/typography';
import { translateText } from '../../lib/pageTranslator';

export type Pt = { x: number; y: number };

export type Shape = 'dot' | 'star' | 'confetti' | 'smoke' | 'leaf' | 'glyph' | 'firefly';
type Particle = {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string; shape: Shape;
  rot: number; vr: number; g: number; grow: number; drag: number; ambient?: boolean; text?: string;
};
type Ring = { x: number; y: number; r: number; max: number; life: number; dur: number; color: string };
type Bolt = { pts: Pt[]; life: number; dur: number; color: string; width?: number };
type Proj = { from: Pt; to: Pt; ctrl: Pt; t: number; dur: number; color: string; size: number; trail?: string[]; trailShape?: Shape; onHit?: () => void };

type BurstOpts = {
  color: string | string[];
  count?: number;
  speed?: number;
  size?: number;
  gravity?: number;
  life?: number;
  shape?: Shape;
  /** Draw code symbols ("0", "{}", "</>") instead of dots. */
  glyphs?: string[];
  spread?: number; // radians, centered on `angle`
  angle?: number;
  drag?: number;
};

export type FxApi = {
  burst: (p: Pt, o: BurstOpts) => void;
  ring: (p: Pt, color: string, radius?: number, dur?: number) => void;
  bolt: (from: Pt, to: Pt, color: string) => void;
  /** A thick straight laser beam that fades out. */
  beam: (from: Pt, to: Pt, color: string, dur?: number, width?: number) => void;
  /** Particles gathering toward a point: a charge-up. */
  converge: (p: Pt, color: string, count?: number, radius?: number, dur?: number) => void;
  /** `trail` colours a thicker wake behind it (an elemental shot); `trailShape` picks its particles. */
  projectile: (from: Pt, to: Pt, o: { color: string; size?: number; duration?: number; arc?: number; trail?: string[]; trailShape?: Shape }, onHit?: () => void) => void;
  confetti: () => void;
  rise: (p: Pt, color: string, count?: number) => void;
  clear: () => void;
  /** Hit-stop: hold every particle still for a few frames on a big impact. */
  freeze: (ms: number) => void;
};

const CONFETTI = ['#E0A93B', '#42AF6C', '#D1693B', '#47BF75', '#8A5BB8', '#E27A9A', '#F2C94C'];
const LEAVES = ['#65E997', '#B2F6CD', '#50EC8B', '#FFFFFF'];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

/** fireflies: at dusk and at night the ambient layer adds slow, blinking lights. */
type Props = { reduce: boolean; ambient?: boolean; fireflies?: boolean; className?: string };

const FxCanvas = forwardRef<FxApi, Props>(function FxCanvas({ reduce, ambient = false, fireflies = false, className }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const parts = useRef<Particle[]>([]);
  const rings = useRef<Ring[]>([]);
  const bolts = useRef<Bolt[]>([]);
  const projs = useRef<Proj[]>([]);
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const reduceRef = useRef(reduce);
  const ambientRef = useRef(ambient);
  const firefliesRef = useRef(fireflies);
  firefliesRef.current = fireflies;
  const flyClock = useRef(0);
  const spawnClock = useRef(0);
  const frozenUntil = useRef(0);
  reduceRef.current = reduce;
  ambientRef.current = ambient;

  const tick = useRef<(t: number) => void>(() => {});
  const start = () => {
    if (raf.current === null) {
      last.current = performance.now();
      raf.current = requestAnimationFrame((t) => tick.current(t));
    }
  };

  const add = (p: Partial<Particle> & { x: number; y: number; color: string }) => {
    parts.current.push({
      vx: 0, vy: 0, life: 0.8, max: 0.8, size: 4, shape: 'dot', rot: 0, vr: 0, g: 0, grow: 0, drag: 0,
      ...p,
    });
  };

  tick.current = (now: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      raf.current = null;
      return;
    }
    // With only ambient bits on screen, draw at ~30fps instead of every frame.
    const busy = projs.current.length > 0 || rings.current.length > 0 || bolts.current.length > 0 || parts.current.some((p) => !p.ambient);
    if (!busy && now - last.current < 32) {
      raf.current = requestAnimationFrame((t) => tick.current(t));
      return;
    }
    // During hit-stop time stands still, but the frame is still drawn.
    const dt = now < frozenUntil.current ? 0 : Math.min(0.05, (now - last.current) / 1000);
    last.current = now;
    const { w, h, dpr } = size.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Ambient leaves and pollen
    if (ambientRef.current && !reduceRef.current) {
      spawnClock.current += dt;
      const ambientCount = parts.current.filter((p) => p.ambient).length;
      if (spawnClock.current > 0.8 && ambientCount < 12) {
        spawnClock.current = 0;
        const leaf = Math.random() < 0.55;
        add({
          x: rnd(-20, w * 0.9), y: rnd(-30, h * 0.2),
          vx: rnd(14, 34), vy: rnd(14, 30),
          life: rnd(7, 12), max: 12, size: leaf ? rnd(5, 8) : rnd(1.6, 2.6),
          color: leaf ? pick(LEAVES) : '#CEFADF', shape: leaf ? 'leaf' : 'dot',
          rot: rnd(0, 6.28), vr: rnd(-1.4, 1.4), ambient: true,
        });
      }
      if (firefliesRef.current) {
        flyClock.current += dt;
        const flies = parts.current.filter((p) => p.shape === 'firefly').length;
        if (flyClock.current > 0.5 && flies < 16) {
          flyClock.current = 0;
          add({
            x: rnd(w * 0.04, w * 0.96), y: rnd(h * 0.15, h * 0.95),
            life: rnd(6, 10), max: 10, size: rnd(1.8, 2.8),
            color: pick(['#F6F2A0', '#D8F7A4', '#FFE9A8']), shape: 'firefly',
            rot: rnd(0, 6.28), vr: rnd(0.4, 1.1), ambient: true,
          });
        }
      }
    }

    // Projectiles
    for (let i = projs.current.length - 1; i >= 0; i--) {
      const p = projs.current[i];
      p.t += dt / p.dur;
      const t = Math.min(1, p.t);
      const x = (1 - t) * (1 - t) * p.from.x + 2 * (1 - t) * t * p.ctrl.x + t * t * p.to.x;
      const y = (1 - t) * (1 - t) * p.from.y + 2 * (1 - t) * t * p.ctrl.y + t * t * p.to.y;
      add({ x: x + rnd(-3, 3), y: y + rnd(-3, 3), vx: rnd(-30, 30), vy: rnd(-30, 30), life: rnd(0.25, 0.45), max: 0.45, size: p.size * rnd(0.3, 0.7), color: p.color, shape: Math.random() < 0.3 ? 'star' : 'dot' });
      if (p.trail) {
        for (let k = 0; k < 2; k++) {
          const life = rnd(0.35, 0.6);
          add({ x: x + rnd(-p.size * 0.4, p.size * 0.4), y: y + rnd(-p.size * 0.4, p.size * 0.4), vx: rnd(-40, 40), vy: rnd(-50, 10), life, max: life, size: p.size * rnd(0.35, 0.8), color: pick(p.trail), shape: p.trailShape ?? 'dot', g: -30, grow: p.trailShape === 'smoke' ? 18 : 0 });
        }
      }
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(x, y, p.size * 2.1, 0, 6.283);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, p.size * 0.5, 0, 6.283);
      ctx.fill();
      ctx.restore();
      if (t >= 1) {
        projs.current.splice(i, 1);
        p.onHit?.();
      }
    }

    // Bolts
    for (let i = bolts.current.length - 1; i >= 0; i--) {
      const b = bolts.current[i];
      b.life -= dt;
      if (b.life <= 0) {
        bolts.current.splice(i, 1);
        continue;
      }
      const a = b.life / b.dur;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 26;
      const k = (b.width ?? 9) / 9;
      for (const [width, color] of [[9, b.color], [3.5, '#ffffff']] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width * k * (0.6 + a * 0.4);
        ctx.beginPath();
        b.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Rings
    for (let i = rings.current.length - 1; i >= 0; i--) {
      const r = rings.current[i];
      r.life -= dt;
      if (r.life <= 0) {
        rings.current.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.dur;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 8 * (1 - t) + 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.max * (0.15 + 0.85 * Math.sqrt(t)), 0, 6.283);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = parts.current.length - 1; i >= 0; i--) {
      const p = parts.current[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > h + 40 || p.x > w + 40) {
        parts.current.splice(i, 1);
        continue;
      }
      if (p.drag) {
        const d = Math.max(0, 1 - p.drag * dt);
        p.vx *= d;
        p.vy *= d;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'firefly') {
        // Lazy figure-eights rather than straight lines.
        p.x += Math.cos(p.rot) * 14 * dt;
        p.y += Math.sin(p.rot * 1.7) * 9 * dt;
      }
      p.rot += p.vr * dt;
      p.size += p.grow * dt;
      const a = Math.max(0, Math.min(1, p.life / p.max, (p.max - p.life) * 6 + (p.ambient ? 0 : 1)));
      ctx.save();
      ctx.globalAlpha = p.ambient ? Math.min(a, 0.85) : a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'firefly') {
        // Blinks on and off; the halo is a second, faint circle.
        const blink = 0.25 + 0.75 * Math.max(0, Math.sin(p.life * 2.6 + p.vr * 5));
        ctx.globalAlpha *= blink;
        const ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * 0.22;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 4, 0, 6.283);
        ctx.fill();
        ctx.globalAlpha = ga;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, 6.283);
        ctx.fill();
      } else if (p.shape === 'dot') {
        // A soft halo drawn as a second, fainter circle: much cheaper than shadowBlur.
        const ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * 0.28;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.1, p.size * 2.1), 0, 6.283);
        ctx.fill();
        ctx.globalAlpha = ga;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.1, p.size), 0, 6.283);
        ctx.fill();
      } else if (p.shape === 'star') {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? p.size * 1.6 : p.size * 0.45;
          const ang = (k * Math.PI) / 4;
          ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'glyph') {
        ctx.font = `800 ${Math.max(9, p.size * 3.2)}px ${UI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(translateText(p.text ?? '0'), 0, 0);
      } else if (p.shape === 'confetti') {
        ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      } else if (p.shape === 'leaf') {
        // Ambient "data bits": small rotating squares.
        ctx.fillRect(-p.size * 0.55, -p.size * 0.55, p.size * 1.1, p.size * 1.1);
      } else {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, p.size));
        g.addColorStop(0, p.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, p.size), 0, 6.283);
        ctx.fill();
      }
      ctx.restore();
    }

    const alive = parts.current.length > 0 || rings.current.length > 0 || bolts.current.length > 0 || projs.current.length > 0;
    if (alive || (ambientRef.current && !reduceRef.current)) raf.current = requestAnimationFrame((t) => tick.current(t));
    else {
      raf.current = null;
      ctx.clearRect(0, 0, w, h);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      size.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (ambient && !reduce) start();
    return () => {
      ro.disconnect();
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ambient && !reduce) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ambient, reduce]);

  useImperativeHandle(ref, () => ({
    freeze(ms) {
      if (reduceRef.current) return;
      frozenUntil.current = Math.max(frozenUntil.current, performance.now() + ms);
    },
    burst(p, o) {
      if (reduceRef.current) return;
      const n = o.count ?? 18;
      const colors = Array.isArray(o.color) ? o.color : [o.color];
      const base = o.angle ?? 0;
      const spread = o.spread ?? Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const ang = base + (Math.random() - 0.5) * spread;
        const sp = (o.speed ?? 220) * rnd(0.35, 1);
        const life = (o.life ?? 0.7) * rnd(0.6, 1.1);
        add({
          x: p.x, y: p.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life, max: life,
          size: (o.size ?? 4) * rnd(0.6, 1.3), color: pick(colors), shape: o.glyphs ? 'glyph' : (o.shape ?? (Math.random() < 0.35 ? 'star' : 'dot')), text: o.glyphs ? pick(o.glyphs) : undefined,
          g: o.gravity ?? 260, rot: rnd(0, 6.28), vr: rnd(-6, 6), drag: o.drag ?? 1.2,
          grow: o.shape === 'smoke' ? 26 : 0,
        });
      }
      start();
    },
    ring(p, color, radius = 120, dur = 0.55) {
      if (reduceRef.current) return;
      rings.current.push({ x: p.x, y: p.y, r: 0, max: radius, life: dur, dur, color });
      start();
    },
    bolt(from, to, color) {
      if (reduceRef.current) return;
      const pts: Pt[] = [from];
      const segs = 9;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const off = rnd(-26, 26) * Math.sin(Math.PI * t);
        pts.push({ x: from.x + dx * t + nx * off, y: from.y + dy * t + ny * off });
      }
      pts.push(to);
      bolts.current.push({ pts, life: 0.32, dur: 0.32, color });
      start();
    },
    projectile(from, to, o, onHit) {
      if (reduceRef.current) {
        onHit?.();
        return;
      }
      const arc = o.arc ?? 70;
      projs.current.push({
        from, to, t: 0, dur: o.duration ?? 0.5, color: o.color, size: o.size ?? 11, trail: o.trail, trailShape: o.trailShape, onHit,
        ctrl: { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - arc },
      });
      start();
    },
    confetti() {
      if (reduceRef.current) return;
      const { w } = size.current;
      for (let i = 0; i < 90; i++) {
        const life = rnd(2.2, 3.6);
        add({
          x: rnd(0, w), y: rnd(-80, -10), vx: rnd(-60, 60), vy: rnd(60, 220), life, max: life,
          size: rnd(4, 8), color: pick(CONFETTI), shape: 'confetti', rot: rnd(0, 6.28), vr: rnd(-8, 8), g: 90, drag: 0.4,
        });
      }
      start();
    },
    rise(p, color, count = 14) {
      if (reduceRef.current) return;
      for (let i = 0; i < count; i++) {
        const life = rnd(0.8, 1.4);
        add({
          x: p.x + rnd(-30, 30), y: p.y + rnd(-10, 40), vx: rnd(-12, 12), vy: rnd(-110, -50), life, max: life,
          size: rnd(3, 6), color, shape: Math.random() < 0.5 ? 'star' : 'dot', g: -20, drag: 0.3,
        });
      }
      start();
    },
    beam(from, to, color, dur = 0.35, width = 14) {
      if (reduceRef.current) return;
      bolts.current.push({ pts: [from, to], life: dur, dur, color, width });
      start();
    },
    converge(p, color, count = 24, radius = 140, dur = 0.5) {
      if (reduceRef.current) return;
      for (let i = 0; i < count; i++) {
        const ang = rnd(0, 6.283);
        const r = radius * rnd(0.7, 1.15);
        const x = p.x + Math.cos(ang) * r;
        const y = p.y + Math.sin(ang) * r;
        add({ x, y, vx: (p.x - x) / dur, vy: (p.y - y) / dur, life: dur, max: dur, size: rnd(2.5, 5), color, shape: Math.random() < 0.4 ? 'star' : 'dot' });
      }
      start();
    },
    clear() {
      parts.current = parts.current.filter((p) => p.ambient);
      rings.current = [];
      bolts.current = [];
      projs.current = [];
    },
  }));

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
});

export default FxCanvas;
