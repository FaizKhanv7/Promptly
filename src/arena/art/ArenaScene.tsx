// The battle arenas, alive. Each one is painted in layers by scripts/arenas/generate.py: a sky, clouds that drift at their own
// speeds, floating islands that bob, the scenery, and an 8-frame overlay of water, fire, lava, glints and stars. On top of that a
// small particle layer (fireflies, embers, snow, leaves, sparks, steam, lightning) is drawn at the art's own resolution, so every
// particle is exactly one art pixel. Everything is scaled by whole numbers and rendered pixelated.

import { useEffect, useRef, type CSSProperties } from 'react';
import { SPRITES } from '../sprites/manifest';
import Sprite from '../sprites/Sprite';
import data from '../data/arenaScenes.json';

const W = 256;
const H = 144;

type SceneData = {
  clouds: boolean;
  anim: boolean;
  seconds: number;
  particles: { kind: string; count: number; colors: string[] }[];
};
const SCENES = data as unknown as Record<string, SceneData>;

export const hasScene = (region: string) => `arena-${region}-scene` in SPRITES && region in SCENES;

const imgStyle: CSSProperties = { imageRendering: 'pixelated', display: 'block', maxWidth: 'none' };

/**
 * One painted arena, alive: the painting (its clouds lifted out), its clouds drifting across the sky and passing behind the
 * scenery, an 8-frame overlay where the water runs and the lava, glows and stars pulse, and particles on top.
 */
export default function ArenaScene({ region, scale, reduce }: { region: string; scale: number; reduce: boolean }) {
  const sc = SCENES[region];
  const url = (name: string) => SPRITES[`arena-${region}-${name}`]?.src;
  const w = W * scale;
  const h = H * scale;
  const mask = sc.clouds ? `url(${url('allow')})` : undefined;
  return (
    <div className="absolute overflow-hidden" style={{ width: w, height: h, ['--u' as string]: `${scale}px` }} aria-hidden="true">
      <img src={url('scene')} alt="" draggable={false} className="absolute left-0 top-0" style={{ ...imgStyle, width: w, height: h }} />

      {sc.clouds && (
        <div className="absolute inset-0 overflow-hidden" style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }}>
          <div className="arena-drift flex" style={{ width: w * 2, animationDuration: `${sc.seconds}s`, ['--drift' as string]: `${-w}px`, animationPlayState: reduce ? 'paused' : 'running' }}>
            <img src={url('clouds')} alt="" draggable={false} style={{ ...imgStyle, width: w, height: h }} />
            <img src={url('clouds')} alt="" draggable={false} style={{ ...imgStyle, width: w, height: h }} />
          </div>
        </div>
      )}

      {sc.anim && (
        <div className="absolute left-0 top-0">
          <Sprite id={`arena-${region}-anim`} scale={scale} />
        </div>
      )}
      {!reduce && <Particles specs={sc.particles} scale={scale} />}
    </div>
  );
}

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; size: number; ph: number; kind: string };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

function spawn(kind: string, colors: string[], fresh: boolean): P {
  const c = pick(colors);
  const base = { c, ph: Math.random() * 6.28, kind, size: 1, life: 0, max: 1, vx: 0, vy: 0, x: rnd(0, W), y: rnd(0, H) };
  switch (kind) {
    case 'firefly': return { ...base, y: rnd(40, 130), vx: rnd(-4, 4), vy: rnd(-3, 3), max: rnd(6, 12) };
    case 'mote': return { ...base, y: fresh ? rnd(0, H) : H + 2, vx: rnd(-2, 2), vy: rnd(-9, -3), max: rnd(8, 16) };
    case 'leaf': return { ...base, x: rnd(-10, W), y: fresh ? rnd(0, H) : -4, vx: rnd(6, 14), vy: rnd(8, 16), size: 2, max: 30 };
    case 'petal': return { ...base, x: rnd(-10, W), y: fresh ? rnd(0, H) : -4, vx: rnd(4, 10), vy: rnd(6, 12), size: 2, max: 30 };
    case 'ember': return { ...base, y: fresh ? rnd(60, H) : H + 2, vx: rnd(-6, 8), vy: rnd(-26, -10), size: Math.random() < 0.3 ? 2 : 1, max: rnd(2.5, 5) };
    case 'ash': return { ...base, y: fresh ? rnd(0, H) : -3, vx: rnd(-6, 6), vy: rnd(4, 10), max: 30 };
    case 'snow': return { ...base, x: rnd(-8, W), y: fresh ? rnd(0, H) : -3, vx: rnd(-3, 3), vy: rnd(8, 22), size: Math.random() < 0.25 ? 2 : 1, max: 30 };
    case 'spark': return { ...base, x: rnd(20, W - 20), y: rnd(60, 130), vx: rnd(-30, 30), vy: rnd(-34, -6), max: rnd(0.4, 1.0) };
    case 'steam': return { ...base, x: pick([20, 24, 46, 150, 230]) + rnd(-3, 3), y: rnd(96, 104), vx: rnd(-2, 2), vy: rnd(-12, -6), size: 3, max: rnd(2, 4) };
    default: return { ...base, max: 5 };
  }
}

