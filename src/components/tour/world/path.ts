import * as THREE from 'three';

// The route of the ride. You start outside the AI model (the green neural
// cloud at the origin), dive through it, and travel along -z through a series
// of zones inside it. Every beat of every chapter is a "rest pose" on one
// smooth curve, so moving on always means flying forward through the world.

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Where each zone is built in the world. */
export const ZONES = {
  gate: v(0, 0, -24),
  meaning: v(0, 0, -62),
  attention: v(0, 0, -102),
  tower: v(0, 0, -138),
  predict: v(0, 20, -170),
  generate: v(0, 20, -206),
  limits: v(0, 13, -244),
} as const;

/** Spread of the meaning-space constellation (tourModel points are in [-1, 1]). */
export const MEANING_SCALE = 9;

type Pose = { pos: THREE.Vector3; look: THREE.Vector3; chapter?: number; beat?: number };

const people = v(-0.55 * MEANING_SCALE, 0.42 * MEANING_SCALE, -0.3 * MEANING_SCALE).add(ZONES.meaning);

const POSES: Pose[] = [
  // 0 · Outside the model
  { pos: v(0, 0.6, 15.5), look: v(0, 0.2, 0), chapter: 0, beat: 0 },
  { pos: v(0.4, 0.4, 12), look: v(0, 0, 0), chapter: 0, beat: 1 },
  // The dive: straight through the cloud
  { pos: v(-0.6, 0.1, 3.5), look: v(0, 0, -10) },
  { pos: v(0, 0, -5), look: v(0, 0, -20) },
  // 1 · Tokens: the gate
  { pos: v(0, 0.4, -9.5), look: v(0, 0, -24), chapter: 1, beat: 0 },
  { pos: v(0.5, 0.3, -10), look: v(0, -0.2, -24), chapter: 1, beat: 1 },
  { pos: v(-0.6, 0.3, -10.5), look: v(0, -0.2, -24), chapter: 1, beat: 2 },
  // 2 · Meaning space
  { pos: v(0, 3.5, -40), look: v(0, 0.5, -62), chapter: 2, beat: 0 },
  { pos: v(7, 4, -47), look: v(-1, 0.5, -63), chapter: 2, beat: 1 },
  { pos: v(people.x + 1.2, people.y + 0.6, people.z + 13.5), look: v(people.x, people.y - 0.4, people.z), chapter: 2, beat: 2 },
  // 3 · Attention
  { pos: v(0, 2.4, -84), look: v(0, 0.6, -102), chapter: 3, beat: 0 },
  { pos: v(-1.5, 1.8, -85), look: v(0, 0.6, -102), chapter: 3, beat: 1 },
  { pos: v(1.2, 3.6, -83.5), look: v(0, 1, -102), chapter: 3, beat: 2 },
  // 4 · Up the layer tower
  { pos: v(0, 1.5, -121), look: v(0, 3, -138), chapter: 4, beat: 0 },
  { pos: v(-1.2, 11, -121.5), look: v(0, 9.5, -138), chapter: 4, beat: 1 },
  { pos: v(0, 19.5, -121.5), look: v(0, 16.5, -138), chapter: 4, beat: 2 },
  // 5 · Prediction fan
  { pos: v(0, 25, -149), look: v(0, 20.2, -170), chapter: 5, beat: 0 },
  { pos: v(-1, 24.6, -150), look: v(0, 20.2, -170), chapter: 5, beat: 1 },
  { pos: v(0.8, 25, -150.5), look: v(0, 20.4, -170), chapter: 5, beat: 2 },
  // 6 · Generation
  { pos: v(-2, 22, -188), look: v(0, 20.8, -206), chapter: 6, beat: 0 },
  { pos: v(-1, 21.8, -188.5), look: v(0.2, 20.8, -206), chapter: 6, beat: 1 },
  { pos: v(0, 22, -189), look: v(0.4, 20.8, -206), chapter: 6, beat: 2 },
  // 7 · Limits
  { pos: v(0, 25, -221), look: v(0, 14, -244), chapter: 7, beat: 0 },
  { pos: v(-4, 23, -223), look: v(0, 13.5, -244), chapter: 7, beat: 1 },
  { pos: v(1, 19.5, -238), look: v(14, 17, -262), chapter: 7, beat: 2 },
  // 8 · Recap: pull right out and look back at the whole route
  { pos: v(92, 74, -40), look: v(0, 6, -128), chapter: 8, beat: 0 },
  { pos: v(78, 58, -55), look: v(-4, 6, -130), chapter: 8, beat: 1 },
];

export const CURVE = new THREE.CatmullRomCurve3(
  POSES.map((p) => p.pos),
  false,
  'centripetal',
);

const last = POSES.length - 1;

/** Curve parameter (0..1) and look target for a chapter/beat. */
export function restPose(chapter: number, beat: number) {
  let idx = POSES.findIndex((p) => p.chapter === chapter && p.beat === beat);
  if (idx < 0) idx = POSES.findIndex((p) => p.chapter === chapter);
  if (idx < 0) idx = 0;
  return { t: idx / last, look: POSES[idx].look.clone(), index: idx };
}

/** Look target to use while passing between two rest poses. */
export function lookAt(t: number) {
  const f = t * last;
  const i = Math.min(last - 1, Math.floor(f));
  const k = f - i;
  return POSES[i].look.clone().lerp(POSES[i + 1].look, k);
}

/** The part of the route that's "inside" (for the recap trail). */
export const INSIDE_RANGE: [number, number] = [2 / last, 24 / last];
