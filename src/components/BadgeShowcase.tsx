import { Suspense, useEffect, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Canvas } from '../lib/Canvas3D';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { BadgeGeometry } from './Badge3D';
import { BADGES } from '../data/badges';
import { prefersReducedMotion } from '../lib/motion';
import { CanvasSizeGuard } from '../lib/useWebglRecovery';

// The real badge models, the first few shown as earned.
const SHOWN = ['first-spark', 'fundamentals-master', 'toolsmith', 'ethics-advocate', 'world-explorer', 'full-circuit'];
const EARNED = 3;

function Row({ badges }: { badges: typeof BADGES }) {
  const viewport = useThree((s) => s.viewport);
  const aspect = viewport.width / viewport.height;
  // A row on wide screens, two rows of three on narrow ones. Each badge sits
  // in an equal column so it lines up with its label below the canvas.
  const perRow = aspect > 2.4 ? badges.length : Math.ceil(badges.length / 2);
  const rows = Math.ceil(badges.length / perRow);
  const colW = viewport.width / perRow;
  const rowH = viewport.height / rows;
  const scale = Math.min(colW, rowH) / 3.4;
  return (
    <>
      {badges.map((b, i) => {
        const col = i % perRow;
        const row = Math.floor(i / perRow);
        const x = -viewport.width / 2 + colW * (col + 0.5);
        const y = viewport.height / 2 - rowH * (row + 0.5);
        return (
          <group key={b.id} position={[x, y, 0]} scale={scale}>
            <pointLight position={[1.5, 1.5, 2]} intensity={0.9} color={b.color} distance={4} />
            <BadgeGeometry shape={b.shape} color={b.color} earned={i < EARNED} />
          </group>
        );
      })}
    </>
  );
}

/**
 * Promptly's actual 3D badges, spinning in one shared scene (one WebGL
 * context instead of one per badge), paused while off screen. With reduced
 * motion the canvas renders on demand, so the badges hold still.
 */
export default function BadgeShowcase() {
  const wrap = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [reduced] = useState(prefersReducedMotion);
  const badges = SHOWN.map((id) => BADGES.find((b) => b.id === id)).filter((b): b is (typeof BADGES)[number] => Boolean(b));

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <div ref={wrap} className="h-[300px] w-full sm:h-[200px] lg:h-[190px]" aria-hidden="true">
        <Canvas frameloop={onScreen && !reduced ? 'always' : 'demand'} dpr={[1, 1.5]} camera={{ position: [0, 0, 6.4], fov: 40 }} gl={{ antialias: true, alpha: true }}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 4, 5]} intensity={1.1} />
          <Suspense fallback={null}>
            <Row badges={badges} />
          </Suspense>
          {/* One glow pass for every badge, the same look as Badge3D. */}
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.8} luminanceThreshold={0.2} luminanceSmoothing={0.9} mipmapBlur height={200} />
          </EffectComposer>
          <CanvasSizeGuard />
        </Canvas>
      </div>
      <ul className="mt-2 grid grid-cols-3 gap-3 text-center sm:grid-cols-6">
        {badges.map((b, i) => (
          <li key={b.id}>
            <p className={`text-sm font-semibold ${i < EARNED ? 'text-[#241C18]' : 'text-[#8A8076]'}`}>{b.title}</p>
            <p className="text-[11px] text-[#6F635B]">{i < EARNED ? 'Earned' : 'Locked'}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
