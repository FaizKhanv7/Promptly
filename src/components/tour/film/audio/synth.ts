// Synthesized sound design for the film (WebAudio, no files). Each function
// schedules one sound at an exact time on the audio clock and cleans up after
// itself. `dry` is the effects bus; `wet` feeds the reverb.

import type { Cue } from "../timeline";

export type Out = { ctx: AudioContext; dry: AudioNode; wet: AudioNode };

const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
// D minor pentatonic, used so token blips and ticks are always in key.
const SCALE = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84];

function envelope(ctx: AudioContext, t: number, attack: number, hold: number, release: number, peak: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  gain.gain.setValueAtTime(Math.max(0.0002, peak), t + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  return gain;
}

function send(out: Out, node: AudioNode, wet = 0.3) {
  node.connect(out.dry);
  if (wet > 0) {
    const amount = out.ctx.createGain();
    amount.gain.value = wet;
    node.connect(amount).connect(out.wet);
  }
}

function tone(
  out: Out,
  t: number,
  options: { from: number; to?: number; type?: OscillatorType; attack?: number; hold?: number; release: number; gain: number; wet?: number; detune?: number },
) {
  const { ctx } = out;
  const { from, to = from, type = "sine", attack = 0.005, hold = 0, release, gain, wet = 0.3, detune = 0 } = options;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.detune.value = detune;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + attack + hold + release);
  const env = envelope(ctx, t, attack, hold, release, gain);
  osc.connect(env);
  send(out, env, wet);
  osc.start(t);
  osc.stop(t + attack + hold + release + 0.05);
  return osc;
}

let noiseBuffer: AudioBuffer | null = null;
function noiseSource(ctx: AudioContext) {
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  return source;
}

function noise(
  out: Out,
  t: number,
  options: { type: BiquadFilterType; from: number; to?: number; q?: number; attack: number; hold?: number; release: number; gain: number; wet?: number; pan?: [number, number] },
) {
  const { ctx } = out;
  const { type, from, to = from, q = 1, attack, hold = 0, release, gain, wet = 0.25, pan } = options;
  const length = attack + hold + release;
  const source = noiseSource(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t);
  if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, t + length);
  const env = envelope(ctx, t, attack, hold, release, gain);
  source.connect(filter).connect(env);
  if (pan) {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan[0], t);
    panner.pan.linearRampToValueAtTime(pan[1], t + length);
    env.connect(panner);
    send(out, panner, wet);
  } else send(out, env, wet);
  source.start(t, Math.random());
  source.stop(t + length + 0.05);
}

/**
 * A glassy FM bell: a sine carrier whose pitch is wobbled by a second sine at
 * an inharmonic ratio. The wobble dies away faster than the note, so each hit
 * starts bright and metallic and settles into a pure tone, like struck glass.
 */
export function bell(
  out: Out,
  t: number,
  options: { freq: number; ratio?: number; index?: number; decay: number; gain: number; wet?: number; pan?: number; attack?: number },
) {
  const { ctx } = out;
  const { freq, ratio = 3.51, index = 2.2, decay, gain, wet = 0.6, pan = 0, attack = 0.002 } = options;
  const carrier = ctx.createOscillator();
  carrier.frequency.value = freq;
  const mod = ctx.createOscillator();
  mod.frequency.value = freq * ratio;
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(freq * index, t);
  depth.gain.exponentialRampToValueAtTime(Math.max(0.01, freq * 0.04), t + attack + decay * 0.45);
  mod.connect(depth).connect(carrier.frequency);
  const env = envelope(ctx, t, attack, 0, decay, gain);
  carrier.connect(env);
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  env.connect(panner);
  send(out, panner, wet);
  for (const o of [carrier, mod]) {
    o.start(t);
    o.stop(t + attack + decay + 0.05);
  }
}

