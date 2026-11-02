import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { glowTexture } from '../labelKit';
import { CURVE, INSIDE_RANGE, ZONES } from '../path';

const MARKERS: { key: keyof typeof ZONES; label: string }[] = [
  { key: 'gate', label: 'Tokens' },
  { key: 'meaning', label: 'Meaning' },
  { key: 'attention', label: 'Attention' },
  { key: 'tower', label: 'Layers' },
  { key: 'predict', label: 'Prediction' },
  { key: 'generate', label: 'Generation' },
  { key: 'limits', label: 'Limits' },
];

// Stop 8: pull right back out. The route you flew lights up as a glowing
// trail through the AI, with every stop marked.
export default function RecapTrail({ active, reduced }: { active: boolean; reduced: boolean }) {
  const glow = useMemo(() => glowTexture(), []);
  const geo = useMemo(() => {
    const [a, b] = INSIDE_RANGE;
    const pts = Array.from({ length: 220 }, (_, i) => CURVE.getPoint(a + ((b - a) * i) / 219));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.35, 10, false);
  }, []);
  const tube = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);
  const grow = useRef(0);

  useFrame((_, d) => {
    grow.current += ((active ? 1 : 0) - grow.current) * Math.min(1, d * (reduced ? 20 : 0.6));
    const count = geo.index ? geo.index.count : 0;
    geo.setDrawRange(0, Math.floor(count * grow.current));
    if (group.current) group.current.visible = grow.current > 0.01;
  });

  return (
    <group ref={group} visible={false}>
      <mesh ref={tube} geometry={geo}>
        <meshBasicMaterial color="#26A75C" transparent opacity={0.85} />
      </mesh>
      {MARKERS.map((m) => {
        const p = ZONES[m.key];
        return (
          <group key={m.key} position={[p.x, p.y + 3, p.z]}>
            <sprite scale={[9, 9, 1]}>
              <spriteMaterial map={glow} color="#5ADC8C" transparent opacity={0.55} depthWrite={false} />
            </sprite>
            <mesh>
              <sphereGeometry args={[1.1, 24, 24]} />
              <meshBasicMaterial color="#1F8549" />
            </mesh>
            <Label3D text={m.label} height={2.6} position={[0, 3.6, 0]} billboard style={{ fg: '#241C18', bg: '#FFFFFF', border: '#CDEFD9', weight: 500, shadow: true }} />
          </group>
        );
      })}
    </group>
  );
}