/** A canvas at the art's own 256 x 144, scaled up pixelated: every particle is one art pixel. */
function Particles({ specs, scale }: { specs: SceneData['particles']; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    if (!ctx) return undefined;
    const ps: P[] = [];
    for (const s of specs) {
      if (s.kind === 'lightning' || s.kind === 'shootingstar') continue;
      for (let i = 0; i < s.count; i += 1) {
        const p = spawn(s.kind, s.colors, true);
        p.life = Math.random() * p.max;
        ps.push(p);
      }
    }
    const lightning = specs.find((s) => s.kind === 'lightning');
    const hasShoot = specs.some((s) => s.kind === 'shootingstar');
    let flash = 0;
    let bolt: [number, number][] = [];
    let nextBolt = performance.now() + rnd(4000, 9000);
    let shoot: { x: number; y: number; life: number } | null = null;
    let nextShoot = performance.now() + rnd(3000, 8000);
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < ps.length; i += 1) {
        const p = ps[i];
        p.life += dt;
        p.ph += dt * 2;
        if (p.life > p.max || p.x < -12 || p.x > W + 12 || p.y < -8 || p.y > H + 8) {
          const spec = specs.find((s) => s.kind === p.kind)!;
          ps[i] = spawn(p.kind, spec.colors, false);
          continue;
        }
        const k = p.life / p.max;
        if (p.kind === 'firefly') {
          p.vx += Math.cos(p.ph * 1.3) * 0.4;
          p.vy += Math.sin(p.ph) * 0.4;
        } else if (p.kind === 'leaf' || p.kind === 'petal' || p.kind === 'snow') {
          p.x += Math.sin(p.ph * 1.5) * dt * 10;
        } else if (p.kind === 'ember') {
          p.x += Math.sin(p.ph * 3) * dt * 8;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        let a = 1;
        if (p.kind === 'firefly') a = 0.35 + 0.65 * Math.max(0, Math.sin(p.ph * 1.7));
        else if (p.kind === 'ember' || p.kind === 'spark') a = 1 - k;
        else if (p.kind === 'steam') a = 0.5 * (1 - k);
        else if (p.kind === 'mote') a = Math.sin(k * Math.PI) * 0.9;
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        ctx.fillStyle = p.c;
        const s = p.kind === 'steam' ? 2 + Math.floor(k * 4) : p.size;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), s, p.kind === 'leaf' || p.kind === 'petal' ? 1 : s);
      }
      ctx.globalAlpha = 1;
      // a shooting star on the night skies
      if (!shoot && now > nextShoot && hasShoot) {
        shoot = { x: rnd(40, 200), y: rnd(6, 30), life: 0 };
        nextShoot = now + rnd(6000, 14000);
      }
      if (shoot) {
        shoot.life += dt;
        for (let i = 0; i < 8; i += 1) {
          ctx.globalAlpha = 1 - i / 8;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(Math.round(shoot.x - i * 2 + shoot.life * 90), Math.round(shoot.y + i + shoot.life * 40), 1, 1);
        }
        ctx.globalAlpha = 1;
        if (shoot.life > 1.1) shoot = null;
      }
      if (lightning && now > nextBolt) {
        flash = 0.18;
        bolt = [];
        let bx = rnd(40, 220);
        for (let y = 0; y < 90; y += 6) {
          bx += rnd(-7, 7);
          bolt.push([bx, y]);
        }
        nextBolt = now + rnd(6000, 12000);
      }
      if (flash > 0) {
        ctx.fillStyle = `rgba(224, 200, 255, ${flash * 2.4})`;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFFFFF';
        for (let i = 1; i < bolt.length; i += 1) {
          const [x0, y0] = bolt[i - 1];
          const [x1] = bolt[i];
          for (let t = 0; t < 6; t += 1) ctx.fillRect(Math.round(x0 + ((x1 - x0) * t) / 6), y0 + t, 1, 1);
        }
        flash -= dt;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [specs]);
  return <canvas ref={ref} width={W} height={H} className="pointer-events-none absolute left-0 top-0" style={{ width: W * scale, height: H * scale, imageRendering: 'pixelated' }} />;
}
