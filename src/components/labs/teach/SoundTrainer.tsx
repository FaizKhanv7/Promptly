import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Sparkles } from 'lucide-react';
import { knnPredictEuclidean, dropClass, type Example } from './knn';
import { Board, BoardTitle, ClassNames, ConfidenceBars, Note, CLASS_COLORS, mediaErrorMessage } from './ui';

// How it hears: the microphone's spectrum (how loud each pitch is) is read
// about 25 times a second and squeezed into 40 bands. A sound is the last
// ~0.4 s of those frames, summarised as the average and the peak of each
// band, so a short clap still stands out. k-NN compares that summary with the
// windows saved for each class.

const BANDS = 40;
const FRAME_MS = 40;
const WINDOW = 10; // frames per sound window (~0.4 s)
const RECORD_FRAMES = 38; // ~1.5 s per sample
const MIN_SAMPLES = 2;
const FEATURE_LEN = BANDS * 2;

type Mode = 'idle' | { recording: number; left: number };

/** Log-spaced band edges between 80 Hz and 8 kHz, as FFT bin indices. */
function bandEdges(sampleRate: number, binCount: number) {
  const nyquist = sampleRate / 2;
  const lo = Math.log(80);
  const hi = Math.log(Math.min(8000, nyquist));
  const edges: number[] = [];
  for (let b = 0; b <= BANDS; b++) {
    const hz = Math.exp(lo + ((hi - lo) * b) / BANDS);
    edges.push(Math.min(binCount - 1, Math.max(0, Math.round((hz / nyquist) * binCount))));
  }
  return edges;
}

/** dB spectrum → 40 bands scaled to roughly 0..1. */
function toBands(spectrum: Float32Array, edges: number[]) {
  const out = new Float32Array(BANDS);
  for (let b = 0; b < BANDS; b++) {
    const start = edges[b];
    const end = Math.max(start + 1, edges[b + 1]);
    let sum = 0;
    for (let i = start; i < end; i++) sum += spectrum[i];
    const db = sum / (end - start);
    out[b] = Math.min(1, Math.max(0, (db + 100) / 75));
  }
  return out;
}

/** Average and peak of each band over a window of frames. */
function summarise(frames: Float32Array[]) {
  const out = new Float32Array(FEATURE_LEN);
  for (const f of frames) {
    for (let b = 0; b < BANDS; b++) {
      out[b] += f[b] / frames.length;
      out[BANDS + b] = Math.max(out[BANDS + b], f[b]);
    }
  }
  return out;
}

/** Warm palette: quiet is cream, loud is ink. */
function heat(v: number) {
  const t = Math.min(1, Math.max(0, v));
  const r = Math.round(252 - t * (252 - 36));
  const g = Math.round(251 - t * (251 - 28));
  const b = Math.round(250 - t * (250 - 24));
  return `rgb(${r},${g},${b})`;
}

