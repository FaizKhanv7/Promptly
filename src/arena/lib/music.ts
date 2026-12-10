// A small generative soundtrack (WebAudio, no files): a soft pad plus a
// looping arpeggio over four chords. Calm while exploring, faster and a bit
// darker in battle, and with a kick, hats and a driving bass against bosses.
// Off by default; the Arena header has a toggle. It plays through the shared
// bus in audio.ts, so it sits under the sound effects instead of fighting them.

import { audioBus } from './audio';

export type MusicMood = 'explore' | 'battle' | 'boss';

const PROGRESSIONS: Record<MusicMood, number[][]> = {
  explore: [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]],
  battle: [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 207.65, 246.94]],
  // A minor, F, D minor, E: tense, and it keeps resolving back to the fight.
  boss: [[220, 261.63, 329.63], [174.61, 220, 261.63], [146.83, 174.61, 220], [164.81, 207.65, 246.94]],
};
const BPM: Record<MusicMood, number> = { explore: 84, battle: 118, boss: 132 };
const ARP = [0, 1, 2, 1, 2, 1, 2, 1];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: number | null = null;
let nextTime = 0;
let beat = 0;
let mood: MusicMood = 'explore';
let unlockBound = false;

function note(freq: number, t: number, dur: number, type: OscillatorType, gain: number) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.06, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function kick(t: number) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.setValueAtTime(130, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.16);
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + 0.25);
}

let hatBuf: AudioBuffer | null = null;
function hat(t: number, gain: number) {
  if (!ctx || !master) return;
  if (!hatBuf) {
    const len = Math.floor(ctx.sampleRate * 0.05);
    hatBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = hatBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  }
  const src = ctx.createBufferSource();
  src.buffer = hatBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(hp).connect(g).connect(master);
  src.start(t);
}

function schedule() {
  if (!ctx) return;
  const spb = 60 / BPM[mood];
  while (nextTime < ctx.currentTime + 0.6) {
    const chord = PROGRESSIONS[mood][Math.floor(beat / 8) % 4];
    const b = beat % 8;
    if (b === 0) chord.forEach((f) => note(f / 2, nextTime, spb * 8, 'sine', 0.02));
    note(chord[ARP[b]] * 2, nextTime, spb * 0.9, 'triangle', 0.03);
    if (mood === 'battle' && b % 2 === 0) note(chord[0] / 4, nextTime, spb * 0.6, 'square', 0.018);
    if (mood === 'boss') {
      // Four on the floor, off-beat hats, and an eighth-note bass that never lets up.
      kick(nextTime);
      hat(nextTime + spb / 2, 0.03);
      if (b === 7) hat(nextTime + spb * 0.75, 0.02);
      note(chord[0] / 4, nextTime, spb * 0.45, 'sawtooth', 0.02);
      note(chord[0] / 4, nextTime + spb / 2, spb * 0.4, 'sawtooth', 0.016);
    }
    nextTime += spb;
    beat += 1;
  }
}

export function startMusic(m: MusicMood) {
  try {
    mood = m;
    if (!ctx) {
      const b = audioBus();
      if (!b) return;
      ctx = b.ctx;
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(b.music);
    }
    void ctx.resume();
    // Browsers keep audio suspended until a gesture; resume on the first one.
    if (ctx.state !== 'running' && !unlockBound) {
      unlockBound = true;
      const go = () => {
        void ctx?.resume();
        window.removeEventListener('pointerdown', go);
        window.removeEventListener('keydown', go);
        unlockBound = false;
      };
      window.addEventListener('pointerdown', go);
      window.addEventListener('keydown', go);
    }
    master!.gain.cancelScheduledValues(ctx.currentTime);
    master!.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
    if (timer === null) {
      beat = 0;
      nextTime = ctx.currentTime + 0.1;
      timer = window.setInterval(schedule, 200);
    }
  } catch {
    // Audio unavailable: the game works fine silent.
  }
}

export function setMusicMood(m: MusicMood) {
  if (m !== mood) {
    mood = m;
    beat = 0;
    if (ctx) nextTime = ctx.currentTime + 0.1;
  }
}

export function stopMusic() {
  if (!ctx || !master) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
}
