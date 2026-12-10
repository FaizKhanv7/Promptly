// One audio graph for the whole Arena, so sound effects and music share a mix:
//   sfx bus ─┐
//            ├─ master ─ limiter ─ speakers
//   music ───┘
// The limiter (a fast compressor) keeps a Nova landing on top of the boss
// theme loud but never clipping. Music ducks briefly under big hits.

type Bus = { ctx: AudioContext; sfx: GainNode; music: GainNode };

let bus: Bus | null = null;

export function audioBus(): Bus | null {
  if (bus) return bus;
  if (typeof window === 'undefined') return null;
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 4;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(limiter).connect(ctx.destination);
    const sfx = ctx.createGain();
    sfx.gain.value = 1.4;
    sfx.connect(master);
    const music = ctx.createGain();
    music.gain.value = 1;
    music.connect(master);
    bus = { ctx, sfx, music };
    return bus;
  } catch {
    return null;
  }
}

/** Dip the music for a moment so an impact cuts through. */
export function duck(amount = 0.45, ms = 260) {
  if (!bus) return;
  const g = bus.music.gain;
  const t = bus.ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(amount, t + 0.02);
  g.setTargetAtTime(1, t + ms / 1000, 0.12);
}
