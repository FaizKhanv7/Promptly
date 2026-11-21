import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from '../../../lib/Canvas3D';
import * as THREE from 'three';
import AiCore from '../scene/AiCore';
import type { CoreMood } from '../scene/AiCore';
import type { TourData } from '../tourModel';
import CameraRide from './CameraRide';
import NeuronTunnel from './NeuronTunnel';
import TokenGate from './zones/TokenGate';
import MeaningSpace from './zones/MeaningSpace';
import AttentionRing from './zones/AttentionRing';
import LayerTower from './zones/LayerTower';
import PredictionFan from './zones/PredictionFan';
import GenerationStream from './zones/GenerationStream';
import LimitsZone from './zones/LimitsZone';
import RecapTrail from './zones/RecapTrail';
import { CanvasSizeGuard } from '../../../lib/useWebglRecovery';

export type WorldControls = {
  headIndex: number;
  temperature: number;
  rollKey: number;
  replayKey: number;
  onPick: (word: string | null) => void;
};

// Fog keeps each zone its own world inside the AI; it lifts for the recap so
// the whole route is visible from outside.
function Atmosphere({ wide }: { wide: boolean }) {
  const scene = useThree((s) => s.scene);
  // Portrait screens view each sight from further back (see CameraRide), so
  // the fog starts further out too.
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const reach = aspect < 1 ? 1 / Math.pow(aspect, 0.75) : 1;
  const fog = useRef<THREE.Fog | null>(null);
  if (!fog.current) {
    fog.current = new THREE.Fog('#FFFFFF', 16, 50);
    scene.fog = fog.current;
  }
  useFrame((_, d) => {
    const f = fog.current!;
    const near = wide ? 120 : 16 * reach;
    const far = wide ? 420 : 50 * reach;
    f.near += (near - f.near) * Math.min(1, d * 1.5);
    f.far += (far - f.far) * Math.min(1, d * 1.5);
  });
  return null;
}

export default function TourWorld({
  t,
  chapter,
  beat,
  data,
  mood,
  reduced,
  controls,
  onFlying,
  frame,
  showCore,
}: {
  /** The outside of the model: only seen before the dive and from the recap. */
  showCore: boolean;
  frame: { x: number; y: number };
  t: number;
  chapter: number;
  beat: number;
  data: TourData;
  mood: CoreMood;
  reduced: boolean;
  controls: WorldControls;
  onFlying: (f: boolean) => void;
}) {
  const station = useRef(new THREE.Vector3());
  const zone = (i: number) => ({ beat: chapter === i ? beat : 0, active: chapter === i, reduced });
  // Only the zones around you exist; the rest of the AI is out in the fog.
  const near = (i: number) => chapter === 8 || Math.abs(chapter - i) <= 1;
  return (
    <Canvas flat className="h-full w-full" dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} camera={{ fov: 50, near: 0.1, far: 600, position: [-4.2, 0.6, 15.5] }}>
      <Atmosphere wide={chapter === 8} />
      <hemisphereLight args={['#FFFFFF', '#BBF7D2', 1.6]} />
      <directionalLight position={[6, 10, 8]} intensity={1.1} />
      <CameraRide t={t} frame={frame} reduced={reduced} onFlying={onFlying} />
      <group visible={showCore}>
        <AiCore mood={{ ...mood, flow: 'none' }} stationRef={station} reduced={reduced} />
      </group>
      <NeuronTunnel reduced={reduced} />
      <group visible={near(1)}>
        <TokenGate data={data} {...zone(1)} />
      </group>
      <group visible={near(2)}>
        <MeaningSpace data={data} {...zone(2)} />
      </group>
      <group visible={near(3)}>
        <AttentionRing data={data} {...zone(3)} headIndex={controls.headIndex} />
      </group>
      <group visible={near(4)}>
        <LayerTower data={data} {...zone(4)} />
      </group>
      <group visible={near(5)}>
        <PredictionFan data={data} {...zone(5)} temperature={controls.temperature} rollKey={controls.rollKey} onPick={controls.onPick} />
      </group>
      <group visible={near(6)}>
        <GenerationStream data={data} {...zone(6)} replayKey={controls.replayKey} />
      </group>
      <group visible={near(7)}>
        <LimitsZone {...zone(7)} />
      </group>
      <RecapTrail active={chapter === 8} reduced={reduced} />
      <CanvasSizeGuard />
    </Canvas>
  );
}