const SOUNDS: Record<Cue["kind"], (out: Out, t: number, cue: Cue) => void> = {
  heart(out, t) {
    tone(out, t, { from: 62, to: 36, release: 0.22, gain: 0.5, wet: 0.1 });
    tone(out, t + 0.19, { from: 54, to: 34, release: 0.26, gain: 0.34, wet: 0.1 });
  },
  key(out, t, cue) {
    // Typing: a soft wooden tap, each key a step of the scale.
    bell(out, t, { freq: midi(SCALE[(cue.pitch ?? 0) % SCALE.length] + 12), ratio: 1, index: 1.4, decay: 0.09, gain: 0.08, wet: 0.15, pan: ((cue.pitch ?? 0) % 5) * 0.15 - 0.3 });
    noise(out, t, { type: "bandpass", from: 3200, q: 3, attack: 0.001, release: 0.015, gain: 0.025, wet: 0.05 });
  },
  riser(out, t, cue) {
    const dur = cue.dur ?? 2.4;
    noise(out, t, { type: "bandpass", from: 260, to: 7200, q: 1.4, attack: dur * 0.94, release: dur * 0.06, gain: 0.2, wet: 0.35 });
    tone(out, t, { from: 70, to: 560, type: "sawtooth", attack: dur * 0.94, release: dur * 0.06, gain: 0.05, wet: 0.3 });
    tone(out, t, { from: 105, to: 842, type: "sawtooth", attack: dur * 0.94, release: dur * 0.06, gain: 0.03, wet: 0.3, detune: 9 });
  },
  braam(out, t) {
    const { ctx } = out;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(1400, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + 3.6);
    const env = envelope(ctx, t, 0.03, 0.5, 3.4, 0.34);
    for (const [note, detune] of [[26, -9], [26, 8], [38, -6], [38, 7], [45, 0]] as const) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = midi(note);
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + 4.2);
    }
    filter.connect(env);
    send(out, env, 0.6);
    tone(out, t, { from: 96, to: 30, release: 1.5, gain: 0.7, wet: 0.15 });
    noise(out, t, { type: "lowpass", from: 5200, to: 240, attack: 0.004, release: 1.3, gain: 0.3, wet: 0.5 });
  },
  whoosh(out, t) {
    const side = Math.random() < 0.5 ? 1 : -1;
    noise(out, t, { type: "bandpass", from: 340, to: 2600, q: 0.9, attack: 0.75, release: 0.85, gain: 0.2, wet: 0.4, pan: [-0.7 * side, 0.7 * side] });
  },
  shatter(out, t) {
    // Glass breaking into pieces: a bright crack, then a rain of tiny bells.
    noise(out, t, { type: "highpass", from: 4200, attack: 0.002, release: 0.3, gain: 0.1, wet: 0.5 });
    for (let i = 0; i < 14; i++)
      bell(out, t + i * 0.03 + Math.random() * 0.03, { freq: midi(SCALE[Math.floor(Math.random() * SCALE.length)] + 24), ratio: 4.77, index: 1.6, decay: 0.3 + Math.random() * 0.6, gain: 0.018, wet: 0.8, pan: Math.random() * 1.6 - 0.8 });
  },
  blip(out, t, cue) {
    // A token lands: one clear glass note, in key, with a quiet octave above.
    const note = SCALE[(cue.pitch ?? 0) % SCALE.length];
    const pan = (((cue.pitch ?? 0) * 0.37) % 1.2) - 0.6;
    bell(out, t, { freq: midi(note + 12), decay: 1.1, gain: 0.13, wet: 0.65, pan });
    bell(out, t + 0.012, { freq: midi(note + 24), ratio: 2.01, index: 0.8, decay: 0.5, gain: 0.03, wet: 0.8, pan: -pan });
  },
  shimmer(out, t) {
    for (const [i, note] of [86, 89, 93, 96, 98].entries())
      bell(out, t + i * 0.11, { freq: midi(note), ratio: 3.51, index: 1.2, attack: 0.03, decay: 2.4, gain: 0.016, wet: 0.95, pan: i * 0.35 - 0.7 });
  },
  swell(out, t, cue) {
    const root = [50, 53, 55, 57, 60, 62, 65][(cue.pitch ?? 0) % 7];
    for (const offset of [0, 7, 12]) {
      tone(out, t, { from: midi(root + offset), type: "triangle", attack: 0.95, hold: 0.25, release: 1.3, gain: 0.03, wet: 0.7 });
      tone(out, t, { from: midi(root + offset), attack: 0.95, hold: 0.25, release: 1.3, gain: 0.03, wet: 0.7, detune: 7 });
    }
  },
  thud(out, t, cue) {
    const lift = 1 + (cue.pitch ?? 0) * 0.035;
    tone(out, t, { from: 104 * lift, to: 40 * lift, release: 0.36, gain: 0.5, wet: 0.2 });
    noise(out, t, { type: "bandpass", from: 1100 + (cue.pitch ?? 0) * 110, q: 2.4, attack: 0.002, release: 0.14, gain: 0.08, wet: 0.5 });
    tone(out, t, { from: midi(SCALE[(cue.pitch ?? 0) % SCALE.length] + 12), release: 0.7, gain: 0.02, wet: 0.9 });
  },
  tick(out, t, cue) {
    const note = SCALE[((cue.pitch ?? 0) * 2 + 3) % SCALE.length] + 12;
    bell(out, t, { freq: midi(note), ratio: 2.76, index: 1.8, decay: 0.35, gain: 0.07, wet: 0.55, pan: ((cue.pitch ?? 0) % 3) * 0.4 - 0.4 });
  },
  glitch(out, t, cue) {
    const dur = cue.dur ?? 0.5;
    for (let at = 0; at < dur; at += 0.045)
      if (Math.random() < 0.72) tone(out, t + at, { from: 90 + Math.random() * 1900, type: "square", attack: 0.002, hold: 0.02, release: 0.012, gain: 0.04, wet: 0.2 });
    noise(out, t, { type: "bandpass", from: 3000, to: 420, q: 4, attack: 0.004, release: dur, gain: 0.09, wet: 0.3 });
    tone(out, t, { from: 220, to: 46, type: "sawtooth", release: dur + 0.3, gain: 0.07, wet: 0.3 });
  },
  resolve(out, t) {
    for (const [i, note] of [50, 57, 62, 66, 69, 74].entries())
      tone(out, t + i * 0.09, { from: midi(note), type: i < 2 ? "sine" : "triangle", attack: 1.2, hold: 1.5, release: 6, gain: 0.045, wet: 0.8, detune: i % 2 ? 5 : -5 });
  },
};

