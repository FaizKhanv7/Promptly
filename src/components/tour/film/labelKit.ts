import { useEffect, useState } from 'react';
import { translateText } from '../../../lib/pageTranslator';
import * as THREE from 'three';
import { UI_FONT } from '../../../lib/typography';
import { FILM } from './theme';

// Shared helpers for text and glow in the tour's 3D world.
// Crisp text that lives in the 3D world: drawn once to a canvas (in the
// site's fonts and the film's colors) and shown on a plane. Used for every word,
// token, number and caption inside the AI.

export type LabelStyle = {
  fg?: string;
  bg?: string;
  border?: string;
  weight?: number;
  /** Corner radius as a fraction of height (0.5 = pill). */
  radius?: number;
  padX?: number;
  padY?: number;
  shadow?: boolean;
  /** Letter spacing, in ems (negative pulls letters together, like the site's headings). */
  tracking?: number;
};

const PX = 72;
const cache = new Map<string, { texture: THREE.CanvasTexture; aspect: number }>();
let fontEpoch = 0;
const listeners = new Set<() => void>();
const redraw = () => {
  fontEpoch += 1;
  cache.clear();
  listeners.forEach((l) => l());
};
if (typeof document !== 'undefined' && document.fonts?.ready) document.fonts.ready.then(redraw);

/** The site's font right now: Figtree, or Lexend when the reading-friendly font is on. */
function siteFont() {
  if (typeof document === 'undefined') return UI_FONT;
  return getComputedStyle(document.documentElement).getPropertyValue('--font-ui').trim() || UI_FONT;
}

// A canvas draws with whatever font is ready at that moment, and the site's
// font loads each weight only when something first uses it. So each weight a
// label needs is asked for explicitly, and every label is redrawn once it arrives.
const requested = new Set<string>();
function ensureFont(font: string) {
  if (typeof document === 'undefined' || !document.fonts || requested.has(font)) return;
  requested.add(font);
  if (document.fonts.check(font)) return;
  document.fonts.load(font).then(redraw, () => undefined);
}

export function useFontEpoch() {
  const [epoch, setEpoch] = useState(fontEpoch);
  useEffect(() => {
    const l = () => setEpoch(fontEpoch);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return epoch;
}

export function labelTexture(english: string, style: LabelStyle = {}) {
  const text = translateText(english);
  const family = siteFont();
  const key = `${fontEpoch}|${family}|${text}|${JSON.stringify(style)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { fg = FILM.ink, bg, border, weight = 400, radius = 0.5, padX = bg ? 0.55 : 0.08, padY = bg ? 0.28 : 0.08, shadow = false, tracking = 0 } = style;
  const font = `${weight} ${PX}px ${family}`;
  ensureFont(font);
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  // Letter spacing, where the browser supports it on a canvas.
  const spaced = (ctx: CanvasRenderingContext2D) => {
    if (tracking && 'letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking * PX}px`;
  };
  g.font = font;
  spaced(g);
  const tw = Math.max(1, g.measureText(text || ' ').width);
  const shadowPad = shadow ? PX * 0.35 : 0;
  const w = Math.ceil(tw + PX * padX * 2 + shadowPad * 2);
  const h = Math.ceil(PX * (1 + padY * 2) + shadowPad * 2);
  c.width = w;
  c.height = h;
  g.font = font;
  spaced(g);
  if (bg || border) {
    const x = shadowPad;
    const y = shadowPad;
    const bw = w - shadowPad * 2;
    const bh = h - shadowPad * 2;
    const r = Math.min(bh * radius, bw / 2);
    g.beginPath();
    g.roundRect(x + 2, y + 2, bw - 4, bh - 4, r);
    if (shadow) {
      g.shadowColor = 'rgba(62,234,128,0.35)';
      g.shadowBlur = PX * 0.3;
      g.shadowOffsetY = PX * 0.08;
    }
    g.fillStyle = bg ?? 'rgba(255,255,255,0)';
    g.fill();
    g.shadowColor = 'transparent';
    if (border) {
      g.lineWidth = 4;
      g.strokeStyle = border;
      g.stroke();
    }
  }
  g.fillStyle = fg;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillText(text, w / 2, h / 2 + PX * 0.04);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  const out = { texture, aspect: w / h, padRatio: (PX * (1 + padY * 2)) / h };
  cache.set(key, out);
  return out;
}

/** World width a label will take at a given height (for laying out text). */
export function labelWidth(text: string, height: number, style?: LabelStyle) {
  return labelTexture(text, style).aspect * height;
}

/** A soft round glow sprite texture, tinted per use. */
let glowTex: THREE.CanvasTexture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

/** Ease helpers shared by the zones. */
export const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
export const easeInOut = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

