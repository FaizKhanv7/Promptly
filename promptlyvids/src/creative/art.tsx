import React from 'react';
import {C, FONT_UI} from '../lib/theme';
import {clamp01, rand} from '../lib/anim';

/** A small illustrated "finished picture" (a lighthouse at sunset) used across the video. */
export const Picture: React.FC<{w: number; h?: number}> = ({w, h = (w * 280) / 400}) => (
  <svg width={w} height={h} viewBox="0 0 400 280" style={{display: 'block'}}>
    <rect width="400" height="280" fill={C.mintSoft} />
    <circle cx="305" cy="108" r="46" fill={C.mint} stroke={C.ink} strokeWidth="5" />
    <rect y="196" width="400" height="84" fill="#9FE8D0" />
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M${20 + i * 12} ${222 + i * 22}q20 -14 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0`} fill="none" stroke={C.ink} strokeWidth="4" strokeLinecap="round" opacity="0.55" />
    ))}
    <ellipse cx="170" cy="204" rx="86" ry="16" fill="#6E7E78" stroke={C.ink} strokeWidth="5" />
    <path d="M142 200 158 72H184L198 200z" fill={C.white} stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
    <path d="M150 136 154 110H188L192 136zM146 172 150 150H196L200 172z" fill={C.coral} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
    <rect x="150" y="48" width="42" height="26" rx="4" fill="#FFE98A" stroke={C.ink} strokeWidth="5" />
    <path d="M144 50 171 24 198 50z" fill={C.ink} />
    <path d="M60 60q10 -12 20 0M96 40q10 -12 20 0" fill="none" stroke={C.ink} strokeWidth="4" strokeLinecap="round" />
  </svg>
);

/** The picture seen through diffusion noise: level 1 = pure noise, 0 = the finished picture. */
export const NoisyPicture: React.FC<{w: number; level: number; seed?: number; radius?: number; border?: boolean}> = ({w, level, seed = 3, radius = 22, border = true}) => {
  const h = (w * 280) / 400;
  const k = clamp01(level);
  const id = `nz${seed}`;
  return (
    <div style={{position: 'relative', width: w, height: h, borderRadius: radius, overflow: 'hidden', border: border ? `5px solid ${C.ink}` : 'none', boxSizing: 'content-box', background: C.white}}>
      <div style={{opacity: 1 - k * 0.94, filter: `blur(${k * k * 12}px)`}}>
        <Picture w={w} h={h} />
      </div>
      <svg width={w} height={h} style={{position: 'absolute', left: 0, top: 0, opacity: Math.min(1, k * 1.12)}}>
        <filter id={id} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feColorMatrix type="matrix" values="1.5 0 0 0 -0.12  0 1.5 0 0 -0.12  0 0 1.5 0 -0.12  0 0 0 0 1" />
        </filter>
        <rect width={w} height={h} filter={`url(#${id})`} />
      </svg>
    </div>
  );
};

/* -------- the compressed representation: a coarse grid of colour cells -------- */

const COLS = 12;
const ROWS = 8;
type RGB = [number, number, number];
const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const SKY = hex('#D4F9EC');
const SUN = hex('#2EEDB4');
const SEA = hex('#9FE8D0');
const TOWER = hex('#FFFFFF');
const STRIPE = hex('#FF5C4D');
const LAMP = hex('#FFE98A');
const ROCK = hex('#6E7E78');
const cleanCell = (r: number, c: number): RGB => {
  if (r >= 6) return r === 7 && c >= 3 && c <= 5 ? ROCK : SEA;
  if (c >= 4 && c <= 5) {
    if (r === 1) return LAMP;
    if (r === 3 || r === 5) return STRIPE;
    if (r >= 2) return TOWER;
  }
  if ((r === 1 || r === 2) && (c === 9 || c === 10)) return SUN;
  return SKY;
};
const mix = (a: RGB, b: RGB, k: number) => `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;

export const LatentGrid: React.FC<{cell: number; level: number; seed?: number}> = ({cell, level, seed = 1}) => (
  <div style={{display: 'grid', gridTemplateColumns: `repeat(${COLS}, ${cell}px)`, gridTemplateRows: `repeat(${ROWS}, ${cell}px)`, border: `4px solid ${C.ink}`, borderRadius: 10, overflow: 'hidden', width: COLS * cell, height: ROWS * cell, boxSizing: 'content-box'}}>
    {Array.from({length: COLS * ROWS}).map((_, i) => {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      const g = 70 + Math.round(rand(i * 3 + seed) * 150);
      return <div key={i} style={{background: mix(cleanCell(r, c), [g, g, g], clamp01(level))}} />;
    })}
  </div>
);

/* -------- things image generators can find tricky -------- */

/** A cartoon hand with one finger too many: an illustration of "can struggle with hands". */
export const SixFingerHand: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 200 200" style={{display: 'block'}}>
    {[[34, 62, -18], [62, 32, -8], [92, 22, 0], [122, 28, 8], [150, 50, 22], [168, 86, 40]].map(([x, y, r], i) => (
      <rect key={i} x={x - 11} y={y} width="22" height="78" rx="11" transform={`rotate(${r} ${x} ${y + 70})`} fill={C.white} stroke={C.ink} strokeWidth="5" />
    ))}
    <path d="M40 130 Q40 188 100 190 Q160 188 164 128 Q150 112 100 112 Q52 112 40 130z" fill={C.white} stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
  </svg>
);

/** A shop sign whose letters came out scrambled. */
export const ScrambledSign: React.FC<{size: number}> = ({size}) => (
  <div style={{width: size, height: size * 0.62, borderRadius: size * 0.08, background: C.white, border: `5px solid ${C.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: size * 0.025, fontFamily: FONT_UI, fontWeight: 800, fontSize: size * 0.26}}>
    {['O', 'P', 'N', 'E'].map((ch, i) => (
      <span key={i} style={{display: 'inline-block', transform: `rotate(${[-6, 5, 0, -9][i]}deg) translateY(${[0, 4, -4, 5][i]}px)`, color: C.ink}}>
        {ch}
      </span>
    ))}
  </div>
);
