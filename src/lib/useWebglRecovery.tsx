import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useThree, type RootState } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';

// Browsers can drop a page's WebGL context at any time: after the laptop
// wakes from sleep, on a GPU reset, or when too many 3D canvases are open
// (Chrome then kills the oldest one). three.js doesn't come back from that on
// its own, so the scene just goes blank. This hook rebuilds the canvas with a
// fresh context instead. Spread `key` and `onCreated` onto the <Canvas>.
const MAX_REBUILDS = 3;
const WINDOW_MS = 60_000;

export function useWebglRecovery() {
  const [generation, setGeneration] = useState(0);
  const current = useRef<HTMLCanvasElement | null>(null);
  const rebuilds = useRef<number[]>([]);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      current.current = null;
    };
  }, []);

  const onCreated = useCallback((state: RootState) => {
    const canvas = state.gl.domElement;
    current.current = canvas;
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        // Ignore the loss three.js causes itself when a canvas is unmounted.
        if (!mounted.current || current.current !== canvas) return;
        event.preventDefault();
        const now = Date.now();
        rebuilds.current = rebuilds.current.filter((t) => now - t < WINDOW_MS);
        if (rebuilds.current.length >= MAX_REBUILDS) return;
        rebuilds.current.push(now);
        current.current = null;
        window.setTimeout(() => mounted.current && setGeneration((g) => g + 1), 200);
      },
      { once: true },
    );
  }, []);

  return { key: generation, onCreated };
}

/** Shows `fallback` instead of crashing when the device can't create a WebGL context at all. */
export class WebglBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    /* Rendered the fallback instead; nothing else to do. */
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Put inside any <Canvas>. react-three-fiber sometimes never applies its first
 * measured size to the canvas (it stays at the browser default 300×150, so
 * the scene looks missing). This applies the size itself whenever the canvas
 * and the measured size disagree.
 */
export function CanvasSizeGuard() {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    const fix = () => {
      const canvas = gl.domElement;
      if (size.width <= 0 || size.height <= 0) return;
      const ratio = dpr > 0 ? dpr : 1;
      if (Math.abs(canvas.width - Math.floor(size.width * ratio)) <= 1 && Math.abs(canvas.height - Math.floor(size.height * ratio)) <= 1) return;
      gl.setPixelRatio(ratio);
      gl.setSize(size.width, size.height, true);
      if ((camera as PerspectiveCamera).isPerspectiveCamera) {
        (camera as PerspectiveCamera).aspect = size.width / size.height;
        (camera as PerspectiveCamera).updateProjectionMatrix();
      }
      invalidate();
    };
    fix();
    // check again once things settle, in case the first size arrives late
    const t = window.setTimeout(fix, 250);
    return () => window.clearTimeout(t);
  }, [gl, size, dpr, camera, invalidate]);

  return null;
}

