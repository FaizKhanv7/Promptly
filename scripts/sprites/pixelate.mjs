// Turns a vector drawing into true pixel art. It renders at several times the
// target size, then each output pixel takes the most common palette colour in
// its block. Picking a colour instead of averaging keeps edges hard and
// outlines solid, with no in-between shades.
import { Resvg } from '@resvg/resvg-js';
import { RAMPS, rgba } from './palette.mjs';
import { encodePng } from './png.mjs';

// Resurrect 64 by Kerrie Lake, plus the few ramp colours above.
const PALETTE = [...new Set([
  '#2e222f', '#3e3546', '#625565', '#966c6c', '#ab947a', '#694f62', '#7f708a', '#9babb2', '#c7dcd0', '#ffffff',
  '#6e2727', '#b33831', '#ea4f36', '#f57d4a', '#ae2334', '#e83b3b', '#fb6b1d', '#f79617', '#f9c22b', '#7a3045',
  '#9e4539', '#cd683d', '#e6904e', '#fbb954', '#4c3e24', '#676633', '#a2a947', '#d5e04b', '#fbff86', '#165a4c',
  '#239063', '#1ebc73', '#91db69', '#cddf6c', '#313638', '#374e4a', '#547e64', '#92a984', '#b2ba90', '#0b5e65',
  '#0b8a8f', '#0eaf9b', '#30e1b9', '#8ff8e2', '#323353', '#484a77', '#4d65b4', '#4d9be6', '#8fd3ff', '#45293f',
  '#6b3e75', '#905ea9', '#a884f3', '#eaaded', '#753c54', '#a24b6f', '#cf657f', '#ed8099', '#831c5d', '#c32454',
  '#f04f78', '#f68181', '#fca790', '#fdcbb0', ...Object.values(RAMPS).flat(),
])].map(rgba);

const cache = new Map();

/** sRGB to Lab, where distance matches what eyes see, so greens stay green. */
function lab(r, g, b) {
  const lin = (v) => (v / 255 > 0.04045 ? ((v / 255 + 0.055) / 1.055) ** 2.4 : v / 255 / 12.92);
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)];
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / 0.95047);
  const y = f(0.2126 * lr + 0.7152 * lg + 0.0722 * lb);
  const z = f((0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const PALETTE_LAB = PALETTE.map(([r, g, b]) => lab(r, g, b));

/** Nearest palette index. Hue counts for more than brightness, so shading stays in its colour family. */
function nearest(r, g, b) {
  const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const [l, a, bb] = lab(r, g, b);
  let best = 0;
  let bestD = Infinity;
  PALETTE_LAB.forEach(([pl, pa, pb], i) => {
    const d = 0.6 * (l - pl) ** 2 + (a - pa) ** 2 + (bb - pb) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  cache.set(key, best);
  return best;
}

/** The closest palette colour to any hex colour, for shading computed from an item's colour. */
export function nearestHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = PALETTE[nearest(n >> 16, (n >> 8) & 255, n & 255)];
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Renders SVG text to a width x height PNG in the palette. `ss` is the oversampling. */
export function pixelate(svg, width, height, ss = 4) {
  const out = new Resvg(svg, { fitTo: { mode: 'width', value: width * ss }, shapeRendering: 2, font: { loadSystemFonts: false } }).render();
  const src = out.pixels;
  const w = out.width;
  const px = new Uint8Array(width * height * 4);
  const counts = new Map();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      counts.clear();
      let solid = 0;
      for (let j = 0; j < ss; j++) {
        for (let i = 0; i < ss; i++) {
          const o = ((y * ss + j) * w + x * ss + i) * 4;
          if (src[o + 3] < 128) continue;
          solid++;
          // Colours arrive premultiplied, but only soft edges are affected.
          const c = nearest(src[o], src[o + 1], src[o + 2]);
          counts.set(c, (counts.get(c) ?? 0) + 1);
        }
      }
      if (solid * 2 < ss * ss) continue;
      let top = 0;
      let topN = -1;
      for (const [c, n] of counts) if (n > topN) [top, topN] = [c, n];
      px.set(PALETTE[top], (y * width + x) * 4);
    }
  }
  return encodePng(width, height, px);
}
