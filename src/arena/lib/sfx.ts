// Synthesized sound effects (WebAudio, no asset files). Off by default,
// since this is often played in a classroom; the Arena header has a toggle.
// Everything plays through the shared bus in audio.ts (one limiter for all).

import { audioBus, duck } from './audio';

type SfxKind =
  | 'hit' | 'miss' | 'win' | 'select' | 'rescue'
  | 'cast' | 'zap' | 'boom' | 'coin' | 'fanfare' | 'step' | 'whoosh' | 'levelup' | 'shield' | 'encounter'
  // The Library: a page turning, a book's cover opening or closing
  | 'page' | 'book'
  // Enemy moves and their answers
  | 'windup' | 'slam' | 'guard' | 'clank' | 'shatter' | 'drain' | 'stagger' | 'elite';

let ctx: AudioContext | null = null;
let out: AudioNode | null = null;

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
  osc.connect(g).connect(out ?? ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A short sine drop: the low thump under every solid hit. */
function thump(start = 0, gain = 0.16, from = 140) {
  sweep({ from, to: 42, start, dur: 0.18, type: 'sine', gain });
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
  src.connect(filter).connect(g).connect(out ?? ctx.destination);
  src.start(t0);
}

export function playSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const b = audioBus();
    if (!b) return;
    ctx = b.ctx;
    out = b.sfx;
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
      case 'page':
        noise(0, 0.09, 0.035, 5200);
        noise(0.07, 0.12, 0.025, 3400);
        break;
      case 'book':
        thump(0, 0.09, 110);
        noise(0, 0.08, 0.03, 1400);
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
        // Transient crack, body thump, then a bright tail.
        noise(0, 0.05, 0.09, 6000);
        thump(0, 0.14);
        sweep({ from: 440, to: 660, dur: 0.12, type: 'triangle' });
        sweep({ from: 660, to: 880, start: 0.08, dur: 0.16, type: 'triangle' });
        duck(0.6, 160);
        break;
      case 'boom':
        noise(0, 0.06, 0.12, 7000);
        sweep({ from: 170, to: 38, dur: 0.5, type: 'sine', gain: 0.2 });
        noise(0, 0.45, 0.1, 900);
        duck(0.35, 420);
        break;
      case 'windup':
        // A rising growl: something big is coming.
        sweep({ from: 70, to: 210, dur: 0.6, type: 'sawtooth', gain: 0.05 });
        sweep({ from: 105, to: 315, dur: 0.6, type: 'square', gain: 0.02 });
        noise(0.1, 0.5, 0.03, 600);
        break;
      case 'slam':
        noise(0, 0.07, 0.14, 5000);
        sweep({ from: 120, to: 30, dur: 0.6, type: 'sine', gain: 0.24 });
        sweep({ from: 220, to: 60, dur: 0.3, type: 'square', gain: 0.04 });
        noise(0.02, 0.5, 0.1, 700);
        duck(0.3, 500);
        break;
      case 'guard':
        // Bracing: a metallic shimmer.
        sweep({ from: 880, to: 1320, dur: 0.16, type: 'square', gain: 0.025 });
        sweep({ from: 1320, to: 1100, start: 0.1, dur: 0.3, type: 'triangle', gain: 0.03 });
        break;
      case 'clank':
        // A hit glancing off a guard: dull and short.
        noise(0, 0.05, 0.08, 3500);
        sweep({ from: 620, to: 560, dur: 0.18, type: 'square', gain: 0.035 });
        sweep({ from: 930, to: 840, dur: 0.14, type: 'triangle', gain: 0.03 });
        break;
      case 'shatter':
        noise(0, 0.35, 0.12, 9000);
        [1760, 1480, 1980, 1320].forEach((f, i) => sweep({ from: f, to: f * 0.7, start: i * 0.04, dur: 0.2, type: 'triangle', gain: 0.035 }));
        thump(0, 0.18, 180);
        duck(0.35, 360);
        break;
      case 'drain':
        // Charge pulled away: a falling, wobbling tone.
        sweep({ from: 900, to: 180, dur: 0.55, type: 'sine', gain: 0.05 });
        sweep({ from: 1200, to: 240, start: 0.05, dur: 0.5, type: 'triangle', gain: 0.025 });
        break;
      case 'stagger':
        thump(0, 0.2, 200);
        sweep({ from: 330, to: 220, start: 0.05, dur: 0.25, type: 'square', gain: 0.03 });
        break;
      case 'elite':
        [196, 233, 277, 330].forEach((f, i) => sweep({ from: f, to: f, start: i * 0.12, dur: 0.3, type: 'sawtooth', gain: 0.03 }));
        noise(0, 0.7, 0.04, 1400);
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
