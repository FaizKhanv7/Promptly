import React from 'react';
import {C} from '../lib/theme';
import {clamp01} from '../lib/anim';

/**
 * A bead-and-ribbon "protein": a chain of residues that can lie straight (the sequence) or fold into a
 * three-dimensional shape that slowly rotates. It is an illustration of the idea, not a real structure.
 */
type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// four coiled segments (helices) joined by short loops: reads as a folded chain from every angle
const HELICES: {start: V3; dir: V3; len: number}[] = [
  {start: [-0.85, -0.85, 0], dir: [0.05, 1, 0.05], len: 1.7},
  {start: [-0.15, 0.85, 0.35], dir: [0, -1, -0.1], len: 1.7},
  {start: [0.55, -0.8, -0.3], dir: [0.05, 1, 0.15], len: 1.7},
  {start: [1.2, 0.75, 0.25], dir: [0, -1, 0], len: 1.4},
];
const PER_HELIX = 11;
const PER_LOOP = 3;

const FOLDED: V3[] = (() => {
  const pts: V3[] = [];
  let prevEnd: V3 | null = null;
  HELICES.forEach((h, hi) => {
    const d = unit(h.dir);
    let e1 = unit(cross(d, [0, 0, 1]));
    if (Math.hypot(...e1) < 0.5) e1 = unit(cross(d, [1, 0, 0]));
    const e2 = cross(d, e1);
    const pts_h: V3[] = [];
    for (let i = 0; i < PER_HELIX; i++) {
      const k = i / (PER_HELIX - 1);
      const th = k * Math.PI * 2 * 2.5 + hi;
      pts_h.push(add(add(h.start, mul(d, h.len * k)), add(mul(e1, 0.22 * Math.cos(th)), mul(e2, 0.22 * Math.sin(th)))));
    }
    if (prevEnd) {
      // a short loop that bulges out to the side between two helices
      const from = prevEnd;
      const to = pts_h[0];
      const mid = add(mul(add(from, to), 0.5), [0.1, 0, 0.55 * (hi % 2 ? -1 : 1)]);
      for (let j = 1; j <= PER_LOOP; j++) {
        const k = j / (PER_LOOP + 1);
        const a1 = mul(from, (1 - k) * (1 - k));
        const a2 = mul(mid, 2 * k * (1 - k));
        const a3 = mul(to, k * k);
        pts.push(add(add(a1, a2), a3));
      }
    }
    pts.push(...pts_h);
    prevEnd = pts_h[pts_h.length - 1];
  });
  return pts;
})();
const N = FOLDED.length;

const STRAIGHT: V3[] = Array.from({length: N}, (_, i) => [(i / (N - 1) - 0.5) * 2.9, 0.05 * Math.sin(i * 0.9), 0]);

const smooth = (x: number) => x * x * (3 - 2 * x);

export const ProteinModel: React.FC<{
  size: number;
  /** 0 = straight chain, 1 = folded */
  fold: number;
  /** time in seconds, drives the slow rotation */
  t: number;
  /** spin speed multiplier */
  spin?: number;
}> = ({size, fold, t, spin = 1}) => {
  const ry = t * 0.75 * spin + 0.6;
  const rx = 0.42;
  const pts = FOLDED.map((f, i) => {
    const k = smooth(clamp01(fold * 1.6 - (i / N) * 0.6));
    const p: [number, number, number] = [STRAIGHT[i][0] + (f[0] - STRAIGHT[i][0]) * k, STRAIGHT[i][1] + (f[1] - STRAIGHT[i][1]) * k, STRAIGHT[i][2] + (f[2] - STRAIGHT[i][2]) * k];
    // rotate about Y, then tilt about X
    const x1 = p[0] * Math.cos(ry) + p[2] * Math.sin(ry);
    const z1 = -p[0] * Math.sin(ry) + p[2] * Math.cos(ry);
    const y2 = p[1] * Math.cos(rx) - z1 * Math.sin(rx);
    const z2 = p[1] * Math.sin(rx) + z1 * Math.cos(rx);
    const persp = 1 / (1 - z2 * 0.22);
    const scale = size * 0.3;
    return {x: size / 2 + x1 * scale * persp, y: size / 2 + y2 * scale * persp, z: z2, persp, i};
  });
  // a tube: every link is drawn as an ink outline with a mint core, back to front, so near coils overlap far ones
  const links = pts.slice(0, -1).map((p, i) => ({a: p, b: pts[i + 1], z: (p.z + pts[i + 1].z) / 2, i}));
  links.sort((l, m) => l.z - m.z);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{display: 'block', overflow: 'visible'}}>
      {links.map((l) => {
        const depth = clamp01((l.z + 1) / 2); // 0 back … 1 front
        const w = size * (0.03 + 0.016 * depth) * ((l.a.persp + l.b.persp) / 2);
        return (
          <g key={l.i} strokeLinecap="round">
            <line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={C.ink} strokeWidth={w + size * 0.014} />
            <line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={depth > 0.5 ? C.mint : C.mintSoft} strokeWidth={w} />
          </g>
        );
      })}
    </svg>
  );
};
