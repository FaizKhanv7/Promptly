import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PANEL_H, PANEL_SCALE, PANEL_W, panelQuaternion, stationPosition } from './shots';

type Card = { chapter: number; title: string; short: string };

// The stations you aren't at are drawn in WebGL (not DOM), so they sit
// properly in depth with the AI model: you see them float past, partly
// behind the cloud, while you fly. The current station is real DOM instead.
function drawCard({ chapter, title, short }: Card, back = false) {
  const w = PANEL_W;
  const h = PANEL_H;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const r = 28;
  g.beginPath();
  g.moveTo(r, 0);
  g.arcTo(w, 0, w, h, r);
  g.arcTo(w, h, 0, h, r);
  g.arcTo(0, h, 0, 0, r);
  g.arcTo(0, 0, w, 0, r);
  g.closePath();
  g.fillStyle = '#FFFFFF';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#E3EFE7';
  g.stroke();
  g.fillStyle = '#F0F1F3';
  g.fillRect(0, 46, w, 2);
  if (back) {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  g.font = '500 14px Lexend, "Plus Jakarta Sans", sans-serif';
  g.fillStyle = '#26A75C';
  g.fillText(String(chapter).padStart(2, '0'), 26, 30);
  g.fillStyle = '#75685B';
  g.fillText(title.toUpperCase(), 54, 30);
  // Ring + label in the middle, like the chapter path.
  g.beginPath();
  g.arc(w / 2, h / 2 - 20, 54, 0, Math.PI * 2);
  g.fillStyle = '#F0FBF4';
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = '#DCF2E4';
  g.stroke();
  g.font = '300 44px Lexend, "Plus Jakarta Sans", sans-serif';
  g.fillStyle = '#26A75C';
  g.textAlign = 'center';
  g.fillText(String(chapter), w / 2, h / 2 - 5);
  g.font = '300 40px Lexend, "Plus Jakarta Sans", sans-serif';
  g.fillStyle = '#9C8E80';
  g.fillText(short, w / 2, h / 2 + 90);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function StationCard({ card, aspect, visible }: { card: Card; aspect: number; visible: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => drawCard(card), [card]);
  const backTex = useMemo(() => drawCard(card, true), [card]);
  const back = useRef<THREE.Mesh>(null);
  const quat = useMemo(() => panelQuaternion(card.chapter, aspect), [card.chapter, aspect]);
  const pos = useMemo(() => stationPosition(card.chapter), [card.chapter]);
  useFrame((_, d) => {
    const m = mesh.current;
    if (!m) return;
    const mat = m.material as THREE.MeshBasicMaterial;
    const target = visible ? 0.6 : 0;
    mat.opacity += (target - mat.opacity) * Math.min(1, d * 3);
    m.visible = mat.opacity > 0.01;
    if (back.current) {
      (back.current.material as THREE.MeshBasicMaterial).opacity = mat.opacity;
      back.current.visible = m.visible;
    }
  });
  return (
    <group position={pos} quaternion={quat}>
      <mesh ref={mesh}>
        <planeGeometry args={[PANEL_W * PANEL_SCALE, PANEL_H * PANEL_SCALE]} />
        <meshBasicMaterial map={tex} transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* The back is a plain card, so nothing reads mirrored from behind */}
      <mesh ref={back} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[PANEL_W * PANEL_SCALE, PANEL_H * PANEL_SCALE]} />
        <meshBasicMaterial map={backTex} transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function StationCards({ cards, active, aspect, show }: { cards: Card[]; active: number; aspect: number; show: boolean }) {
  return (
    <>
      {cards.map((card) => (
        <StationCard key={card.chapter} card={card} aspect={aspect} visible={show && card.chapter !== active} />
      ))}
    </>
  );
}
