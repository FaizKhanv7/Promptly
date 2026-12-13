import { bell, makeReverb, type Out } from "./synth";

// The brain's own sound, layered on the film's score. Everything is generated
// with Web Audio; there are no files.
//  - A deep drone: a sub, a fifth and an octave, with a breath of filtered
//    air on top, opening up as the viewer goes deeper.
//  - Synapses: tiny glass droplets in key, scattered left and right, coming
//    faster when the network is busy.
//  - Firing: a bright rising zip into a glass chord.
//  - The dive in: a rushing sweep and a deep thump as you break through.

export type BrainSound = {
  /** Call from a click or key press: browsers only allow sound after one. */
  unlock(): void;
  setEnabled(on: boolean, volume: number): void;
  /** The dive into the brain, lasting `ms`. */
  dive(ms: number): void;
  /** 0 at the start of the tour, 1 at its deepest point. */
  setDepth(depth: number): void;
  /** How busy the network is: synapses sound faster as this rises (0..1). */
  setActivity(activity: number): void;
  /** Passing through a junction. */
  fire(): void;
  dispose(): void;
};

const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
// D minor pentatonic, high up: the same key as the score.
const DROPS = [74, 77, 79, 81, 84, 86, 89, 91, 93, 96];

export function createBrainSound(): BrainSound {
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let out: Out;
  let hum: GainNode;
  let humFilter: BiquadFilterNode;
  let air: GainNode;
  let noise: AudioBuffer;
  let dropTimer = 0;
  let enabled = false;
  let volume = 0.85;
  let activity = 0;
  let depth = 0;

  const now = () => ctx!.currentTime;

  function loopNoise() {
    const src = ctx!.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.start(0, Math.random() * 1.5);
    return src;
  }

  function build() {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 6;
    master.connect(limiter).connect(ctx.destination);
    const reverb = makeReverb(ctx, 3.6);
    const reverbLevel = ctx.createGain();
    reverbLevel.gain.value = 0.7;
    reverb.connect(reverbLevel).connect(master);
    out = { ctx, dry: master, wet: reverb };

    // Two seconds of white noise, shared by the air and the dive.
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // The drone: a sub, a fifth and an octave, slightly detuned so they beat slowly.
    hum = ctx.createGain();
    hum.gain.value = 0;
    humFilter = ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = 220;
    humFilter.Q.value = 0.7;
    humFilter.connect(hum);
    hum.connect(master);
    for (const [frequency, level, detune] of [
      [36.7, 0.7, 0],
      [55, 0.4, -4],
      [73.4, 0.3, 5],
      [110, 0.08, 3],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.frequency.value = frequency;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(humFilter);
      osc.start();
    }
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 70;
    lfo.connect(lfoDepth).connect(humFilter.frequency);
    lfo.start();

    // Air: breathy noise high above the drone, swelling with the same slow wave.
    air = ctx.createGain();
    air.gain.value = 0;
    const airBand = ctx.createBiquadFilter();
    airBand.type = "bandpass";
    airBand.frequency.value = 1400;
    airBand.Q.value = 0.6;
    const airSweep = ctx.createGain();
    airSweep.gain.value = 500;
    lfo.connect(airSweep).connect(airBand.frequency);
    loopNoise().connect(airBand).connect(air);
    const airSend = ctx.createGain();
    airSend.gain.value = 0.6;
    air.connect(master);
    air.connect(airSend).connect(reverb);

    // Synapses: glass droplets at random, faster when the network is busy.
    dropTimer = window.setInterval(() => {
      if (!ctx || !enabled || Math.random() > activity * 0.32) return;
      droplet();
    }, 110);
  }

  function droplet() {
    if (!ctx) return;
    const note = DROPS[Math.floor(Math.random() * DROPS.length)];
    bell(out, now() + Math.random() * 0.02, {
      freq: midi(note),
      ratio: Math.random() < 0.5 ? 3.51 : 4.77,
      index: 1 + Math.random() * 1.5,
      decay: 0.25 + Math.random() * 0.5,
      gain: 0.008 + Math.random() * 0.014,
      wet: 0.85,
      pan: Math.random() * 1.8 - 0.9,
    });
  }

  function applyLevels() {
    if (!ctx) return;
    master.gain.setTargetAtTime(enabled ? volume * 0.9 : 0, now(), 0.15);
    hum.gain.setTargetAtTime(enabled ? 0.06 + depth * 0.1 : 0, now(), 0.8);
    humFilter.frequency.setTargetAtTime(180 + depth * 320, now(), 1.2);
    air.gain.setTargetAtTime(enabled ? 0.006 + depth * 0.018 : 0, now(), 1.2);
  }

  return {
    unlock() {
      if (!ctx) build();
      void ctx?.resume();
    },
    setEnabled(on, level) {
      enabled = on;
      volume = level;
      applyLevels();
    },
    dive(ms) {
      if (!ctx || !enabled) return;
      const t = now();
      const end = t + ms / 1000;
      // The rush: noise through a band that sweeps up as the dive speeds up.
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 1.4;
      band.frequency.setValueAtTime(160, t);
      band.frequency.exponentialRampToValueAtTime(2600, end);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.26, end - 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, end + 0.25);
      src.connect(band).connect(g).connect(master);
      src.start(t);
      src.stop(end + 0.3);
      // Breaking through: a deep thump that drops in pitch, and a glass bloom.
      const boom = ctx.createOscillator();
      boom.frequency.setValueAtTime(90, end);
      boom.frequency.exponentialRampToValueAtTime(34, end + 0.8);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, end);
      bg.gain.exponentialRampToValueAtTime(0.5, end + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.0001, end + 1.3);
      boom.connect(bg).connect(master);
      boom.start(end);
      boom.stop(end + 1.4);
      for (const [i, note] of [62, 69, 74, 77, 81].entries())
        bell(out, end + i * 0.05, { freq: midi(note), ratio: 3.51, index: 1.6, decay: 2.8, gain: 0.03, wet: 0.9, pan: i * 0.4 - 0.8 });
    },
    setDepth(value) {
      const next = Math.max(0, Math.min(1, value));
      if (Math.abs(next - depth) < 0.02) return;
      depth = next;
      applyLevels();
    },
    setActivity(value) {
      activity = Math.max(0, Math.min(1, value));
    },
    fire() {
      if (!ctx || !enabled) return;
      const t = now();
      // The spike: a quick bright zip upwards...
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(2400, t + 0.09);
      const zipBand = ctx.createBiquadFilter();
      zipBand.type = "bandpass";
      zipBand.frequency.value = 1600;
      zipBand.Q.value = 1.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(zipBand).connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.14);
      // ...landing on a glass chord that rings out, and a few droplets after.
      const root = DROPS[Math.floor(Math.random() * 4)] - 12;
      for (const [i, step] of [0, 7, 12].entries())
        bell(out, t + 0.08 + i * 0.018, { freq: midi(root + step), ratio: 3.51, index: 1.8, decay: 1.3, gain: 0.035, wet: 0.75, pan: i * 0.5 - 0.5 });
      for (let i = 0; i < 3; i++) window.setTimeout(droplet, 160 + i * 90 + Math.random() * 60);
    },
    dispose() {
      window.clearInterval(dropTimer);
      void ctx?.close();
      ctx = null;
    },
  };
}
