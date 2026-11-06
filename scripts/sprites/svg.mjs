// A small kit for drawing smooth cartoon sprites as SVG: thick dark outlines,
// three-stop gradients and a soft highlight. Sprites are written as functions
// of a frame, so one drawing gives every animation frame.

export const INK = '#2a2030';
const n = (v) => Math.round(v * 10) / 10;

/** Collects gradients so each file defines them once, however many frames use them. */
export class Defs {
  constructor() {
    this.items = new Map();
  }
  add(key, body) {
    if (!this.items.has(key)) this.items.set(key, { id: `g${this.items.size}`, body });
    return `url(#${this.items.get(key).id})`;
  }
  /** Vertical gradient by default; angle in degrees, 0 is top to bottom. */
  lin(stops, angle = 0) {
    const a = (angle * Math.PI) / 180;
    const [x1, y1, x2, y2] = [0.5 - Math.sin(a) / 2, 0.5 - Math.cos(a) / 2, 0.5 + Math.sin(a) / 2, 0.5 + Math.cos(a) / 2].map(n2);
    return this.add(`l${stops}${angle}`, (id) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopTags(stops)}</linearGradient>`);
  }
  /** Radial gradient lit from the top left, for round bodies. */
  rad(stops, cx = 0.35, cy = 0.3, r = 0.85) {
    return this.add(`r${stops}${cx}${cy}${r}`, (id) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stopTags(stops)}</radialGradient>`);
  }
  toString() {
    return `<defs>${[...this.items.values()].map(({ id, body }) => body(id)).join('')}</defs>`;
  }
}
const n2 = (v) => Math.round(v * 100) / 100;
const stopTags = (stops) => stops.map((c, i) => `<stop offset="${n2(i / (stops.length - 1))}" stop-color="${c}"/>`).join('');

const line = (o) => {
  if (o.line === false) return 'stroke="none"';
  return `stroke="${o.stroke ?? INK}" stroke-width="${o.w ?? 7}" stroke-linejoin="round" stroke-linecap="round"`;
};
const extra = (o) => (o.opacity !== undefined ? ` opacity="${o.opacity}"` : '');

/** Smooth curve through points (Catmull-Rom), returned as path data. */
export function curve(pts, closed = true, tension = 0.5) {
  const p = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  const count = closed ? pts.length : pts.length - 1;
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 0; i < count; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const k = tension / 3 / 0.5;
    const c1 = [p1[0] + ((p2[0] - p0[0]) / 2) * k, p1[1] + ((p2[1] - p0[1]) / 2) * k];
    const c2 = [p2[0] - ((p3[0] - p1[0]) / 2) * k, p2[1] - ((p3[1] - p1[1]) / 2) * k];
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p2[0])} ${n(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

export const path = (d, fill, o = {}) => `<path d="${d}" fill="${fill}" ${line(o)}${extra(o)}/>`;
export const blob = (pts, fill, o = {}) => path(curve(pts), fill, o);
export const poly = (pts, fill, o = {}) => path(`M${pts.map((q) => `${n(q[0])} ${n(q[1])}`).join('L')}Z`, fill, o);
export const stroke = (pts, color, w = 7, o = {}) => path(curve(pts, false), 'none', { ...o, stroke: color, w });
export const ell = (cx, cy, rx, ry, fill, o = {}) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${line(o)}${extra(o)}${o.rotate ? ` transform="rotate(${o.rotate} ${n(cx)} ${n(cy)})"` : ''}/>`;
export const box = (x, y, w, h, r, fill, o = {}) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}" ${line(o)}${extra(o)}/>`;
export const group = (transform, body) => `<g transform="${transform}">${body}</g>`;

export const shadow = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, '#000', { line: false, opacity: 0.2 });
/** A soft shine along the lit side of a shape. */
export const shine = (pts, w = 8, opacity = 0.7) => stroke(pts, '#fff', w, { opacity });

/** Cartoon eye. look shifts the pupil; shut draws a hurt squint. */
export function eye(d, cx, cy, r, { look = [0, 0], shut = false, white = '#ffffff', pupil = INK, w = 5 } = {}) {
  if (shut) {
    const a = r * 0.7;
    return stroke([[cx - a, cy - a], [cx, cy], [cx - a, cy + a]], INK, w + 1) + stroke([[cx + a, cy - a], [cx, cy], [cx + a, cy + a]], INK, w + 1);
  }
  const ball = ell(cx, cy, r, r * 1.08, white, { w });
  const pr = r * 0.56;
  const px = cx + look[0] * r * 0.32;
  const py = cy + look[1] * r * 0.32;
  return ball + ell(px, py, pr, pr * 1.1, pupil, { line: false }) + ell(px - pr * 0.35, py - pr * 0.42, pr * 0.34, pr * 0.34, '#fff', { line: false });
}

/** Sharp crystal with a lit face. tip is relative to the base centre. */
export function crystal(d, x, y, w, h, colors, lean = 0) {
  const tip = [x + lean, y - h];
  return poly([[x - w, y], tip, [x + w, y]], d.lin(colors, 60), { w: 5 }) + poly([[x - w * 0.5, y - 3], [tip[0] - 1, tip[1] + h * 0.14], [x - 1, y - 3]], '#fff', { line: false, opacity: 0.45 });
}

/**
 * Wraps frames into one sheet. Each frame is a nested <svg>, which clips it,
 * so a limb can't bleed into the next frame.
 */
export function sheetSvg(defs, fw, fh, rows) {
  const cols = Math.max(...rows.map((r) => r.length));
  const W = fw * cols;
  const H = fh * rows.length;
  const body = rows.map((row, j) => row.map((f, i) => `<svg x="${i * fw}" y="${j * fh}" width="${fw}" height="${fh}" viewBox="0 0 ${fw} ${fh}">${f}</svg>`).join('')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${defs}${body}</svg>`;
}
