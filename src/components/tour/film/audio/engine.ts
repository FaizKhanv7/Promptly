// The film's sound: a score, voiceover and effects, all slaved to the film
// clock so pausing and seeking stay in sync.
//
// Every effect is synthesized. Recorded music and voiceover are listed in
// /audio/tour/manifest.json: the score replaces the generated pad, and the
// voiceover adds narration. The score is background music, so unlike the rest
// it isn't tied to the film clock: it starts with the sound and loops until
// the viewer mutes it or leaves, dipping while the film is paused.

import { CHAPTERS, CINEMA_DURATION, NARRATION, cinemaChapter, type Cue } from "../timeline";
import { loadLoop, playLoop } from "../../../../lib/loopTrack";
import { CHORDS, PAD, STEP, makeReverb, noteFrequency, playCue, playStep, type Out } from "./synth";

const BASE = "/audio/tour/";
const LOOKAHEAD = 0.18;
/** The score's level while the film plays, and while it's paused or not started. */
const SCORE_LEVEL = 0.7;
const SCORE_RESTING = 0.45;
/** The recording stops mid-note, so its last moment blends into the start. */
const SCORE_BLEND = 0.25;

type Manifest = { score?: string | null; vo?: Record<string, string> };

export type FilmAudio = {
  /** Call from a click or key press: browsers only allow sound after one. */
  unlock(): void;
  setCues(cues: Cue[]): void;
  /** Call every frame while the film plays. */
  frame(time: number): void;
  setPlaying(playing: boolean, time: number): void;
  seek(time: number): void;
  setVolume(volume: number): void;
  dispose(): void;
};

