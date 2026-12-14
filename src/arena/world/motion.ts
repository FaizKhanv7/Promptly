// Free movement for the overworld: the player walks at a steady speed in any of eight directions, scaled by frame time, and
// slides along walls instead of stopping dead. Pure functions, so the rules can be tested without a browser.
//
// Positions are in tiles, measured like the old grid: (x, y) is the top-left of the tile the player stands in, so a whole
// number means "exactly on a tile". The feet sit at (x + 0.5, y + 0.5), and collision uses a small box around the feet.

import type { Dir } from './map';

export type Vec = { x: number; y: number };

/** Half the width and half the depth of the feet box, in tiles. Narrower than a tile, so one-tile gaps are easy to walk through. */
export const FOOT_W = 0.3;
export const FOOT_H = 0.22;
/** How far a single sub-step may go, so a slow frame can't tunnel through a wall. */
const SUBSTEP = 0.05;
/** How far off a gap's centre the player can be and still get nudged into it. */
const NUDGE_WINDOW = 0.45;

const UNIT: Record<Dir, Vec> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

/**
 * The direction of travel for the keys being held, as a unit vector (or zero). Opposite keys cancel, and a diagonal is
 * normalized so it is no faster than walking straight.
 */
export function inputVector(held: readonly Dir[]): Vec {
  let x = 0;
  let y = 0;
  for (const d of new Set(held)) {
    x += UNIT[d].x;
    y += UNIT[d].y;
  }
  const len = Math.hypot(x, y);
  return len === 0 ? { x: 0, y: 0 } : { x: x / len, y: y / len };
}

/** The tile the feet stand in. */
export const tileOf = (p: Vec): Vec => ({ x: Math.round(p.x), y: Math.round(p.y) });

/** Whether the feet box at p touches any solid tile. */
export function overlaps(p: Vec, solid: (tx: number, ty: number) => boolean): boolean {
  const cx = p.x + 0.5;
  const cy = p.y + 0.5;
  const x0 = Math.floor(cx - FOOT_W);
  const x1 = Math.floor(cx + FOOT_W - 1e-6);
  const y0 = Math.floor(cy - FOOT_H);
  const y1 = Math.floor(cy + FOOT_H - 1e-6);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solid(tx, ty)) return true;
  return false;
}

export type MoveResult = {
  p: Vec;
  /** Distance actually covered. */
  moved: number;
  /** The solid tile the player pushed against, if any (used to open a sealed gate's message). */
  hit: Vec | null;
};

/**
 * Moves the feet box by `dir * dist`, one axis at a time, so a diagonal into a wall slides along it. Walking straight at a
 * corner that is slightly off a gap nudges the player sideways into the gap, which makes one-tile paths easy to enter.
 */
export function moveWithCollision(p: Vec, dir: Vec, dist: number, solid: (tx: number, ty: number) => boolean): MoveResult {
  let x = p.x;
  let y = p.y;
  let hit: Vec | null = null;
  const steps = Math.max(1, Math.ceil(dist / SUBSTEP));
  const sx = (dir.x * dist) / steps;
  const sy = (dir.y * dist) / steps;
  for (let i = 0; i < steps; i++) {
    if (sx !== 0) {
      if (!overlaps({ x: x + sx, y }, solid)) x += sx;
      else {
        hit ??= { x: Math.floor(x + 0.5 + Math.sign(sx) * (FOOT_W + Math.abs(sx) + 1e-6)), y: Math.round(y) };
        if (sy === 0) y = nudge(x, y, Math.sign(sx), 0, Math.abs(sx), solid);
      }
    }
    if (sy !== 0) {
      if (!overlaps({ x, y: y + sy }, solid)) y += sy;
      else {
        hit ??= { x: Math.round(x), y: Math.floor(y + 0.5 + Math.sign(sy) * (FOOT_H + Math.abs(sy) + 1e-6)) };
        if (sx === 0) x = nudge(y, x, Math.sign(sy), 1, Math.abs(sy), solid);
      }
    }
  }
  return { p: { x, y }, moved: Math.hypot(x - p.x, y - p.y), hit };
}

