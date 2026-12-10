// Synthetic 28×28 shape images for the CNN lab. Every training image is drawn
// fresh on a tiny canvas: a random shape, size, position, rotation and stroke
// width, plus a little noise. Pixel values run 0 (empty) to 1 (ink).

export const SIZE = 28;
export const CLASS_LABELS = ['Circle', 'Square', 'Triangle', 'Cross', 'Line'] as const;
export const NUM_CLASSES = CLASS_LABELS.length;

/** Small seeded random generator, so presets look the same every visit. */
export function mulberry32(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let canvas: HTMLCanvasElement | null = null;
function context() {
  canvas ??= document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

type ShapeOptions = {
  /** Draw it centred and a good size: used for the preset thumbnails. */
  tidy?: boolean;
  /** Uniform noise added to every pixel. */
  noise?: number;
};

export function renderShape(cls: number, rnd: () => number, { tidy = false, noise = 0.06 }: ShapeOptions = {}): Float32Array {
  const ctx = context();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const r = tidy ? 8.5 : 5 + rnd() * 6;
  const margin = r + 2;
  const cx = tidy ? SIZE / 2 : margin + rnd() * (SIZE - 2 * margin);
  const cy = tidy ? SIZE / 2 : margin + rnd() * (SIZE - 2 * margin);
  ctx.lineWidth = tidy ? 2.2 : 1.6 + rnd() * 1.3;
  const jitter = tidy ? 0 : 1;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  switch (cls) {
    case 0: // circle (sometimes a little squashed)
      ctx.ellipse(0, 0, r, r * (tidy ? 1 : 0.8 + rnd() * 0.3), rnd() * Math.PI, 0, Math.PI * 2);
      break;
    case 1: {
      // square, tilted a bit
      ctx.rotate((rnd() - 0.5) * 0.9 * jitter);
      const s = r * 0.85;
      ctx.rect(-s, -s, 2 * s, 2 * s);
      break;
    }
    case 2: {
      // triangle, any rotation
      ctx.rotate(tidy ? -Math.PI / 2 : rnd() * Math.PI * 2);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (rnd() - 0.5) * 0.25 * jitter;
        const rr = r * (1 + (rnd() - 0.5) * 0.15 * jitter);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      break;
    }
    case 3: {
      // an X
      ctx.rotate((rnd() - 0.5) * 0.6 * jitter);
      const s = r * 0.8;
      ctx.moveTo(-s, -s);
      ctx.lineTo(s, s);
      ctx.moveTo(s, -s);
      ctx.lineTo(-s, s);
      break;
    }
    default: {
      // a single straight line at any angle
      ctx.rotate(tidy ? Math.PI / 4 : rnd() * Math.PI);
      const len = Math.min(r * 1.5, 11);
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
    }
  }
  ctx.stroke();
  ctx.restore();

  const px = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const out = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < out.length; i++) {
    const v = px[i * 4] / 255 + (noise ? (rnd() - 0.5) * 2 * noise : 0);
    out[i] = Math.min(1, Math.max(0, v));
  }
  return out;
}

/** N images, classes in rotation, with one-hot labels. */
export function makeDataset(n: number, seed: number) {
  const rnd = mulberry32(seed);
  const xs = new Float32Array(n * SIZE * SIZE);
  const ys = new Float32Array(n * NUM_CLASSES);
  for (let i = 0; i < n; i++) {
    const cls = i % NUM_CLASSES;
    xs.set(renderShape(cls, rnd), i * SIZE * SIZE);
    ys[i * NUM_CLASSES + cls] = 1;
  }
  return { xs, ys };
}

/** One tidy example of each shape, for the preset thumbnails. */
export function presetShapes() {
  return CLASS_LABELS.map((_, cls) => renderShape(cls, mulberry32(11 + cls), { tidy: true, noise: 0 }));
}
