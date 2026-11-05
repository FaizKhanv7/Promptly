// Writes one upscaled image of the given frames, for checking art by eye.
import { writeFileSync } from 'node:fs';
import { Pix } from './canvas.mjs';

export function preview(path, items, { scale = 6, perRow = 10, gap = 2, bg = '#3e3546' } = {}) {
  const cw = Math.max(...items.map((i) => i.w)) + gap;
  const ch = Math.max(...items.map((i) => i.h)) + gap;
  const rows = Math.ceil(items.length / perRow);
  const out = new Pix(cw * perRow * scale, ch * rows * scale).rect(0, 0, cw * perRow * scale, ch * rows * scale, bg);
  items.forEach((item, n) => {
    const ox = (n % perRow) * cw;
    const oy = Math.floor(n / perRow) * ch;
    for (let y = 0; y < item.h; y++) {
      for (let x = 0; x < item.w; x++) {
        const c = item.get(x, y);
        if (c) out.rect((ox + x) * scale, (oy + y) * scale, scale, scale, c);
      }
    }
  });
  writeFileSync(path, out.toPng());
}
