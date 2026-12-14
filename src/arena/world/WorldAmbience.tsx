// Life for the map: the things that are not sprites of their own. Drifting leaves, snow, embers and fireflies for whichever region the
// player is in, glints on the water, and tufts of grass and flowers that sway. Everything is a few small elements or one canvas, drawn in
// whole pixels on the same grid as the art, and none of it runs when the player prefers reduced motion.

import { memo, useEffect, useRef } from 'react';
import { GRID } from './map';
import { TILE } from '../sprites/scale';
import type { ArenaRegion } from './region';
import type { TreeFall as TreeFallRecipe } from './treeFall';

type Range = { x0: number; x1: number; y0: number; y1: number };

const hash = (x: number, y: number, s = 0) => {
  let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

type Kind = 'leaf' | 'petal' | 'mote' | 'firefly' | 'ember' | 'ash' | 'snow' | 'spark' | 'steam';
type Recipe = { kind: Kind; count: number; colors: string[] }[];

/** What drifts through each region, in the colours of that region's painted battle arena. */
const RECIPES: Record<ArenaRegion, Recipe> = {
  waystation_deck: [{ kind: 'leaf', count: 10, colors: ['#7FCB63', '#B6E88A', '#F6D98A'] }, { kind: 'mote', count: 12, colors: ['#FFFFFF', '#FFF3B0'] }],
  shardwood: [{ kind: 'firefly', count: 16, colors: ['#E7CCFF', '#C9A8FF', '#FFFFFF'] }, { kind: 'petal', count: 6, colors: ['#F6B8E8', '#E78AD0'] }],
  lumen_flats: [{ kind: 'leaf', count: 12, colors: ['#E58A2A', '#FFC24A', '#C0392B', '#8E9A3C'] }, { kind: 'mote', count: 8, colors: ['#FFE8A8', '#FFFFFF'] }],
  ember_reach: [{ kind: 'ember', count: 22, colors: ['#FFB04A', '#FF7A2B', '#FFE9A8', '#E2551E'] }, { kind: 'ash', count: 8, colors: ['#8A7A82', '#5A4A52'] }],
  the_breach: [{ kind: 'spark', count: 14, colors: ['#B060FF', '#5AC8FF', '#FFFFFF'] }, { kind: 'mote', count: 10, colors: ['#E0C8FF', '#9ADCFF'] }],
  frostspire: [{ kind: 'snow', count: 40, colors: ['#FFFFFF', '#DCEBFF'] }, { kind: 'mote', count: 5, colors: ['#FFFFFF'] }],
  the_undercity: [{ kind: 'steam', count: 6, colors: ['#C8D0E0', '#9AA6BC'] }, { kind: 'spark', count: 10, colors: ['#FFB04A', '#FF8A2A', '#FFE9A8'] }],
  the_sanctum: [{ kind: 'mote', count: 16, colors: ['#F0E0FF', '#C8A0FF', '#FFFFFF'] }, { kind: 'petal', count: 8, colors: ['#F6B8E8', '#FFD0F0'] }],
};

type P = { kind: Kind; x: number; y: number; vx: number; vy: number; age: number; max: number; ph: number; color: string; size: number };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function spawn(kind: Kind, color: string, W: number, H: number, fresh: boolean): P {
  const base = { kind, x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, age: fresh ? rnd(0, 6) : 0, max: 10, ph: rnd(0, 6.28), color, size: 1 };
  switch (kind) {
    case 'firefly': return { ...base, vx: rnd(-6, 6), vy: rnd(-5, 5), max: rnd(6, 12) };
    case 'mote': return { ...base, y: fresh ? rnd(0, H) : H + 4, vx: rnd(-3, 3), vy: rnd(-12, -4), max: rnd(8, 16) };
    case 'leaf': return { ...base, x: fresh ? rnd(0, W) : -8, y: fresh ? rnd(0, H) : rnd(-20, H * 0.5), vx: rnd(14, 28), vy: rnd(8, 18), size: 2, max: 60 };
    case 'petal': return { ...base, x: fresh ? rnd(0, W) : -8, y: fresh ? rnd(0, H) : rnd(-20, H * 0.5), vx: rnd(10, 22), vy: rnd(8, 16), size: 2, max: 60 };
    case 'ember': return { ...base, y: fresh ? rnd(H * 0.3, H) : H + 4, vx: rnd(-8, 12), vy: rnd(-40, -16), size: Math.random() < 0.3 ? 2 : 1, max: rnd(2.5, 5) };
    case 'ash': return { ...base, y: fresh ? rnd(0, H) : -4, vx: rnd(-8, 8), vy: rnd(6, 14), max: 60 };
    case 'snow': return { ...base, x: fresh ? rnd(0, W) : rnd(-20, W), y: fresh ? rnd(0, H) : -4, vx: rnd(-5, 5), vy: rnd(14, 32), size: Math.random() < 0.25 ? 2 : 1, max: 60 };
    case 'spark': return { ...base, x: rnd(0, W), y: rnd(H * 0.3, H), vx: rnd(-30, 30), vy: rnd(-40, -8), max: rnd(0.5, 1.2), age: fresh ? rnd(0, 1) : 0 };
    case 'steam': return { ...base, y: rnd(H * 0.5, H), vx: rnd(-3, 3), vy: rnd(-14, -7), size: 3, max: rnd(2.5, 4.5) };
  }
}

/** One canvas over the screen. The art is drawn on a grid of `px` screen pixels, so particles are whole art pixels. */
export const WorldParticles = memo(function WorldParticles({ region, T }: { region: ArenaRegion; T: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    const px = Math.max(1, Math.round(T / TILE));
    let W = 0, H = 0;
    const size = () => {
      const r = c.parentElement!.getBoundingClientRect();
      W = Math.ceil(r.width / px);
      H = Math.ceil(r.height / px);
      c.width = W;
      c.height = H;
      c.style.width = `${W * px}px`;
      c.style.height = `${H * px}px`;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c.parentElement!);
    const parts: P[] = [];
    for (const spec of RECIPES[region]) for (let i = 0; i < spec.count; i++) parts.push(spawn(spec.kind, spec.colors[i % spec.colors.length], W, H, true));
    let raf = 0, last = performance.now(), acc = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      if (acc < 1 / 30) return;                       // 30 frames a second is plenty for drifting dust
      const step = acc;
      acc = 0;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.age += step;
        p.ph += step * 2;
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.kind === 'firefly') { p.vx += Math.cos(p.ph) * 0.4; p.vy += Math.sin(p.ph * 1.3) * 0.4; }
        else if (p.kind === 'leaf' || p.kind === 'petal' || p.kind === 'snow') p.x += Math.sin(p.ph) * 6 * step;
        else if (p.kind === 'mote' || p.kind === 'steam') p.x += Math.sin(p.ph * 0.7) * 3 * step;
        const k = p.age / p.max;
        if (k >= 1 || p.x > W + 10 || p.y > H + 10 || p.y < -30 || p.x < -30) { parts[i] = spawn(p.kind, p.color, W, H, false); continue; }
        let a = 1;
        if (p.kind === 'firefly') a = 0.3 + 0.7 * Math.max(0, Math.sin(p.ph * 1.7));
        else if (p.kind === 'ember' || p.kind === 'spark') a = 1 - k;
        else if (p.kind === 'steam') a = 0.45 * (1 - k);
        else if (p.kind === 'mote') a = Math.sin(Math.min(1, k) * Math.PI) * 0.85;
        else a = Math.min(1, p.age * 2) * 0.85;
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        ctx.fillStyle = p.color;
        const s = p.kind === 'steam' ? 2 + Math.floor(k * 3) : p.size;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), s, p.kind === 'leaf' || p.kind === 'petal' ? 1 : s);
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [region, T]);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[60]" style={{ imageRendering: 'pixelated' }} />;
});

