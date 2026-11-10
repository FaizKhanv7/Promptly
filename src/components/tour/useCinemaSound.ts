import { useEffect, useRef } from "react";

// An original, quiet generative score. Audio is created only after the viewer
// explicitly enables it; there are no downloads, loops, or tracking requests.
export function useCinemaSound(
  enabled: boolean,
  playing: boolean,
  chapter: number,
) {
  const score = useRef<{
    context: AudioContext;
    master: GainNode;
    voices: OscillatorNode[];
  } | null>(null);
  useEffect(() => {
    if (!enabled || !window.AudioContext) return;
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 950;
    filter.Q.value = 0.3;
    filter.connect(master);
    master.connect(context.destination);
    const voices = [0, 7, 14, 19, 24].map((semitone, i) => {
      const voice = context.createOscillator();
      voice.type = i < 2 ? "sine" : "triangle";
      voice.frequency.value = 65.406 * 2 ** (semitone / 12);
      voice.detune.value = i % 2 ? 4 : -4;
      const level = context.createGain();
      level.gain.value = i < 2 ? 0.18 : 0.045;
      const pan = context.createStereoPanner();
      pan.pan.value = (i - 2) * 0.3;
      voice.connect(level);
      level.connect(pan);
      pan.connect(filter);
      voice.start();
      return voice;
    });
    score.current = { context, master, voices };
    void context.resume();
    return () => {
      score.current = null;
      master.gain.setTargetAtTime(0, context.currentTime, 0.08);
      for (const voice of voices) voice.stop(context.currentTime + 0.4);
      setTimeout(() => void context.close(), 500);
    };
  }, [enabled]);
  useEffect(() => {
    const current = score.current;
    if (!current) return;
    const { context, master, voices } = current;
    master.gain.setTargetAtTime(playing ? 0.26 : 0, context.currentTime, 0.4);
    const roots = [65.406, 65.406, 73.416, 87.307, 65.406, 58.27, 65.406];
    const intervals = chapter === 5 ? [0, 7, 13, 19, 24] : [0, 7, 14, 19, 24];
    voices.forEach((voice, i) => {
      voice.frequency.setTargetAtTime(
        roots[chapter] * 2 ** (intervals[i] / 12),
        context.currentTime,
        1.8,
      );
    });
    if (playing) void context.resume();
  }, [enabled, playing, chapter]);
}
