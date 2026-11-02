import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { glowTexture } from '../labelKit';
import { ZONES } from '../path';
import { applyTemperature, sampleIndex, type TourData } from '../../tourModel';

const BASE = -3.2;
const MAXH = 5.6;
const LOW = new THREE.Color('#CDEFD9');
const HIGH = new THREE.Color('#1F8549');

// Stop 5: prediction. Every candidate next word is a pillar whose height is
// its chance. Temperature reshapes them live; then a sampling orb bounces
// across the tops and lands on the word the model picks.
export default function PredictionFan({
  data,
  beat,
  active,
  reduced,
  temperature,
  rollKey,
  onPick,
}: {
  data: TourData;
  beat: number;
  active: boolean;
  reduced: boolean;
  temperature: number;
  rollKey: number;
  onPick: (word: string | null) => void;
}) {
  const dist = applyTemperature(data.candidates, beat >= 1 ? temperature : 1);
  const maxP = Math.max(...dist.map((d) => d.probability), 0.01);
  const n = dist.length;
  const xs = useMemo(() => dist.map((_, i) => (i - (n - 1) / 2) * 2.05), [n]); // eslint-disable-line react-hooks/exhaustive-deps
  const pillars = useRef<(THREE.Mesh | null)[]>([]);
  const tops = useRef<(THREE.Group | null)[]>([]);
  const orb = useRef<THREE.Group>(null);
  const heights = useRef<number[]>(dist.map(() => 0.1));
  const glow = useMemo(() => glowTexture(), []);
  const [picked, setPicked] = useState<number | null>(null);
  const hops = useRef<{ seq: number[]; times: number[]; start: number } | null>(null);
  const distRef = useRef(dist);
  distRef.current = dist;
  const sampling = active && beat >= 2;

  useEffect(() => {
    if (!sampling) {
      setPicked(null);
      onPick(null);
      hops.current = null;
      return;
    }
    const final = sampleIndex(distRef.current);
    const steps = 12 + ((final - (12 % n) + n) % n);
    const seq = Array.from({ length: steps + 1 }, (_, s) => s % n);
    let acc = 0;
    const times = seq.map((_, s) => (acc += 0.12 + s * s * 0.004));
    hops.current = { seq, times, start: performance.now() };
    setPicked(null);
    onPick(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampling, rollKey]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    dist.forEach((c, i) => {
      const target = active ? 0.35 + (c.probability / maxP) * MAXH : 0.2;
      heights.current[i] += (target - heights.current[i]) * (reduced ? 1 : 0.08);
      const h = heights.current[i];
      const m = pillars.current[i];
      if (m) {
        m.scale.y = h;
        m.position.y = BASE + h / 2;
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.color.copy(LOW).lerp(HIGH, c.probability / maxP);
        if (picked === i) mat.color.set('#26A75C');
        mat.opacity = picked !== null && picked !== i ? 0.45 : 1;
      }
      const tp = tops.current[i];
      if (tp) tp.position.y = BASE + h + 0.75;
    });
    const o = orb.current;
    const hp = hops.current;
    if (o) {
      o.visible = Boolean(hp) || picked !== null;
      if (hp) {
        const el = reduced ? Infinity : (performance.now() - hp.start) / 1000;
        let s = hp.times.findIndex((tt) => tt > el);
        if (s === -1) {
          s = hp.seq.length - 1;
          const fin = hp.seq[s];
          if (picked !== fin) {
            setPicked(fin);
            onPick(distRef.current[fin].token.trim());
          }
          o.position.set(xs[fin], BASE + heights.current[fin] + 0.5 + Math.sin(time * 3) * 0.08, 0);
        } else {
          const prev = s === 0 ? hp.seq[0] : hp.seq[s - 1];
          const cur = hp.seq[s];
          const t0 = s === 0 ? 0 : hp.times[s - 1];
          const k = Math.min(1, (el - t0) / (hp.times[s] - t0));
          const x = xs[prev] + (xs[cur] - xs[prev]) * k;
          const y0 = BASE + heights.current[prev] + 0.5;
          const y1 = BASE + heights.current[cur] + 0.5;
          o.position.set(x, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 1.4, 0);
        }
      }
    }
  });

  const tail = data.tokens.slice(-5).map((t) => t.text).join('').trim();
  const pickedWord = picked !== null ? dist[picked].token.trim() : '?';

  return (
    <group position={ZONES.predict}>
      <Label3D
        key={pickedWord}
        text={`${data.tokens.length > 5 ? '…' : ''}${tail}${data.replySource === 'curated' ? '  →  AI:' : ''}  ${pickedWord}`}
        height={0.62}
        position={[0, 4.4, -1.5]}
        style={{ fg: '#241C18', bg: '#FFFFFF', border: picked !== null ? '#8BE3AE' : '#E5E7EB', weight: 400, shadow: true }}
      />
      {dist.map((c, i) => (
        <group key={c.token} position={[xs[i], 0, -Math.abs(i - (n - 1) / 2) * 0.35]}>
          <mesh
            ref={(el) => {
              pillars.current[i] = el;
            }}
          >
            <boxGeometry args={[1.25, 1, 1.25]} />
            <meshStandardMaterial transparent roughness={0.45} />
          </mesh>
          <mesh position={[0, BASE - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.05, 32]} />
            <meshBasicMaterial color="#E3F3E9" />
          </mesh>
          <group
            ref={(el) => {
              tops.current[i] = el;
            }}
          >
            <Label3D text={c.token.trim()} height={0.62} billboard style={{ fg: picked === i ? '#FFFFFF' : '#241C18', bg: picked === i ? '#26A75C' : undefined, weight: picked === i ? 500 : 400 }} />
            <Label3D text={`${(c.probability * 100).toFixed(1)}%`} height={0.36} position={[0, -0.55, 0]} billboard style={{ fg: '#63564A', weight: 500 }} />
          </group>
        </group>
      ))}
      <group ref={orb} visible={false}>
        <mesh>
          <sphereGeometry args={[0.32, 24, 24]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#5ADC8C" emissiveIntensity={0.8} />
        </mesh>
        <sprite scale={[2.2, 2.2, 1]}>
          <spriteMaterial map={glow} color="#5ADC8C" transparent opacity={0.7} depthWrite={false} />
        </sprite>
      </group>
      {data.replySource === 'tiny-model' && active && (
        <Label3D text="Live from a tiny model trained on a few classic novels" height={0.36} position={[0, BASE - 1, 1]} style={{ fg: '#9C8E80', weight: 400 }} />
      )}
    </group>
  );
}
