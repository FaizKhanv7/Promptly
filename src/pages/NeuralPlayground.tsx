import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pause, Play, RotateCcw, StepForward, Trophy } from 'lucide-react';
import {
  accuracy,
  createNet,
  loss,
  makeDataset,
  predict,
  splitData,
  trainStep,
  type Activation,
  type DatasetId,
  type Net,
  type Point,
} from '../lib/tinyNet';

const DATASETS: { id: DatasetId; label: string }[] = [
  { id: 'blobs', label: 'Two groups' },
  { id: 'circle', label: 'Circle' },
  { id: 'xor', label: 'XOR' },
  { id: 'spiral', label: 'Spiral' },
];
const RATES = [0.03, 0.1, 0.3, 1, 3];
const STEPS_PER_FRAME = 10;
const GRID = 60;
const SIZE = 320;

// Class 0 is amber, class 1 is green; the background fades through white at 50%.
const C0 = [242, 166, 90];
const C1 = [31, 184, 90];
const mix = (p: number) => {
  const [c, t] = p >= 0.5 ? [C1, (p - 0.5) * 2] : [C0, (0.5 - p) * 2];
  return c.map((v) => Math.round(255 + (v - 255) * t * 0.75));
};

// Keeps the whole run on the chart: once it's full, drop every other point.
const addLoss = (history: number[], value: number) => {
  const next = [...history, value];
  return next.length > 300 ? next.filter((_, i) => i % 2 === 0) : next;
};

type Settings = { dataset: DatasetId; layers: number; neurons: number; activation: Activation };
type Stats = { epoch: number; loss: number; trainAcc: number; testAcc: number; history: number[] };

