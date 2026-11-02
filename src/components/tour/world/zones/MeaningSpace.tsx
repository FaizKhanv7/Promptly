import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { easeOut, glowTexture, useSince } from '../labelKit';
import { MEANING_SCALE as S, ZONES } from '../path';
import { CATEGORY_LABELS, referencePoints, tokenTheme, type Category, type TourData } from '../../tourModel';

const scaled = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x * S, p.y * S, p.z * S);

function Arrow({ from, to, color, show }: { from: THREE.Vector3; to: THREE.Vector3; color: string; show: boolean }) {
  const dir = to.clone().sub(from);
  const len = dir.length();
  const end = from.clone().addScaledVector(dir.normalize(), len - 0.45);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  if (!show) return null;
  return (
    <>
      <Line points={[from, end]} color={color} lineWidth={4} />
      <mesh position={end} quaternion={q}>
        <coneGeometry args={[0.22, 0.55, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </>
  );
}

// Stop 2: meaning space. A constellation of words grouped by meaning; your
// tokens fly in and settle beside their neighbours. Then the classic
// king − man + woman ≈ queen analogy lights up as real directions in space.
export default function MeaningSpace({ data, beat, active, reduced }: { data: TourData; beat: number; active: boolean; reduced: boolean }) {
  const refs = useMemo(() => referencePoints(), []);
  const group = useRef<THREE.Group>(null);
  const userChips = useRef<(THREE.Group | null)[]>([]);
  const since = useSince([active]);
  const analogy = active && beat >= 2;
  const links = active && beat === 1;
  const glow = useMemo(() => glowTexture(), []);
  const clusters = (Object.keys(CATEGORY_LABELS) as Category[]).filter((c) => c !== 'unknown');

  const user = useMemo(
    () =>
      data.points.map((p, i) => {
        const pos = scaled(p);
        let best = refs[0];
        let bd = Infinity;
        refs.forEach((r) => {
          const d = Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z);
          if (d < bd) {
            bd = d;
            best = r;
          }
        });
        return { pos, theme: tokenTheme(i), label: p.label.length > 12 ? `${p.label.slice(0, 11)}…` : p.label, near: scaled(best) };
      }),
    [data, refs],
  );

  const byLabel = (l: string) => scaled(refs.find((r) => r.label === l)!);
  const man = byLabel('man');
  const woman = byLabel('woman');
  const king = byLabel('king');
  const queen = byLabel('queen');
  const hl = new Set(['man', 'woman', 'king', 'queen']);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    if (group.current && !reduced) {
      // Gentle sway while exploring; square up for the analogy.
      const target = analogy ? 0 : Math.sin(time * 0.12) * 0.32;
      group.current.rotation.y += (target - group.current.rotation.y) * 0.03;
    }
    const t = since();
    user.forEach((u, i) => {
      const g = userChips.current[i];
      if (!g) return;
      // Fly in from the tokenizer gate behind you.
      const k = active ? (reduced ? 1 : easeOut((t - 0.4 - i * 0.14) / 1.6)) : 1;
      const from = new THREE.Vector3(0, -2, 26);
      g.position.copy(from.lerp(u.pos, k));
      g.quaternion.copy(state.camera.quaternion);
      g.scale.setScalar(analogy ? 0.75 : 1);
    });
  });

  return (
    <group position={ZONES.meaning}>
      <group ref={group}>
        <gridHelper args={[26, 26, '#CDEFD9', '#E3F3E9']} position={[0, -8, 0]} />

        {clusters.map((c) => {
          const info = CATEGORY_LABELS[c];
          const p = scaled({ x: info.center[0], y: info.center[1], z: info.center[2] });
          const dim = analogy && c !== 'people';
          return (
            <group key={c} position={p}>
              <sprite scale={[6.5, 6.5, 1]}>
                <spriteMaterial map={glow} color={info.color} transparent opacity={dim ? 0.04 : 0.13} depthWrite={false} />
              </sprite>
              <Label3D text={info.label.toUpperCase()} height={0.42} position={[0, 2.1, 0]} billboard opacity={dim ? 0.2 : 0.9} style={{ fg: info.color, weight: 500 }} />
            </group>
          );
        })}

        {refs.map((r) => {
          const p = scaled(r);
          const on = hl.has(r.label) && analogy;
          const dim = analogy && !on;
          return (
            <group key={r.label} position={p}>
              <mesh scale={on ? 1.8 : 1}>
                <sphereGeometry args={[0.2, 20, 20]} />
                <meshBasicMaterial color={r.color} transparent opacity={dim ? 0.2 : 1} />
              </mesh>
              <Label3D text={r.label} height={on ? 0.7 : 0.4} position={[0, -0.55, 0]} billboard opacity={dim ? 0.2 : 1} style={{ fg: on ? '#241C18' : '#63564A', weight: on ? 500 : 400 }} />
            </group>
          );
        })}

        {links &&
          user.map((u, i) => (
            <Line key={`l-${i}`} points={[u.pos, u.near]} color={u.theme.fg} lineWidth={2} dashed dashSize={0.25} gapSize={0.18} transparent opacity={0.8} />
          ))}

        <Arrow from={man} to={woman} color="#7C5CE0" show={analogy} />
        <Arrow from={man} to={king} color="#7C5CE0" show={analogy} />
        <Arrow from={king} to={queen} color="#26A75C" show={analogy} />
        {analogy && (
          <Label3D
            text="king − man + woman ≈ queen"
            height={0.7}
            position={[(man.x + woman.x) / 2, man.y + 1.8, man.z]}
            style={{ fg: '#241C18', bg: '#FFFFFF', border: '#E5E7EB', weight: 400, shadow: true }}
          />
        )}

        {user.map((u, i) => (
          <group
            key={`u-${i}`}
            ref={(el) => {
              userChips.current[i] = el;
            }}
          >
            <Label3D text={u.label} height={0.52} style={{ fg: u.theme.fg, bg: u.theme.bg, border: u.theme.border, weight: 500, shadow: true }} opacity={analogy ? 0.25 : 1} />
          </group>
        ))}
      </group>
    </group>
  );
}
