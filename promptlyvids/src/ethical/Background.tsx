import React from 'react';
import {C} from '../lib/theme';
import {easeInOut, map, useT} from '../lib/anim';
import {cue} from './cues';

// Decorative shapes glide between anchors per section. They stay out from behind the header (y<230 on the right)
// and out of the caption box (bottom, x≈380–1540).
type Anchor = {t: number; a: [number, number]; b: [number, number]; c: [number, number]};
const ANCHORS: Anchor[] = [
  {t: 0, a: [-60, 780], b: [1810, 330], c: [1750, 1000]},
  {t: cue('That’s the difference'), a: [1850, 760], b: [-40, 300], c: [170, 1000]},
  {t: cue('When AI use is allowed'), a: [-60, 340], b: [1850, 820], c: [1750, 1000]},
  {t: cue('Responsible use also means'), a: [1860, 380], b: [-40, 900], c: [170, 1000]},
  {t: cue('Next, think about data privacy'), a: [-50, 640], b: [1880, 330], c: [1750, 1000]},
  {t: cue('AI can also make'), a: [1860, 800], b: [-40, 300], c: [170, 1000]},
  {t: cue('That pause is'), a: [-60, 360], b: [1860, 700], c: [1750, 1000]},
  {t: cue('These concerns matter'), a: [1850, 460], b: [-30, 880], c: [170, 1000]},
  {t: cue('Here’s the habit'), a: [-60, 760], b: [1860, 330], c: [1750, 1000]},
  {t: cue('Using AI responsibly means'), a: [1860, 270], b: [-30, 880], c: [170, 1000]},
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
      {/* ruled-paper texture: this module's look (Fundamentals used graph paper, Practical a dot grid) */}
      <div
        style={{
          position: 'absolute',
          inset: -60,
          backgroundImage: `linear-gradient(${C.grid} 3px, transparent 3px)`,
          backgroundSize: '100% 64px',
          transform: `translate(0px, ${(t * 4) % 64}px)`,
          opacity: 0.9,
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
          borderRadius: 38,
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
          <path d="M12 5v14M5 12h14" />
        </svg>
      </div>
    </div>
  );
};
