import { useState } from 'react';
import { Figure, Slider, Stat } from './kit';

// Cross-entropy for one prediction is −ln(p), where p is the probability
// the model gave the token that actually came next. Perplexity is e^loss.
const W = 320;
const H = 150;
const P_MIN = 0.01;
const LOSS_MAX = -Math.log(P_MIN);
const x = (p: number) => 28 + ((p - P_MIN) / (1 - P_MIN)) * (W - 40);
const y = (loss: number) => H - 22 - (loss / LOSS_MAX) * (H - 34);
const CURVE = Array.from({ length: 80 }, (_, i) => P_MIN + (i / 79) * (1 - P_MIN))
  .map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)},${y(-Math.log(p)).toFixed(1)}`)
  .join(' ');

export default function CrossEntropy() {
  const [p, setP] = useState(0.35);
  const loss = -Math.log(p);
  const rest = 1 - p;
  const others = [
    { token: 'Lyon', share: 0.4 },
    { token: 'a', share: 0.35 },
    { token: 'beautiful', share: 0.25 },
  ];

  return (
    <Figure
      title="How wrong was the guess? Cross-entropy loss"
      caption="The training text says the next word is “Paris”. Drag the slider to change how much probability the model gave to “Paris” and watch the loss."
      note="Loss is −ln(p). It barely moves when p is already high, but explodes as p approaches 0, so confident mistakes are punished hardest. Training averages this over billions of tokens."
    >
      <p className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-3 py-2 text-sm">
        The capital of France is <span className="rounded bg-[var(--pro-accent-bg)] px-1.5 font-semibold text-[var(--pro-accent)]">Paris</span>
      </p>
      <div className="mt-4 grid items-center gap-4 md:grid-cols-2">
        <div className="space-y-2">
          {[{ token: 'Paris', prob: p, target: true }, ...others.map((o) => ({ token: o.token, prob: rest * o.share, target: false }))].map((row) => (
            <div key={row.token} className="flex items-center gap-2 text-sm">
              <span className={`w-20 shrink-0 ${row.target ? 'font-semibold text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)]'}`}>{row.token}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--pro-border)]">
                <span className={`block h-full rounded-full ${row.target ? 'bg-[var(--pro-accent)]' : 'bg-[var(--pro-text-subtle)]'}`} style={{ width: `${row.prob * 100}%` }} />
              </span>
              <span className="w-12 text-right tabular-nums text-[var(--pro-text-muted)]">{Math.round(row.prob * 100)}%</span>
            </div>
          ))}
          <div className="pt-2">
            <Slider label="P(“Paris”)" value={p} min={P_MIN} max={0.99} step={0.01} onChange={setP} format={(v) => `${Math.round(v * 100)}%`} />
          </div>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]" role="img" aria-label={`Loss curve, currently ${loss.toFixed(2)}`}>
          <path d={CURVE} fill="none" stroke="var(--pro-accent)" strokeWidth={2} />
          <line x1={x(p)} y1={y(loss)} x2={x(p)} y2={H - 22} stroke="var(--pro-text-subtle)" strokeDasharray="3 3" />
          <circle cx={x(p)} cy={y(loss)} r={5} fill="var(--pro-accent)" />
          <text x={28} y={H - 6} fontSize={10} fill="var(--pro-text-muted)">p → 0</text>
          <text x={W - 40} y={H - 6} fontSize={10} fill="var(--pro-text-muted)">p = 1</text>
          <text x={30} y={14} fontSize={10} fill="var(--pro-text-muted)">loss = −ln p</text>
        </svg>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="Cross-entropy loss" value={loss.toFixed(2)} tone={loss > 2 ? 'bad' : loss < 0.4 ? 'good' : undefined} />
        <Stat label="Perplexity (e^loss)" value={Math.exp(loss).toFixed(1)} />
      </div>
      <p className="mt-2 text-xs text-[var(--pro-text-muted)]">A perplexity of {Math.exp(loss).toFixed(1)} means the model was about as unsure as if it were choosing evenly between {Math.max(1, Math.round(Math.exp(loss)))} words.</p>
    </Figure>
  );
}
