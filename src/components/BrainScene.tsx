import { Suspense, useEffect, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Canvas } from '../lib/Canvas3D';
import { Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import Brain from './Brain';
import { useAccessibility } from '../context/AccessibilityContext';
import { useWebglRecovery, WebglBoundary, CanvasSizeGuard } from '../lib/useWebglRecovery';

const BRAIN_GREEN = '#3EEA80';

// On wide screens the brain sits at about 70% of the width, clear of the
// headline on the left. (The "AI" particle text in Home is padded to the same
// spot.) Narrow screens keep it centered behind the copy.
function Staging() {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const wide = useThree((s) => s.size.width >= 1024);
  const x = wide ? 1.28 * aspect : 0;
  return (
    <>
      <pointLight position={[x + 5, 5, 5]} intensity={1} color={BRAIN_GREEN} />
      <group position={[x, 0, 0]}>
        <Brain />
        <Sparkles count={80} scale={[9, 7, 9]} size={2} speed={0.3} color={BRAIN_GREEN} opacity={0.6} />
      </group>
    </>
  );
}

export default function BrainScene() {
  // Dark mode inverts the page and then inverts canvases back. The brain's
  // additive glow on a transparent canvas does not survive that round trip
  // (it all but disappeared), so in dark mode the brain gets the black
  // background it was designed on, which matches the inverted page exactly.
  const { lightMode } = useAccessibility();
  // rebuilds the canvas if the browser drops its WebGL context (sleep, GPU reset, too many 3D canvases)
  const recovery = useWebglRecovery();

  // The brain only renders while the hero is on screen. Before this it kept
  // drawing (bloom pass included) behind the whole page, which was the main
  // cause of lag while scrolling the rest of the landing page.
  const wrap = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrap} className="w-full h-full">
      <WebglBoundary fallback={<div className="h-full w-full bg-[radial-gradient(40%_45%_at_70%_50%,rgba(62,234,128,0.35),transparent_70%)]" aria-hidden="true" />}>
      <Canvas
        key={recovery.key}
        onCreated={recovery.onCreated}
        className="w-full h-full"
        camera={{ position: [0, 0, 7.2], fov: 48 }}
        frameloop={onScreen ? 'always' : 'demand'}
        // Capped at 1: on a retina/high-DPI display this is the difference
        // between rendering ~1x and ~2.25x the pixel count for every pass,
        // including the bloom pass below.
        dpr={1}
        gl={{ antialias: true, alpha: true }}
      >
        {!lightMode && <color attach="background" args={['#000000']} />}
        <ambientLight intensity={0.25} />

        <Suspense fallback={null}>
          <Staging />
        </Suspense>

        <EffectComposer multisampling={0}>
          {/* height caps the internal blur-pass resolution rather than the
              full canvas resolution: bloom's blur doesn't need full-res
              input, so this cuts its fill-rate cost substantially with no
              visible difference in a soft glow effect like this one. */}
          <Bloom intensity={0.9} luminanceThreshold={0.15} luminanceSmoothing={0.9} mipmapBlur height={240} />
        </EffectComposer>
        <CanvasSizeGuard />
      </Canvas>
      </WebglBoundary>
    </div>
  );
}
