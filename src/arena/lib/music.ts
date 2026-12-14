// Driftfall's soundtrack: one track, looping for as long as you're in the game.
// The Arena header has a toggle. It plays through the shared bus in audio.ts,
// so it sits under the sound effects and dips when something big lands.

import { loadLoop, playLoop } from '../../lib/loopTrack';
import { audioBus } from './audio';

const TRACK = '/audio/tour/driftfall.wav';
// The file is mastered loud; this leaves room for the effects.
const LEVEL = 0.32;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let track: Promise<AudioBuffer> | null = null;
// Each run gets its own fader, so turning music off and on again never overlaps two copies.
let playing: { source: AudioBufferSourceNode; fader: GainNode } | null = null;
let wanted = false;
let unlockBound = false;

function fadeTo(level: number, ease: number) {
  if (!ctx || !master) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(level, ctx.currentTime, ease);
}

// Looking at another tab: the game is frozen, so the music waits too.
function onVisibility() {
  if (wanted) fadeTo(document.hidden ? 0 : LEVEL, document.hidden ? 0.08 : 0.4);
}

export function startMusic() {
  wanted = true;
  try {
    if (!ctx) {
      const b = audioBus();
      if (!b) return;
      ctx = b.ctx;
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(b.music);
      document.addEventListener('visibilitychange', onVisibility);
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
    if (!document.hidden) fadeTo(LEVEL, 0.4);
    track ??= loadLoop(ctx, TRACK);
    void track.then(
      (buffer) => {
        if (!wanted || playing || !ctx || !master) return;
        const fader = ctx.createGain();
        fader.connect(master);
        playing = { source: playLoop(ctx, buffer, fader), fader };
      },
      // Couldn't load: play on without music, and try again next time.
      () => { track = null; },
    );
  } catch {
    // Audio unavailable: the game works fine silent.
  }
}

export function stopMusic() {
  wanted = false;
  if (!ctx || !playing) return;
  const { source, fader } = playing;
  playing = null;
  fader.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  source.stop(ctx.currentTime + 0.8);
}