export function createFilmAudio(): FilmAudio {
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let music: GainNode;
  let voice: GainNode;
  let scoreLevel: GainNode;
  let scoreDuck: GainNode;
  let out: Out;
  let padLevel: GainNode;
  let padFilter: BiquadFilterNode;
  let padVoices: OscillatorNode[][] = [];
  let padMods: { osc: OscillatorNode; depth: GainNode }[] = [];

  let cues: Cue[] = [];
  let cursor = 0;
  let playing = false;
  let volume = 0.85;
  let padChapter = -1;
  let disposed = false;

  let scoreBuffer: AudioBuffer | null = null;
  let scoreSource: AudioBufferSourceNode | null = null;
  const lines = new Map<string, AudioBuffer>();
  let lineSource: AudioBufferSourceNode | null = null;
  let loading = false;

  const now = () => ctx!.currentTime;

  function build() {
    const Context = window.AudioContext;
    if (!Context) return;
    ctx = new Context();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(compressor).connect(ctx.destination);

    // The score skips the master, which goes silent whenever the film stops.
    scoreLevel = ctx.createGain();
    scoreLevel.gain.value = 0;
    scoreDuck = ctx.createGain();
    scoreDuck.connect(scoreLevel).connect(compressor);

    const reverb = makeReverb(ctx);
    const reverbLevel = ctx.createGain();
    reverbLevel.gain.value = 0.55;
    reverb.connect(reverbLevel).connect(master);

    music = ctx.createGain();
    music.connect(master);
    voice = ctx.createGain();
    voice.gain.value = 1.1;
    voice.connect(master);
    const effects = ctx.createGain();
    effects.gain.value = 0.9;
    effects.connect(master);
    out = { ctx, dry: effects, wet: reverb };

    // The generated pad: five notes, two detuned voices each, through one
    // filter. Each note is a soft FM tone: a second oscillator an octave up
    // gently bends its pitch, and a slow wave fades that bend in and out, so
    // the chord shimmers and breathes rather than buzzing.
    padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.Q.value = 0.6;
    padFilter.frequency.value = 300;
    padLevel = ctx.createGain();
    padLevel.gain.value = 0;
    padFilter.connect(padLevel);
    padLevel.connect(music);
    const padSend = ctx.createGain();
    padSend.gain.value = 0.5;
    padLevel.connect(padSend).connect(reverb);
    const breathe = ctx.createOscillator();
    breathe.frequency.value = 0.09;
    const breatheDepth = ctx.createGain();
    breatheDepth.gain.value = 0.45;
    breathe.connect(breatheDepth);
    breathe.start();
    padMods = [];
    padVoices = CHORDS[0].map((note, i) => {
      const freq = noteFrequency(note);
      const mod = ctx!.createOscillator();
      mod.frequency.value = freq * 2;
      const morph = ctx!.createGain();
      morph.gain.value = 0.55;
      breatheDepth.connect(morph.gain);
      const depth = ctx!.createGain();
      depth.gain.value = freq * (i < 2 ? 0.35 : 0.8);
      mod.connect(morph).connect(depth);
      mod.start();
      padMods.push({ osc: mod, depth });
      return [-6, 6].map((detune) => {
        const osc = ctx!.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        osc.detune.value = detune;
        depth.connect(osc.frequency);
        const level = ctx!.createGain();
        level.gain.value = i < 2 ? 0.26 : 0.13;
        const pan = ctx!.createStereoPanner();
        pan.pan.value = (i - 2) * 0.3 * (detune > 0 ? 1 : -1);
        osc.connect(level).connect(pan).connect(padFilter);
        osc.start();
        return osc;
      });
    });
  }

  async function load() {
    if (loading || !ctx) return;
    loading = true;
    const decode = async (file: string) => {
      const response = await fetch(BASE + file);
      // A missing file can come back as the app's HTML page, so check the type.
      if (!response.ok || !/audio|octet/.test(response.headers.get("content-type") ?? "")) throw new Error(file);
      return ctx!.decodeAudioData(await response.arrayBuffer());
    };
    try {
      const response = await fetch(`${BASE}manifest.json`);
      if (!response.ok) return;
      const manifest = (await response.json()) as Manifest;
      if (manifest.score) {
        scoreBuffer = await loadLoop(ctx, BASE + manifest.score, SCORE_BLEND).catch(() => null);
        if (scoreBuffer && ctx && !disposed) {
          scoreSource = playLoop(ctx, scoreBuffer, scoreDuck);
          // The generated pad steps aside.
          padLevel.gain.setTargetAtTime(0, now(), 0.4);
          levelScore(0.8);
        }
      }
      await Promise.all(
        Object.entries(manifest.vo ?? {}).map(async ([id, file]) => {
          const buffer = await decode(file).catch(() => null);
          if (buffer) lines.set(id, buffer);
        }),
      );
    } catch {
      /* No manifest or a bad one: the generated sound carries the film. */
    }
  }

  function stop(source: AudioBufferSourceNode | null) {
    if (!source) return;
    try {
      source.stop();
    } catch {
      /* Already stopped. */
    }
    source.disconnect();
  }

  function levelScore(ease = 0.25) {
    if (!ctx) return;
    const level = document.hidden ? 0 : volume * (playing ? SCORE_LEVEL : SCORE_RESTING);
    scoreLevel.gain.setTargetAtTime(level, now(), ease);
  }

  /** Starts a narration line, part-way through if the film was sought into it. */
  function speak(id: string, at: number, offset: number) {
    const buffer = lines.get(id);
    if (!ctx || !buffer || offset >= buffer.duration) return;
    stop(lineSource);
    lineSource = ctx.createBufferSource();
    lineSource.buffer = buffer;
    lineSource.connect(voice);
    lineSource.start(at, offset);
    // Duck the music under the voice.
    const end = at + buffer.duration - offset;
    for (const { gain } of [music, scoreDuck]) {
      gain.cancelScheduledValues(at);
      gain.setTargetAtTime(0.42, at, 0.12);
      gain.setTargetAtTime(1, end, 0.4);
    }
  }

  function setPad(chapter: number, glide: number) {
    if (!ctx || chapter === padChapter) return;
    padChapter = chapter;
    const t = now();
    CHORDS[chapter].forEach((note, i) => {
      const freq = noteFrequency(note);
      padVoices[i].forEach((osc) => osc.frequency.setTargetAtTime(freq, t, glide));
      padMods[i]?.osc.frequency.setTargetAtTime(freq * 2, t, glide);
      padMods[i]?.depth.gain.setTargetAtTime(freq * (i < 2 ? 0.35 : 0.8), t, glide);
    });
    padFilter.frequency.setTargetAtTime(PAD[chapter].cutoff, t, glide * 1.5);
    padLevel.gain.setTargetAtTime(scoreBuffer ? 0 : PAD[chapter].level, t, glide);
  }

  function setMaster(target: number, ease = 0.25) {
    if (ctx) master.gain.setTargetAtTime(target, now(), ease);
  }

  // The film stops while its tab is hidden, so the sound does too.
  const onVisibility = () => {
    if (!ctx) return;
    levelScore(document.hidden ? 0.08 : 0.4);
    if (!playing) return;
    if (document.hidden) {
      setMaster(0, 0.08);
      stop(lineSource);
      lineSource = null;
    } else setMaster(volume);
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    unlock() {
      if (disposed) return;
      if (!ctx) build();
      if (!ctx) return;
      void ctx.resume();
      void load();
      levelScore();
      if (playing) setMaster(volume);
    },
    setCues(next) {
      cues = next;
    },
    frame(time) {
      // While silent, keep up with the film so nothing piles up to play late.
      if (!ctx || !playing || ctx.state !== "running") {
        cursor = time;
        return;
      }
      const until = Math.min(CINEMA_DURATION, time + LOOKAHEAD);
      if (until <= cursor) return;
      const base = now() - time;
      const chapter = cinemaChapter(time);
      setPad(chapter, 0.9);

      for (const cue of cues) if (cue.t > cursor && cue.t <= until) playCue(out, base + cue.t, cue);

      if (!scoreBuffer)
        for (let step = Math.floor(cursor / STEP) + 1; step * STEP <= until; step++) {
          const at = step * STEP;
          const c = CHAPTERS[cinemaChapter(at)];
          playStep(out, base + at, step, c.index, (at - c.at) / c.duration);
        }

      for (const line of NARRATION)
        if (line.start > cursor && line.start <= until) speak(line.id, base + line.start, 0);

      cursor = until;
    },
    setPlaying(next, time) {
      playing = next;
      if (!ctx) return;
      levelScore(0.5);
      if (next) {
        void ctx.resume();
        cursor = time;
        setMaster(volume);
        setPad(cinemaChapter(time), 0.4);
        const line = NARRATION.find((n) => time > n.start && time < n.end);
        if (line) speak(line.id, now() + 0.02, time - line.start);
      } else {
        setMaster(0, 0.08);
        stop(lineSource);
        lineSource = null;
      }
    },
    seek(time) {
      cursor = time - 0.001;
      if (!ctx) return;
      stop(lineSource);
      lineSource = null;
      for (const { gain } of [music, scoreDuck]) {
        gain.cancelScheduledValues(now());
        gain.setTargetAtTime(1, now(), 0.1);
      }
      padChapter = -1;
      if (playing) setPad(cinemaChapter(time), 0.3);
    },
    setVolume(next) {
      volume = next;
      levelScore(0.1);
      if (playing) setMaster(volume, 0.1);
    },
    dispose() {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibility);
      if (!ctx) {
        playing = false;
        return;
      }
      playing = false;
      const closing = ctx;
      setMaster(0, 0.06);
      scoreLevel.gain.setTargetAtTime(0, now(), 0.2);
      stop(lineSource);
      ctx = null;
      window.setTimeout(() => {
        stop(scoreSource);
        void closing.close().catch(() => undefined);
      }, 900);
    },
  };
}
