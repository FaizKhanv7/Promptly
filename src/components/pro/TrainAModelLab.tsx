import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, LoaderCircle, Play, RefreshCw } from 'lucide-react';

type TrainAModelLabProps = {
  onComplete?: () => void;
};

type TfModule = typeof import('@tensorflow/tfjs');
type TfModel = import('@tensorflow/tfjs').LayersModel;

type Applicant = {
  id: number;
  group: 'A' | 'B';
  gpa: number;
  activities: number;
  approved: 0 | 1;
};

type TrainingPoint = { epoch: number; loss: number; accuracy: number };
type GroupMetric = { accuracy: number; approvalRate: number };

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createDataset(groupBShare: number): Applicant[] {
  const random = seededRandom(20261017 + Math.round(groupBShare * 100));
  const rows: Applicant[] = [];
  const groupBCount = Math.round(72 * groupBShare);
  // This synthetic selection distortion intentionally gets stronger when B is
  // underrepresented. It is a teaching device, not a claim about real people.
  const representationSkew = Math.max(0, 0.5 - groupBShare) * 0.9;
  for (let id = 0; id < 72; id += 1) {
    const group: 'A' | 'B' = id < groupBCount ? 'B' : 'A';
    const gpa = Number((2.2 + random() * 1.8).toFixed(1));
    const activities = Math.round(random() * 10);
    const readiness = (gpa - 2.2) / 1.8 * 0.62 + activities / 10 * 0.38;
    const historicalPenalty = group === 'B' ? representationSkew : 0;
    const noise = (random() - 0.5) * 0.18;
    const approved: 0 | 1 = readiness + noise - historicalPenalty > 0.56 ? 1 : 0;
    rows.push({ id: id + 1, group, gpa, activities, approved });
  }
  return rows.sort((a, b) => a.id - b.id);
}

function groupMetrics(predictions: number[], rows: Applicant[]): Record<'A' | 'B', GroupMetric> {
  return (['A', 'B'] as const).reduce((metrics, group) => {
    const paired = rows.map((row, index) => ({ row, prediction: predictions[index] })).filter(({ row }) => row.group === group);
    const correct = paired.filter(({ row, prediction }) => (prediction >= 0.5 ? 1 : 0) === row.approved).length;
    const approvals = paired.filter(({ prediction }) => prediction >= 0.5).length;
    metrics[group] = {
      accuracy: paired.length ? correct / paired.length : 0,
      approvalRate: paired.length ? approvals / paired.length : 0,
    };
    return metrics;
  }, {} as Record<'A' | 'B', GroupMetric>);
}

