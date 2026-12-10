import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { SPRITES } from './manifest';
import { snapScale } from './scale';

// One shared clock decides which frame every playing sprite shows. It sets a single data attribute per change, so a sprite is never between frames
// (two fading layers can both be half-seen or both be blank for a tick, which reads as flicker), and it works out the frame from the time of day,
// so coming back to the tab picks up in the right place instead of the browser catching up on a backlog of animations.
type Playing = { el: HTMLElement; n: number; fps: number; phase: number; f: number };
const playing = new Set<Playing>();
let clockId = 0;
function tickSprites() {
  const t = performance.now() / 1000;
  for (const s of playing) {
    const f = Math.floor((t + s.phase) * s.fps) % s.n;
    if (f !== s.f) {
      s.f = f;
      s.el.dataset.f = String(f);
    }
  }
}
function watch(s: Playing) {
  playing.add(s);
  if (!clockId) clockId = window.setInterval(tickSprites, 30);
  tickSprites();
  return () => {
    playing.delete(s);
    if (playing.size === 0 && clockId) {
      window.clearInterval(clockId);
      clockId = 0;
    }
  };
}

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
  const framesRef = useRef<HTMLDivElement>(null);
  const anim0 = def && ((anim && def.anims[anim]) || Object.values(def.anims)[0]);
  const loops = !!anim0 && frame === undefined && anim0.frames > 1 && anim0.fps > 0;
  useEffect(() => {
    const el = framesRef.current;
    if (!loops || !el || !anim0) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    return watch({ el, n: anim0.frames, fps: anim0.fps, phase, f: -1 });
  }, [loops, anim0?.frames, anim0?.fps, phase]);
  if (!def || broken || failed.has(def.src)) return <>{fallback}</>;

  const a = (anim && def.anims[anim]) || Object.values(def.anims)[0];
  const fw = def.frameW * scale;
  const fh = def.frameH * scale;
  const y = -a.row * fh;
  const x = loops ? 0 : -(frame ?? 0) * fw;

  // A playing animation shows its frames one at a time, each in its own fixed layer that fades in for its slice of the loop. Sliding one sheet
  // past the window instead lands on a fractional pixel at most browser zoom levels, and the sprite jitters and flashes a sliver of its neighbour.
  if (loops) {
    const n = a.frames;
    return (
      <div ref={framesRef} className={`sp-frames ${className ?? ''}`} style={{ position: 'relative', width: fw, height: fh, overflow: 'hidden', transform: flip ? 'scaleX(-1)' : undefined, ...style }} aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className="sp-layer" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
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
