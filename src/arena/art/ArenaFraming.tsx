// Foreground framing for a battle arena: foliage, rocks, mushrooms and grass along the screen's edges, drawn as pixel art at the
// arena's own pixel size, so each fight reads as a clearing seen from slightly above. The centre stays open for the fighters.
// The arrangement is seeded by the drifter, so every drifter's clearing looks different even in the same region.

import { useEffect, useRef } from 'react';
import type { ArenaRegion } from '../world/region';

type Palette = { leaf: [string, string, string]; rock: [string, string]; cap: string; dot: string; grass: string };

const PALETTES: Record<ArenaRegion, Palette> = {
  waystation_deck: { leaf: ['#173b26', '#24583a', '#3f7d48'], rock: ['#5b5870', '#7d7a94'], cap: '#c4473a', dot: '#f6e7d0', grass: '#4f8f4a' },
  shardwood: { leaf: ['#1d2a44', '#2e4470', '#4d6db0'], rock: ['#4a4566', '#6f6894'], cap: '#9a5be0', dot: '#e8dcff', grass: '#4a6fa8' },
  lumen_flats: { leaf: ['#4a3a1c', '#7a6128', '#b4913c'], rock: ['#7d6a52', '#a68f70'], cap: '#e0a13a', dot: '#fff3cf', grass: '#b8a050' },
  ember_reach: { leaf: ['#2a1410', '#4d2418', '#7a3a1e'], rock: ['#3d2a28', '#5e413c'], cap: '#ff7a3a', dot: '#ffd9a0', grass: '#8a4a22' },
  the_breach: { leaf: ['#1b1030', '#33205a', '#55348a'], rock: ['#2e2840', '#4b4266'], cap: '#e04bd0', dot: '#ffd6f6', grass: '#5a3a8a' },
  frostspire: { leaf: ['#20384a', '#38607a', '#6f9fb8'], rock: ['#6a7c8e', '#9fb2c4'], cap: '#5fb8e8', dot: '#ffffff', grass: '#8fb8cc' },
  the_undercity: { leaf: ['#141a1c', '#232e30', '#3a4a4a'], rock: ['#343a40', '#525a62'], cap: '#4fd6a0', dot: '#d8fff0', grass: '#3d5a50' },
  the_sanctum: { leaf: ['#1e2418', '#334028', '#56683c'], rock: ['#6a6150', '#91866e'], cap: '#e6c24a', dot: '#fff6cf', grass: '#6c8a44' },
};

/** A small seeded random generator, so a drifter's clearing is the same every time. */
function rng(seedText: string) {
  let s = 2166136261;
  for (let i = 0; i < seedText.length; i++) s = Math.imul(s ^ seedText.charCodeAt(i), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507);
    s = Math.imul(s ^ (s >>> 13), 3266489909);
    return ((s ^= s >>> 16) >>> 0) / 4294967296;
  };
}

function disc(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  g.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}

/** A leafy clump: dark base, mid body, a lit top edge and a few leaf flecks. */
function bush(g: CanvasRenderingContext2D, x: number, y: number, r: number, p: Palette, rand: () => number) {
  const [dark, mid, lit] = p.leaf;
  const lobes = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < lobes; i++) disc(g, x + (i - (lobes - 1) / 2) * r * 0.9, y - rand() * r * 0.5, r, dark);
  for (let i = 0; i < lobes; i++) disc(g, x + (i - (lobes - 1) / 2) * r * 0.9, y - r * 0.25 - rand() * r * 0.4, r - 2, mid);
  for (let i = 0; i < lobes * 3; i++) {
    g.fillStyle = lit;
    g.fillRect(Math.round(x + (rand() - 0.5) * r * lobes), Math.round(y - r - rand() * r * 0.6), 2, 1);
  }
}

function rock(g: CanvasRenderingContext2D, x: number, y: number, w: number, p: Palette) {
  const h = Math.round(w * 0.6);
  g.fillStyle = '#1a1420';
  g.fillRect(x - 1, y - h, w + 2, h + 1);
  g.fillStyle = p.rock[0];
  g.fillRect(x, y - h + 1, w, h);
  g.fillStyle = p.rock[1];
  g.fillRect(x + 1, y - h + 1, w - 3, 2);
  g.fillRect(x + 1, y - h + 3, 2, h - 4);
}

