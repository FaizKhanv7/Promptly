// Draws the customised wizard. Skin and hair are recoloured pixel by pixel from the chosen swatches, so the dark outlines and the shading
// stay as drawn, and everything is scaled afterwards by whole numbers with nearest-neighbour, so body, skin and hair share one pixel grid.
//
//  battle: one 128 x 171 canvas (scripts/wizard/build_wizard.py): the outfit with a bald head, a mask of its skin, and the wig.
//  world:  the walk sheets (scripts/wizard/walk_pipeline.py): 4 outfits x 3 views (facing you, away, to the right) x 4 walk frames, each
//          with its skin mask and six hair layers. The finished frames are brought down to map size and packed into a 4 x 3 sheet.

import { hairHex, hairStyleIndex, outfitIndex, skinHex, type WizardLook } from './look';
import meta from './wizardAssets.json';
import walk from './walkAssets.json';

export const CELL = meta.cell;           // 128
export const WIZ_H = meta.feetY + 1;      // 171: the canvas ends on the boots

// map size: each walk frame (117 x 180, boots on row 170) is shrunk by 2, so she keeps her face, hair and outfit detail. On the map she is drawn at
// 2/5 of the usual pixel size (1 / WORLD_UNIT), so she still stands as tall as the other map sprites.
export const WORLD_DIV = 2;
export const WORLD_UNIT = 5 / WORLD_DIV;
/** How big the map wizard is drawn next to the other map sprites (1 = the size of the old explorer). */
export const WORLD_SIZE = 0.72;
/** The same, inside the Library, whose tiles are drawn smaller: a bit bigger there so she is the same height on screen in both places. */
export const WORLD_SIZE_LIBRARY = 0.97;
const FEET = 171;                                                // rows 0..170 hold the character
export const WORLD_W = Math.ceil(walk.fw / WORLD_DIV);           // 59
export const WORLD_H = Math.ceil(FEET / WORLD_DIV);              // 57
const WORLD_X0 = 0;                                              // the walk frames are already centred on the body
const WORLD_Y0 = FEET - WORLD_H * WORLD_DIV;                     // block origin: the boots end on a block edge
export const WALK_FRAMES = walk.cols;                            // 4
export const WALK_VIEWS = walk.views;                            // 3: down, up, side

type Assets = { base: ImageData; skin: ImageData; wigs: ImageData };
type WalkAssets = { base: ImageData; skin: ImageData; hair: ImageData };
let assets: Promise<Assets> | null = null;
let walkAssets: Promise<WalkAssets> | null = null;

function loadImage(src: string): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);
      resolve(ctx.getImageData(0, 0, img.width, img.height));
    };
    img.onerror = reject;
    img.src = src;
  });
}

export function loadWizardAssets(): Promise<Assets> {
  if (!assets) {
    assets = Promise.all([loadImage('/assets/wizard/base.png'), loadImage('/assets/wizard/skin.png'), loadImage('/assets/wizard/wigs.png')]).then(([base, skin, wigs]) => ({ base, skin, wigs }));
    assets.catch(() => {
      assets = null;
    });
  }
  return assets;
}

function loadWalkAssets(): Promise<WalkAssets> {
  if (!walkAssets) {
    walkAssets = Promise.all([loadImage('/assets/wizard/walk-base.png'), loadImage('/assets/wizard/walk-skin.png'), loadImage('/assets/wizard/walk-hair.png')]).then(([base, skin, hair]) => ({ base, skin, hair }));
    walkAssets.catch(() => {
      walkAssets = null;
    });
  }
  return walkAssets;
}

const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)] as const;
const SKIN_REF = 205;   // the greys the skin and hair were drawn in
const HAIR_REF = 205;

function tintSkin(r: number, g: number, b: number, skin: readonly number[]) {
  const f = (r + g + b) / 3 / SKIN_REF;
  return [Math.min(255, skin[0] * f), Math.min(255, skin[1] * f), Math.min(255, skin[2] * f)];
}
function tintHair(r: number, g: number, b: number, hair: readonly number[]) {
  const f = Math.pow((r + g + b) / 3 / HAIR_REF, 0.92);
  return [Math.min(255, hair[0] * f), Math.min(255, hair[1] * f), Math.min(255, hair[2] * f)];
}

