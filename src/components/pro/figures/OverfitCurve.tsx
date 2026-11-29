import { useMemo, useState } from 'react';
import { Figure, Slider, Stat } from './kit';

// Least-squares polynomial fits to 10 noisy points from a smooth curve.
// Low degree underfits, high degree memorizes the noise: training error keeps
// falling while error on fresh test points rises again.
const truth = (x: number) => Math.sin(Math.PI * x) * 0.8;
const noise = [0.12, -0.18, 0.2, -0.05, 0.16, -0.22, 0.08, -0.12, 0.19, -0.09];
const TRAIN = noise.map((n, i) => { const x = -0.95 + (i / 9) * 1.9; return { x, y: truth(x) + n }; });
const TEST = Array.from({ length: 9 }, (_, i) => { const x = -0.85 + (i / 8) * 1.7; return { x, y: truth(x) + [-0.1, 0.14, -0.06, 0.11, -0.15, 0.07, -0.12, 0.09, -0.04][i] }; });

/** Solve the normal equations with Gaussian elimination and partial pivoting. */
function fit(degree: number) {
  const n = degree + 1;
  const A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (const { x, y } of TRAIN) {
    const pw = Array.from({ length: 2 * n }, (_, k) => x ** k);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) A[r][c] += pw[r + c];
      A[r][n] += y * pw[r];
    }
  }
  for (let r = 0; r < n; r++) A[r][r] += 1e-9; // tiny ridge for stability at degree 9
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) pivot = r;
    [A[col], A[pivot]] = [A[pivot], A[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      for (let c = col; c <= n; c++) A[r][c] -= f * A[col][c];
    }
  }
  return A.map((row, r) => row[n] / row[r]);
}
const evalPoly = (coef: number[], x: number) => coef.reduce((s, c, k) => s + c * x ** k, 0);
const mse = (coef: number[], pts: { x: number; y: number }[]) => pts.reduce((s, p) => s + (evalPoly(coef, p.x) - p.y) ** 2, 0) / pts.length;

const W = 320;
const H = 190;
const sx = (x: number) => 14 + ((x + 1) / 2) * (W - 28);
const sy = (y: number) => H / 2 - y * 70;
const ERRORS = Array.from({ length: 9 }, (_, i) => { const c = fit(i + 1); return { train: mse(c, TRAIN), test: mse(c, TEST) }; });

export default function OverfitCurve() {
  const [degree, setDegree] = useState(3);
  const coef = useMemo(() => fit(degree), [degree]);
  const path = Array.from({ length: 120 }, (_, i) => {
    const x = -1 + (i / 119) * 2;
    const y = Math.max(-1.3, Math.min(1.3, evalPoly(coef, x)));
    return `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
  }).join(' ');
  const { train, test } = ERRORS[degree - 1];
  const bestDegree = ERRORS.reduce((b, e, i) => (e.test < ERRORS[b].test ? i : b), 0) + 1;
  const maxErr = Math.max(...ERRORS.map((e) => Math.min(e.test, 0.4)));
  // square-root scale so small errors stay visible next to the degree-9 spike
  const bar = (err: number) => `${Math.sqrt(Math.min(err, 0.4) / maxErr) * 100}%`;

  return (
    <Figure
      title="Underfitting, a good fit, and memorizing the noise"
      caption="Fit a polynomial to the 10 training points (filled). Raise the degree and watch training error fall while error on new test points (hollow) eventually rises."
      note={`For these points, degree ${bestDegree} generalizes best. A degree-9 polynomial can pass through all 10 training points exactly: zero training error, but it has learned the noise, not the pattern.`}
    >
      <Slider label="Polynomial degree (model capacity)" value={degree} min={1} max={9} onChange={setDegree} />
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]" role="img" aria-label={`Degree ${degree} fit`}>
          <path d={path} fill="none" stroke="var(--pro-accent)" strokeWidth={2} />
          {TRAIN.map((p, i) => <circle key={`a${i}`} cx={sx(p.x)} cy={sy(p.y)} r={4} fill="var(--pro-text)" />)}
          {TEST.map((p, i) => <circle key={`b${i}`} cx={sx(p.x)} cy={sy(p.y)} r={3.5} fill="none" stroke="var(--pro-text-muted)" strokeWidth={1.5} />)}
        </svg>
        <div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Training error" value={train.toFixed(3)} tone="good" />
            <Stat label="Test error" value={test.toFixed(3)} tone={test > ERRORS[bestDegree - 1].test * 1.6 ? 'bad' : undefined} />
          </div>
          <p className="mt-3 text-xs text-[var(--pro-text-muted)]">Error by degree</p>
          <div className="mt-1 flex h-24 items-end gap-1">
            {ERRORS.map((e, i) => (
              <div key={i} className="flex flex-1 items-end gap-px" title={`Degree ${i + 1}`}>
                <span className="flex-1 rounded-t bg-[var(--pro-text-subtle)]" style={{ height: bar(e.train), minHeight: 2 }} />
                <span className={`flex-1 rounded-t ${i + 1 === degree ? 'bg-[var(--pro-accent)]' : 'bg-[var(--pro-accent)] opacity-40'}`} style={{ height: bar(e.test), minHeight: 2 }} />
              </div>
            ))}
          </div>
          <p className="mt-1 flex justify-between text-[10px] text-[var(--pro-text-subtle)]"><span>1</span><span>gray: train · green: test</span><span>9</span></p>
        </div>
      </div>
    </Figure>
  );
}
