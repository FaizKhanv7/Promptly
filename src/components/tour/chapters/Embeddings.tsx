import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CATEGORY_LABELS, referencePoints, type Category, type MeaningPoint } from '../tourModel';
import type { ChapterProps } from '../types';

type Projected = { sx: number; sy: number; depth: number; scale: number };

const VIEW = 1.2;

function project(p: { x: number; y: number; z: number }, angle: number, tilt: number): Projected {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const x1 = p.x * cos - p.z * sin;
  const z1 = p.x * sin + p.z * cos;
  const y1 = p.y * Math.cos(tilt) - z1 * Math.sin(tilt);
  const z2 = p.y * Math.sin(tilt) + z1 * Math.cos(tilt);
  const scale = 2.6 / (2.6 + z2);
  return { sx: x1 * scale, sy: y1 * scale, depth: z2, scale };
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

function nearest(point: MeaningPoint, refs: MeaningPoint[]) {
  let best = refs[0];
  let bestD = Infinity;
  for (const r of refs) {
    const d = Math.hypot(point.x - r.x, point.y - r.y, point.z - r.z);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

export default function Embeddings({ data, beat, reduced }: ChapterProps) {
  const refs = useMemo(() => referencePoints(), []);
  const analogy = beat >= 2;
  const showNeighbours = beat === 1;
  const [time, setTime] = useState(0);
  const startRef = useRef(0);

  useEffect(() => {
    startRef.current = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      setTime((now - startRef.current) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Rotation slows for the analogy so the parallelogram is easy to read.
  const analogyStart = useRef<number | null>(null);
  if (analogy && analogyStart.current === null) analogyStart.current = time;
  if (!analogy) analogyStart.current = null;
  const sinceAnalogy = analogyStart.current === null ? 0 : time - analogyStart.current;
  // Camera zoom toward the People cluster during the analogy.
  const zoom = analogy ? (reduced ? 1 : ease(sinceAnalogy / 1.2)) : 0;
  const spin = reduced ? 0.5 : 0.5 + time * 0.14;
  // During the analogy the camera swings round to face the parallelogram head-on.
  const facing = Math.round((spin - (analogy ? sinceAnalogy * 0.14 : 0)) / (Math.PI * 2)) * Math.PI * 2 + 0.18;
  const angle = spin + (facing + sinceAnalogy * 0.02 - spin) * zoom;
  const tilt = 0.32 - 0.2 * zoom;
  const peopleCenter = CATEGORY_LABELS.people.center;
  const focusP = project({ x: peopleCenter[0] + 0.05, y: peopleCenter[1] - 0.12, z: peopleCenter[2] }, angle, tilt);
  const zs = 1 + zoom * 0.85;
  const camera = `translate(${-focusP.sx * zoom * zs} ${focusP.sy * zoom * zs}) scale(${zs})`;

  // The grid floor, drawn as projected lines for depth.
  const grid = useMemo(() => {
    const lines: [number, number, number][][] = [];
    for (let i = -4; i <= 4; i += 1) {
      const v = i * 0.25;
      lines.push([[v, -1, -1], [v, -1, 1]]);
      lines.push([[-1, -1, v], [1, -1, v]]);
    }
    return lines;
  }, []);

  const clusterLabels = (Object.keys(CATEGORY_LABELS) as Category[]).filter((c) => c !== 'unknown');

  const userPoints = data.points.map((p, i) => {
    const t = ease((time - 0.3 - i * 0.12) / 1.3);
    // Tokens fly in from below the camera.
    const from = { x: 0, y: -1.6, z: -1.2 };
    return {
      point: p,
      pos: { x: from.x + (p.x - from.x) * t, y: from.y + (p.y - from.y) * t, z: from.z + (p.z - from.z) * t },
      t,
    };
  });

  const items = [
    ...refs.map((r) => ({ kind: 'ref' as const, r, proj: project(r, angle, tilt) })),
    ...userPoints.map((u) => ({ kind: 'user' as const, u, proj: project(u.pos, angle, tilt) })),
  ].sort((a, b) => b.proj.depth - a.proj.depth);

  const refByLabel = (label: string) => refs.find((r) => r.label === label)!;
  const highlight = new Set(analogy ? ['king', 'man', 'woman', 'queen'] : []);

  const arrow = (a: string, b: string, color: string, delay: number) => {
    const pa = project(refByLabel(a), angle, tilt);
    const pb = project(refByLabel(b), angle, tilt);
    return (
      <motion.line
        key={`${a}-${b}`}
        x1={pa.sx}
        y1={-pa.sy}
        x2={pb.sx}
        y2={-pb.sy}
        stroke={color}
        strokeWidth={0.012}
        strokeLinecap="round"
        markerEnd={`url(#arrow-${color.slice(1)})`}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ delay, duration: 0.9, ease: 'easeOut' }}
      />
    );
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-2">
      {analogy && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-3 z-10 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-5 py-2 text-sm font-light text-[#241C18] shadow-[0_10px_24px_-18px_rgba(36,28,24,0.45)] sm:top-5 sm:text-lg"
        >
          <span className="font-medium text-[#BE185D]">king</span> − <span className="font-medium text-[#BE185D]">man</span> +{' '}
          <span className="font-medium text-[#BE185D]">woman</span> ≈ <span className="font-semibold text-[#1F8549]">queen</span>
        </motion.div>
      )}
      <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="h-full w-full max-w-[760px]" role="img" aria-label="Your tokens placed in a 3D meaning space">
        <defs>
          {['7C5CE0', '26A75C'].map((c) => (
            <marker key={c} id={`arrow-${c}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={`#${c}`} />
            </marker>
          ))}
          <filter id="emb-shadow" x="-30%" y="-30%" width="160%" height="180%">
            <feDropShadow dx="0" dy="0.012" stdDeviation="0.014" floodColor="#241C18" floodOpacity="0.16" />
          </filter>
          <filter id="emb-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="0.02" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={camera}>
        {grid.map(([a, b], i) => {
          const pa = project({ x: a[0], y: a[1], z: a[2] }, angle, tilt);
          const pb = project({ x: b[0], y: b[1], z: b[2] }, angle, tilt);
          return <line key={i} x1={pa.sx} y1={-pa.sy} x2={pb.sx} y2={-pb.sy} stroke="#9FCDB0" strokeOpacity={0.45} strokeWidth={0.004} />;
        })}

        {/* Cluster halos and names */}
        {clusterLabels.map((c) => {
          const info = CATEGORY_LABELS[c];
          const p = project({ x: info.center[0], y: info.center[1], z: info.center[2] }, angle, tilt);
          return (
            <g key={c} opacity={analogy && c !== 'people' ? 0.25 : 1} style={{ transition: 'opacity 0.6s' }}>
              <circle cx={p.sx} cy={-p.sy} r={0.26 * p.scale} fill={info.color} opacity={0.06} />
              <text x={p.sx} y={-p.sy - 0.24 * p.scale} textAnchor="middle" fontSize={0.05 * p.scale} fill={info.color} opacity={0.85} letterSpacing="0.012" style={{ textTransform: 'uppercase', fontWeight: 500 }}>
                {info.label}
              </text>
            </g>
          );
        })}

        {/* Neighbour links */}
        {showNeighbours &&
          userPoints.map(({ point, pos }, i) => {
            const n = nearest(point, refs);
            const pa = project(pos, angle, tilt);
            const pb = project(n, angle, tilt);
            return (
              <motion.line
                key={`n-${i}`}
                x1={pa.sx}
                y1={-pa.sy}
                x2={pb.sx}
                y2={-pb.sy}
                stroke={point.color}
                strokeWidth={0.006}
                strokeDasharray="0.02 0.015"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.8 }}
                transition={{ delay: i * 0.08 }}
              />
            );
          })}

        {analogy && (
          <>
            {arrow('man', 'woman', '#7C5CE0', 0.2)}
            {arrow('king', 'queen', '#26A75C', 1)}
            {arrow('man', 'king', '#7C5CE0', 0.6)}
          </>
        )}

        {items.map((item) => {
          const { sx, sy, scale, depth } = item.proj;
          const fade = 0.45 + 0.55 * (1 - (depth + 1.2) / 2.4);
          if (item.kind === 'ref') {
            const hl = highlight.has(item.r.label);
            const dim = analogy && !hl;
            return (
              <g key={`r-${item.r.label}`} opacity={dim ? 0.15 : fade * (hl ? 1 : 0.7)} style={{ transition: 'opacity 0.6s' }}>
                <circle cx={sx} cy={-sy} r={(hl ? 0.022 : 0.012) * scale} fill={item.r.color} filter={hl ? 'url(#emb-glow)' : undefined} />
                <text x={sx + 0.025 * scale} y={-sy + 0.012 * scale} fontSize={(hl ? 0.07 : 0.048) * scale} fill={hl ? '#241C18' : '#75685B'} fontWeight={hl ? 500 : 400}>
                  {item.r.label}
                </text>
              </g>
            );
          }
          const { point, t } = item.u;
          const label = point.label.length > 12 ? `${point.label.slice(0, 11)}…` : point.label;
          const w = (label.length * 0.04 + 0.06) * scale;
          const h = 0.095 * scale;
          return (
            <g key={`u-${point.tokenIndex}`} opacity={(analogy ? 0.2 : 1) * Math.min(1, t * 1.5)} style={{ transition: 'opacity 0.6s' }}>
              <rect x={sx - w / 2} y={-sy - h / 2} width={w} height={h} rx={0.02 * scale} fill="#FFFFFF" stroke={point.color} strokeWidth={0.006} filter="url(#emb-shadow)" />
              <text x={sx} y={-sy + h * 0.2} textAnchor="middle" fontSize={0.064 * scale} fill={point.color} fontWeight={500}>
                {label}
              </text>
            </g>
          );
        })}
        </g>
      </svg>
      <p className="pointer-events-none absolute bottom-3 text-center text-[10px] uppercase tracking-[0.2em] text-[#9C8E80] sm:text-[11px]">
        Toy 3-D map · real embeddings use thousands of dimensions
      </p>
    </div>
  );
}