/** The cut-out removed some of the dark outline where it touched the black backdrop, leaving a pale fringe on the edge. This puts the outline
 *  back: any empty pixel that touches a light pixel gets the outline colour (edges that already have a dark outline are left alone). */
const OUTLINE = [28, 18, 38];
function addOutline(img: ImageData): ImageData {
  const { width: w, height: h, data } = img;
  const ring: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 0) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = (ny * w + nx) * 4;
        if (data[j + 3] > 0 && (data[j] + data[j + 1] + data[j + 2]) / 3 > 70) {
          ring.push((y * w + x) * 4);
          break;
        }
      }
    }
  }
  for (const i of ring) {
    data[i] = OUTLINE[0]; data[i + 1] = OUTLINE[1]; data[i + 2] = OUTLINE[2]; data[i + 3] = 255;
  }
  return img;
}

// ── battle ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function cellIndex(sheet: ImageData, cell: number, x: number, y: number) {
  return (y * sheet.width + cell * CELL + x) * 4;
}

export function composeWizard(a: Assets, look: WizardLook): ImageData {
  const out = new ImageData(CELL, WIZ_H);
  const o = outfitIndex(look.outfit);
  const w = hairStyleIndex(look.hairStyle);
  const skin = rgb(skinHex(look.skinTone));
  const hair = rgb(hairHex(look.hairColor));
  for (let y = 0; y < WIZ_H; y++) {
    for (let x = 0; x < CELL; x++) {
      const i = (y * CELL + x) * 4;
      const bi = cellIndex(a.base, o, x, y);
      if (a.base.data[bi + 3] > 0) {
        let [r, g, b] = [a.base.data[bi], a.base.data[bi + 1], a.base.data[bi + 2]];
        if (a.skin.data[cellIndex(a.skin, o, x, y) + 3] > 0) [r, g, b] = tintSkin(r, g, b, skin);
        out.data[i] = r; out.data[i + 1] = g; out.data[i + 2] = b; out.data[i + 3] = 255;
      }
      const wi = cellIndex(a.wigs, w, x, y);
      if (a.wigs.data[wi + 3] > 0) {
        const r = a.wigs.data[wi], g = a.wigs.data[wi + 1], b = a.wigs.data[wi + 2];
        const [nr, ng, nb] = (r + g + b) / 3 > 62 ? tintHair(r, g, b, hair) : [r, g, b];   // light pixels are hair; the dark outline stays
        out.data[i] = nr; out.data[i + 1] = ng; out.data[i + 2] = nb; out.data[i + 3] = 255;
      }
    }
  }
  return addOutline(out);
}

// ── world ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** One walk frame, recoloured, at half the supplied size. */
function composeWalkFrame(a: WalkAssets, look: WizardLook, view: number, col: number): ImageData {
  const { fw, fh } = walk;
  const out = new ImageData(fw, fh);
  const o = outfitIndex(look.outfit);
  const s = hairStyleIndex(look.hairStyle);
  const skin = rgb(skinHex(look.skinTone));
  const hair = rgb(hairHex(look.hairColor));
  const bRow = (o * walk.views + view) * fh;
  const hRow = (s * walk.views + view) * fh;
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      const i = (y * fw + x) * 4;
      const bi = ((bRow + y) * a.base.width + col * fw + x) * 4;
      if (a.base.data[bi + 3] > 0) {
        let [r, g, b] = [a.base.data[bi], a.base.data[bi + 1], a.base.data[bi + 2]];
        if (a.skin.data[bi + 3] > 0) [r, g, b] = tintSkin(r, g, b, skin);
        out.data[i] = r; out.data[i + 1] = g; out.data[i + 2] = b; out.data[i + 3] = 255;
      }
      const hi = ((hRow + y) * a.hair.width + col * fw + x) * 4;
      if (a.hair.data[hi + 3] > 0) {
        const r = a.hair.data[hi], g = a.hair.data[hi + 1], b = a.hair.data[hi + 2];
        const [nr, ng, nb] = (r + g + b) / 3 > 60 ? tintHair(r, g, b, hair) : [r, g, b];
        out.data[i] = nr; out.data[i + 1] = ng; out.data[i + 2] = nb; out.data[i + 3] = 255;
      }
    }
  }
  return addOutline(out);
}