function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-[#136E37]">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
              o.value === value
                ? 'keep-white border-[#241814] bg-[#241814] text-white'
                : 'border-[#DFE5DF] text-[#241C18] hover:border-[#136E37]'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function NetworkDiagram({ net }: { net: Net }) {
  const w = 300, h = 220;
  const cols = net.sizes.length;
  const pos = net.sizes.map((n, l) =>
    Array.from({ length: n }, (_, i) => ({ x: 24 + (l * (w - 48)) / (cols - 1), y: h / 2 + (i - (n - 1) / 2) * Math.min(26, (h - 30) / n) })),
  );
  const names = net.sizes.map((_, l) => (l === 0 ? 'Input' : l === cols - 1 ? 'Output' : `Hidden ${l}`));
  return (
    <svg viewBox={`0 0 ${w} ${h + 18}`} className="w-full" role="img" aria-label={`Network with layers of ${net.sizes.join(', ')} neurons`}>
      {net.weights.map((layer, l) =>
        layer.map((row, j) =>
          row.map((weight, i) => (
            <line
              key={`${l}-${j}-${i}`}
              x1={pos[l][i].x}
              y1={pos[l][i].y}
              x2={pos[l + 1][j].x}
              y2={pos[l + 1][j].y}
              stroke={weight >= 0 ? '#1FB85A' : '#E0793C'}
              strokeOpacity={Math.min(0.9, 0.15 + Math.abs(weight) * 0.35)}
              strokeWidth={Math.min(4, 0.5 + Math.abs(weight) * 1.2)}
            />
          )),
        ),
      )}
      {pos.map((col, l) => col.map((p, i) => <circle key={`${l}-${i}`} cx={p.x} cy={p.y} r={7} fill="#FFFFFF" stroke="#241C18" strokeWidth={1.5} />))}
      {pos.map((col, l) => (
        <text key={l} x={col[0].x} y={h + 12} textAnchor="middle" fontSize="10" fill="#5B4F45">{names[l]}</text>
      ))}
    </svg>
  );
}

function LossCurve({ history }: { history: number[] }) {
  const w = 300, h = 90;
  if (history.length < 2) return <div className="flex h-[90px] items-center justify-center text-xs text-[#7D6F62]">Press play to start training.</div>;
  // Log scale, so the long slow tail is as readable as the first big drop.
  const logs = history.map((v) => Math.log10(Math.max(v, 1e-4)));
  const top = Math.max(...logs), bottom = Math.min(...logs, top - 1);
  const pts = logs.map((v, i) => `${(i / (logs.length - 1)) * w},${3 + ((top - v) / (top - bottom)) * (h - 6)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-[90px] w-full" role="img" aria-label={`Loss fell from ${history[0].toFixed(2)} to ${history.at(-1)!.toFixed(2)}`}>
      <polyline points={pts} fill="none" stroke="#136E37" strokeWidth={2} />
    </svg>
  );
}

export default function NeuralPlayground() {
  const [settings, setSettings] = useState<Settings>({ dataset: 'circle', layers: 1, neurons: 4, activation: 'tanh' });
  // Kept apart from settings so changing it mid-training doesn't rebuild the network.
  const [rate, setRate] = useState(0.3);
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState<Stats>({ epoch: 0, loss: 0, trainAcc: 0, testAcc: 0, history: [] });
  const [solvedSpiral, setSolvedSpiral] = useState(false);
  const netRef = useRef<Net | null>(null);
  const dataRef = useRef<{ train: Point[]; test: Point[] }>({ train: [], test: [] });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<HTMLCanvasElement | null>(null);

  const draw = useCallback(() => {
    const net = netRef.current, canvas = canvasRef.current;
    if (!net || !canvas) return;
    const ctx = canvas.getContext('2d')!;
    const grid = (gridRef.current ??= document.createElement('canvas'));
    grid.width = grid.height = GRID;
    const gctx = grid.getContext('2d')!;
    const img = gctx.createImageData(GRID, GRID);
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const [red, green, blue] = mix(predict(net, (c / (GRID - 1)) * 2 - 1, 1 - (r / (GRID - 1)) * 2));
        const k = (r * GRID + c) * 4;
        img.data.set([red, green, blue, 255], k);
      }
    }
    gctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(grid, 0, 0, SIZE, SIZE);

    const toPx = (v: number, flip = false) => ((flip ? -v : v) + 1) * (SIZE / 2);
    const dot = (p: Point, hollow: boolean) => {
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.y, true), 4, 0, Math.PI * 2);
      const color = p.label ? '#0F7A3A' : '#B4561E';
      if (hollow) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }
    };
    dataRef.current.train.forEach((p) => dot(p, false));
    dataRef.current.test.forEach((p) => dot(p, true));
  }, []);

  const measure = useCallback((epoch: number, history: number[]) => {
    const net = netRef.current!, { train, test } = dataRef.current;
    const current = { epoch, loss: loss(net, train), trainAcc: accuracy(net, train), testAcc: accuracy(net, test), history };
    setStats(current);
    return current;
  }, []);

  const reset = useCallback((s: Settings) => {
    setRunning(false);
    dataRef.current = splitData(makeDataset(s.dataset));
    netRef.current = createNet(Array(s.layers).fill(s.neurons), s.activation, Math.floor(Math.random() * 1e6));
    measure(0, []);
    draw();
  }, [draw, measure]);

  useEffect(() => reset(settings), [settings, reset]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let epoch = stats.epoch;
    let history = stats.history;
    const tick = () => {
      const net = netRef.current!;
      for (let i = 0; i < STEPS_PER_FRAME; i++) trainStep(net, dataRef.current.train, rate);
      epoch += STEPS_PER_FRAME;
      const current = measure(epoch, (history = addLoss(history, loss(net, dataRef.current.train))));
      if (settings.dataset === 'spiral' && current.testAcc >= 0.9) setSolvedSpiral(true);
      draw();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // Restarting the loop on every stats change would reset epoch; it only
    // needs to restart when training starts or the learning rate changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, rate, draw, measure]);

  const step = () => {
    const net = netRef.current!;
    trainStep(net, dataRef.current.train, rate);
    measure(stats.epoch + 1, addLoss(stats.history, loss(net, dataRef.current.train)));
    draw();
  };

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <section className="px-6 pt-28 pb-24 sm:px-8 md:px-12 md:pt-32">
      <div className="mx-auto max-w-6xl">
        <Link to="/modules/fundamentals" className="inline-flex items-center gap-1.5 text-xs text-[#5B4F45] hover:text-[#241C18]">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> AI Fundamentals
        </Link>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#136E37]">Neural network lab</p>
        <h1 className="mt-3 text-4xl font-light tracking-tight text-[#241C18] sm:text-5xl">Train a neural network, live</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#5B4F45]">
          Pick a pattern, shape the network, and press play. Every frame runs real backpropagation in your
          browser, and the background shows what the network currently believes about every spot on the grid.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
          <div className="flex flex-col gap-6">
            <Segmented label="Data" value={settings.dataset} options={DATASETS.map((d) => ({ value: d.id, label: d.label }))} onChange={(dataset) => update({ dataset })} />
            <Segmented label="Hidden layers" value={settings.layers} options={[0, 1, 2, 3].map((n) => ({ value: n, label: String(n) }))} onChange={(layers) => update({ layers })} />
            <div>
              <label htmlFor="neurons" className="text-xs font-semibold uppercase tracking-[0.14em] text-[#136E37]">
                Neurons per layer: {settings.neurons}
              </label>
              <input
                id="neurons"
                type="range"
                min={1}
                max={8}
                value={settings.neurons}
                disabled={settings.layers === 0}
                onChange={(e) => update({ neurons: Number(e.target.value) })}
                className="mt-3 w-full accent-[#136E37] disabled:opacity-40"
              />
            </div>
            <Segmented label="Activation" value={settings.activation} options={[{ value: 'tanh' as Activation, label: 'tanh' }, { value: 'relu' as Activation, label: 'ReLU' }]} onChange={(activation) => update({ activation })} />
            <Segmented label="Learning rate" value={rate} options={RATES.map((r) => ({ value: r, label: String(r) }))} onChange={setRate} />
          </div>

          <div className="flex flex-col items-center">
            <canvas
              ref={canvasRef}
              width={SIZE}
              height={SIZE}
              className="aspect-square w-full max-w-[320px] rounded-2xl border border-[#E3E8E4]"
              role="img"
              aria-label={`Decision boundary. Test accuracy ${pct(stats.testAcc)}.`}
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24]"
              >
                {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                {running ? 'Pause' : 'Train'}
              </button>
              <button type="button" onClick={step} disabled={running} className="inline-flex items-center gap-2 rounded-full border border-[#DFE5DF] px-4 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37] disabled:opacity-40">
                <StepForward className="h-4 w-4" aria-hidden="true" /> One step
              </button>
              <button type="button" onClick={() => reset(settings)} className="inline-flex items-center gap-2 rounded-full border border-[#DFE5DF] px-4 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37]">
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
              </button>
            </div>
            <dl className="mt-5 grid w-full max-w-[320px] grid-cols-4 gap-2 text-center" aria-live="polite">
              {[
                ['Steps', String(stats.epoch)],
                ['Loss', stats.loss.toFixed(3)],
                ['Train', pct(stats.trainAcc)],
                ['Test', pct(stats.testAcc)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-[#F6F8F6] px-2 py-2">
                  <dt className="text-[11px] uppercase tracking-wider text-[#5B4F45]">{k}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-[#241C18]">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-[#5B4F45]">Filled dots train the network. Rings are held-out test points it never learns from.</p>
          </div>

          <div className="flex flex-col gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#136E37]">The network</p>
              <NetworkDiagram key={netRef.current?.sizes.join('-')} net={netRef.current ?? createNet([], 'tanh')} />
              <p className="text-xs text-[#5B4F45]">Line thickness is the weight’s size. Green lines are positive, orange negative.</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#136E37]">Loss over time <span className="font-normal normal-case tracking-normal text-[#5B4F45]">(log scale)</span></p>
              <LossCurve history={stats.history} />
            </div>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 border-t border-[#EEF1EF] pt-10 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#241C18]">What happens in one step</h2>
            <ol className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#4A4038]">
              <li><strong className="text-[#241C18]">1. Forward pass.</strong> Each neuron adds up its weighted inputs plus a bias, <code>z = w·x + b</code>, then squashes it with the activation (<code>tanh</code> or <code>ReLU</code>). The output neuron uses a sigmoid to give a probability.</li>
              <li><strong className="text-[#241C18]">2. Loss.</strong> Cross-entropy measures how wrong those probabilities are: <code>−[y·log p + (1−y)·log(1−p)]</code>, averaged over every training point.</li>
              <li><strong className="text-[#241C18]">3. Backpropagation.</strong> The chain rule works backward from the output to find how much each weight contributed to the loss.</li>
              <li><strong className="text-[#241C18]">4. Gradient descent.</strong> Every weight moves a small step against its gradient. The learning rate sets the step size.</li>
            </ol>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#241C18]">Try this</h2>
            <ul className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#4A4038]">
              <li><strong className="text-[#241C18]">XOR with 0 hidden layers.</strong> It never gets past about half right. Without a hidden layer the network can only draw one straight line, and XOR needs two.</li>
              <li><strong className="text-[#241C18]">Learning rate 3.</strong> Steps that are too big overshoot, and the loss curve bounces instead of falling.</li>
              <li><strong className="text-[#241C18]">1 neuron on the circle.</strong> Too little capacity to bend the boundary into a loop.</li>
              <li className="flex items-start gap-2">
                <Trophy className={`mt-1 h-4 w-4 shrink-0 ${solvedSpiral ? 'text-[#1FB85A]' : 'text-[#7D6F62]'}`} aria-hidden="true" />
                <span><strong className="text-[#241C18]">Challenge: the spiral.</strong> Find settings that reach 90% test accuracy. {solvedSpiral ? <span className="font-semibold text-[#136E37]">Solved!</span> : 'Hint: you’ll need more than one layer.'}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
