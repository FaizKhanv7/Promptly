import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CURVE, lookAt } from './path';

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const LAST = CURVE.points.length - 1;

type Props = {
  /** Curve parameter to travel to. */
  t: number;
  /** Shift the picture so sights land in the open part of the screen (fractions of width/height). */
  frame: { x: number; y: number };
  reduced: boolean;
  onFlying: (flying: boolean) => void;
};

// Rides the camera along the tour's curve. Moving between beats is a short
// glide; moving between chapters is a real journey through the AI, the
// camera looking ahead down the route and the field of view widening with
// speed, then settling on the next sight.
export default function CameraRide({ t, frame, reduced, onFlying }: Props) {
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  const cur = useRef(t);
  const flight = useRef<{ from: number; to: number; start: number; dur: number } | null>(null);
  const flying = useRef(false);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const tmp = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3(), ahead: new THREE.Vector3() });

  useEffect(() => {
    if (Math.abs(t - cur.current) < 1e-5) return;
    const hops = Math.abs(t - cur.current) * LAST;
    flight.current = {
      from: cur.current,
      to: t,
      start: performance.now(),
      dur: reduced ? 350 : Math.min(6500, Math.max(1100, 900 + hops * 850)),
    };
  }, [t, reduced]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useFrame((state) => {
    const f = flight.current;
    let speed = 0;
    if (f) {
      const u = Math.min(1, (performance.now() - f.start) / f.dur);
      cur.current = f.from + (f.to - f.from) * easeInOut(u);
      speed = Math.sin(u * Math.PI) * Math.min(1, Math.abs(f.to - f.from) * LAST * 0.5);
      if (u >= 1) flight.current = null;
    }
    const isFlying = Boolean(flight.current);
    if (isFlying !== flying.current) {
      flying.current = isFlying;
      onFlying(isFlying);
    }

    const { pos, look, ahead } = tmp.current;
    CURVE.getPoint(Math.min(1, Math.max(0, cur.current)), pos);
    look.copy(lookAt(cur.current));
    // While travelling, look down the road ahead.
    if (speed > 0.001 && f) {
      const dir = Math.sign(f.to - f.from);
      CURVE.getPoint(Math.min(1, Math.max(0, cur.current + dir * 0.018)), ahead);
      look.lerp(ahead, Math.min(0.85, speed));
    }

    // Portrait screens are narrow: step back from each sight so all of it fits.
    const aspect = state.size.width / Math.max(1, state.size.height);
    if (aspect < 1) {
      const back = 1 / Math.pow(aspect, 0.75);
      pos.sub(look).multiplyScalar(back).add(look);
    }

    const time = state.clock.elapsedTime;
    const p = pointer.current;
    p.sx += (p.x - p.sx) * 0.05;
    p.sy += (p.y - p.sy) * 0.05;
    const hover = reduced ? 0 : 1 - speed;
    camera.position.copy(pos);
    camera.position.x += (Math.sin(time * 0.35) * 0.16 + p.sx * 0.5) * hover;
    camera.position.y += (Math.cos(time * 0.28) * 0.12 - p.sy * 0.35) * hover;
    camera.lookAt(look);
    const fov = 50 + speed * 14;
    const { width, height } = state.size;
    const ox = Math.round(-frame.x * width);
    const oy = Math.round(frame.y * height);
    const view = camera.view;
    const offsetChanged = !view || view.offsetX !== ox || view.offsetY !== oy || view.fullWidth !== width || view.fullHeight !== height;
    if (offsetChanged) camera.setViewOffset(width, height, ox, oy, width, height);
    if (offsetChanged || Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
