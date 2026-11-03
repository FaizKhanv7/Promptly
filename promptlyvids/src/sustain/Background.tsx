import React from 'react';
import {C} from '../lib/theme';
import {easeInOut, map, useT} from '../lib/anim';
import {cue} from './cues';

// Decorative shapes glide between anchors per section. They stay out from behind the header (y<230 on the right)
// and out of the caption box (bottom, x≈380–1540).
type Anchor = {t: number; a: [number, number]; b: [number, number]; c: [number, number]};
const ANCHORS: Anchor[] = [
  {t: 0, a: [-60, 780], b: [1810, 330], c: [1750, 1000]},
  {t: cue('First, separate training'), a: [1850, 760], b: [-40, 300], c: [170, 1000]},
  {t: cue('Electricity use also affects'), a: [-60, 340], b: [1850, 820], c: [1750, 1000]},
  {t: cue('Where does this computing'), a: [1860, 380], b: [-40, 960], c: [170, 1000]},
  {t: cue('The International Energy Agency'), a: [-50, 640], b: [1880, 330], c: [1750, 1000]},
  {t: cue('The size of a model'), a: [1860, 800], b: [-40, 300], c: [170, 1000]},
  {t: cue('Researchers are also exploring'), a: [-60, 360], b: [1860, 700], c: [1750, 1000]},
  {t: cue('Here’s the practical idea'), a: [1850, 460], b: [-30, 880], c: [170, 1000]},
];

const lerp2 = (p: [number, number], q: [number, number], k: number): [number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

export const Background: React.FC = () => {
  const t = useT();
  let i = 0;
  while (i < ANCHORS.length - 1 && t >= ANCHORS[i + 1].t) i++;
  const cur = ANCHORS[i];
  const prev = ANCHORS[Math.max(0, i - 1)];
  const k = i === 0 ? 1 : map(t, cur.t, cur.t + 1.1, 0, 1, easeInOut);
  const pos = (key: 'a' | 'b' | 'c') => lerp2(prev[key], cur[key], k);
  const [ax, ay] = pos('a');
  const [bx, by] = pos('b');
  const [cx, cy] = pos('c');
  const bob = (ph: number, amp: number) => Math.sin(t * 0.9 + ph) * amp;

  return (
    <div style={{position: 'absolute', inset: 0, background: C.bg, overflow: 'hidden'}}>
      {/* rack-grid texture: this module's look (the physical infrastructure behind AI) */}
      <div
        style={{
          position: 'absolute',
          inset: -120,
          backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><g fill='none' stroke='${C.grid}' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'><rect x='18' y='14' width='84' height='92' rx='10'/><path d='M18 44H102M18 76H102'/><path d='M32 29h.01M32 60h.01M32 91h.01M48 29h30M48 60h30M48 91h30'/></g></svg>`)}")`,
          backgroundSize: '120px 120px',
          transform: `translate(${(t * 3) % 120}px, ${(t * 3) % 120}px)`,
          opacity: 0.75,
        }}
      />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 42%, rgba(251,251,248,0) 40%, rgba(251,251,248,0.75) 100%)`}} />
      <div
        style={{
          position: 'absolute',
          left: ax - 130,
          top: ay - 60 + bob(0, 14),
          width: 260,
          height: 120,
          borderRadius: 60,
          background: C.mint,
          border: `5px solid ${C.ink}`,
          transform: `rotate(${-14 + Math.sin(t * 0.6) * 4}deg)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: bx - 80,
          top: by - 80 + bob(2, 12),
          width: 160,
          height: 160,
          borderRadius: '50%',
          border: `5px solid ${C.ink}`,
          background: C.mintSoft,
          transform: `rotate(${18 + Math.sin(t * 0.7) * 5}deg)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: cx - 70,
          top: cy - 70 + bob(4, 10),
          width: 140,
          height: 140,
          borderRadius: 34,
          border: `5px solid ${C.ink}`,
          background: C.white,
          boxShadow: `10px 10px 0 ${C.mint}`,
          transform: `rotate(${10 + Math.sin(t * 0.7) * 4}deg)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="2.6" strokeLinecap="round">
          <path d="M5 19l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L9 18zM14.500 6.500l3 3" />
        </svg>
      </div>
    </div>
  );
};
