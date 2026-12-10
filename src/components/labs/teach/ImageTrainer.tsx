import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CameraOff, Loader2, Sparkles } from 'lucide-react';
import { knnPredict, normalize, pca2, project, dropClass, type Example, type Projection } from './knn';
import { Board, BoardTitle, ClassNames, ConfidenceBars, HoldButton, Note, CLASS_COLORS, mediaErrorMessage } from './ui';

type Tf = typeof import('@tensorflow/tfjs');
type Extractor = { kind: 'mobilenet' | 'pixels'; embed: (video: HTMLVideoElement) => Float32Array };

const MOBILENET_URL = 'https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v1_0.25_224/model.json';
const MIN_PER_CLASS = 5;
const MAX_PER_CLASS = 200;

type ImageExample = Example & { thumb: string };

/** Downsampled colour pixels, centred on their own average brightness. */
function pixelExtractor(): Extractor {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 12;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  return {
    kind: 'pixels',
    embed(video) {
      ctx.drawImage(video, 0, 0, 16, 12);
      const data = ctx.getImageData(0, 0, 16, 12).data;
      const out = new Float32Array(16 * 12 * 3);
      let mean = 0;
      for (let i = 0, j = 0; i < data.length; i += 4) {
        out[j++] = data[i] / 255;
        out[j++] = data[i + 1] / 255;
        out[j++] = data[i + 2] / 255;
      }
      for (const v of out) mean += v / out.length;
      for (let i = 0; i < out.length; i++) out[i] -= mean;
      return out;
    },
  };
}

/** MobileNet cut off before its last layer: 256 numbers that describe what the camera sees. */
async function loadMobileNet(): Promise<Extractor> {
  const tf: Tf = await import('@tensorflow/tfjs');
  await tf.ready();
  const full = await tf.loadLayersModel(MOBILENET_URL);
  const layer = full.getLayer('conv_pw_13_relu');
  const truncated = tf.model({ inputs: full.inputs, outputs: layer.output });
  // Warm up so the first real frame isn't slow.
  tf.tidy(() => truncated.predict(tf.zeros([1, 224, 224, 3])));
  return {
    kind: 'mobilenet',
    embed(video) {
      return tf.tidy(() => {
        const img = tf.browser.fromPixels(video).resizeBilinear([224, 224]).toFloat().div(127.5).sub(1).expandDims(0);
        const out = truncated.predict(img) as import('@tensorflow/tfjs').Tensor;
        return out.mean([1, 2]).dataSync() as Float32Array;
      }).slice();
    },
  };
}

