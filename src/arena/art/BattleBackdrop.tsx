// Layered scenery behind a battle, set in a tech campus: a holographic sky
// with a faint grid, a skyline of server towers, data-center blocks and a
// perspective circuit-board floor. Mood shifts the palette: a bright clean
// lab for regular glitches, an amber alert for mini-bosses, and a dark
// corrupted network for bosses.

import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { SPRITES_ON } from '../sprites/flag';
import { BACKDROPS, SPRITES } from '../sprites/manifest';
import type { ArenaRegion } from '../world/region';
import { battleBgUrl, hdArenaUrl, useOptionalImage } from '../lib/assets';
import ArenaScene, { hasScene } from './ArenaScene';
import ArenaFraming from './ArenaFraming';

export type Mood = 'day' | 'dusk' | 'boss';

const PALETTE: Record<Mood, { sky: [string, string, string]; glow: string; far: string; mid: string; win: string; g1: string; g2: string; line: string }> = {
  day: { sky: ['#C7F9DA', '#E8FCF0', '#FFFFFF'], glow: '#B2F6CC', far: '#AAE8C2', mid: '#7FD4A0', win: '#F1FDF6', g1: '#D7F9E4', g2: '#BFF1D2', line: '#1EE068' },
  dusk: { sky: ['#FFD9A0', '#FFEBCB', '#FFFAF0'], glow: '#FFC46B', far: '#E6C99B', mid: '#CFAE78', win: '#FFF6E0', g1: '#F7E7C9', g2: '#EBD5AE', line: '#E09A2B' },
  boss: { sky: ['#04160B', '#0A381C', '#1B5C34'], glow: '#FF5E52', far: '#124425', mid: '#0B311A', win: '#FF6B5E', g1: '#092614', g2: '#061C0E', line: '#FF5E52' },
};

const PACKETS = [
  { top: '8%', w: 150, dur: 95, delay: -10, o: 0.9 },
  { top: '17%', w: 210, dur: 130, delay: -70, o: 0.75 },
  { top: '4%', w: 120, dur: 80, delay: -45, o: 0.85 },
  { top: '25%', w: 170, dur: 160, delay: -120, o: 0.6 },
];

/** The region arena, drawn at a whole-number scale so its pixels are all one size, centred and cropped to cover the screen. */
function RegionArena({ region, scene, mood, onError }: { region: ArenaRegion; scene: { w: number; h: number }; mood: Mood; onError: () => void }) {
  const def = SPRITES[`arena-${region}`];
  const s = Math.max(1, Math.ceil(Math.max(scene.w / def.frameW, scene.h / def.frameH)));
  const w = def.frameW * s;
  const h = def.frameH * s;
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <img
        src={def.src}
        alt=""
        draggable={false}
        onError={onError}
        className="absolute max-w-none"
        style={{ imageRendering: 'pixelated', width: w, height: h, left: Math.round((scene.w - w) / 2), top: Math.round((scene.h - h) * 0.6) }}
      />
      {mood === 'boss' && <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(60,8,24,0.4), rgba(30,4,16,0.25))' }} />}
      {mood === 'dusk' && <div className="absolute inset-0" style={{ background: 'rgba(255,170,90,0.12)' }} />}
    </div>
  );
}

/** The whole-number scale the region arenas are drawn at (they are 256×144 art pixels), so other layers can match their pixels. */
export const arenaScale = (scene: { w: number; h: number }) => Math.max(1, Math.ceil(Math.max(scene.w / 256, scene.h / 144)));

/** A drifter's own painted arena (battle_bgs/bg_<mob_id>.png), cropped to cover the screen with its clearing kept in view. */
function CustomArena({ img, mood }: { img: HTMLImageElement; mood: Mood }) {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <img src={img.src} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ imageRendering: 'pixelated', objectPosition: '50% 60%' }} />
      {mood === 'boss' && <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(60,8,24,0.3), rgba(30,4,16,0.18))' }} />}
    </div>
  );
}

/** The animated, layered arena. Scaled by a whole number to cover the screen, centred and cropped. */
function SceneArena({ region, scene, mood }: { region: ArenaRegion; scene: { w: number; h: number }; mood: Mood }) {
  const reduce = !!useReducedMotion();
  const s = arenaScale(scene);
  const w = 256 * s;
  const h = 144 * s;
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute" style={{ left: Math.round((scene.w - w) / 2), top: Math.round((scene.h - h) * 0.6), width: w, height: h }}>
        <ArenaScene region={region} scale={s} reduce={reduce} />
      </div>
      {mood === 'boss' && <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(60,8,24,0.4), rgba(30,4,16,0.25))' }} />}
      {mood === 'dusk' && <div className="absolute inset-0" style={{ background: 'rgba(255,170,90,0.12)' }} />}
    </div>
  );
}

