// Synthesized sound effects (WebAudio, no asset files). Off by default,
// since this is often played in a classroom; the Arena header has a toggle.

export type SfxKind =
  | 'hit' | 'miss' | 'win' | 'select' | 'rescue'
  | 'cast' | 'zap' | 'boom' | 'coin' | 'fanfare' | 'step' | 'whoosh' | 'levelup' | 'shield' | 'encounter';

let ctx: AudioContext | null = null;

type Sweep = { from: number; to: number; start?: number; dur: number; type?: OscillatorType; gain?: number };

function sweep({ from, to, start = 0, dur, type = 'sine', gain = 0.06 }: Sweep) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(start: number, dur: number, gain = 0.05, lowpass = 1800) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export function playSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    switch (kind) {
      case 'select':
        sweep({ from: 520, to: 660, dur: 0.09 });
        break;
      case 'step':
        noise(0, 0.05, 0.02, 700);
        break;
      case 'encounter':
        [330, 392, 494, 659, 523, 659, 784].forEach((f, i) => sweep({ from: f, to: f * 1.02, start: i * 0.07, dur: 0.12, type: 'square', gain: 0.035 }));
        noise(0, 0.5, 0.04, 2500);
        break;
      case 'whoosh':
        noise(0, 0.3, 0.05, 3200);
        sweep({ from: 300, to: 900, dur: 0.28, gain: 0.03 });
        break;
      case 'cast':
        sweep({ from: 260, to: 980, dur: 0.38, type: 'triangle', gain: 0.05 });
        sweep({ from: 390, to: 1470, dur: 0.38, type: 'sine', gain: 0.025 });
        break;
      case 'zap':
        noise(0, 0.22, 0.07, 5200);
        sweep({ from: 1400, to: 160, dur: 0.22, type: 'sawtooth', gain: 0.05 });
        break;
      case 'hit':
        sweep({ from: 440, to: 660, dur: 0.12, type: 'triangle' });
        sweep({ from: 660, to: 880, start: 0.08, dur: 0.16, type: 'triangle' });
        noise(0, 0.1, 0.04, 2200);
        break;
      case 'boom':
        sweep({ from: 170, to: 38, dur: 0.5, type: 'sine', gain: 0.14 });
        noise(0, 0.4, 0.09, 900);
        break;
      case 'miss':
        sweep({ from: 240, to: 150, dur: 0.22, type: 'sawtooth', gain: 0.04 });
        sweep({ from: 170, to: 90, start: 0.12, dur: 0.26, type: 'sawtooth', gain: 0.04 });
        break;
      case 'shield':
        sweep({ from: 500, to: 1000, dur: 0.2, type: 'triangle' });
        sweep({ from: 1000, to: 700, start: 0.12, dur: 0.2, type: 'sine' });
        break;
      case 'coin':
        sweep({ from: 988, to: 988, dur: 0.07, type: 'square', gain: 0.03 });
        sweep({ from: 1319, to: 1319, start: 0.07, dur: 0.22, type: 'square', gain: 0.03 });
        break;
      case 'win':
      case 'fanfare':
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => sweep({ from: f, to: f, start: i * 0.11, dur: 0.22, type: 'triangle', gain: 0.06 }));
        break;
      case 'levelup':
        [392, 523, 659, 784, 1047].forEach((f, i) => sweep({ from: f, to: f * 1.01, start: i * 0.09, dur: 0.3, type: 'triangle', gain: 0.05 }));
        break;
      case 'rescue':
        [440, 554, 659, 880, 1109].forEach((f, i) => sweep({ from: f, to: f, start: i * 0.09, dur: 0.24, type: 'sine', gain: 0.06 }));
        break;
    }
  } catch {
    // Audio unavailable or blocked: the game works fine silent.
  }
}
