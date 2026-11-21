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
  flip?: boolean;
  /** Shown if the sprite isn't in the manifest or its PNG can't load. */
  fallback?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

// One <img> moved inside a clipped box. Animating its transform with steps()
// stays on the compositor, so sprites cost no repaints as they play.
export default function Sprite({ id, anim, frame, scale, flip = false, fallback = null, className, style }: SpriteProps) {
  const def = SPRITES[id];
  const [broken, setBroken] = useState(false);
  if (!def || broken || failed.has(def.src)) return <>{fallback}</>;

  const a = (anim && def.anims[anim]) || Object.values(def.anims)[0];
  const fw = def.frameW * scale;
  const fh = def.frameH * scale;
  const y = -a.row * fh;
  const playing = frame === undefined && a.frames > 1 && a.fps > 0;
  const x = playing ? 0 : -(frame ?? 0) * fw;

  return (
    <div className={className} style={{ width: fw, height: fh, overflow: 'hidden', transform: flip ? 'scaleX(-1)' : undefined, ...style }} aria-hidden="true">
      <img
        src={def.src}
        alt=""
        draggable={false}
        className={playing ? 'arena-sprite' : undefined}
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
          ...(playing
            ? ({
                '--sprite-x': `${-a.frames * fw}px`,
                '--sprite-y': `${y}px`,
                animationDuration: `${a.frames / a.fps}s`,
                animationTimingFunction: `steps(${a.frames})`,
              } as CSSProperties)
            : {}),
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