export default function ImageTrainer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const extractorRef = useRef<Extractor | null>(null);
  const examplesRef = useRef<ImageExample[]>([]);
  const thumbCanvas = useRef<HTMLCanvasElement | null>(null);

  const [names, setNames] = useState(['Thumbs up', 'Thumbs down']);
  const [cameraState, setCameraState] = useState<'off' | 'starting' | 'on'>('off');
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState<'loading' | 'mobilenet' | 'pixels'>('loading');
  const [version, setVersion] = useState(0); // bumps when examples change
  const [trained, setTrained] = useState(false);
  const [training, setTraining] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const livePoint = useRef<Float32Array | null>(null);

  const counts = useMemo(() => {
    void version;
    const c = names.map(() => 0);
    for (const e of examplesRef.current) if (e.label < c.length) c[e.label]++;
    return c;
  }, [names, version]);
  const thumbs = useMemo(() => {
    void version;
    return names.map((_, i) => examplesRef.current.filter((e) => e.label === i).slice(-6).map((e) => e.thumb));
  }, [names, version]);
  const ready = counts.every((c) => c >= MIN_PER_CLASS);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraState('off');
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser can't use a camera here. Try Chrome, Edge or Firefox.");
      return;
    }
    setCameraState('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setCameraState('on');
      if (!extractorRef.current) {
        setModel('loading');
        try {
          extractorRef.current = await loadMobileNet();
          setModel('mobilenet');
        } catch {
          extractorRef.current = pixelExtractor();
          setModel('pixels');
        }
      }
    } catch (err) {
      setError(mediaErrorMessage(err, 'camera'));
      stopCamera();
    }
  };

  const capture = (label: number) => {
    const video = videoRef.current;
    const extractor = extractorRef.current;
    if (!video || !extractor || video.readyState < 2) return;
    if (examplesRef.current.filter((e) => e.label === label).length >= MAX_PER_CLASS) return;
    if (!thumbCanvas.current) {
      thumbCanvas.current = document.createElement('canvas');
      thumbCanvas.current.width = 64;
      thumbCanvas.current.height = 48;
    }
    const tctx = thumbCanvas.current.getContext('2d')!;
    // Mirror the thumbnail so it matches what the student sees.
    tctx.save();
    tctx.scale(-1, 1);
    tctx.drawImage(video, -64, 0, 64, 48);
    tctx.restore();
    examplesRef.current.push({
      label,
      features: normalize(extractor.embed(video)),
      thumb: thumbCanvas.current.toDataURL('image/jpeg', 0.6),
    });
    setVersion((v) => v + 1);
  };

  const train = () => {
    setTraining(true);
    // There's nothing to fit for k-NN, but a beat lets students see the step happen.
    window.setTimeout(() => {
      setTraining(false);
      setTrained(true);
    }, 700);
  };

  // A 2D map of the examples, refreshed when they change.
  const projection = useMemo<Projection | null>(() => {
    void version;
    if (!trained) return null;
    return pca2(examplesRef.current.map((e) => e.features));
  }, [trained, version]);

  // Live predictions about ten times a second.
  useEffect(() => {
    if (!trained || cameraState !== 'on') return;
    let raf = 0;
    let last = 0;
    const classCount = names.length;
    let smooth: number[] = Array.from({ length: classCount }, () => 1 / classCount);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 100) return;
      last = now;
      const video = videoRef.current;
      const extractor = extractorRef.current;
      if (!video || !extractor || video.readyState < 2) return;
      const f = normalize(extractor.embed(video));
      livePoint.current = f;
      const raw = knnPredict(examplesRef.current, f, classCount);
      smooth = raw.map((r, i) => (smooth[i] ?? 0) * 0.45 + r * 0.55);
      setScores(smooth);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [trained, cameraState, names.length]);

  const rename = (i: number, name: string) => setNames((n) => n.map((x, j) => (j === i ? name : x)));
  const add = () => setNames((n) => [...n, `Class ${n.length + 1}`]);
  const remove = (i: number) => {
    examplesRef.current = dropClass(examplesRef.current, i) as ImageExample[];
    setNames((n) => n.filter((_, j) => j !== i));
    setVersion((v) => v + 1);
    setScores([]);
  };
  const clearAll = () => {
    examplesRef.current = [];
    setVersion((v) => v + 1);
    setTrained(false);
    setScores([]);
  };

  const top = scores.length ? scores.indexOf(Math.max(...scores)) : -1;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Board>
        <BoardTitle step="Step 1" hint="Hold a button to save frames from the camera. Move around a bit so it sees some variety.">
          Show it examples
        </BoardTitle>

        <div className="relative overflow-hidden rounded-2xl border-2 border-[#241C18] bg-[#F7F4F2]" style={{ aspectRatio: '4 / 3' }}>
          <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" aria-label="Your camera" />
          {cameraState !== 'on' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <Camera className="h-10 w-10 text-[#7A6D61]" aria-hidden="true" />
              <button
                type="button"
                onClick={startCamera}
                disabled={cameraState === 'starting'}
                className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241C18] px-5 py-2.5 font-semibold text-white hover:bg-[#3A302A] disabled:opacity-60"
              >
                {cameraState === 'starting' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Camera className="h-4 w-4" aria-hidden="true" />}
                Turn on camera
              </button>
              <p className="max-w-xs text-xs text-[#615448]">Video never leaves your computer. Nothing is uploaded or saved.</p>
            </div>
          )}
          {trained && cameraState === 'on' && top >= 0 && (
            <div
              className="keep-white absolute left-3 top-3 rounded-full px-3 py-1 text-sm font-bold text-white shadow"
              style={{ backgroundColor: CLASS_COLORS[top] }}
            >
              {names[top] || `Class ${top + 1}`} · {Math.round(scores[top] * 100)}%
            </div>
          )}
          {cameraState === 'on' && (
            <button
              type="button"
              onClick={stopCamera}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#241C18] shadow"
            >
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" /> Stop camera
            </button>
          )}
        </div>

        {error && <div className="mt-3"><Note tone="warn">{error}</Note></div>}
        {cameraState === 'on' && model === 'loading' && (
          <p className="mt-3 flex items-center gap-2 text-sm text-[#615448]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading the vision model…
          </p>
        )}
        {model === 'pixels' && cameraState === 'on' && (
          <div className="mt-3">
            <Note tone="warn">
              Couldn't download the vision model (are you offline?), so this is comparing raw pixels instead. It still works, but it's
              fussier about lighting and position.
            </Note>
          </div>
        )}

        <div className="mt-5 space-y-4">
          <ClassNames names={names} counts={counts} onRename={rename} onAdd={add} onRemove={remove} />
          <div className="grid gap-3 sm:grid-cols-2">
            {names.map((name, i) => (
              <div key={i}>
                <HoldButton
                  onTick={() => capture(i)}
                  interval={120}
                  disabled={cameraState !== 'on' || model === 'loading'}
                  color={CLASS_COLORS[i]}
                >
                  Hold to record: {name || `Class ${i + 1}`}
                </HoldButton>
                <div className="mt-2 flex h-9 gap-1">
                  {thumbs[i].map((src, k) => (
                    <img key={k} src={src} alt="" className="h-9 w-12 rounded object-cover" style={{ outline: `2px solid ${CLASS_COLORS[i]}` }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Board>

      <div className="space-y-6">
        <Board>
          <BoardTitle step="Step 2" hint={`Every class needs at least ${MIN_PER_CLASS} examples. More (and more varied) is better.`}>
            Train it
          </BoardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={train}
              disabled={!ready || training}
              className="keep-white inline-flex items-center gap-2 rounded-full bg-[#1FB85A] px-6 py-3 font-semibold text-white hover:bg-[#188F46] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {training ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
              {trained ? 'Retrain' : 'Train model'}
            </button>
            {examplesRef.current.length > 0 && (
              <button type="button" onClick={clearAll} className="text-sm font-semibold text-[#7A6D61] underline-offset-2 hover:underline">
                Clear examples
              </button>
            )}
          </div>
          {training && <p className="mt-3 text-sm text-[#615448]">Learning from {examplesRef.current.length} examples…</p>}
          {trained && !training && (
            <p className="mt-3 text-sm text-[#615448]">
              Trained. It now compares each new frame with the {examplesRef.current.length} you saved and goes with the closest matches.
            </p>
          )}
        </Board>

        <Board>
          <BoardTitle step="Step 3" hint={trained ? 'Change your pose and watch the bars move.' : 'Train first, then the bars come alive.'}>
            Test it live
          </BoardTitle>
          <ConfidenceBars names={names} scores={trained ? scores : names.map(() => 0)} big />
        </Board>

        <Board>
          <BoardTitle hint="Each dot is one saved frame, squashed from 256 numbers down to 2. The black dot is the camera right now.">
            Peek inside
          </BoardTitle>
          <Scatter projection={projection} examples={examplesRef.current} version={version} livePoint={livePoint} live={trained && cameraState === 'on'} />
        </Board>
      </div>
    </div>
  );
}

/** Saved examples as coloured dots, with the live frame as a dot that moves between clusters. */
function Scatter({
  projection,
  examples,
  version,
  livePoint,
  live,
}: {
  projection: Projection | null;
  examples: ImageExample[];
  version: number;
  livePoint: React.MutableRefObject<Float32Array | null>;
  live: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const points = projection ? examples.map((e) => ({ label: e.label, p: project(projection, e.features) })) : [];
    const trail: [number, number][] = [];
    const pad = 18;
    const toScreen = ([x, y]: [number, number]): [number, number] => {
      if (!projection) return [w / 2, h / 2];
      const { minX, maxX, minY, maxY } = projection.bounds;
      const sx = (x - minX) / (maxX - minX || 1);
      const sy = (y - minY) / (maxY - minY || 1);
      return [pad + sx * (w - pad * 2), h - pad - sy * (h - pad * 2)];
    };

    let raf = 0;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#EDE8E4';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo((w / 4) * i, 0);
        ctx.lineTo((w / 4) * i, h);
        ctx.moveTo(0, (h / 4) * i);
        ctx.lineTo(w, (h / 4) * i);
        ctx.stroke();
      }
      if (!projection) {
        ctx.fillStyle = '#7A6D61';
        ctx.font = '14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Train the model to see your examples here', w / 2, h / 2);
        return;
      }
      for (const { label, p } of points) {
        const [x, y] = toScreen(p);
        ctx.fillStyle = CLASS_COLORS[label % CLASS_COLORS.length];
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (live && livePoint.current) {
        const s = toScreen(project(projection, livePoint.current));
        // Ease toward the newest point so the dot glides.
        const last = trail[trail.length - 1] ?? s;
        const next: [number, number] = [last[0] + (s[0] - last[0]) * 0.25, last[1] + (s[1] - last[1]) * 0.25];
        trail.push(next);
        if (trail.length > 24) trail.shift();
        ctx.strokeStyle = 'rgba(36,28,24,0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        const pulse = 8 + Math.sin(t / 180) * 2;
        ctx.fillStyle = '#241C18';
        ctx.beginPath();
        ctx.arc(next[0], next[1], pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        raf = requestAnimationFrame(draw);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [projection, examples, version, live, livePoint]);

  return (
    <canvas
      ref={canvasRef}
      className="h-64 w-full rounded-2xl border-2 border-[#EDE8E4] bg-[#FCFBFA]"
      role="img"
      aria-label="Scatter plot of saved examples, coloured by class"
    />
  );
}
