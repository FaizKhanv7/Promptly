import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import AiCore, { type CoreMood } from './AiCore';
import StationCards from './StationCards';
import type { Shot } from './shots';

export type FrameListener = (camera: THREE.PerspectiveCamera, size: { width: number; height: number }) => void;

type Flight = {
  from: Shot;
  to: Shot;
  ctrl: THREE.Vector3;
  start: number;
  duration: number;
};

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Flies the camera between shots along a curve that swoops out and over the
// model, so changing chapter feels like travelling, not cutting.
function CameraRig({ shot, onFrame, reduced, onFlying }: { shot: Shot; onFrame: FrameListener; reduced: boolean; onFlying: (f: boolean) => void }) {
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  const size = useThree((s) => s.size);
  const flight = useRef<Flight | null>(null);
  const current = useRef<Shot>({ pos: shot.pos.clone(), look: shot.look.clone() });
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const flying = useRef(false);

  useEffect(() => {
    const from = { pos: current.current.pos.clone(), look: current.current.look.clone() };
    const dist = from.pos.distanceTo(shot.pos);
    if (dist < 0.001) return;
    const big = dist > 4;
    // Control point: halfway, pushed away from the model and up, for a swoop.
    const mid = from.pos.clone().add(shot.pos).multiplyScalar(0.5);
    const radial = new THREE.Vector3(mid.x, 0, mid.z);
    const r = Math.max(from.pos.length(), shot.pos.length());
    const ctrl = big
      ? radial.normalize().multiplyScalar(r * 1.25).add(new THREE.Vector3(0, mid.y + 3.2, 0))
      : mid;
    flight.current = {
      from,
      to: { pos: shot.pos.clone(), look: shot.look.clone() },
      ctrl,
      start: performance.now(),
      duration: reduced ? 1 : big ? 2600 : 1100,
    };
  }, [shot, reduced]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useFrame((state) => {
    const now = performance.now();
    const f = flight.current;
    let fovKick = 0;
    if (f) {
      const u = Math.min(1, (now - f.start) / f.duration);
      const e = easeInOut(u);
      const a = (1 - e) * (1 - e);
      const b = 2 * (1 - e) * e;
      const c = e * e;
      current.current.pos.set(
        a * f.from.pos.x + b * f.ctrl.x + c * f.to.pos.x,
        a * f.from.pos.y + b * f.ctrl.y + c * f.to.pos.y,
        a * f.from.pos.z + b * f.ctrl.z + c * f.to.pos.z,
      );
      current.current.look.lerpVectors(f.from.look, f.to.look, e);
      fovKick = Math.sin(u * Math.PI) * (f.duration > 2000 ? 9 : 2);
      if (u >= 1) flight.current = null;
    }
    const isFlying = Boolean(flight.current);
    if (isFlying !== flying.current) {
      flying.current = isFlying;
      onFlying(isFlying);
    }

    // Idle: a slow hover plus parallax from the mouse.
    const t = state.clock.elapsedTime;
    const p = pointer.current;
    p.sx += (p.x - p.sx) * 0.05;
    p.sy += (p.y - p.sy) * 0.05;
    const hover = reduced ? 0 : 1;
    camera.position.copy(current.current.pos);
    camera.position.x += (Math.sin(t * 0.35) * 0.18 + p.sx * 0.45) * hover;
    camera.position.y += (Math.cos(t * 0.28) * 0.14 - p.sy * 0.3) * hover;
    camera.lookAt(current.current.look);
    const fov = 46 + fovKick;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    onFrame(camera, size);
  });
  return null;
}

function Dust({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 2600;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const r = 6 + Math.pow(Math.random(), 0.7) * 34;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.6;
      pos[i * 3 + 2] = r * Math.cos(ph);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame((_, d) => {
    if (ref.current && !reduced) ref.current.rotation.y -= d * 0.01;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#7FBF97" size={0.07} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

export default function TourScene({
  shot,
  mood,
  station,
  onFrame,
  onFlying,
  reduced,
  cards,
  activeCard,
  showCards,
  aspect,
}: {
  cards: { chapter: number; title: string; short: string }[];
  activeCard: number;
  showCards: boolean;
  aspect: number;
  shot: Shot;
  mood: CoreMood;
  station: THREE.Vector3 | null;
  onFrame: FrameListener;
  onFlying: (f: boolean) => void;
  reduced: boolean;
}) {
  const stationRef = useRef<THREE.Vector3>(station ?? new THREE.Vector3());
  stationRef.current = station ?? new THREE.Vector3();
  return (
    <Canvas
      flat
      className="h-full w-full"
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: shot.pos.toArray(), fov: 46, near: 0.1, far: 200 }}
    >
      <fog attach="fog" args={['#FFFFFF', 22, 62]} />
      <CameraRig shot={shot} onFrame={onFrame} reduced={reduced} onFlying={onFlying} />
      <AiCore mood={{ ...mood, flow: station ? mood.flow : 'none' }} stationRef={stationRef} reduced={reduced} />
      <Dust reduced={reduced} />
      <StationCards cards={cards} active={activeCard} aspect={aspect} show={showCards} />
    </Canvas>
  );
}
