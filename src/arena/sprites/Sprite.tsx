import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { SPRITES } from './manifest';
import { snapScale } from './scale';

// Sheets that failed to load, so later mounts go straight to the fallback.
const failed = new Set<string>();

type SpriteProps = {
  id: string;
  /** Animation name. Defaults to the sheet's first row. */
  anim?: string;
  /** Holds one frame instead of playing the animation. */
  frame?: number;
  scale: number;
  /** Starts a playing animation this many seconds into its loop, so a row of identical sprites doesn't move in step. */
  phase?: number;
  flip?: boolean;
  /** Shown if the sprite isn't in the manifest or its PNG can't load. */
  fallback?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

// One <img> moved inside a clipped box. Animating its transform with steps()
// stays on the compositor, so sprites cost no repaints as they play.
export default function Sprite({ id, anim, frame, scale, phase = 0, flip = false, fallback = null, className, style }: SpriteProps) {
  const def = SPRITES[id];
  const [broken, setBroken] = useState(false);
  if (!def || broken || failed.has(def.src)) return <>{fallback}</>;

  const a = (anim && def.anims[anim]) || Object.values(def.anims)[0];
  const fw = def.frameW * scale;
  const fh = def.frameH * scale;
  const y = -a.row * fh;
  const playing = frame === undefined && a.frames > 1 && a.fps > 0;
  const x = playing ? 0 : -(frame ?? 0) * fw;

  // A playing animation shows its frames one at a time, each in its own fixed layer that fades in for its slice of the loop. Sliding one sheet
  // past the window instead lands on a fractional pixel at most browser zoom levels, and the sprite jitters and flashes a sliver of its neighbour.
  if (playing) {
    const n = a.frames;
    const loop = n / a.fps;
    return (
      <div className={className} style={{ position: 'relative', width: fw, height: fh, overflow: 'hidden', transform: flip ? 'scaleX(-1)' : undefined, ...style }} aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className={`sp-layer spv-${n}`} style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: i === 0 ? 1 : 0, animationDuration: `${loop}s`, animationDelay: `${-(loop - (i * loop) / n + phase)}s` }}>
            <img
              src={def.src}
              alt=""
              draggable={false}
              onError={() => {
                failed.add(def.src);
                setBroken(true);
              }}
              style={{ display: 'block', maxWidth: 'none', imageRendering: 'pixelated', width: def.sheetW * scale, height: def.sheetH * scale, transform: `translate3d(${-i * fw}px, ${y}px, 0)` }}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={className} style={{ width: fw, height: fh, overflow: 'hidden', transform: flip ? 'scaleX(-1)' : undefined, ...style }} aria-hidden="true">
      <img
        src={def.src}
        alt=""
        draggable={false}
        onError={() => {
          failed.add(def.src);
          setBroken(true);
        }}
        style={{
          display: 'block',
          maxWidth: 'none',
          imageRendering: 'pixelated',
          width: def.sheetW * scale,
          height: def.sheetH * scale,
          transform: `translate3d(${x}px, ${y}px, 0)`,
        }}
      />
    </div>
  );
}

type FitProps = Omit<SpriteProps, 'scale'> & {
  width: number;
  height?: number;
  /** Exact pixel scale. Without it, the nearest whole scale that fits the box. */
  pixelScale?: number;
  /** What a screen reader hears, since the sprite itself is hidden from it. */
  label?: string;
};

/** A sprite centered on the floor of a fixed box, for callers that lay out by size. */
export function SpriteFit({ id, width, height, pixelScale, fallback, label, ...rest }: FitProps) {
  const def = SPRITES[id];
  if (!def) return <>{fallback}</>;
  const h = height ?? width;
  const scale = pixelScale ?? snapScale(Math.min(width / def.frameW, h / def.frameH), 1);
  return (
    <div role={label ? 'img' : undefined} aria-label={label} style={{ width, height: h, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <Sprite id={id} scale={scale} fallback={fallback} {...rest} style={{ flexShrink: 0, ...rest.style }} />
    </div>
  );
}