export function playCue(out: Out, t: number, cue: Cue) {
  SOUNDS[cue.kind](out, t, cue);
}

/* ── Generated score ───────────────────────────────────────────────────── */

/** The harmony of each chapter, as MIDI notes from the bass up. */
export const CHORDS = [
  [38, 45, 50, 57, 62], // The question: bare D, waiting
  [38, 45, 53, 57, 62], // Title: D minor, wide open
  [38, 45, 52, 57, 65], // Tokens: Dm9
  [34, 41, 50, 57, 62], // Meaning: B flat major 7
  [31, 38, 46, 53, 58], // Attention: G minor
  [33, 40, 45, 49, 57], // The layers: A major, tension
  [29, 36, 45, 53, 57], // A response: F major, hopeful
  [38, 39, 45, 50, 51], // The limits: a D / E flat rub
  [38, 45, 54, 57, 62], // Beyond the answer: D major
];
/** Pad loudness and brightness per chapter. */
export const PAD = [
  { level: 0.1, cutoff: 320 },
  { level: 0.3, cutoff: 1500 },
  { level: 0.2, cutoff: 900 },
  { level: 0.24, cutoff: 1300 },
  { level: 0.24, cutoff: 1100 },
  { level: 0.26, cutoff: 1900 },
  { level: 0.26, cutoff: 1500 },
  { level: 0.07, cutoff: 280 },
  { level: 0.3, cutoff: 1700 },
];

export const STEP = 0.15;

/** One sixteenth-note step of the generated score. */
export function playStep(out: Out, t: number, step: number, chapter: number, progress: number) {
  const chord = CHORDS[chapter];
  const top = (n: number) => midi(chord[2 + (n % 3)] + 12 + (n % 5 === 4 ? 12 : 0));
  const pan = ((step * 0.61) % 1.4) - 0.7;
  if (chapter === 3 && step % 4 === 0) bell(out, t, { freq: top(step / 4), ratio: 3.51, index: 1.4, decay: 1.4, gain: 0.03, wet: 0.9, pan });
  if (chapter === 5) {
    // A driving pulse that tightens as the signal moves deeper.
    if (step % 2 === 0) {
      tone(out, t, { from: midi(chord[0]), type: "sawtooth", release: 0.16, gain: 0.05 + progress * 0.07, wet: 0.1 });
      tone(out, t, { from: midi(chord[0] - 12), release: 0.2, gain: 0.16 + progress * 0.14, wet: 0 });
    }
    if (step % 4 === 2) noise(out, t, { type: "highpass", from: 7000, attack: 0.001, release: 0.04, gain: 0.02 + progress * 0.03, wet: 0.1 });
    if (progress > 0.45 && step % 8 === 0) bell(out, t, { freq: top(step / 8) * 0.5, ratio: 2.01, index: 2.4, decay: 0.6, gain: 0.04, wet: 0.7, pan });
  }
  if (chapter === 6 && step % 8 === 0) bell(out, t, { freq: midi(chord[step % 16 ? 1 : 0] + 24), ratio: 1, index: 1.1, decay: 1.4, gain: 0.04, wet: 0.6, pan });
  if (chapter === 7 && step % 14 === 0) tone(out, t, { from: midi(chord[3] + 12), to: midi(chord[3] + 11), release: 1.6, gain: 0.02, wet: 0.9 });
  if (chapter === 8 && progress > 0.08) {
    if (step % 4 === 0) bell(out, t, { freq: top(step / 4), decay: 1.6, gain: 0.03, wet: 0.9, pan });
    if (step % 16 === 0) tone(out, t, { from: midi(chord[0]), release: 2.2, gain: 0.12, wet: 0.2 });
  }
}

/**
 * A generated reverb tail, so no impulse-response file is needed. A short
 * pre-delay keeps notes clear, the two channels differ so the space is wide,
 * and the tail darkens as it fades (highs die first, like a real hall).
 */
export function makeReverb(ctx: AudioContext, seconds = 4.2) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const pre = Math.floor(ctx.sampleRate * 0.025);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let low = 0;
    for (let i = pre; i < length; i++) {
      const u = (i - pre) / (length - pre);
      // A one-pole lowpass whose cutoff falls over the tail.
      const k = 0.85 - u * 0.75;
      low += k * (Math.random() * 2 - 1 - low);
      data[i] = low * (1 - u) ** 2.2 * (1 + (1 - u) * 0.4);
    }
  }
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;
  return convolver;
}

export const noteFrequency = midi;