/** Each 2 x 2 block of a frame becomes one map pixel. A block with a good share of dark outline pixels becomes outline; otherwise it takes the average of
 *  its light pixels only, so interiors stay clean and outlines stay crisp instead of everything turning to mud. Written into `dst` at (ox, oy). */
function shrinkInto(src: ImageData, dst: ImageData, ox: number, oy: number) {
  const k = WORLD_DIV;
  const { fw } = walk;
  for (let by = 0; by < WORLD_H; by++) {
    for (let bx = 0; bx < WORLD_W; bx++) {
      let solid = 0, dn = 0, ln = 0;
      let dr = 0, dg = 0, db = 0, lr = 0, lg = 0, lb = 0;
      for (let y = Math.max(0, by * k + WORLD_Y0); y < Math.min(FEET, by * k + WORLD_Y0 + k); y++) {
        for (let x = Math.max(0, bx * k + WORLD_X0); x < Math.min(fw, bx * k + WORLD_X0 + k); x++) {
          const i = (y * fw + x) * 4;
          if (src.data[i + 3] === 0) continue;
          solid++;
          const r = src.data[i], g = src.data[i + 1], b = src.data[i + 2];
          if ((r + g + b) / 3 < 70) { dn++; dr += r; dg += g; db += b; } else { ln++; lr += r; lg += g; lb += b; }
        }
      }
      if (solid < k * k * 0.4) continue;
      const j = ((oy + by) * dst.width + ox + bx) * 4;
      const useDark = dn >= Math.ceil((k * k) / 3) || ln === 0;
      const n = useDark ? dn : ln;
      dst.data[j] = (useDark ? dr : lr) / n; dst.data[j + 1] = (useDark ? dg : lg) / n; dst.data[j + 2] = (useDark ? db : lb) / n; dst.data[j + 3] = 255;
    }
  }
}

/** The map sprite sheet for a look: WALK_FRAMES columns x WALK_VIEWS rows (down, up, side), each WORLD_W x WORLD_H. */
export function composeWorldSheet(a: WalkAssets, look: WizardLook): ImageData {
  const sheet = new ImageData(WORLD_W * WALK_FRAMES, WORLD_H * WALK_VIEWS);
  for (let v = 0; v < WALK_VIEWS; v++) {
    for (let c = 0; c < WALK_FRAMES; c++) shrinkInto(composeWalkFrame(a, look, v, c), sheet, c * WORLD_W, v * WORLD_H);
  }
  return sheet;
}

export type WizardImage = { src: string; w: number; h: number };
export type WizardView = 'battle' | 'world' | 'sheet';
const cache = new Map<string, WizardImage>();

function toUrl(img: ImageData): string {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  c.getContext('2d')!.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

function crop(img: ImageData, x: number, y: number, w: number, h: number): ImageData {
  const out = new ImageData(w, h);
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) for (let c = 0; c < 4; c++) out.data[(yy * w + xx) * 4 + c] = img.data[((y + yy) * img.width + x + xx) * 4 + c];
  return out;
}

export const lookKey = (l: WizardLook) => `${l.hairStyle}|${l.hairColor}|${l.skinTone}|${l.outfit}`;

/** 'battle' = the full sprite, 'sheet' = the map walk sheet, 'world' = the map sprite standing still (first frame, facing you). Cached per look. */
export async function wizardImage(look: WizardLook, view: WizardView): Promise<WizardImage> {
  const key = `${view}:${lookKey(look)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const k = lookKey(look);
  if (view === 'battle') {
    const a = await loadWizardAssets();
    cache.set(`battle:${k}`, { src: toUrl(composeWizard(a, look)), w: CELL, h: WIZ_H });
  } else {
    const a = await loadWalkAssets();
    const sheet = composeWorldSheet(a, look);
    cache.set(`sheet:${k}`, { src: toUrl(sheet), w: sheet.width, h: sheet.height });
    cache.set(`world:${k}`, { src: toUrl(crop(sheet, 0, 0, WORLD_W, WORLD_H)), w: WORLD_W, h: WORLD_H });
  }
  return cache.get(key)!;
}

/** Already-composed image for a look, if it has been drawn before. */
export const cachedWizardImage = (look: WizardLook, view: WizardView) => cache.get(`${view}:${lookKey(look)}`);
