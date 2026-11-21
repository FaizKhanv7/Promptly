// Pre-rendered glowing dots for canvas particle effects. Drawing a cached
// sprite with drawImage costs a fraction of a per-particle shadowBlur, which
// makes the browser blur every single dot on every frame.

const cache = new Map<string, HTMLCanvasElement>();

/**
 * A square canvas holding one soft dot: a solid `color` core of `core` px
 * and, given a `halo` color, a glow fading out to the edge. Sized in device
 * pixels for `dpr`; draw it at `spriteSize(core, halo)` css px.
 */
export function glowSprite(color: string, core: number, halo: string | null, dpr: number): HTMLCanvasElement {
  const glow = Boolean(halo);
  const key = `${color}|${core}|${halo}|${dpr}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const cssSize = spriteSize(core, halo);
  const px = Math.max(2, Math.ceil(cssSize * dpr));
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = px / 2;
    const coreR = (core / 2) * dpr;
    if (glow && halo) {
      const g = ctx.createRadialGradient(c, c, coreR * 0.6, c, c, c);
      g.addColorStop(0, withAlpha(halo, 0.55));
      g.addColorStop(0.45, withAlpha(halo, 0.16));
      g.addColorStop(1, withAlpha(halo, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, px, px);
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c, c, coreR, 0, Math.PI * 2);
    ctx.fill();
  }
  if (cache.size > 64) cache.clear();
  cache.set(key, canvas);
  return canvas;
}

/** The css size to draw a sprite at, so its core comes out `core` px wide. */
export const spriteSize = (core: number, halo: string | null) => (halo ? core * 4 : core + 1);

/** `#rrggbb` or `rgb(r, g, b)` with an alpha. Anything else is returned unchanged. */
export function withAlpha(color: string, alpha: number): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (hex) {
    const n = parseInt(hex[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/i.exec(color.trim());
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
  return color;
}