export default function SoundTrainer() {
  const [names, setNames] = useState(['Background noise', 'Clap', 'Whistle']);
  const [micState, setMicState] = useState<'off' | 'starting' | 'on'>('off');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('idle');
  const [samples, setSamples] = useState<number[]>([0, 0, 0]);
  const [trained, setTrained] = useState(false);
  const [training, setTraining] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const [version, setVersion] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const examplesRef = useRef<Example[]>([]);
  const historyRef = useRef<Float32Array[]>([]);
  const recordBuf = useRef<Float32Array[]>([]);
  // Mirrors of state read inside the animation loop.
  const modeRef = useRef<Mode>('idle');
  const trainedRef = useRef(false);
  const namesRef = useRef(names);
  modeRef.current = mode;
  trainedRef.current = trained;
  namesRef.current = names;

  const stopMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void ctxRef.current?.close().catch(() => undefined);
    ctxRef.current = null;
    setMicState('off');
    setMode('idle');
  }, []);

  useEffect(() => stopMic, [stopMic]);

  const finishRecording = useCallback((label: number) => {
    const frames = recordBuf.current;
    recordBuf.current = [];
    // Slide a window across the recording: each position is one example.
    for (let i = WINDOW; i <= frames.length; i += 2) {
      examplesRef.current.push({ label, features: summarise(frames.slice(i - WINDOW, i)) });
    }
    setSamples((s) => s.map((n, j) => (j === label ? n + 1 : n)));
    setVersion((v) => v + 1);
    setMode('idle');
  }, []);

  const startMic = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser can't use a microphone here. Try Chrome, Edge or Firefox.");
      return;
    }
    setMicState('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        video: false,
      });
      streamRef.current = stream;
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ac = new AC();
      ctxRef.current = ac;
      const source = ac.createMediaStreamSource(stream);
      const analyser = ac.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);
      const spectrum = new Float32Array(analyser.frequencyBinCount);
      const edges = bandEdges(ac.sampleRate, analyser.frequencyBinCount);
      setMicState('on');

      const canvas = canvasRef.current!;
      const g = canvas.getContext('2d')!;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      g.fillStyle = heat(0);
      g.fillRect(0, 0, canvas.width, canvas.height);

      let last = 0;
      let smooth: number[] = [];
      const COL = Math.max(2, Math.round(3 * dpr));
      const STRIP = Math.round(8 * dpr);

      const loop = (now: number) => {
        rafRef.current = requestAnimationFrame(loop);
        if (now - last < FRAME_MS) return;
        last = now;
        analyser.getFloatFrequencyData(spectrum);
        const frame = toBands(spectrum, edges);
        const history = historyRef.current;
        history.push(frame);
        if (history.length > WINDOW) history.shift();

        // Scroll the spectrogram left and paint the newest column on the right.
        const W = canvas.width;
        const H = canvas.height;
        g.drawImage(canvas, COL, 0, W - COL, H, 0, 0, W - COL, H);
        const bodyTop = STRIP;
        const bodyH = H - STRIP * 2;
        const bandH = bodyH / BANDS;
        for (let b = 0; b < BANDS; b++) {
          g.fillStyle = heat(frame[b]);
          // Low pitches at the bottom.
          g.fillRect(W - COL, bodyTop + bodyH - (b + 1) * bandH, COL, Math.ceil(bandH));
        }

        // Top strip: which class is being recorded right now.
        const m = modeRef.current;
        g.fillStyle = m !== 'idle' ? CLASS_COLORS[m.recording] : '#FFFFFF';
        g.fillRect(W - COL, 0, COL, STRIP);

        if (m !== 'idle') {
          recordBuf.current.push(frame);
          const left = RECORD_FRAMES - recordBuf.current.length;
          if (left <= 0) finishRecording(m.recording);
          else if (left % 5 === 0) setMode({ recording: m.recording, left });
        }

        // Bottom strip: what the trained model thinks it hears.
        let guess = -1;
        if (trainedRef.current && history.length === WINDOW) {
          const n = namesRef.current.length;
          const raw = knnPredictEuclidean(examplesRef.current, summarise(history), n);
          smooth = raw.map((r, i) => (smooth[i] ?? 1 / n) * 0.6 + r * 0.4);
          guess = smooth.indexOf(Math.max(...smooth));
          setScores(smooth);
        }
        g.fillStyle = guess >= 0 ? CLASS_COLORS[guess] : '#FFFFFF';
        g.fillRect(W - COL, H - STRIP, COL, STRIP);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      setError(mediaErrorMessage(err, 'microphone'));
      stopMic();
    }
  };

  const record = (label: number) => {
    if (micState !== 'on' || mode !== 'idle') return;
    recordBuf.current = [];
    setMode({ recording: label, left: RECORD_FRAMES });
  };

  const train = () => {
    setTraining(true);
    window.setTimeout(() => {
      setTraining(false);
      setTrained(true);
    }, 600);
  };

  const rename = (i: number, name: string) => setNames((n) => n.map((x, j) => (j === i ? name : x)));
  const add = () => {
    setNames((n) => [...n, `Sound ${n.length + 1}`]);
    setSamples((s) => [...s, 0]);
  };
  const remove = (i: number) => {
    examplesRef.current = dropClass(examplesRef.current, i);
    setNames((n) => n.filter((_, j) => j !== i));
    setSamples((s) => s.filter((_, j) => j !== i));
    setScores([]);
    setVersion((v) => v + 1);
  };
  const clearAll = () => {
    examplesRef.current = [];
    setSamples(names.map(() => 0));
    setTrained(false);
    setScores([]);
    setVersion((v) => v + 1);
  };

  const ready = samples.every((n) => n >= MIN_SAMPLES);
  const recording = mode !== 'idle' ? mode : null;

  // Each class's average "fingerprint": the mean band levels of its examples.
  const fingerprints = useMemo(() => {
    void version;
    return names.map((_, i) => {
      const mine = examplesRef.current.filter((e) => e.label === i);
      if (!mine.length) return null;
      const avg = new Float32Array(BANDS);
      for (const e of mine) for (let b = 0; b < BANDS; b++) avg[b] += e.features[BANDS + b] / mine.length;
      return avg;
    });
  }, [names, version]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Board>
        <BoardTitle step="Step 1" hint="Each recording is 1.5 seconds. For short sounds like a clap, clap a few times while it records.">
          Record some sounds
        </BoardTitle>

        <div className="relative overflow-hidden rounded-2xl border-2 border-[#241C18] bg-[#FCFBFA]">
          <canvas
            ref={canvasRef}
            className="block h-56 w-full"
            role="img"
            aria-label="Live spectrogram: time runs left to right, pitch bottom to top, darker is louder"
          />
          {micState !== 'on' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FCFBFA] p-6 text-center">
              <Mic className="h-10 w-10 text-[#7A6D61]" aria-hidden="true" />
              <button
                type="button"
                onClick={startMic}
                disabled={micState === 'starting'}
                className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241C18] px-5 py-2.5 font-semibold text-white hover:bg-[#3A302A] disabled:opacity-60"
              >
                {micState === 'starting' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
                Turn on microphone
              </button>
              <p className="max-w-xs text-xs text-[#615448]">Audio never leaves your computer. Nothing is uploaded or saved.</p>
            </div>
          )}
          {micState === 'on' && (
            <button
              type="button"
              onClick={stopMic}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#241C18] shadow"
            >
              <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> Stop mic
            </button>
          )}
        </div>
        {micState === 'on' && (
          <p className="mt-2 text-xs text-[#7A6D61]">
            Time runs left to right, low pitches at the bottom, darker means louder. The top stripe marks recordings; the bottom stripe
            shows the model's guess.
          </p>
        )}
        {error && <div className="mt-3"><Note tone="warn">{error}</Note></div>}

        <div className="mt-5 space-y-4">
          <ClassNames names={names} counts={samples} unit="clips" onRename={rename} onAdd={add} onRemove={remove} />
          <div className="grid gap-3 sm:grid-cols-2">
            {names.map((name, i) => {
              const active = recording?.recording === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => record(i)}
                  disabled={micState !== 'on' || (recording !== null && !active)}
                  className="relative overflow-hidden rounded-2xl border-2 px-4 py-2.5 text-sm font-semibold text-[#241C18] disabled:cursor-not-allowed disabled:opacity-50"
                  style={{ borderColor: CLASS_COLORS[i], backgroundColor: `${CLASS_COLORS[i]}1A` }}
                >
                  {active && (
                    <span
                      className="absolute inset-y-0 left-0 transition-[width] duration-200"
                      style={{ width: `${(1 - recording!.left / RECORD_FRAMES) * 100}%`, backgroundColor: `${CLASS_COLORS[i]}40` }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative">{active ? `Recording ${name}…` : `Record: ${name || `Sound ${i + 1}`}`}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Board>

      <div className="space-y-6">
        <Board>
          <BoardTitle step="Step 2" hint={`Record at least ${MIN_SAMPLES} clips for every sound, then train.`}>Train it</BoardTitle>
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
                Clear recordings
              </button>
            )}
          </div>
          {trained && !training && (
            <p className="mt-3 text-sm text-[#615448]">
              Trained on {examplesRef.current.length} slices of sound. Keep the mic on and make each sound.
            </p>
          )}
        </Board>

        <Board>
          <BoardTitle step="Step 3" hint={trained ? 'Make each sound and watch it react.' : 'Train first, then the bars come alive.'}>
            Test it live
          </BoardTitle>
          <ConfidenceBars names={names} scores={trained ? scores : names.map(() => 0)} big />
        </Board>

        <Board>
          <BoardTitle hint="The peak loudness of each pitch band, averaged over a class's recordings. This is what the model compares.">
            Peek inside: sound fingerprints
          </BoardTitle>
          <div className="space-y-3">
            {names.map((name, i) => (
              <div key={i}>
                <p className="mb-1 text-xs font-semibold text-[#615448]">{name || `Sound ${i + 1}`}</p>
                <div className="flex h-12 items-end gap-px rounded-lg bg-[#FCFBFA] p-1">
                  {fingerprints[i]
                    ? Array.from(fingerprints[i]!).map((v, b) => (
                        <span key={b} className="flex-1 rounded-t-sm" style={{ height: `${Math.max(4, v * 100)}%`, backgroundColor: CLASS_COLORS[i] }} />
                      ))
                    : <span className="self-center px-2 text-xs text-[#7A6D61]">No recordings yet</span>}
                </div>
              </div>
            ))}
            <p className="text-xs text-[#7A6D61]">Low pitches on the left, high on the right.</p>
          </div>
        </Board>
      </div>
    </div>
  );
}
