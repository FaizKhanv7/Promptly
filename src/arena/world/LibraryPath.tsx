// A glowing path across the Library floor, from where you stand to the bookcase you need. The caller works out the tiles to pass
// through; this draws them as one line of marching dashes with a dark edge (so it reads on the rug and the boards) and a dot at the end.

export type PathPt = { x: number; y: number };

export default function LibraryPath({ from, steps, T, w, h }: { from: PathPt; steps: PathPt[]; T: number; w: number; h: number }) {
  if (steps.length === 0) return null;
  const pts = [from, ...steps].map((p) => `${(p.x + 0.5) * T},${(p.y + 0.5) * T}`).join(' ');
  const end = steps[steps.length - 1];
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg className="pointer-events-none absolute left-0 top-0 z-[6]" width={w} height={h} aria-hidden="true">
      <polyline points={pts} {...line} stroke="#241C18" strokeOpacity="0.45" strokeWidth={T * 0.3} />
      <polyline points={pts} {...line} stroke="#F6D56A" strokeOpacity="0.35" strokeWidth={T * 0.22} />
      <polyline className="lib-path" points={pts} {...line} stroke="#FFF3C4" strokeWidth={T * 0.12} strokeDasharray={`${T * 0.28} ${T * 0.28}`} />
      <circle cx={(end.x + 0.5) * T} cy={(end.y + 0.5) * T} r={T * 0.22} fill="#F6D56A" stroke="#241C18" strokeWidth="2" className="lib-path-end" />
    </svg>
  );
}
