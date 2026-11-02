import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { easeOut, glowTexture, useSince } from '../labelKit';
import { ZONES } from '../path';

const SIZE = 18;
const height = (x: number, z: number) => 0.04 * ((x - 1.5) ** 2 + (z + 1.2) ** 2) + 0.55 * Math.sin(x * 0.7) * Math.cos(z * 0.6) - 1.8;
const grad = (x: number, z: number) => {
  const e = 0.01;
  return [(height(x + e, z) - height(x - e, z)) / (2 * e), (height(x, z + e) - height(x, z - e)) / (2 * e)];
};

// The ball's path: plain gradient descent from a high corner of the landscape.
const DESCENT = (() => {
  const pts: THREE.Vector3[] = [];
  let x = -7.2;
  let z = 6.6;
  for (let i = 0; i < 160; i += 1) {
    pts.push(new THREE.Vector3(x, height(x, z) + 0.45, z));
    const [gx, gz] = grad(x, z);
    x -= gx * 1.1;
    z -= gz * 1.1;
  }
  return pts;
})();

const DRILLS = [
  { text: 'The sky is', guesses: ['loud', 'green', 'blue'] },
  { text: 'Once upon a', guesses: ['carrot', 'mountain', 'time'] },
];

const FAKE = 'The 2031 World Cup was won by Brazil , who beat France 2–1 in a thrilling final'.split(' ');

// Stop 7: where it learned, and where it slips. Training is a ball rolling
// down an error landscape; a hallucination is a confident trail of words
// heading off into the fog, toward nothing real.
export default function LimitsZone({ beat, active, reduced }: { beat: number; active: boolean; reduced: boolean }) {
  const glow = useMemo(() => glowTexture(), []);
  const ball = useRef<THREE.Group>(null);
  const fakes = useRef<(THREE.Group | null)[]>([]);
  const warning = useRef<THREE.Group>(null);
  const since = useSince([active, beat]);
  const halluc = active && beat >= 2;
  const [drill, setDrill] = useState({ d: 0, g: 0 });

  useEffect(() => {
    if (!active || halluc) return;
    const id = window.setInterval(() => {
      setDrill(({ d, g }) => (g < 2 ? { d, g: g + 1 } : { d: (d + 1) % DRILLS.length, g: 0 }));
    }, 1100);
    return () => window.clearInterval(id);
  }, [active, halluc]);

  const terrain = useMemo(() => {
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, 90, 90);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const lo = new THREE.Color('#26A75C');
    const hi = new THREE.Color('#E3F8EB');
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < pos.count; i += 1) {
      const y = height(pos.getX(i), pos.getZ(i));
      pos.setY(i, y);
      min = Math.min(min, y);
      max = Math.max(max, y);
    }
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      c.copy(lo).lerp(hi, (pos.getY(i) - min) / (max - min));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const trailGeo = useMemo(() => new THREE.BufferGeometry().setFromPoints(DESCENT), []);
  const trailLine = useMemo(() => new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#1F8549' })), [trailGeo]);

  const fakePath = useMemo(
    () => FAKE.map((_, i) => new THREE.Vector3(4 + i * 1.6, 5 + Math.sin(i * 0.6) * 0.35, -9 - i * 2.2)),
    [],
  );

  useFrame(() => {
    const t = since();
    const k = reduced ? 1 : ((t % 7) / 6) * 1;
    const idx = Math.min(DESCENT.length - 1, Math.floor(easeOut(Math.min(1, k)) * (DESCENT.length - 1)));
    if (ball.current) ball.current.position.copy(DESCENT[idx]);
    trailGeo.setDrawRange(0, idx + 1);
    fakes.current.forEach((g, i) => {
      if (!g) return;
      const show = halluc && (reduced || t > 0.4 + i * 0.22);
      g.visible = show;
      if (show && !reduced) g.scale.setScalar(Math.min(1, (t - 0.4 - i * 0.22) * 4));
    });
    if (warning.current) warning.current.visible = halluc && (reduced || t > 0.6 + FAKE.length * 0.22);
  });

  const d = DRILLS[drill.d];
  const correct = drill.g === 2;

  return (
    <group position={ZONES.limits}>
      <mesh geometry={terrain}>
        <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={terrain}>
        <meshBasicMaterial color="#8BE3AE" wireframe transparent opacity={0.25} />
      </mesh>
      <primitive object={trailLine} />
      <group ref={ball}>
        <mesh>
          <sphereGeometry args={[0.45, 32, 32]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#26A75C" emissiveIntensity={0.25} />
        </mesh>
        <sprite scale={[2.2, 2.2, 1]}>
          <spriteMaterial map={glow} color="#5ADC8C" transparent opacity={0.6} depthWrite={false} />
        </sprite>
      </group>
      <Label3D text="High error" height={0.42} position={[-7.2, height(-7.2, 6.6) + 1.6, 6.6]} billboard style={{ fg: '#B42318', bg: '#FDECEC', weight: 500 }} />
      <Label3D text="Low error" height={0.42} position={[1.5, height(1.5, -1.2) + 1.4, -1.2]} billboard style={{ fg: '#1B673B', bg: '#DEFBE9', weight: 500 }} />

      {!halluc && (
        <group position={[0, 6.2, -2]}>
          <Label3D text="Training: guess the next word, get nudged when wrong" height={0.42} position={[0, 1, 0]} style={{ fg: '#317F4F', weight: 500 }} />
          <Label3D
            key={`${drill.d}-${drill.g}`}
            text={`${d.text}  ${d.guesses[drill.g]} ${correct ? '✓' : '✗'}`}
            height={0.75}
            style={{ fg: correct ? '#1B673B' : '#B42318', bg: '#FFFFFF', border: correct ? '#8BE3AE' : '#F5C2C0', weight: 400, shadow: true }}
          />
        </group>
      )}

      {halluc && (
        <Label3D text="Who won the 2031 World Cup?" height={0.6} position={[3.2, 6.2, -7]} billboard style={{ fg: '#241C18', bg: '#F3F4F6', weight: 400 }} />
      )}
      {FAKE.map((w, i) => (
        <group
          key={i}
          ref={(el) => {
            fakes.current[i] = el;
          }}
          position={fakePath[i]}
          visible={false}
        >
          <Label3D text={w} height={0.62} billboard style={{ fg: '#1B673B', bg: '#FFFFFF', border: '#CDEFD9', weight: 400 }} />
        </group>
      ))}
      <group ref={warning} position={[9.5, 6.6, -16]} visible={false}>
        <Label3D text="⚠ Hallucination: it sounds sure, but this never happened" height={0.6} billboard style={{ fg: '#B42318', bg: '#FDECEC', border: '#F5C2C0', weight: 500, shadow: true }} />
      </group>
    </group>
  );
}
