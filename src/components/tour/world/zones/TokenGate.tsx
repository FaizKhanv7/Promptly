import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { labelWidth, easeOut, useSince } from '../labelKit';
import { ZONES } from '../path';
import { tokenTheme, type TourData } from '../../tourModel';

const H = 0.72;
const MAX = 16;

type Slot = { packed: THREE.Vector3; spread: THREE.Vector3; w: number };

// Stop 1: the tokenizer gate. Your sentence floats inside a glowing ring,
// then breaks into 3D token blocks that spring apart and flip to show the
// numbers the model really reads.
export default function TokenGate({ data, beat, active, reduced }: { data: TourData; beat: number; active: boolean; reduced: boolean }) {
  const tokens = data.tokens.slice(0, MAX);
  const since = useSince([beat, active]);
  const chips = useRef<(THREE.Group | null)[]>([]);
  const boxes = useRef<(THREE.Mesh | null)[]>([]);
  const sentence = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const stats = useRef<THREE.Mesh>(null);

  const slots = useMemo<Slot[]>(() => {
    const widths = tokens.map((t) => Math.max(0.5, labelWidth(t.text.trim() || '·', H, { weight: 400 })));
    // Packed: exactly where the letters sit in the full sentence.
    const total = labelWidth(data.prompt, H);
    const textOnly = widths.reduce((a, b) => a + b, 0);
    const space = Math.max(0, (total - textOnly) / Math.max(1, tokens.length - 1));
    let x = -total / 2;
    const packed = widths.map((w) => {
      const c = x + w / 2;
      x += w + space;
      return new THREE.Vector3(c, 0, 0);
    });
    // Spread: rows of chips with gaps.
    const gap = 0.45;
    const maxRow = 10.5;
    const rows: number[][] = [[]];
    let rowW = 0;
    widths.forEach((w, i) => {
      const bw = w + 0.55;
      if (rowW + bw > maxRow && rows[rows.length - 1].length) {
        rows.push([]);
        rowW = 0;
      }
      rows[rows.length - 1].push(i);
      rowW += bw + gap;
    });
    const spread: THREE.Vector3[] = [];
    rows.forEach((row, r) => {
      const rw = row.reduce((a, i) => a + widths[i] + 0.55 + gap, -gap);
      let rx = -rw / 2;
      row.forEach((i) => {
        const bw = widths[i] + 0.55;
        spread[i] = new THREE.Vector3(rx + bw / 2, (rows.length - 1) * 0.7 - r * 1.4, 0);
        rx += bw + gap;
      });
    });
    return widths.map((w, i) => ({ packed: packed[i], spread: spread[i], w }));
    // tokens derive from data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const split = active ? beat >= 1 : false;
  const flipped = active && beat >= 2;

  useFrame((state) => {
    const t = since();
    const time = state.clock.elapsedTime;
    if (sentence.current) {
      const m = sentence.current.material as THREE.MeshBasicMaterial;
      m.opacity += ((split ? 0 : 1) - m.opacity) * 0.12;
    }
    if (ring.current) {
      ring.current.rotation.z = time * 0.15;
      const pulse = split && t < 1.2 ? Math.sin((t / 1.2) * Math.PI) : 0;
      ring.current.scale.setScalar(1 + pulse * 0.08);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.55 + pulse * 0.4;
    }
    if (stats.current) {
      const m = stats.current.material as THREE.MeshBasicMaterial;
      m.opacity += ((split ? 1 : 0) - m.opacity) * 0.08;
    }
    slots.forEach((slot, i) => {
      const g = chips.current[i];
      const box = boxes.current[i];
      if (!g) return;
      const k = reduced ? 1 : easeOut((t - i * 0.05) / 0.9);
      const target = split ? slot.spread : slot.packed;
      const from = split ? slot.packed : slot.spread;
      const p = split || beat === 0 ? from.clone().lerp(target, k) : target;
      if (!reduced && split) p.z += Math.sin(time * 1.2 + i) * 0.12;
      g.position.lerp(p, reduced ? 1 : 0.25);
      const flip = flipped ? (reduced ? 1 : easeOut((t - 0.2 - i * 0.08) / 0.7)) : 0;
      g.rotation.y = flip * Math.PI + (split && !reduced ? Math.sin(time * 0.8 + i * 0.7) * 0.12 : 0);
      g.visible = split || flip > 0 || (g.position.distanceTo(slot.packed) > 0.05);
      if (box) {
        const m = box.material as THREE.MeshStandardMaterial;
        m.opacity += ((split ? 1 : 0) - m.opacity) * 0.15;
      }
    });
  });

  return (
    <group position={ZONES.gate}>
      {/* The tokenizer gate */}
      <mesh ref={ring} position={[0, 0, -1.5]}>
        <torusGeometry args={[7.4, 0.07, 12, 160]} />
        <meshBasicMaterial color="#5ADC8C" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0, -1.6]}>
        <torusGeometry args={[7.9, 0.02, 8, 160]} />
        <meshBasicMaterial color="#B9E3C9" transparent opacity={0.8} />
      </mesh>
      <Label3D text="TOKENIZER" height={0.55} position={[0, 6.2, -1.4]} style={{ fg: '#317F4F', weight: 500 }} />

      <Label3D ref={sentence} text={data.prompt} height={H} position={[0, 0, 0.02]} style={{ fg: '#241C18', weight: 300 }} />

      {tokens.map((tok, i) => {
        const theme = tokenTheme(i);
        const slot = slots[i];
        const bw = slot.w + 0.55;
        const body = tok.text.startsWith(' ') ? `·${tok.text.slice(1)}` : tok.text;
        return (
          <group
            key={`${tok.index}-${tok.id}`}
            ref={(el) => {
              chips.current[i] = el;
            }}
            position={slot.packed.toArray()}
          >
            <RoundedBox
              ref={(el: THREE.Mesh | null) => {
                boxes.current[i] = el;
              }}
              args={[bw, 1.02, 0.32]}
              radius={0.18}
              smoothness={4}
            >
              <meshStandardMaterial color={theme.bg} transparent opacity={0} roughness={0.6} />
            </RoundedBox>
            <Label3D text={body.trim() || '·'} height={H} position={[0, 0, 0.17]} style={{ fg: theme.fg, weight: 400 }} />
            <Label3D text={String(tok.id)} height={0.56} position={[0, 0, -0.17]} rotation={[0, Math.PI, 0]} style={{ fg: theme.fg, weight: 500, mono: true }} />
          </group>
        );
      })}

      <Label3D
        ref={stats}
        text={`${data.wordCount} words  →  ${data.tokens.length} tokens`}
        height={0.5}
        position={[0, -2.6, 0]}
        opacity={0}
        style={{ fg: '#1B673B', bg: '#DEFBE9', border: '#8BE3AE', weight: 500 }}
      />
    </group>
  );
}
