import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Glasses, Maximize2, Minimize2, Pause, Play, RotateCcw, Sparkles, StepForward } from 'lucide-react';
import { createXRStore } from '@react-three/xr';
import { trainStep, type Activation } from '../../lib/tinyNet';
import { prefersReducedMotion } from '../../lib/motion';
import { accountStorageKey } from '../../lib/accountStorage';
import { useProgress } from '../../context/ProgressContext';
import { useVrAvailable } from '../../components/tour/film/vr';
import { addLoss, createLab, freshData, freshNet, measure, type Lab, type LabDataset, type LabSettings, type LabStats } from '../../components/pro/neural/lab';

const NeuralScene = lazy(() => import('../../components/pro/neural/NeuralScene'));

// One headset session store for the lab. Controllers draw a ray so the
// in-headset buttons can be aimed at; nothing starts until Enter VR is pressed.
const vrStore = createXRStore({ emulate: false, offerSession: false });

const DATASETS: { id: LabDataset; label: string }[] = [
  { id: 'blobs', label: 'Two groups' },
  { id: 'circle', label: 'Circle' },
  { id: 'xor', label: 'XOR' },
  { id: 'spiral', label: 'Spiral' },
  { id: 'custom', label: 'Draw your own' },
];
const RATES = [0.03, 0.1, 0.3, 1, 3];
const SPEEDS = [{ value: 1, label: 'Slow' }, { value: 10, label: 'Normal' }, { value: 40, label: 'Fast' }];

const PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#3EEA80] px-5 py-2.5 text-sm font-semibold text-[#04140A] transition-colors hover:bg-[#84F1AE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EEA80] active:scale-[0.98] disabled:opacity-40';
const SECONDARY = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--pro-border)] bg-black/60 px-4 py-2.5 text-sm font-semibold text-[var(--pro-text)] transition-colors hover:border-[var(--pro-accent-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EEA80] active:scale-[0.98] disabled:opacity-40';
const PANEL = 'rounded-2xl border border-[var(--pro-border)] bg-[#030b06]/90 p-4';

type ChallengeId = 'xor-flat' | 'too-fast' | 'one-neuron' | 'spiral';
const CHALLENGES: { id: ChallengeId; title: string; how: string; lesson: string }[] = [
  { id: 'xor-flat', title: 'XOR with no hidden layer', how: 'Pick XOR, set hidden layers to 0, train for 500 steps.', lesson: 'It stalls near 50%. With no hidden layer the network can only draw one straight line, and XOR needs two.' },
  { id: 'too-fast', title: 'A learning rate of 3', how: 'Set the learning rate to 3 and train for 200 steps.', lesson: 'Each step overshoots. Watch the loss line jump instead of falling, and the landscape thrash.' },
  { id: 'one-neuron', title: 'A circle with one neuron', how: 'Pick Circle, 1 hidden layer, 1 neuron, then train for 500 steps.', lesson: 'One neuron can only tilt the landscape like a ramp. Bending it into a dome takes several.' },
  { id: 'spiral', title: 'Solve the spiral', how: 'Reach 90% on the spiral’s test points. Try 3 hidden layers of 8, a learning rate of 1 and Fast.', lesson: 'Deep enough and wide enough, the landscape twists into two interlocking arms. That earns 50 XP.' },
];
const DONE_KEY = accountStorageKey('promptly-neural-lab-v1');
const readDone = (): ChallengeId[] => {
  try { const v = JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

function Choice<T extends string | number>({ label, value, options, onChange, disabled }: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="disabled:opacity-40">
      <legend className="text-xs font-medium text-[var(--pro-text-muted)]">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3EEA80] ${
              o.value === value ? 'border-[#3EEA80] bg-[#3EEA80] text-[#04140A]' : 'border-[var(--pro-border)] text-[var(--pro-text)] hover:border-[var(--pro-accent-muted)]'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Loss on a log scale, with the first and latest values written on the chart. */
function LossChart({ history }: { history: number[] }) {
  const w = 240, h = 72;
  if (history.length < 2) return <p className="flex h-[72px] items-center text-sm text-[var(--pro-text-muted)]">The loss line starts when training does.</p>;
  const logs = history.map((v) => Math.log10(Math.max(v, 1e-4)));
  const top = Math.max(...logs), bottom = Math.min(...logs, top - 1);
  const pts = logs.map((v, i) => `${(i / (logs.length - 1)) * w},${4 + ((top - v) / (top - bottom)) * (h - 8)}`).join(' ');
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-[72px] w-full" role="img" aria-label={`Loss fell from ${history[0].toFixed(3)} to ${history.at(-1)!.toFixed(3)}`}>
        <line x1="0" x2={w} y1={h - 1} y2={h - 1} stroke="rgba(255,255,255,0.12)" />
        <polyline points={pts} fill="none" stroke="#3EEA80" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="mt-1 flex justify-between font-mono text-xs tabular-nums text-[var(--pro-text-muted)]">
        <span>{history[0].toFixed(3)}</span>
        <span>log scale</span>
        <span className="text-[#3EEA80]">{history.at(-1)!.toFixed(3)}</span>
      </figcaption>
    </figure>
  );
}

export default function ProNeuralLab() {
  const { awardXp } = useProgress();
  const [settings, setSettings] = useState<LabSettings>({ dataset: 'circle', layers: 2, neurons: 6, activation: 'tanh' });
  const lab = useRef<Lab>(createLab(settings));
  const [version, setVersion] = useState(0);
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState(0.3);
  const [speed, setSpeed] = useState(10);
  const [addClass, setAddClass] = useState<0 | 1>(1);
  const [stats, setStats] = useState<LabStats>(() => measure(lab.current));
  const [probe, setProbe] = useState<number | null>(null);
  const [done, setDone] = useState<ChallengeId[]>(readDone);
  const [fullscreen, setFullscreen] = useState(false);
  const [reducedMotion] = useState(prefersReducedMotion);
  const [glow, setGlow] = useState(() => typeof window === 'undefined' || !window.matchMedia('(max-width: 767px)').matches);
  const vrAvailable = useVrAvailable();
  const stage = useRef<HTMLDivElement>(null);

  // Rebuild the network (and the data, unless it was drawn by hand) when the setup changes.
  const reset = useCallback((s: LabSettings) => {
    const l = lab.current;
    const data = freshData(s, l);
    Object.assign(l, { net: freshNet(s), ...data, running: false, epoch: 0, history: [], grads: [], custom: s.dataset === 'custom', version: l.version + 1 });
    setRunning(false);
    setVersion(l.version);
    setStats(measure(l));
  }, []);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    reset(settings);
  }, [settings, reset]);

  useEffect(() => { lab.current.running = running; }, [running]);
  useEffect(() => { lab.current.rate = rate; }, [rate]);
  useEffect(() => { lab.current.speed = speed; }, [speed]);
  useEffect(() => { lab.current.addClass = addClass; }, [addClass]);

  const finish = useCallback((id: ChallengeId) => {
    setDone((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try { localStorage.setItem(DONE_KEY, JSON.stringify(next)); } catch { /* storage blocked: progress lasts this visit */ }
      return next;
    });
    if (id === 'spiral') awardXp('pro-lab-neural-spiral', 50, 'Solved the spiral in the neural network lab');
  }, [awardXp]);

  // The scene reports stats while training; the challenges are checked against them here.
  const onStats = useCallback((s: LabStats) => {
    setStats(s);
    const { dataset, layers, neurons } = settings;
    if (dataset === 'xor' && layers === 0 && s.epoch >= 500) finish('xor-flat');
    if (lab.current.rate === 3 && s.epoch >= 200) finish('too-fast');
    if (dataset === 'circle' && layers >= 1 && neurons === 1 && s.epoch >= 500) finish('one-neuron');
    if (dataset === 'spiral' && s.hasTest && s.testAcc >= 0.9) finish('spiral');
  }, [settings, finish]);

  const onProbe = useCallback((p: number | null) => {
    setProbe((prev) => (p === null || prev === null || Math.abs(prev - p) > 0.005 ? p : prev));
  }, []);

  const onAddPoint = useCallback((x: number, y: number) => {
    const l = lab.current;
    if (!l.custom || Math.abs(x) > 1 || Math.abs(y) > 1) return;
    const point = { x, y, label: l.addClass };
    // Every fifth point is held back for testing, as with the built-in patterns.
    if ((l.train.length + l.test.length + 1) % 5 === 0) l.test = [...l.test, point];
    else l.train = [...l.train, point];
    setStats(measure(l));
  }, []);

  const step = () => {
    const l = lab.current;
    if (!l.train.length) return;
    l.grads = trainStep(l.net, l.train, l.rate);
    l.epoch += 1;
    l.history = addLoss(l.history, measure(l).loss);
    onStats(measure(l));
  };

  const update = (patch: Partial<LabSettings>) => setSettings((s) => ({ ...s, ...patch }));
  const vr = useMemo(() => ({
    toggle: () => setRunning((r) => !r),
    reset: () => setSettings((s) => ({ ...s })),
    next: () => setSettings((s) => {
      const order: LabDataset[] = ['blobs', 'circle', 'xor', 'spiral'];
      return { ...s, dataset: order[(order.indexOf(s.dataset) + 1) % order.length] };
    }),
  }), []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.current?.requestFullscreen?.();
  };

  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const custom = settings.dataset === 'custom';

  return (
    <section className="w-full px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px]">
        <Link to="/pro/lab#tools" className="-my-1.5 inline-flex min-h-8 items-center gap-2 py-1.5 text-sm font-semibold text-[var(--pro-accent)] hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Lab
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Neural network lab</h1>
            <p className="mt-2 text-base leading-relaxed text-[var(--pro-text-muted)]">
              Walk around a network while it learns. The terrain is what the network believes about every point,
              and it bends toward the data with each step of backpropagation, computed live in your browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {vrAvailable && (
              <button type="button" onClick={() => void vrStore.enterVR()} className={PRIMARY}>
                <Glasses className="h-4 w-4" aria-hidden="true" /> Enter VR
              </button>
            )}
            <button type="button" onClick={toggleFullscreen} className={SECONDARY}>
              <Maximize2 className="h-4 w-4" aria-hidden="true" /> Full screen
            </button>
            <button type="button" aria-pressed={glow} onClick={() => setGlow((g) => !g)} className={SECONDARY}>
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Glow {glow ? 'on' : 'off'}
            </button>
          </div>
        </div>

        <div
          ref={stage}
          className={`relative mt-5 overflow-hidden border border-[var(--pro-border)] bg-black ${fullscreen ? 'h-screen w-screen rounded-none' : 'h-[62vh] min-h-[420px] rounded-3xl lg:h-[calc(100vh-15.5rem)] lg:min-h-[540px]'}`}
        >
          <div className="absolute inset-0" role="img" aria-label={`3D view of the network learning the ${DATASETS.find((d) => d.id === settings.dataset)?.label} pattern. Training accuracy ${pct(stats.trainAcc)}.`}>
            <Suspense fallback={<p role="status" className="grid h-full place-items-center text-sm text-[var(--pro-text-muted)]">Building the lab…</p>}>
              <NeuralScene lab={lab} version={version} glow={glow} reducedMotion={reducedMotion} running={running} onStats={onStats} onAddPoint={onAddPoint} onProbe={onProbe} vrStore={vrStore} vr={vr} />
            </Suspense>
          </div>

          {fullscreen && (
            <button type="button" onClick={toggleFullscreen} className={`${SECONDARY} absolute right-4 top-4`}>
              <Minimize2 className="h-4 w-4" aria-hidden="true" /> Exit full screen
            </button>
          )}

          {/* Controls float over the scene on wide screens and sit below it on phones. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 sm:p-4">
            {probe !== null && (
              <p className="rounded-full border border-[var(--pro-border)] bg-black/80 px-3 py-1 font-mono text-xs tabular-nums text-[var(--pro-text)]">
                At the cursor the network says <span className={probe >= 0.5 ? 'text-[#3EEA80]' : 'text-[#F2A65A]'}>{probe >= 0.5 ? 'green' : 'amber'}</span>, {Math.round(Math.max(probe, 1 - probe) * 100)}% sure
              </p>
            )}
            {custom && (
              <p className="rounded-full border border-[var(--pro-border)] bg-black/80 px-3 py-1 text-xs text-[var(--pro-text)]">
                Click the floor to drop {addClass ? 'green' : 'amber'} points · {stats.points} so far
              </p>
            )}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={() => setRunning((r) => !r)} disabled={!stats.points} className={PRIMARY}>
                {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                {running ? 'Pause' : 'Train'}
              </button>
              <button type="button" onClick={step} disabled={running || !stats.points} className={SECONDARY}>
                <StepForward className="h-4 w-4" aria-hidden="true" /> One step
              </button>
              <button type="button" onClick={() => reset(settings)} className={SECONDARY}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> New network
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className={`${PANEL} grid gap-4 sm:grid-cols-2`}>
            <Choice label="Pattern" value={settings.dataset} options={DATASETS.map((d) => ({ value: d.id, label: d.label }))} onChange={(dataset) => update({ dataset })} />
            {custom ? (
              <Choice label="Points you drop" value={addClass} options={[{ value: 1 as 0 | 1, label: 'Green' }, { value: 0 as 0 | 1, label: 'Amber' }]} onChange={setAddClass} />
            ) : (
              <Choice label="Learning rate" value={rate} options={RATES.map((r) => ({ value: r, label: String(r) }))} onChange={setRate} />
            )}
            <Choice label="Hidden layers" value={settings.layers} options={[0, 1, 2, 3].map((n) => ({ value: n, label: String(n) }))} onChange={(layers) => update({ layers })} />
            <Choice label="Neurons per layer" value={settings.neurons} disabled={settings.layers === 0} options={[1, 2, 4, 6, 8].map((n) => ({ value: n, label: String(n) }))} onChange={(neurons) => update({ neurons })} />
            <Choice label="Activation" value={settings.activation} options={[{ value: 'tanh' as Activation, label: 'tanh' }, { value: 'relu' as Activation, label: 'ReLU' }]} onChange={(activation) => update({ activation })} />
            <Choice label="Speed" value={speed} options={SPEEDS} onChange={setSpeed} />
            {custom && <Choice label="Learning rate" value={rate} options={RATES.map((r) => ({ value: r, label: String(r) }))} onChange={setRate} />}
          </div>

          <div className={PANEL}>
            <dl className="grid grid-cols-4 gap-2" aria-live="polite">
              {[
                ['Steps', String(stats.epoch)],
                ['Loss', stats.loss.toFixed(3)],
                ['Train', pct(stats.trainAcc)],
                ['Test', stats.hasTest ? pct(stats.testAcc) : '–'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-[var(--pro-text-muted)]">{k}</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4"><LossChart history={stats.history} /></div>
          </div>

          <div className={PANEL}>
            <h2 className="text-sm font-semibold">Reading the scene</h2>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[var(--pro-text-muted)]">
              <li><span className="text-[var(--pro-text)]">Terrain height</span> is the chance of green at that spot. The white line is where it crosses 50%.</li>
              <li><span className="text-[var(--pro-text)]">Green points</span> float at 1 and <span className="text-[var(--pro-text)]">amber points</span> rest at 0. Wire rings are test points it never trains on.</li>
              <li><span className="text-[#3EEA80]">Green pulses</span> carry an input forward. <span className="text-[#F2A65A]">Amber pulses</span> carry the error back, brighter where the gradient is bigger.</li>
              <li>Thicker connections are bigger weights. Point at the terrain to see which neurons fire for that input.</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Try these</h2>
            <ul className="mt-5 space-y-3">
              {CHALLENGES.map((c) => {
                const complete = done.includes(c.id);
                return (
                  <li key={c.id} className={`rounded-2xl border p-4 ${complete ? 'border-[#3EEA80]/60 bg-[#062c18]/60' : 'border-[var(--pro-border)]'}`}>
                    <p className="flex items-center gap-2 font-semibold">
                      {complete && <Check className="h-4 w-4 text-[#3EEA80]" aria-hidden="true" />}
                      {c.title}
                      {complete && <span className="sr-only">(done)</span>}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--pro-text-muted)]">{complete ? c.lesson : c.how}</p>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">One training step</h2>
            <ol className="mt-5 space-y-4 text-[15px] leading-relaxed text-[var(--pro-text-muted)]">
              <li><strong className="text-[var(--pro-text)]">Forward pass.</strong> Each neuron adds its weighted inputs and a bias, <code className="font-mono text-[var(--pro-text)]">z = w·x + b</code>, then squashes the sum with tanh or ReLU. The output neuron uses a sigmoid to give a probability.</li>
              <li><strong className="text-[var(--pro-text)]">Loss.</strong> Cross-entropy scores how wrong those probabilities are, <code className="font-mono text-[var(--pro-text)]">−[y·log p + (1−y)·log(1−p)]</code>, averaged over the training points.</li>
              <li><strong className="text-[var(--pro-text)]">Backpropagation.</strong> The chain rule runs backward from the output and finds how much each weight added to the loss. Those are the amber pulses.</li>
              <li><strong className="text-[var(--pro-text)]">Gradient descent.</strong> Each weight moves a small step against its gradient. The learning rate sets the step size.</li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
