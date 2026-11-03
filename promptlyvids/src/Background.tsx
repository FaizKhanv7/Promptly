import React from 'react';
import {C, H, W} from './lib/theme';
import {easeInOut, map, useT} from './lib/anim';
import {cue} from './lib/cues';

// Where the decorative shapes sit during each part of the narration (they glide between anchors).
type Anchor = {t: number; a: [number, number]; b: [number, number]; c: [number, number]};
const ANCHORS: Anchor[] = [
  // (kept below y≈230 on the right so nothing sits behind the term tracker)
  // the tilted tile also stays out from behind the caption box (x≈380–1540 at the bottom)
  {t: 0, a: [-60, 760], b: [1800, 290], c: [1750, 1000]},
  {t: cue('Let’s start'), a: [1840, 700], b: [-30, 250], c: [170, 1000]},
  {t: cue('So how does'), a: [-70, 330], b: [1850, 820], c: [1750, 1000]},
  {t: cue('One common approach'), a: [1870, 330], b: [-40, 900], c: [170, 1000]},
  {t: cue('A neural network'), a: [-50, 620], b: [1880, 300], c: [1750, 1000]},
  {t: cue('That brings us'), a: [1860, 820], b: [-40, 250], c: [170, 1000]},
  {t: cue('But sounding'), a: [-60, 300], b: [1860, 640], c: [1750, 1000]},
  {t: cue('People have been'), a: [1850, 440], b: [-30, 880], c: [170, 1000]},
  {t: cue('Much later'), a: [-60, 800], b: [1860, 290], c: [1750, 1000]},
  {t: cue('Here’s the big picture'), a: [1830, 760], b: [-40, 280], c: [170, 1000]},
];

const lerp2 = (p: [number, number], q: [number, number], k: number): [number, number] => [
  p[0] + (q[0] - p[0]) * k,
  p[1] + (q[1] - p[1]) * k,
];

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
      {/* graph-paper grid, slowly drifting */}
      <div
        style={{
          position: 'absolute',
          inset: -60,
          backgroundImage: `linear-gradient(${C.grid} 2px, transparent 2px), linear-gradient(90deg, ${C.grid} 2px, transparent 2px)`,
          backgroundSize: '60px 60px',
          transform: `translate(${(t * 6) % 60}px, ${(t * 3) % 60}px)`,
          opacity: 0.85,
        }}
      />
      {/* soft vignette keeps captions and cards readable */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 50% 42%, rgba(251,251,248,0.0) 40%, rgba(251,251,248,0.75) 100%)`,
        }}
      />
      {/* mint blob */}
      <div
        style={{
          position: 'absolute',
          left: ax - 110,
          top: ay - 110 + bob(0, 14),
          width: 220,
          height: 220,
          borderRadius: '50%',
          background: C.mint,
          border: `5px solid ${C.ink}`,
        }}
      />
      {/* outlined ring */}
      <div
        style={{
          position: 'absolute',
          left: bx - 90,
          top: by - 90 + bob(2, 12),
          width: 180,
          height: 180,
          borderRadius: '50%',
          border: `5px solid ${C.ink}`,
          background: C.mintSoft,
        }}
      />
      {/* tilted tile */}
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
          transform: `rotate(${12 + Math.sin(t * 0.7) * 4}deg)`,
        }}
      />
      <div style={{position: 'absolute', width: W, height: H}} />
    </div>
  );
};
