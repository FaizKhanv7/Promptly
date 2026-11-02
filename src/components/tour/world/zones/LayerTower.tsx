import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { glowTexture, useSince } from '../labelKit';
import { ZONES } from '../path';
import type { TourData } from '../../tourModel';

const NAMES = ['Word pieces', 'Grammar', 'Phrases', 'Meaning', 'Intent', 'Next-word plan'];
const FLOOR_Y = (i: number) => 1.4 + i * 3.1;
const CYCLE = 4.4;
const PACKET_X = 2.6;

function floorTexture() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, s, s);
  g.beginPath();
  g.roundRect(6, 6, s - 12, s - 12, 48);
  g.fillStyle = 'rgba(255,255,255,0.88)';
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = '#B9E3C9';
  g.stroke();
  for (let y = 40; y < s - 30; y += 28) {
    for (let x = 40; x < s - 30; x += 28) {
      g.beginPath();
      g.arc(x, y, 3.2, 0, Math.PI * 2);
      g.fillStyle = '#9FD8B4';
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Stop 4: the layer tower. You rise up through six floors of neurons while
// your token's numbers ride up beside you, each floor flaring as it passes
// and refining what the token means.
export default function LayerTower({ data, beat, active, reduced }: { data: TourData; beat: number; active: boolean; reduced: boolean }) {
  const tex = useMemo(() => floorTexture(), []);
  const glow = useMemo(() => glowTexture(), []);
  const floors = useRef<(THREE.Mesh | null)[]>([]);
  const halos = useRef<(THREE.Sprite | null)[]>([]);
  const neurons = useRef<(THREE.Object3D | null)[]>([]);
  const packet = useRef<THREE.Group>(null);
  const since = useSince([active]);
  const last = data.tokens.at(-1)?.text.trim() || '…';

  const neuronGeo = useMemo(() => {
    const pts: number[] = [];
    for (let x = -4; x <= 4; x += 1) for (let z = -4; z <= 4; z += 1) pts.push(x * 1.05, 0.35, z * 1.05);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
    return g;
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const t = since();
    const y = reduced ? 9 : ((t % CYCLE) / CYCLE) * 20 - 0.5;
    if (packet.current) {
      packet.current.position.set(PACKET_X, y, 0.8);
      packet.current.visible = active || reduced;
    }
    NAMES.forEach((_, i) => {
      const near = active ? Math.max(0, 1 - Math.abs(y - FLOOR_Y(i)) / 1.6) : 0;
      const f = floors.current[i];
      if (f) {
        f.scale.setScalar(1 + near * 0.04);
        (f.material as THREE.MeshBasicMaterial).color.set(near > 0.05 ? '#E3F8EB' : '#FFFFFF').lerp(new THREE.Color('#BDEFD0'), near);
      }
      const h = halos.current[i];
      if (h) (h.material as THREE.SpriteMaterial).opacity = 0.08 + near * 0.55;
      const pn = neurons.current[i];
      if (pn) ((pn as THREE.Points).material as THREE.PointsMaterial).opacity = 0.35 + near * 0.6 + Math.sin(time * 5 + i) * 0.08;
    });
  });

  return (
    <group position={ZONES.tower}>
      {/* The light column the token climbs */}
      <mesh position={[PACKET_X, 9.5, 0.8]}>
        <cylinderGeometry args={[0.06, 0.06, 21, 12]} />
        <meshBasicMaterial color="#8BE3AE" transparent opacity={0.55} />
      </mesh>

      {NAMES.map((name, i) => (
        <group key={name} position={[0, FLOOR_Y(i), 0]}>
          <mesh
            ref={(el) => {
              floors.current[i] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[11, 11]} />
            <meshBasicMaterial map={tex} transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <sprite
            ref={(el) => {
              halos.current[i] = el;
            }}
            position={[PACKET_X, 0.1, 0.8]}
            scale={[5, 5, 1]}
          >
            <spriteMaterial map={glow} color="#5ADC8C" transparent opacity={0.08} depthWrite={false} />
          </sprite>
          <points
            ref={(el) => {
              neurons.current[i] = el;
            }}
            geometry={neuronGeo}
          >
            <pointsMaterial color="#26A75C" size={0.13} sizeAttenuation transparent opacity={0.4} depthWrite={false} />
          </points>
          <Label3D text={`L${i + 1}`} height={0.45} position={[-6.2, 0.2, 4.6]} style={{ fg: '#9C8E80', weight: 500 }} />
          {active && beat >= 2 && (
            <Label3D text={name} height={0.55} position={[6.9, 0.45, 2.5]} billboard style={{ fg: '#1B673B', bg: '#FFFFFF', border: '#CDEFD9', weight: 500, shadow: true }} />
          )}
        </group>
      ))}

      {active && beat === 1 && (
        <group position={[-5.2, 11.6, 1]}>
          <Label3D text="Inside each floor: attention + a neuron network" height={0.55} billboard style={{ fg: '#241C18', bg: '#FFFFFF', border: '#E5E7EB', weight: 400, shadow: true }} />
          <Label3D text="GPT-3 stacks 96 floors · 175 billion weights" height={0.5} position={[0, -0.95, 0]} billboard style={{ fg: '#1B673B', bg: '#DEFBE9', border: '#8BE3AE', weight: 500 }} />
        </group>
      )}

      <group ref={packet} position={[PACKET_X, 0, 0.8]}>
        <mesh>
          <sphereGeometry args={[0.42, 32, 32]} />
          <meshStandardMaterial color="#5ADC8C" emissive="#26A75C" emissiveIntensity={0.4} roughness={0.3} />
        </mesh>
        <sprite scale={[2.6, 2.6, 1]}>
          <spriteMaterial map={glow} color="#5ADC8C" transparent opacity={0.6} depthWrite={false} />
        </sprite>
        <Label3D text={last} height={0.42} position={[0, 0.85, 0]} billboard style={{ fg: '#FFFFFF', bg: '#241814', weight: 500 }} />
      </group>
    </group>
  );
}
