import * as THREE from 'three';

// Where everything sits in the tour's 3D world. The AI model floats at the
// origin; each chapter's panel is a "station" on a rising ring around it, and
// the camera flies from one station's shot to the next.

export type Shot = { pos: THREE.Vector3; look: THREE.Vector3 };

export const STATION_RADIUS = 5.8;
/** CSS pixels → world units for the floating panels. */
export const PANEL_SCALE = 0.0078;
export const PANEL_W = 720;
export const PANEL_H = 540;

const UP = new THREE.Vector3(0, 1, 0);

// Chapter 0 (intro) has no station; chapters 1..8 do.
const ANGLES = [0, 0.75, 1.41, 2.07, 2.73, 3.39, 4.05, 4.71, 5.37];
const HEIGHTS = [0, 0.7, -0.5, 0.9, -0.7, 0.5, -0.3, 0.8, 0.2];

export function stationPosition(chapter: number) {
  const a = ANGLES[chapter] ?? 0;
  return new THREE.Vector3(Math.sin(a) * STATION_RADIUS, HEIGHTS[chapter] ?? 0, Math.cos(a) * STATION_RADIUS);
}

/** Point the camera stands at to view a station; the panel faces it. */
export function shotFor(chapter: number, beat: number, mobile: boolean, aspect: number): Shot {
  if (chapter === 0) {
    // Intro: the model fills the right of the screen, like the home hero brain.
    return mobile
      ? { pos: new THREE.Vector3(0, 0.6, 15), look: new THREE.Vector3(0, -2.6, 0) }
      : { pos: new THREE.Vector3(-4.2, 0.6, 13.5 - beat * 0.8), look: new THREE.Vector3(-4.6, 0, 0) };
  }
  const p = stationPosition(chapter);
  const out = new THREE.Vector3(p.x, 0, p.z).normalize();
  const right = new THREE.Vector3().crossVectors(out.clone().negate(), UP).normalize();

  if (mobile) {
    // Phones: orbit the model and keep it in the top of the screen; the
    // chapter content sits in a card below.
    const pos = out.clone().multiplyScalar(14.5).add(new THREE.Vector3(0, p.y + 1.2, 0)).addScaledVector(right, -2);
    return { pos, look: new THREE.Vector3(0, -2.8 + p.y * 0.2, 0) };
  }

  // Desktop: stand off to the side of the line from the model to the panel,
  // so the model sits just left of centre and its panel floats to the right.
  const side = new THREE.Vector3(-out.z, 0, out.x);
  const narrow = aspect < 1.45 ? 2.2 : 0;
  const dist = 12.4 + narrow - beat * 0.4;
  const mid = p.clone().multiplyScalar(0.5);
  const pos = mid.addScaledVector(side, dist).add(new THREE.Vector3(0, 1.1 + p.y * 0.4, 0));
  const look = new THREE.Vector3(0, p.y * 0.6, 0).lerp(p, 0.36 + (narrow ? 0.1 : 0));
  return { pos, look };
}

export function finaleShot(mobile: boolean): Shot {
  return mobile
    ? { pos: new THREE.Vector3(0, 12, 25), look: new THREE.Vector3(0, -3, 0) }
    : { pos: new THREE.Vector3(-7, 10, 23), look: new THREE.Vector3(-5.5, -0.5, 0) };
}

/** Rotation that makes a station's panel face its own shot (kept upright). */
export function panelQuaternion(chapter: number, aspect: number) {
  const p = stationPosition(chapter);
  const shot = shotFor(chapter, 0, false, aspect);
  const target = new THREE.Vector3(shot.pos.x, p.y, shot.pos.z);
  const m = new THREE.Matrix4().lookAt(target, p, UP);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}
