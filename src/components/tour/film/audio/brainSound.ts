// The brain's own sound, layered on the film's score: a low hum that grows as
// the viewer goes deeper, soft electric crackles as synapses fire, a rushing
// whoosh for the dive in and a deep thump as they break through, and a zap at
// each junction. Everything is generated with Web Audio; there are no files.

export type BrainSound = {
  /** Call from a click or key press: browsers only allow sound after one. */
  unlock(): void;
  setEnabled(on: boolean, volume: number): void;
  /** The dive into the brain, lasting `ms`. */
  dive(ms: number): void;
  /** 0 at the start of the tour, 1 at its deepest point. */
  setDepth(depth: number): void;
  /** How busy the network is: crackles come faster as this rises (0..1). */
  setActivity(activity: number): void;
  /** Passing through a junction. */
  fire(): void;
  dispose(): void;
};

export function createBrainSound(): BrainSound {
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let hum: GainNode;
  let humFilter: BiquadFilterNode;
  let noise: AudioBuffer;
  let crackleTimer = 0;
  let enabled = false;
  let volume = 0.85;
  let activity = 0;
  let depth = 0;

  const now = () => ctx!.currentTime;

  function build() {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Two seconds of white noise, reused by every crackle and the whoosh.
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // The hum: low detuned tones through a filter that slowly breathes.
    hum = ctx.createGain();
    hum.gain.value = 0;
    humFilter = ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = 260;
    humFilter.connect(hum);
    hum.connect(master);
    for (const [type, frequency, level] of [
      ["sine", 49, 0.6],
      ["sine", 73.6, 0.4],
      ["triangle", 98.4, 0.15],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = frequency;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(humFilter);
      osc.start();
    }
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 90;
    lfo.connect(lfoDepth).connect(humFilter.frequency);
    lfo.start();

    // Crackles: a short burst of filtered noise, at random, faster when busy.
    crackleTimer = window.setInterval(() => {
      if (!ctx || !enabled || Math.random() > activity * 0.45) return;
      crackle(0.015 + Math.random() * 0.03);
    }, 90);
  }

  function crackle(level: number) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1800 + Math.random() * 4800;
    band.Q.value = 6;
    const g = ctx.createGain();
    const t = now();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + Math.random() * 0.05);
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    src.connect(band).connect(g).connect(pan).connect(master);
    src.start(t, Math.random() * 1.5, 0.1);
  }

  function applyLevels() {
    if (!ctx) return;
    master.gain.setTargetAtTime(enabled ? volume * 0.9 : 0, now(), 0.15);
    hum.gain.setTargetAtTime(enabled ? 0.05 + depth * 0.09 : 0, now(), 0.8);
    humFilter.frequency.setTargetAtTime(220 + depth * 260, now(), 1.2);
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
      g.gain.exponentialRampToValueAtTime(0.3, end - 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, end + 0.25);
      src.connect(band).connect(g).connect(master);
      src.start(t);
      src.stop(end + 0.3);
      // Breaking through: a deep thump that drops in pitch.
      const boom = ctx.createOscillator();
      boom.frequency.setValueAtTime(95, end);
      boom.frequency.exponentialRampToValueAtTime(36, end + 0.7);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, end);
      bg.gain.exponentialRampToValueAtTime(0.45, end + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.0001, end + 1.1);
      boom.connect(bg).connect(master);
      boom.start(end);
      boom.stop(end + 1.2);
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
      // A quick electric chirp, then a scatter of crackles around it.
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1900, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.16);
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 1400;
      band.Q.value = 2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(band).connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.25);
      for (let i = 0; i < 6; i++) window.setTimeout(() => crackle(0.04), i * 40 + Math.random() * 30);
    },
    dispose() {
      window.clearInterval(crackleTimer);
      void ctx?.close();
      ctx = null;
    },
  };
}
