import type {CSSProperties} from 'react';
import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {FPS} from './theme';

/** Absolute time in seconds. Scenes are cued in absolute narration time, not local time. */
export const useT = () => useCurrentFrame() / FPS;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** 0→1 eased progress starting at t0 over `dur` seconds. */
export const prog = (t: number, t0: number, dur = 0.5, ease: (n: number) => number = easeOut) =>
  ease(clamp01((t - t0) / dur));

/** Springy 0→~1 pop starting exactly at t0. */
export const pop = (t: number, t0: number, damping = 14, stiffness = 180) => {
  if (t < t0) return 0;
  return spring({frame: Math.round((t - t0) * FPS), fps: FPS, config: {damping, stiffness, mass: 0.7}});
};

/** Entrance style (opacity + slide + springy scale) that starts exactly at `at`. */
export const enter = (
  t: number,
  at: number,
  o: {dx?: number; dy?: number; s?: number; damping?: number; stiffness?: number} = {},
): CSSProperties => {
  const v = pop(t, at, o.damping ?? 14, o.stiffness ?? 190);
  const k = Math.min(1, v);
  const s0 = o.s ?? 0.85;
  return {
    opacity: Math.min(1, v * 2),
    transform: `translate(${(1 - k) * (o.dx ?? 0)}px, ${(1 - k) * (o.dy ?? 0)}px) scale(${s0 + (1 - s0) * Math.min(1.04, v)})`,
  };
};

/** Linear map with clamping. */
export const map = (v: number, a: number, b: number, c: number, d: number, ease?: (n: number) => number) =>
  interpolate(v, [a, b], [c, d], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

/** Deterministic pseudo random in [0,1). */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