function mushroom(g: CanvasRenderingContext2D, x: number, y: number, p: Palette) {
  g.fillStyle = '#efe2c8';
  g.fillRect(x, y - 4, 2, 4);
  g.fillStyle = '#1a1420';
  g.fillRect(x - 3, y - 7, 8, 3);
  g.fillStyle = p.cap;
  g.fillRect(x - 2, y - 7, 6, 2);
  g.fillRect(x - 3, y - 6, 8, 1);
  g.fillStyle = p.dot;
  g.fillRect(x - 1, y - 7, 1, 1);
  g.fillRect(x + 2, y - 6, 1, 1);
}

function blades(g: CanvasRenderingContext2D, x: number, y: number, n: number, p: Palette, rand: () => number) {
  for (let i = 0; i < n; i++) {
    const h = 3 + Math.floor(rand() * 5);
    g.fillStyle = i % 2 ? p.grass : p.leaf[1];
    g.fillRect(x + i * 2, y - h, 1, h);
  }
}

/** Leaves hanging into a top corner, as if the clearing were seen through the trees. */
function canopy(g: CanvasRenderingContext2D, fromLeft: boolean, w: number, p: Palette, rand: () => number) {
  const reach = Math.round(w * (0.16 + rand() * 0.08));
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const x = fromLeft ? t * reach : w - t * reach;
    const y = -4 + (1 - t) * 6 + rand() * 4;
    disc(g, x, y, Math.round(10 - t * 5), p.leaf[0]);
    disc(g, x + (fromLeft ? 1 : -1), y - 1, Math.round(8 - t * 4), p.leaf[1]);
  }
  // A few hanging fronds.
  for (let i = 0; i < 4; i++) {
    const x = fromLeft ? Math.round(rand() * reach * 0.8) : Math.round(w - rand() * reach * 0.8);
    const len = 6 + Math.floor(rand() * 10);
    g.fillStyle = p.leaf[0];
    g.fillRect(x, 4, 2, len);
    g.fillStyle = p.leaf[2];
    g.fillRect(x, 4 + len - 2, 2, 2);
  }
}

export function drawFraming(g: CanvasRenderingContext2D, w: number, h: number, region: ArenaRegion, seed: string) {
  const p = PALETTES[region] ?? PALETTES.waystation_deck;
  const rand = rng(`${region}:${seed}`);
  g.clearRect(0, 0, w, h);

  canopy(g, true, w, p, rand);
  canopy(g, false, w, p, rand);

  // The bottom edge: bushes at both sides, lower and sparser towards the middle so the clearing stays open.
  const base = h + 3;
  for (let x = -6; x < w + 12; x += 14 + Math.floor(rand() * 10)) {
    const fromEdge = Math.min(x, w - x) / (w / 2); // 0 at the edges, 1 in the middle
    if (fromEdge > 0.42 && rand() < 0.65) continue;
    const r = Math.round(10 - fromEdge * 6 + rand() * 4);
    bush(g, x, base, r, p, rand);
  }
  // Rocks, mushrooms and grass tufts in front, kept to the outer thirds.
  const side = () => (rand() < 0.5 ? rand() * w * 0.3 : w - rand() * w * 0.3);
  for (let i = 0; i < 3; i++) rock(g, Math.round(side()), h - 2 - Math.floor(rand() * 4), 7 + Math.floor(rand() * 7), p);
  for (let i = 0; i < 4; i++) mushroom(g, Math.round(side()), h - 3 - Math.floor(rand() * 5), p);
  for (let i = 0; i < 8; i++) blades(g, Math.round(side()), h - 1 - Math.floor(rand() * 6), 3 + Math.floor(rand() * 3), p, rand);
}

/**
 * The framing layer, sized to the screen in art pixels and scaled up by the same whole number as the arena painting, so its
 * pixels match the painting's.
 */
export default function ArenaFraming({ region, seed, scene, scale }: { region: ArenaRegion; seed: string; scene: { w: number; h: number }; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = Math.ceil(scene.w / scale);
  const h = Math.ceil(scene.h / scale);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    drawFraming(g, w, h, region, seed);
  }, [w, h, region, seed]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      className="pointer-events-none absolute left-0 top-0"
      style={{ width: w * scale, height: h * scale, imageRendering: 'pixelated' }}
      aria-hidden="true"
    />
  );
}
