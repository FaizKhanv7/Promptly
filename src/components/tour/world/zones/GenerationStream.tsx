import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from '../Label3D';
import { easeOut, glowTexture, labelWidth, useSince } from '../labelKit';
import { ZONES } from '../path';
import type { TourData } from '../../tourModel';

const H = 0.62;
const LINE_W = 10.5;
const CORE = new THREE.Vector3(-6.8, 0.6, 0);

// Stop 6: generation. A token fires out of the model, takes its place in
// the reply, and the whole thing loops back in for the next one, word by
// word, the way a chatbot's answer streams in.
export default function GenerationStream({ data, beat, active, reduced, replayKey }: { data: TourData; beat: number; active: boolean; reduced: boolean; replayKey: number }) {
  const glow = useMemo(() => glowTexture(), []);
  const since = useSince([active, replayKey]);
  const words = useRef<(THREE.Group | null)[]>([]);
  const ring = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Group>(null);

  const slots = useMemo(() => {
    let x = 0;
    let line = 0;
    return data.reply.map((tok) => {
      const lead = tok.startsWith(' ');
      const text = tok.trim() || '·';
      const w = labelWidth(text, H, { weight: 300 });
      const space = lead && x > 0 ? 0.2 : 0.02;
      if (x + space + w > LINE_W) {
        x = 0;
        line += 1;
      }
      const cx = x + (x > 0 ? space : 0) + w / 2;
      x = cx + w / 2;
      return { text, pos: new THREE.Vector3(-3.6 + cx, 2.2 - line * 0.95, 0) };
    });
  }, [data.reply]);

  // Slow, step-by-step first; then streaming fast.
  const step = beat === 0 ? 0.85 : 0.17;
  const total = slots.length;
  const loopLen = total * step + 3.5;

  useFrame((state) => {
    const t = since();
    const local = reduced ? Infinity : active ? t % loopLen : Infinity;
    const time = state.clock.elapsedTime;
    let lastShot = -1;
    slots.forEach((s, i) => {
      const g = words.current[i];
      if (!g) return;
      const emit = i * step;
      const k = reduced ? 1 : easeOut((local - emit) / Math.min(0.7, step * 3 + 0.2));
      g.visible = local >= emit;
      if (local >= emit) lastShot = i;
      const p = CORE.clone().lerp(s.pos, k);
      p.y += Math.sin(k * Math.PI) * 1.2;
      g.position.copy(p);
      g.scale.setScalar(0.5 + 0.5 * k + (k < 1 ? 0 : Math.max(0, 0.2 - (local - emit - 0.7) * 0.4)));
    });
    if (ring.current) {
      ring.current.rotation.z = reduced ? 0 : -time * (beat === 0 ? 1.2 : 4);
    }
    if (core.current) {
      const since = lastShot >= 0 ? local - lastShot * step : 9;
      core.current.scale.setScalar(1 + Math.max(0, 0.25 - since) * 1.2);
    }
  });

  const promptLine = data.prompt.length > 46 ? `${data.prompt.slice(0, 44)}…` : data.prompt;

  return (
    <group position={ZONES.generate}>
      <Label3D text={promptLine} height={0.52} position={[3.2, 4.2, 0]} style={{ fg: '#241C18', bg: '#F3F4F6', weight: 400 }} />
      <group position={CORE}>
        <group ref={core}>
          <mesh>
            <sphereGeometry args={[0.95, 32, 32]} />
            <meshStandardMaterial color="#5ADC8C" emissive="#26A75C" emissiveIntensity={0.35} roughness={0.4} />
          </mesh>
          <sprite scale={[5, 5, 1]}>
            <spriteMaterial map={glow} color="#5ADC8C" transparent opacity={0.5} depthWrite={false} />
          </sprite>
        </group>
        <mesh rotation={[0, 0, 0]}>
          <torusGeometry args={[1.9, 0.05, 12, 120]} />
          <meshBasicMaterial color="#CDEFD9" />
        </mesh>
        <mesh ref={ring}>
          <torusGeometry args={[1.9, 0.11, 12, 120, Math.PI * 0.45]} />
          <meshBasicMaterial color="#22C55E" />
        </mesh>
        <Label3D text="MODEL" height={0.34} position={[0, -2.5, 0]} style={{ fg: '#75685B', weight: 600 }} />
      </group>
      {slots.map((s, i) => (
        <group
          key={`${replayKey}-${i}`}
          ref={(el) => {
            words.current[i] = el;
          }}
          visible={false}
        >
          <Label3D text={s.text} height={H} style={{ fg: '#241C18', weight: 300 }} />
        </group>
      ))}
      {data.replySource === 'tiny-model' && active && (
        <Label3D text="Tiny in-browser model · it learned from a few classic novels" height={0.34} position={[1.6, -2.4, 0]} style={{ fg: '#9C8E80' }} />
      )}
    </group>
  );
}
