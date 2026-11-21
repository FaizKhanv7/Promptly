import { useEffect, useRef } from 'react';
import { Canvas as FiberCanvas, type CanvasProps } from '@react-three/fiber';

// Drop-in replacement for react-three-fiber's <Canvas>.
//
// Why: the Canvas only starts once react-use-measure reports its container's
// size, and that library drops a measurement that arrives before its own
// component has finished mounting. When that race is lost (it depends on
// timing, so it happens only sometimes), the size is never reported again on a
// page that doesn't resize. The scene never starts and the canvas sits at the
// browser default 300×150: the brain "doesn't render".
//
// Fix: shortly after mounting, if the canvas is still at that default size,
// dispatch a resize event, which makes react-use-measure measure again.
const DEFAULT_W = 300;
const DEFAULT_H = 150;

export function Canvas(props: CanvasProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const kick = () => {
      const el = box.current;
      const canvas = el?.querySelector('canvas');
      if (!el || !canvas) return;
      const parent = canvas.parentElement;
      const hasRoom = parent ? parent.clientWidth > 0 && parent.clientHeight > 0 : false;
      if (hasRoom && canvas.width === DEFAULT_W && canvas.height === DEFAULT_H) window.dispatchEvent(new Event('resize'));
    };
    const timers = [50, 250, 800, 2000].map((ms) => window.setTimeout(kick, ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  return (
    <div ref={box} style={{ display: 'contents' }}>
      <FiberCanvas {...props} />
    </div>
  );
}