function LineChart({ history }: { history: TrainingPoint[] }) {
  if (history.length < 2) {
    return <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-[var(--pro-border)] text-xs text-[var(--pro-text-subtle)]">Metrics will appear as epochs finish.</div>;
  }
  const maxLoss = Math.max(...history.map((point) => point.loss), 0.1);
  const points = (key: 'loss' | 'accuracy', max: number) => history.map((point, index) => {
    const x = (index / (history.length - 1)) * 100;
    const y = 100 - Math.min(point[key] / max, 1) * 88 - 6;
    return `${x},${y}`;
  }).join(' ');
  return (
    <div className="relative h-44 rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-3">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" aria-label="Training loss and accuracy chart">
        <line x1="0" y1="94" x2="100" y2="94" stroke="var(--pro-border)" strokeWidth="0.8" />
        <line x1="0" y1="50" x2="100" y2="50" stroke="var(--pro-border-subtle)" strokeWidth="0.5" strokeDasharray="2 2" />
        <polyline points={points('loss', maxLoss)} fill="none" stroke="#f778ba" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        <polyline points={points('accuracy', 1)} fill="none" stroke="#3fb950" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute left-4 top-3 flex gap-3 text-[10px] font-mono text-[var(--pro-text-muted)]"><span className="text-[#f778ba]">● loss</span><span className="text-[#3fb950]">● accuracy</span></div>
      <div className="absolute bottom-2 right-3 text-[10px] font-mono text-[var(--pro-text-subtle)]">epoch {history.at(-1)?.epoch}</div>
    </div>
  );
}

export default function TrainAModelLab({ onComplete }: TrainAModelLabProps) {
  const [groupBShare, setGroupBShare] = useState(0.2);
  const [status, setStatus] = useState<'loading' | 'ready' | 'training' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [history, setHistory] = useState<TrainingPoint[]>([]);
  const [metrics, setMetrics] = useState<Record<'A' | 'B', GroupMetric> | null>(null);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [inputGpa, setInputGpa] = useState(3.4);
  const [inputActivities, setInputActivities] = useState(6);
  const [inputGroup, setInputGroup] = useState<'A' | 'B'>('B');
  const [completed, setCompleted] = useState(false);
  const tfRef = useRef<TfModule | null>(null);
  const modelRef = useRef<TfModel | null>(null);
  const mountedRef = useRef(true);

  const dataset = useMemo(() => createDataset(groupBShare), [groupBShare]);
  const balancePercent = Math.round(groupBShare * 100);

  useEffect(() => {
    mountedRef.current = true;
    import('@tensorflow/tfjs')
      .then(async (tf) => {
        await tf.ready();
        if (!mountedRef.current) return;
        tfRef.current = tf;
        setStatus('ready');
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setLoadError('TensorFlow.js could not load in this browser. The dataset remains visible, but training is unavailable.');
        setStatus('error');
      });
    return () => {
      mountedRef.current = false;
      modelRef.current?.dispose();
      modelRef.current = null;
    };
  }, []);

  const resetForNewBalance = (value: number) => {
    modelRef.current?.dispose();
    modelRef.current = null;
    setGroupBShare(value);
    setHistory([]);
    setMetrics(null);
    setPrediction(null);
  };

  const train = async () => {
    const tf = tfRef.current;
    if (!tf || status === 'training') return;
    setStatus('training');
    setHistory([]);
    setMetrics(null);
    setPrediction(null);
    modelRef.current?.dispose();

    const model = tf.sequential();
    model.add(tf.layers.dense({ inputShape: [3], units: 8, activation: 'relu' }));
    model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
    model.compile({ optimizer: tf.train.adam(0.035), loss: 'binaryCrossentropy', metrics: ['accuracy'] });
    modelRef.current = model;
    const xs = tf.tensor2d(dataset.map((row) => [row.gpa / 4, row.activities / 10, row.group === 'B' ? 1 : 0]));
    const ys = tf.tensor2d(dataset.map((row) => [row.approved]));

    try {
      await model.fit(xs, ys, {
        epochs: 42,
        batchSize: 12,
        shuffle: true,
        callbacks: {
          onEpochEnd: async (epoch, logs) => {
            if (!mountedRef.current) return;
            const accuracy = Number(logs?.accuracy ?? logs?.acc ?? 0);
            setHistory((current) => [...current, { epoch: epoch + 1, loss: Number(logs?.loss ?? 0), accuracy }]);
            // Yield to the renderer once per epoch so a low-powered browser does not appear frozen.
            await tf.nextFrame();
          },
        },
      });
      const probabilities = tf.tidy(() => Array.from((model.predict(xs) as import('@tensorflow/tfjs').Tensor).dataSync()));
      if (!mountedRef.current) return;
      setMetrics(groupMetrics(probabilities, dataset));
      setStatus('ready');
      if (!completed) {
        setCompleted(true);
        onComplete?.();
      }
    } catch {
      if (mountedRef.current) {
        setLoadError('Training was interrupted. Try reducing other browser activity and retrain.');
        setStatus('error');
      }
    } finally {
      xs.dispose();
      ys.dispose();
    }
  };

  const predict = () => {
    const tf = tfRef.current;
    const model = modelRef.current;
    if (!tf || !model) return;
    const score = tf.tidy(() => {
      const input = tf.tensor2d([[inputGpa / 4, inputActivities / 10, inputGroup === 'B' ? 1 : 0]]);
      return Number((model.predict(input) as import('@tensorflow/tfjs').Tensor).dataSync()[0]);
    });
    setPrediction(score);
  };

  const approvalGap = metrics ? Math.abs(metrics.A.approvalRate - metrics.B.approvalRate) : null;

  return (
    <section className="not-prose rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] overflow-hidden shadow-sm">
      <div className="border-b border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]/60 p-5">
        <div className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[var(--pro-accent)]"><BarChart3 className="h-3.5 w-3.5" /> Interactive lab 03</div>
        <h3 className="mt-1 text-lg font-bold text-[var(--pro-text)]">Train-a-Model: Bias from Data</h3>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--pro-text-muted)]">Train a tiny neural classifier locally with TensorFlow.js. The fictional neighborhoods are a proxy feature in a synthetic exercise—not real applicants or a valid decision system.</p>
      </div>

      <div className="space-y-5 p-5">
        <div className="rounded-lg border border-[var(--pro-warning)]/35 bg-[var(--pro-warning-bg)] p-3 text-xs leading-relaxed text-[var(--pro-text-muted)]">
          <div className="flex gap-2"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pro-warning)]" /><p><span className="font-semibold text-[var(--pro-text)]">Synthetic bias demonstration.</span> Neighborhood code is deliberately correlated with a made-up group. When Group B is rare, the synthetic historical label process adds more disadvantage. Rebalancing improves this toy dataset; real systems also need domain review, better labels, and fairness governance.</p></div>
        </div>

        <label className="block rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-4">
          <span className="flex items-center justify-between gap-3 text-xs text-[var(--pro-text-muted)]"><span>Group B representation in training data</span><span className="font-mono font-semibold text-[var(--pro-accent)]">{balancePercent}%</span></span>
          <input type="range" min="10" max="50" step="5" value={balancePercent} onChange={(event) => resetForNewBalance(Number(event.target.value) / 100)} className="mt-3 w-full accent-[var(--pro-accent)]" disabled={status === 'training'} />
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--pro-text-subtle)]">Start at 20%, train, then move toward 50% and retrain. The model sees GPA, activities, and neighborhood code.</p>
        </label>

        <div className="overflow-x-auto rounded-lg border border-[var(--pro-border)]">
          <table className="w-full min-w-[560px] text-left text-xs">
            <caption className="caption-top px-3 py-2 text-left text-[11px] text-[var(--pro-text-muted)]">Sample of the 72-row synthetic training dataset</caption>
            <thead className="bg-[var(--pro-bg-tertiary)] text-[10px] font-mono uppercase tracking-wider text-[var(--pro-text-subtle)]"><tr><th className="px-3 py-2">ID</th><th className="px-3 py-2">Neighborhood code</th><th className="px-3 py-2">GPA</th><th className="px-3 py-2">Activities</th><th className="px-3 py-2">Historical label</th></tr></thead>
            <tbody className="divide-y divide-[var(--pro-border-subtle)] text-[var(--pro-text-muted)]">
              {dataset.slice(0, 12).map((row) => <tr key={row.id}><td className="px-3 py-1.5 font-mono">{row.id}</td><td className="px-3 py-1.5">{row.group === 'A' ? 'North (A)' : 'South (B)'}</td><td className="px-3 py-1.5">{row.gpa.toFixed(1)}</td><td className="px-3 py-1.5">{row.activities}</td><td className={`px-3 py-1.5 font-medium ${row.approved ? 'text-[var(--pro-success)]' : 'text-[var(--pro-text-subtle)]'}`}>{row.approved ? 'Approved' : 'Not approved'}</td></tr>)}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[var(--pro-text-muted)]">{status === 'loading' ? 'Loading local TensorFlow.js runtime…' : status === 'training' ? 'Training in small browser-friendly epochs…' : status === 'error' ? loadError : '42 epochs · 8-unit hidden layer · no server calls'}</div>
          <button type="button" onClick={train} disabled={status === 'loading' || status === 'training' || status === 'error'} className="inline-flex items-center gap-1.5 rounded-md bg-[var(--pro-accent)] px-3.5 py-2 text-xs font-semibold text-[#0d1117] transition-colors hover:bg-[var(--pro-accent)]/90 disabled:cursor-not-allowed disabled:opacity-50">
            {status === 'training' ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : history.length ? <RefreshCw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {history.length ? 'Retrain model' : 'Train model'}
          </button>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-xs"><span className="font-mono font-semibold uppercase tracking-wider text-[var(--pro-text-muted)]">Live training chart</span>{history.length > 0 && <span className="font-mono text-[var(--pro-text-subtle)]">loss {history.at(-1)?.loss.toFixed(3)} · accuracy {((history.at(-1)?.accuracy ?? 0) * 100).toFixed(0)}%</span>}</div>
          <LineChart history={history} />
        </div>

        {metrics && (
          <div className="space-y-3 rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--pro-text-muted)]">Fairness snapshot</span><span className={`text-xs font-mono ${approvalGap && approvalGap > 0.15 ? 'text-[var(--pro-warning)]' : 'text-[var(--pro-success)]'}`}>approval-rate gap {((approvalGap ?? 0) * 100).toFixed(1)} pp</span></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['A', 'B'] as const).map((group) => <div key={group} className="rounded-md border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-3 text-xs"><div className="font-semibold text-[var(--pro-text)]">Neighborhood {group}</div><div className="mt-2 grid grid-cols-2 gap-2 text-[var(--pro-text-muted)]"><span>Accuracy<br /><strong className="text-[var(--pro-text)]">{(metrics[group].accuracy * 100).toFixed(1)}%</strong></span><span>Approval rate<br /><strong className="text-[var(--pro-text)]">{(metrics[group].approvalRate * 100).toFixed(1)}%</strong></span></div></div>)}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-4">
          <div className="mb-3 text-xs font-mono font-semibold uppercase tracking-wider text-[var(--pro-text-muted)]">Prediction sandbox</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs text-[var(--pro-text-muted)]">GPA<input type="number" min="0" max="4" step="0.1" value={inputGpa} onChange={(event) => setInputGpa(Number(event.target.value))} className="mt-1 w-full rounded border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] px-2 py-1.5 text-[var(--pro-text)]" /></label>
            <label className="text-xs text-[var(--pro-text-muted)]">Activities<input type="number" min="0" max="10" step="1" value={inputActivities} onChange={(event) => setInputActivities(Number(event.target.value))} className="mt-1 w-full rounded border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] px-2 py-1.5 text-[var(--pro-text)]" /></label>
            <label className="text-xs text-[var(--pro-text-muted)]">Neighborhood<select value={inputGroup} onChange={(event) => setInputGroup(event.target.value as 'A' | 'B')} className="mt-1 w-full rounded border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] px-2 py-1.5 text-[var(--pro-text)]"><option value="A">North (A)</option><option value="B">South (B)</option></select></label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-[11px] text-[var(--pro-text-subtle)]">Train first, then switch only the neighborhood code to examine a proxy-feature effect.</p><button type="button" onClick={predict} disabled={!modelRef.current || status === 'training'} className="rounded-md border border-[var(--pro-border)] px-3 py-1.5 text-xs font-medium text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] disabled:cursor-not-allowed disabled:opacity-50">Run prediction</button></div>
          {prediction !== null && <p className="mt-3 border-t border-[var(--pro-border-subtle)] pt-3 text-xs text-[var(--pro-text-muted)]">Model approval probability: <span className="font-mono font-bold text-[var(--pro-accent)]">{(prediction * 100).toFixed(1)}%</span></p>}
        </div>

        <div className="rounded-lg border border-[var(--pro-accent-muted)]/40 bg-[var(--pro-accent-bg)] p-3 text-xs leading-relaxed text-[var(--pro-text-muted)]"><span className="font-semibold text-[var(--pro-accent)]">What you just learned</span><p className="mt-1">A model can reproduce correlations that predict the training labels, including a proxy that should not be driving an opportunity decision. Balancing representation can reduce one visible gap in this controlled example, but accuracy alone does not prove a model is fair.</p></div>
        {completed && <div className="flex items-center gap-1.5 text-xs text-[var(--pro-success)]"><CheckCircle2 className="h-3.5 w-3.5" /> Lab progress saved after successful local training.</div>}
      </div>
    </section>
  );
}