/** Soft glowing motes that drift over each region's painting: pollen, embers, snow, crystal dust. */
const AMBIENT: Record<ArenaRegion, { color: string; rise: boolean }> = {
  waystation_deck: { color: '#FFF6C8', rise: true },
  shardwood: { color: '#E7B8FF', rise: true },
  lumen_flats: { color: '#FFD98A', rise: true },
  ember_reach: { color: '#FF9A4A', rise: true },
  the_breach: { color: '#8FD9FF', rise: true },
  frostspire: { color: '#FFFFFF', rise: false },
  the_undercity: { color: '#FFB35C', rise: true },
  the_sanctum: { color: '#D9C6FF', rise: true },
};

/**
 * A region's arena at full resolution: the painting drawn smooth (not blocky), cropped to cover the screen with the clearing
 * kept in view, then a soft vignette, a few drifting motes in the region's colours and the mood tint.
 */
function HdArena({ img, region, mood }: { img: HTMLImageElement; region: ArenaRegion; mood: Mood }) {
  const reduce = !!useReducedMotion();
  const amb = AMBIENT[region];
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <img src={img.src} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 60%' }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 62%, rgba(0,0,0,0) 55%, rgba(12,6,24,0.38) 100%)' }} />
      {!reduce &&
        Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className={`${amb.rise ? 'arena-mote-up' : 'arena-mote-down'} absolute block rounded-full`}
            style={{
              left: `${(i * 37 + 11) % 100}%`,
              top: amb.rise ? `${55 + ((i * 13) % 40)}%` : `${-5 + ((i * 7) % 20)}%`,
              width: 3 + (i % 3) * 2,
              height: 3 + (i % 3) * 2,
              background: amb.color,
              boxShadow: `0 0 8px 2px ${amb.color}`,
              animationDuration: `${9 + (i % 5) * 2}s`,
              animationDelay: `${-i * 1.3}s`,
            }}
          />
        ))}
      {mood === 'boss' && <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(60,8,24,0.4), rgba(30,4,16,0.25))' }} />}
      {mood === 'dusk' && <div className="absolute inset-0" style={{ background: 'rgba(255,170,90,0.12)' }} />}
    </div>
  );
}

/** The region's full-resolution painting once it has loaded, or null (the pixel scene is drawn meanwhile and if it is missing). */
export function useHdArena(region: ArenaRegion | undefined): HTMLImageElement | null {
  return useOptionalImage(SPRITES_ON && region ? hdArenaUrl(region) : null);
}

/**
 * True when a drifter has its own painted arena on disk. The battle uses this to skip the generated foreground framing, since
 * a painted arena brings its own.
 */
export function useCustomArena(mobId: string | undefined): HTMLImageElement | null {
  const url = mobId ? battleBgUrl(mobId) : null;
  return useOptionalImage(SPRITES_ON ? url : null);
}

/** Foliage, rocks and mushrooms along the screen's edges, in front of the fighters, for arenas without their own painting. */
export function BattleForeground({ region, mobId, scene }: { region: ArenaRegion; mobId: string; scene: { w: number; h: number } }) {
  return <ArenaFraming region={region} seed={mobId} scene={scene} scale={arenaScale(scene)} />;
}

export default function BattleBackdrop({ mood, region, scene, custom, hd }: { mood: Mood; region?: ArenaRegion; scene?: { w: number; h: number }; custom?: HTMLImageElement | null; hd?: HTMLImageElement | null }) {
  const [broken, setBroken] = useState(false);
  if (custom) return <CustomArena img={custom} mood={mood} />;
  if (hd && region) return <HdArena img={hd} region={region} mood={mood} />;
  if (SPRITES_ON && region && scene && hasScene(region)) return <SceneArena region={region} scene={scene} mood={mood} />;
  if (SPRITES_ON && !broken && region && scene && SPRITES[`arena-${region}`]) {
    return <RegionArena region={region} scene={scene} mood={mood} onError={() => setBroken(true)} />;
  }
  if (SPRITES_ON && !broken) {
    return (
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <img src={BACKDROPS[mood]} alt="" draggable={false} onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover" style={{ imageRendering: 'pixelated', objectPosition: '50% 60%' }} />
      </div>
    );
  }
  return <SvgBackdrop mood={mood} />;
}