/** Sparkles on the water: a few tiles of every pond and stream twinkle, each on its own beat. */
export const WaterGlints = memo(function WaterGlints({ T, x0, x1, y0, y1 }: { T: number } & Range) {
  const k = T / TILE;
  const out: React.ReactNode[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (GRID[y]?.[x] !== 'water') continue;
      const h = hash(x, y, 31);
      if (h > 0.34) continue;
      const g = Math.max(2, Math.round(2 * k));
      out.push(
        <span
          key={`${x},${y}`}
          className="wx-glint pointer-events-none absolute"
          aria-hidden="true"
          style={{ left: x * T + Math.round(hash(x, y, 5) * (T - g)), top: y * T + Math.round(hash(x, y, 6) * (T - g)), width: g, height: g, zIndex: 3, animationDelay: `${-Math.floor(hash(x, y, 8) * 3200)}ms`, animationDuration: `${(2.2 + hash(x, y, 9) * 2).toFixed(2)}s` }}
        />,
      );
    }
  }
  return <>{out}</>;
});

/** Leaves and petals fall from their actual canopy; mushrooms release rising spores. */
export const TreeFall = memo(function TreeFall({ T, x, y, recipe }: { T: number; x: number; y: number; recipe: TreeFallRecipe }) {
  const u = Math.max(1, Math.round(T / TILE));
  const spore = recipe.kind === 'spore';
  return (
    <div className="pointer-events-none absolute bottom-0 left-[-25%] h-[125%] w-[110%] overflow-visible" aria-hidden="true">
      {Array.from({ length: recipe.count }, (_, i) => {
        const seed = hash(x, y, i + 81);
        return <span key={i} className={`tree-fall-${recipe.kind} absolute block`} style={{
          left: `${15 + seed * 65}%`, top: `${spore ? 25 : 6 + hash(x, y, i + 97) * 35}%`,
          width: u * (spore ? 1 : i % 4 === 0 ? 2 : 1), height: u,
          background: recipe.colors[i % recipe.colors.length],
          color: recipe.colors[i % recipe.colors.length],
          animationDelay: `${-hash(x, y, i + 113) * 5}s`,
          animationDuration: `${spore ? 3.2 + hash(x, y, i + 129) * 2.2 : 2.8 + hash(x, y, i + 129) * 2}s`,
          ['--tree-drift' as string]: `${(hash(x, y, i + 145) - 0.5) * T * (spore ? 1.8 : 1.3)}px`,
          ['--tree-travel' as string]: `${T * (spore ? -0.5 - hash(x, y, i + 161) * 0.5 : 0.8 + hash(x, y, i + 161) * 0.4)}px`,
        }} />;
      })}
    </div>
  );
});

