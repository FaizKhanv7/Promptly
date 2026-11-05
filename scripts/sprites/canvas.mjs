// A tiny pixel painter. Colours are hex strings from ./palette.mjs and there
// is no anti-aliasing: every operation writes hard pixels, so sprites stay
// clean at any integer scale.
import { RAMPS, rgba } from './palette.mjs';
import { encodePng } from './png.mjs';

export const OUTLINE = RAMPS.ink[0];

export class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
  }
  get(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.px[y * this.w + x];
  }
  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
    return this;
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, c);
      }
    }
    return this;
  }
  /** Filled polygon from [x, y] points. */
  poly(points, c) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const hits = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if (ay <= y + 0.5 !== by <= y + 0.5) hits.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) {
        for (let x = Math.ceil(hits[i] - 0.5); x <= Math.floor(hits[i + 1] - 0.5); x++) this.set(x, y, c);
      }
    }
    return this;
  }
  /**
   * A lit ball: each pixel picks a colour from the ramp by how much it faces
   * the light (top-left), with checker dithering between bands.
   */
  ball(cx, cy, rx, ry, ramp, { lx = -0.55, ly = -0.65, bias = 0 } = {}) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        const nz = Math.sqrt(1 - d);
        const lit = Math.max(0, nx * lx + ny * ly + nz * 0.55) / 1.05 + bias;
        const pos = lit * (ramp.length - 1);
        const band = Math.floor(pos);
        const dither = pos - band > 0.5 && (x + y) % 2 === 0 ? 1 : 0;
        this.set(x, y, ramp[Math.min(ramp.length - 1, Math.max(0, band + dither))]);
      }
    }
    return this;
  }
  /** Stamps another image, skipping its transparent pixels. */
  blit(src, ox = 0, oy = 0, { flip = false } = {}) {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const c = src.get(flip ? src.w - 1 - x : x, y);
        if (c) this.set(ox + x, oy + y, c);
      }
    }
    return this;
  }
  /** A 1px dark line around everything drawn so far. Runs last on a sprite. */
  outline(c = OUTLINE) {
    const edge = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) edge.push([x, y]);
      }
    }
    for (const [x, y] of edge) this.set(x, y, c);
    return this;
  }
  toPng() {
    const rgbaPx = new Uint8Array(this.w * this.h * 4);
    this.px.forEach((c, i) => {
      if (c) rgbaPx.set(rgba(c), i * 4);
    });
    return encodePng(this.w, this.h, rgbaPx);
  }
}

/** Seeded noise, so regenerating the art gives identical pixels. */
export function noise(x, y, s = 0) {
  let n = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(s + 1, 982451653);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** Packs equal-size frames into a sheet. `rows` is an array of arrays of Pix. */
export function sheet(rows) {
  const fw = rows[0][0].w;
  const fh = rows[0][0].h;
  const cols = Math.max(...rows.map((r) => r.length));
  const out = new Pix(fw * cols, fh * rows.length);
  rows.forEach((row, j) => row.forEach((frame, i) => out.blit(frame, i * fw, j * fh)));
  return out;
}