function SvgBackdrop({ mood }: { mood: Mood }) {
  const c = PALETTE[mood];
  const dark = mood === 'boss';
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`sky-${mood}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.sky[0]} />
            <stop offset="0.55" stopColor={c.sky[1]} />
            <stop offset="1" stopColor={c.sky[2]} />
          </linearGradient>
          <radialGradient id={`glow-${mood}`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={c.glow} stopOpacity="0.95" />
            <stop offset="0.45" stopColor={c.glow} stopOpacity="0.35" />
            <stop offset="1" stopColor={c.glow} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`floor-${mood}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.g2} />
            <stop offset="1" stopColor={c.g1} />
          </linearGradient>
        </defs>

        <rect width="1600" height="900" fill={`url(#sky-${mood})`} />
        {/* holographic sky grid */}
        <g stroke={c.line} strokeWidth="1" opacity={dark ? 0.22 : 0.16}>
          {Array.from({ length: 21 }, (_, i) => (
            <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="590" />
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 80} x2="1600" y2={i * 80} />
          ))}
        </g>
        {/* radar-style sun */}
        <circle cx="1230" cy="190" r="300" fill={`url(#glow-${mood})`} />
        {[70, 110, 150].map((r) => (
          <circle key={r} cx="1230" cy="190" r={r} fill="none" stroke={c.line} strokeWidth="1.5" opacity={dark ? 0.5 : 0.3} strokeDasharray={r === 110 ? '6 10' : undefined} />
        ))}
        <circle cx="1230" cy="190" r="40" fill={c.glow} opacity="0.9" />
        {dark &&
          Array.from({ length: 36 }, (_, i) => (
            <text key={i} x={(i * 211) % 1560} y={30 + ((i * 97) % 360)} fontSize="14" fill="#50EC8B" opacity={0.18 + (i % 4) * 0.08}>
              {i % 2 ? '1' : '0'}
            </text>
          ))}

        {/* far skyline of towers */}
        {Array.from({ length: 30 }, (_, i) => {
          const w = 46 + ((i * 29) % 40);
          const h = 90 + ((i * 67) % 190);
          const x = i * 56 - 20;
          return (
            <g key={i}>
              <rect x={x} y={600 - h} width={w} height={h} fill={c.far} />
              {Array.from({ length: Math.floor(h / 38) }, (_, k) => (
                <rect key={k} x={x + 8 + ((k * 13) % 14)} y={600 - h + 12 + k * 34} width="8" height="6" fill={c.win} opacity={dark ? 0.7 - (k % 3) * 0.2 : 0.8} />
              ))}
            </g>
          );
        })}

        {/* data-center blocks */}
        {Array.from({ length: 9 }, (_, i) => {
          const x = i * 190 - 40;
          const h = 90 + ((i * 41) % 60);
          return (
            <g key={i}>
              <rect x={x} y={640 - h} width="170" height={h} rx="6" fill={c.mid} />
              {[0, 1, 2, 3].map((k) => (
                <g key={k}>
                  <rect x={x + 12} y={640 - h + 14 + k * 20} width="146" height="9" rx="2" fill={dark ? '#05170C' : '#FFFFFF'} opacity="0.35" />
                  <circle cx={x + 22} cy={640 - h + 18.5 + k * 20} r="2.6" fill={k % 2 ? '#50EC8B' : '#F2C94C'} opacity={dark ? 0.95 : 0.9} />
                </g>
              ))}
            </g>
          );
        })}

        {/* circuit-board floor with a perspective grid */}
        <rect y="636" width="1600" height="264" fill={`url(#floor-${mood})`} />
        <g stroke={c.line} strokeWidth="1.6" opacity={dark ? 0.55 : 0.4}>
          {Array.from({ length: 7 }, (_, i) => {
            const y = 636 + Math.pow(i + 1, 1.7) * 7.4;
            return <line key={`f${i}`} x1="0" y1={y} x2="1600" y2={y} />;
          })}
          {Array.from({ length: 25 }, (_, i) => {
            const k = i - 12;
            return <line key={`p${i}`} x1={800 + k * 48} y1="636" x2={800 + k * 300} y2="900" />;
          })}
        </g>
        <g fill="none" stroke={c.line} strokeWidth="2.2" opacity={dark ? 0.7 : 0.55} strokeLinecap="round" strokeLinejoin="round">
          <path d="M120 770 H260 L300 730 H420" />
          <path d="M1180 760 H1300 L1340 810 H1480" />
          <path d="M600 840 H720 L760 800 H900" />
          <path d="M40 690 H140 L170 720" />
        </g>
        {[[420, 730], [1480, 810], [900, 800], [170, 720], [300, 730]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill={c.line} opacity={dark ? 0.9 : 0.75} />
        ))}
      </svg>

      {/* drifting data packets */}
      {PACKETS.map((p, i) => (
        <div key={i} className="arena-cloud absolute" style={{ top: p.top, left: 0, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, opacity: p.o * (dark ? 0.45 : 1) }}>
          <div
            className="relative flex flex-col justify-center gap-[7%] rounded-2xl border-2 px-[10%]"
            style={{ width: p.w, height: p.w * 0.4, background: dark ? 'rgba(12, 58, 30,0.7)' : 'rgba(255,255,255,0.8)', borderColor: dark ? '#FF5E52' : c.line }}
          >
            <span className="block h-[10%] w-[80%] rounded-full" style={{ background: c.line, opacity: 0.7 }} />
            <span className="block h-[10%] w-[55%] rounded-full" style={{ background: c.line, opacity: 0.45 }} />
            <span className="block h-[10%] w-[68%] rounded-full" style={{ background: c.line, opacity: 0.3 }} />
          </div>
        </div>
      ))}

      {dark && <div className="absolute inset-0 opacity-30" style={{ background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 4px)' }} />}
    </div>
  );
}
