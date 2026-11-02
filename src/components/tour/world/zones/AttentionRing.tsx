import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { glowTexture } from '../labelKit';
import { ZONES } from '../path';
import { MAX_TOUR_TOKENS, tokenTheme, type TourData } from '../../tourModel';

const R = 7.2;

type Beam = { key: string; curve: THREE.QuadraticBezierCurve3; geo: THREE.TubeGeometry; color: string; w: number; j: number };

// Stop 3: attention. Your tokens hang on an arc as glowing spheres. Beams of
// light, thick where attention is strong, reach back from the token being
// "thought about" to the words it looks at, with signal pulses running in.
export default function AttentionRing({
  data,
  beat,
  active,
  reduced,
  headIndex,
}: {
  data: TourData;
  beat: number;
  active: boolean;
  reduced: boolean;
  headIndex: number;
}) {
  const tokens = data.tokens.slice(0, Math.min(12, MAX_TOUR_TOKENS));
  const n = tokens.length;
  const multi = beat >= 2;
  const [rawFocus, setFocus] = useState(Math.max(1, n - 1));
  const focus = Math.min(rawFocus, Math.max(0, n - 1));
  const manualUntil = useRef(0);
  const glow = useMemo(() => glowTexture(), []);
  const pulses = useRef<(THREE.Mesh | null)[]>([]);
  const born = useRef(performance.now());

  const positions = useMemo(
    () =>
      tokens.map((_, i) => {
        const a = n === 1 ? 0 : -1.15 + (i / (n - 1)) * 2.3;
        return new THREE.Vector3(Math.sin(a) * R, -Math.cos(a) * R * 0.32 + 0.6, -Math.cos(a) * 1.6 + 1.6);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [n],
  );

  // Auto-cycle the focus unless the learner just took over.
  useEffect(() => {
    if (!active || n < 2) return;
    const id = window.setInterval(() => {
      if (Date.now() < manualUntil.current) return;
      setFocus((f) => (f + 1 >= n ? 1 : f + 1));
    }, reduced ? 2600 : 1900);
    return () => window.clearInterval(id);
  }, [active, n, reduced]);

  const heads = multi ? data.heads : [data.heads[headIndex] ?? data.heads[0]];
  const beams = useMemo<Beam[]>(() => {
    const out: Beam[] = [];
    heads.forEach((head, h) => {
      for (let j = 0; j < focus; j += 1) {
        const w = head.weights[focus]?.[j] ?? 0;
        if (w < 0.04) continue;
        const a = positions[focus];
        const b = positions[j];
        const lift = 1.6 + a.distanceTo(b) * 0.32 + (multi ? h * 0.9 : 0);
        const ctrl = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, lift, 1.4 + h * 0.5));
        const curve = new THREE.QuadraticBezierCurve3(a.clone(), ctrl, b.clone());
        const geo = new THREE.TubeGeometry(curve, 48, 0.03 + w * 0.17, 10, false);
        out.push({ key: `${h}-${j}`, curve, geo, color: head.color, w, j });
      }
    });
    born.current = performance.now();
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, headIndex, multi, positions, data]);

  useEffect(() => () => beams.forEach((b) => b.geo.dispose()), [beams]);

  useFrame((state) => {
    const grow = reduced ? 1 : Math.min(1, (performance.now() - born.current) / 600);
    beams.forEach((b, i) => {
      const count = b.geo.index ? b.geo.index.count : 0;
      b.geo.setDrawRange(0, Math.floor(count * grow));
      const p = pulses.current[i];
      if (p) {
        // Signal flows from the word being looked at into the focus token.
        const u = reduced ? 0.5 : (state.clock.elapsedTime * (0.55 + b.w) + i * 0.17) % 1;
        p.position.copy(b.curve.getPoint(1 - u));
        p.visible = grow >= 1;
      }
    });
  });

  return (
    <group position={ZONES.attention}>
      {tokens.map((tok, i) => {
        const theme = tokenTheme(i);
        const isFocus = i === focus;
        const later = i > focus;
        const w = i < focus ? heads.reduce((a, h) => a + (h.weights[focus]?.[i] ?? 0), 0) / heads.length : 0;
        const body = tok.text.trim() || '·';
        return (
          <group key={`${tok.index}-${tok.id}`} position={positions[i]}>
            <mesh
              scale={isFocus ? 1.35 : 1 + w * 0.6}
              onPointerOver={(e) => {
                e.stopPropagation();
                setFocus(Math.max(0, i));
                manualUntil.current = Date.now() + 5000;
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = '';
              }}
              onClick={() => {
                setFocus(i);
                manualUntil.current = Date.now() + 5000;
              }}
            >
              <sphereGeometry args={[0.55, 32, 32]} />
              <meshStandardMaterial color={isFocus ? theme.fg : theme.bg} roughness={0.35} transparent opacity={later ? 0.35 : 1} />
            </mesh>
            <sprite scale={[isFocus ? 3.4 : 2 + w * 3, isFocus ? 3.4 : 2 + w * 3, 1]}>
              <spriteMaterial map={glow} color={theme.border} transparent opacity={later ? 0.08 : 0.35 + w * 0.5} depthWrite={false} />
            </sprite>
            <Label3D text={body} height={0.55} position={[0, -1.05, 0]} billboard opacity={later ? 0.35 : 1} style={{ fg: theme.fg, weight: 500 }} />
            {i < focus && w >= 0.05 && (
              <Label3D text={`${Math.round(w * 100)}%`} height={0.38} position={[0, -1.6, 0]} billboard style={{ fg: '#75685B', weight: 500 }} />
            )}
            {isFocus && (
              <Label3D text="THINKING" height={0.36} position={[0, 1.05, 0]} billboard style={{ fg: '#FFFFFF', bg: '#1F8549', weight: 600 }} />
            )}
          </group>
        );
      })}

      {beams.map((b, i) => (
        <group key={`${focus}-${b.key}`}>
          <mesh geometry={b.geo}>
            <meshBasicMaterial color={b.color} transparent opacity={0.35 + b.w * 0.55} depthWrite={false} />
          </mesh>
          <mesh
            ref={(el) => {
              pulses.current[i] = el;
            }}
          >
            <sphereGeometry args={[0.1 + b.w * 0.14, 12, 12]} />
            <meshBasicMaterial color={b.color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