/** Little tufts of grass and flowers scattered over the meadows; they lean in the wind, a beat apart. */
export const GrassLife = memo(function GrassLife({ T, x0, x1, y0, y1 }: { T: number } & Range) {
  const k = T / TILE;
  const u = Math.max(1, Math.round(k));          // one art pixel on screen
  const out: React.ReactNode[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const kind = GRID[y]?.[x];
      if (kind !== 'grass' && kind !== 'flowers') continue;
      const h = hash(x, y, 77);
      const flower = kind === 'flowers' ? h < 0.5 : h < 0.04;
      const tuft = !flower && h < (kind === 'flowers' ? 0.8 : 0.16);
      if (!flower && !tuft) continue;
      const hue = Math.floor(hash(x, y, 12) * 4);
      out.push(
        <span
          key={`${x},${y}`}
          className={flower ? `wx-flower wx-flower-${hue} pointer-events-none absolute` : 'wx-tuft pointer-events-none absolute'}
          aria-hidden="true"
          style={{ left: x * T + Math.round(hash(x, y, 3) * (T - 6 * u)), top: y * T + Math.round(T * 0.35 + hash(x, y, 4) * T * 0.4), ['--u' as string]: `${u}px`, zIndex: 4 + y * 0, animationDelay: `${-Math.floor(hash(x, y, 2) * 4000)}ms`, animationDuration: `${(2.4 + hash(x, y, 1) * 2).toFixed(2)}s` }}
        />,
      );
    }
  }
  return <>{out}</>;
});
