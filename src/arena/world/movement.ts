// The player's speed limit. Every kind of input walks through this one check,
// so tapping a key or the on-screen pad can't outrun holding it down. The
// small tolerance keeps setInterval jitter from dropping a step on held keys.

const JITTER_MS = 30;

export function canStep(now: number, lastStepAt: number, stepMs: number): boolean {
  return now - lastStepAt >= stepMs - JITTER_MS;
}
