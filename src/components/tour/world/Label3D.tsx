import { forwardRef, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { labelTexture, useFontEpoch, type LabelStyle } from './labelKit';

type Label3DProps = {
  text: string;
  /** World height of the text box. */
  height?: number;
  style?: LabelStyle;
  /** Always turn to face the camera. */
  billboard?: boolean;
  opacity?: number;
  position?: [number, number, number] | THREE.Vector3;
  rotation?: [number, number, number];
  renderOrder?: number;
  depthTest?: boolean;
};

export const Label3D = forwardRef<THREE.Mesh, Label3DProps>(function Label3D(
  { text, height = 0.5, style, billboard = false, opacity = 1, position, rotation, renderOrder = 2, depthTest = true },
  ref,
) {
  const epoch = useFontEpoch();
  const styleKey = JSON.stringify(style ?? {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { texture, aspect } = useMemo(() => labelTexture(text, style), [text, styleKey, epoch]);
  const local = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (billboard && local.current) local.current.quaternion.copy(camera.quaternion);
  });
  return (
    <mesh
      ref={(m) => {
        local.current = m;
        if (typeof ref === 'function') ref(m);
        else if (ref) ref.current = m;
      }}
      position={position}
      rotation={rotation}
      renderOrder={renderOrder}
    >
      <planeGeometry args={[height * aspect, height]} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} depthTest={depthTest} toneMapped={false} />
    </mesh>
  );
});

