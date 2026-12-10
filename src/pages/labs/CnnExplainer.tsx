import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eraser, RefreshCw, Shuffle } from 'lucide-react';
import MapCanvas, { grayRgb, cssColor } from '../../components/labs/cnn/MapCanvas';
import NetworkStage, { type DetailTarget } from '../../components/labs/cnn/NetworkStage';
import LayerDetail from '../../components/labs/cnn/LayerDetail';
import { absMax, forward, trainNetwork, type Progress, type Weights } from '../../components/labs/cnn/network';
import { CLASS_LABELS, NUM_CLASSES, SIZE, mulberry32, presetShapes, renderShape } from '../../components/labs/cnn/shapes';

const PAD = 196; // 7 screen pixels per network pixel
const SCALE = PAD / SIZE;
const INK_R = 36; // red channel of the ink colour

type Phase = 'training' | 'ready' | 'error';

export default function CnnExplainer() {
  const [trainKey, setTrainKey] = useState(0);
  const [phase, setPhase] = useState<Phase>('training');
  const [progress, setProgress] = useState<Progress | null>(null);
  const [result, setResult] = useState<{ weights: Weights; testAcc: number } | null>(null);
  const [image, setImage] = useState<Float32Array>(() => new Float32Array(SIZE * SIZE));
  const [detail, setDetail] = useState<DetailTarget | null>(null);
  const [selected, setSelected] = useState<number | null>(2);
  const [loadRequest, setLoadRequest] = useState<{ img: Float32Array; n: number } | null>(null);

  const presets = useMemo(() => presetShapes(), []);
  const samples = useMemo(() => {
    const rnd = mulberry32(7);
    return Array.from({ length: 20 }, (_, i) => ({ cls: i % NUM_CLASSES, img: renderShape(i % NUM_CLASSES, rnd) }));
  }, []);

  // Train a fresh network on load (and whenever "Train a new one" is pressed).
  useEffect(() => {
    let cancelled = false;
    setPhase('training');
    setProgress(null);
    setDetail(null);
    trainNetwork(
      (p) => {
        if (!cancelled) setProgress(p);
      },
      () => cancelled,
    )
      .then((r) => {
        if (cancelled || !r) return;
        setResult(r);
        setPhase('ready');
      })
      .catch((err) => {
        console.error('CNN lab: training failed', err);
        if (!cancelled) setPhase('error');
      });
    return () => {
      cancelled = true;
    };
  }, [trainKey]);

  // Start with the triangle on the pad.
  useEffect(() => {
    setLoadRequest({ img: presets[2], n: 0 });
  }, [presets]);

  const acts = useMemo(() => (result ? forward(image, result.weights) : null), [image, result]);
  const range1 = acts ? absMax(acts.conv1) : 1;
  const range2 = acts ? absMax(acts.conv2) : 1;
  const ink = image.reduce((a, b) => a + b, 0);
  const top = acts ? acts.probs.indexOf(Math.max(...acts.probs)) : -1;

  const load = (img: Float32Array) => setLoadRequest((r) => ({ img, n: (r?.n ?? 0) + 1 }));
  const closeDetail = useCallback(() => setDetail(null), []);

  const progressFrac = progress ? (progress.epoch * progress.batches + progress.batch) / (progress.epochs * progress.batches) : 0;

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-28">
      <Link to="/modules#labs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#615448] hover:text-[#241C18]">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Lab library
      </Link>

      <header className="mt-4 max-w-3xl">
        <p className="text-sm font-semibold text-[#7A6D61]">Lab · Build</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight text-[#241C18]">Inside a CNN</h1>
        <p className="mt-3 text-lg leading-relaxed text-[#615448]">
          This is a real convolutional neural network, small enough to train right here in your browser. It learns to tell five shapes
          apart. Once it's trained, draw something and follow your drawing through every layer. Click any square to see the actual math.
        </p>
      </header>

      {/* Draw + predict */}
      <section className="mt-8 grid gap-6 rounded-[32px] border-2 border-[#241C18] bg-white p-6 sm:p-8 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div>
          <DrawPad loadRequest={loadRequest} onChange={setImage} onStroke={() => setSelected(null)} />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                load(new Float32Array(SIZE * SIZE));
              }}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#241C18] px-4 py-1.5 text-sm font-semibold text-[#241C18] hover:bg-[#F0FDF5]"
            >
              <Eraser className="h-4 w-4" aria-hidden="true" /> Clear
            </button>
            <button
              type="button"
              onClick={() => {
                const cls = Math.floor(Math.random() * NUM_CLASSES);
                setSelected(null);
                load(renderShape(cls, mulberry32(Math.floor(Math.random() * 1e9)), { noise: 0 }));
              }}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#241C18] px-4 py-1.5 text-sm font-semibold text-[#241C18] hover:bg-[#F0FDF5]"
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" /> Random shape
            </button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <p className="text-sm font-semibold text-[#7A6D61]">Or start from one of these</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {presets.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setSelected(i);
                  load(img);
                }}
                aria-pressed={selected === i}
                className={`rounded-xl p-1.5 text-center transition-colors ${selected === i ? 'bg-[#DDFBE8] ring-2 ring-[#1FB85A]' : 'hover:bg-[#F0FDF5]'}`}
              >
                <MapCanvas data={img} w={SIZE} h={SIZE} size={52} className="overflow-hidden rounded-lg ring-1 ring-[#241C18]/15" />
                <span className="mt-1 block text-xs text-[#615448]">{CLASS_LABELS[i]}</span>
              </button>
            ))}
          </div>

          <div aria-live="polite" className="mt-6 rounded-2xl bg-[#F7F4F2] p-5">
            {phase !== 'ready' || !acts ? (
              <p className="text-[#615448]">The network is still learning. Give it a few seconds.</p>
            ) : ink < 3 ? (
              <p className="text-lg text-[#615448]">Blank canvas. Draw a shape on the left.</p>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#7A6D61]">The network thinks this is a</p>
                <p className="mt-1 text-4xl font-bold tracking-tight text-[#241C18]">
                  {CLASS_LABELS[top]} <span className="text-2xl font-semibold text-[#1FB85A]">{Math.round(acts.probs[top] * 100)}%</span>
                </p>
                <p className="mt-2 text-sm text-[#615448]">
                  Try this: draw one stroke of an X and it guesses Line. Add the second stroke and watch it change its mind.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Training or the network */}
      <section className="mt-6 rounded-[32px] border-2 border-[#241C18] bg-white p-6 sm:p-8">
        {phase === 'training' && (
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#241C18]">Training the network</h2>
            <p className="mt-1 text-[#615448]">
              It's looking at 1,500 shapes like these, guessing, checking the answer, and nudging its weights a little after each batch.
            </p>
            <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-[#241C18]/10">
              <div className="h-full rounded-full bg-[#1FB85A] transition-[width] duration-150" style={{ width: `${progressFrac * 100}%` }} />
            </div>
            <p className="mt-2 text-sm tabular-nums text-[#615448]">
              {progress
                ? `Round ${progress.epoch + 1} of ${progress.epochs} · getting ${Math.round(progress.acc * 100)}% right so far`
                : 'Getting ready…'}
            </p>
            <div className="mt-6 flex flex-wrap gap-2" aria-hidden="true">
              {samples.map((s, i) => (
                <figure key={i} className="text-center">
                  <MapCanvas data={s.img} w={SIZE} h={SIZE} size={44} className="overflow-hidden rounded-md ring-1 ring-[#241C18]/15" />
                  <figcaption className="mt-0.5 text-[10px] text-[#7A6D61]">{CLASS_LABELS[s.cls]}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}

        {phase === 'error' && (
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#241C18]">Training didn't start</h2>
            <p className="mt-1 text-[#615448]">Your browser couldn't run the network. Try reloading the page, or try another browser.</p>
            <button type="button" onClick={() => setTrainKey((k) => k + 1)} className="mt-4 rounded-full bg-[#241C18] px-5 py-2 font-semibold">
              <span className="keep-white text-white">Try again</span>
            </button>
          </div>
        )}

        {phase === 'ready' && acts && result && (
          <div>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#241C18]">Your drawing, layer by layer</h2>
                <p className="mt-1 text-sm text-[#615448]">
                  Trained on 1,500 shapes. Gets {Math.round(result.testAcc * 100)}% of 400 brand-new shapes right. Blue means a strong
                  match, red means negative, white is zero.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTrainKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#241C18] px-4 py-1.5 text-sm font-semibold text-[#241C18] hover:bg-[#F0FDF5]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" /> Train a new one
              </button>
            </div>
            <NetworkStage acts={acts} range1={range1} range2={range2} onOpen={setDetail} />
            <p className="mt-3 text-sm text-[#7A6D61]">
              Every training run starts from random weights, so a new network learns different kernels. Train a new one and compare
              the maps.
            </p>
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ['Convolution', 'A 3×3 kernel slides over the image looking for one small pattern, like an edge or a corner.'],
          ['ReLU and pooling', 'Negatives become zero, then each 2×2 block keeps only its strongest number. The maps shrink but keep what matters.'],
          ['Output', 'The last maps vote on each shape. Softmax turns the votes into percentages.'],
        ].map(([title, body]) => (
          <div key={title} className="rounded-3xl border-2 border-[#241C18] bg-white p-5">
            <h3 className="font-bold text-[#241C18]">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#615448]">{body}</p>
          </div>
        ))}
      </section>

      {detail && acts && result && (
        <LayerDetail
          target={detail}
          acts={acts}
          weights={result.weights}
          range1={range1}
          range2={range2}
          onClose={closeDetail}
          onChannel={(ch) => setDetail((d) => (d ? { ...d, ch } : d))}
        />
      )}
    </div>
  );
}

/** A 28×28 drawing surface shown at 7× size. */
function DrawPad({
  loadRequest,
  onChange,
  onStroke,
}: {
  loadRequest: { img: Float32Array; n: number } | null;
  onChange: (img: Float32Array) => void;
  onStroke: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);

  const read = useCallback(() => {
    const ctx = ref.current?.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const px = ctx.getImageData(0, 0, PAD, PAD).data;
    const out = new Float32Array(SIZE * SIZE);
    // Average each 7×7 block, then turn "how dark" into 0..1.
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        let sum = 0;
        for (let dy = 0; dy < SCALE; dy++) {
          const row = (y * SCALE + dy) * PAD;
          for (let dx = 0; dx < SCALE; dx++) sum += px[(row + x * SCALE + dx) * 4];
        }
        const avg = sum / (SCALE * SCALE);
        out[y * SIZE + x] = Math.min(1, Math.max(0, (255 - avg) / (255 - INK_R)));
      }
    }
    onChange(out);
  }, [onChange]);

  const schedule = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      read();
    });
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d', { willReadFrequently: true });
    if (!ctx || !loadRequest) return;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PAD, PAD);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const v = loadRequest.img[i];
      if (v <= 0) continue;
      ctx.fillStyle = cssColor(grayRgb(v));
      ctx.fillRect((i % SIZE) * SCALE, Math.floor(i / SIZE) * SCALE, SCALE, SCALE);
    }
    read();
  }, [loadRequest, read]);

  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * PAD, y: ((e.clientY - rect.top) / rect.height) * PAD };
  };

  const stroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#241C18';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-[#7A6D61]">Draw here</p>
      <canvas
        ref={ref}
        width={PAD}
        height={PAD}
        aria-label="Drawing pad. Draw a circle, square, triangle, cross or line."
        className="block cursor-crosshair touch-none select-none rounded-2xl border-2 border-[#241C18]"
        style={{ width: PAD + 28, height: PAD + 28 }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = point(e);
          last.current = p;
          onStroke();
          stroke(p, { x: p.x + 0.01, y: p.y });
          schedule();
        }}
        onPointerMove={(e) => {
          if (!last.current) return;
          const p = point(e);
          stroke(last.current, p);
          last.current = p;
          schedule();
        }}
        onPointerUp={() => {
          last.current = null;
        }}
        onPointerCancel={() => {
          last.current = null;
        }}
      />
    </div>
  );
}