/**
 * Blocked while walking straight along one axis: if the tile ahead in the nearest lane is open, slide sideways toward that
 * lane's centre. `along` is the position on the blocked axis, `across` the one being nudged, `axis` 0 for x-motion, 1 for y.
 */
function nudge(along: number, across: number, sign: number, axis: 0 | 1, amount: number, solid: (tx: number, ty: number) => boolean): number {
  const lane = Math.round(across);
  const off = lane - across;
  if (off === 0 || Math.abs(off) > NUDGE_WINDOW) return across;
  const ahead = Math.round(along) + sign;
  const open = axis === 0 ? !solid(ahead, lane) : !solid(lane, ahead);
  if (!open) return across;
  const next = across + Math.sign(off) * Math.min(Math.abs(off), amount);
  const probe = axis === 0 ? { x: along, y: next } : { x: next, y: along };
  return overlaps(probe, solid) ? across : next;
}

/** The facing for a direction of travel: the stronger axis wins, and a tie keeps the current facing if it fits. */
export function facingFor(v: Vec, current: Dir): Dir {
  if (v.x === 0 && v.y === 0) return current;
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  if (Math.abs(ax - ay) < 1e-3) {
    const fits = (current === 'left' && v.x < 0) || (current === 'right' && v.x > 0) || (current === 'up' && v.y < 0) || (current === 'down' && v.y > 0);
    if (fits) return current;
  }
  return ax >= ay ? (v.x > 0 ? 'right' : 'left') : v.y > 0 ? 'down' : 'up';
}

/** Recent player positions, newest first, for the pet to walk along. */
export type Trail = Vec[];

/** Enough room for the pet's head and tail to clear the wizard while following. */
export const PET_TRAIL_GAP = 1.45;

/** Give the pet a real starting place so it does not slide onto the wizard while idle. */
export function seedPetTrail(p: Vec, behind: Dir = 'up'): Trail {
  const step = UNIT[behind];
  return [{ ...p }, { x: p.x + step.x * PET_TRAIL_GAP, y: p.y + step.y * PET_TRAIL_GAP }];
}

/** Adds the player's position to the trail when it has moved, and drops points far behind the pet. */
export function pushTrail(trail: Trail, p: Vec, keep = 4): Trail {
  const last = trail[0];
  if (last && Math.hypot(last.x - p.x, last.y - p.y) < 0.04) return trail;
  const next = [p, ...trail];
  let total = 0;
  for (let i = 1; i < next.length; i++) {
    total += Math.hypot(next[i].x - next[i - 1].x, next[i].y - next[i - 1].y);
    if (total > keep) return next.slice(0, i + 1);
  }
  return next;
}

/** The point `gap` tiles back along the trail: where the pet wants to be. */
export function trailPoint(trail: Trail, gap: number): Vec {
  if (trail.length === 0) return { x: 0, y: 0 };
  let left = gap;
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (seg >= left && seg > 0) return { x: a.x + ((b.x - a.x) * left) / seg, y: a.y + ((b.y - a.y) * left) / seg };
    left -= seg;
  }
  return trail[trail.length - 1];
}

/**
 * Eases the pet toward its spot on the trail. It closes most of the distance quickly (a framerate-independent exponential
 * ease) but never faster than `maxSpeed`, so it trots after the player instead of teleporting.
 */
export function followStep(pet: Vec, target: Vec, dt: number, maxSpeed: number, sharpness = 10): Vec {
  const dx = target.x - pet.x;
  const dy = target.y - pet.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-3) return target;
  const eased = dist * (1 - Math.exp(-sharpness * dt));
  const step = Math.min(eased, maxSpeed * dt, dist);
  return { x: pet.x + (dx / dist) * step, y: pet.y + (dy / dist) * step };
}
