import { Suspense, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from '../../lib/Canvas3D';
import { useWebglRecovery, CanvasSizeGuard } from '../../lib/useWebglRecovery';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { buildBrainCloud, buildDustCloud, buildNeuronCloud, mulberry32, type Cloud } from './pixelClouds';

// The professional hero: a brain that the camera dives into, through the
// interior, and out into a field of neurons, ending on one in close-up. Like
// the particle "AI" it is built from nothing but tiny square pixels (point
// sprites), no meshes. Progress (0..1) comes in through a ref driven by the
// intro timeline in ProHub. The render loop is paused whenever the hero is
// off screen.

const HERO_Z = -58;
// camera z at a few waypoints: slow through the brain, then faster across the
// gap to the neuron field
const Z_KEYS: Array<[number, number]> = [
  [0, 7.2],
  [0.4, -2.5],
  [0.55, -14],
  [1, HERO_Z + 6],
];

function cameraZ(p: number) {
  for (let i = 1; i < Z_KEYS.length; i++) {
    const [p1, z1] = Z_KEYS[i];
    if (p <= p1) {
      const [p0, z0] = Z_KEYS[i - 1];
      return THREE.MathUtils.lerp(z0, z1, (p - p0) / (p1 - p0));
    }
  }
  return Z_KEYS[Z_KEYS.length - 1][1];
}

// ── pixel material ──────────────────────────────────────────────────────────
// One clock and one fog range shared by every cloud.
const timeU = { value: 0 };
const fogNearU = { value: 8 };
const fogFarU = { value: 40 };
const scaleU = { value: 700 };

const VERTEX = /* glsl */ `
  attribute float aDist;
  attribute float aSeed;
  attribute float aKind;
  attribute float aRand;
  uniform float uTime;
  uniform float uScale;
  uniform float uSize;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uOpacity;
  uniform vec3 uColA;
  uniform vec3 uColB;
  uniform vec3 uSyn;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float depth = max(0.1, -mv.z);
    // an electric pulse: a sharp-headed band racing outward along each trunk
    float w = fract(aDist * 0.32 - uTime * (0.42 + aSeed * 0.25) + aSeed * 7.0);
    float head = smoothstep(0.0, 0.025, w) * (1.0 - smoothstep(0.025, 0.2, w));
    float tw = 0.6 + 0.4 * sin(uTime * (1.5 + aRand * 2.0) + aRand * 50.0);
    vec3 col = mix(uColA, uColB, aRand);
    float synapse = step(1.5, aKind) * (1.0 - step(2.5, aKind));
    float dust = step(2.5, aKind);
    float dim = step(0.5, aKind) * (1.0 - step(1.5, aKind));
    col = mix(col, uSyn, synapse);
    col = mix(col, uSyn * 0.55, dust);
    col *= 1.0 - dim * 0.45;
    vColor = col * (0.42 + 0.3 * tw + synapse * 0.35) + vec3(0.24, 0.92, 0.5) * head * 1.1;
    float size = uSize * (1.0 + head * 1.1 + synapse * 0.7);
    gl_PointSize = clamp(size * uScale / depth, 1.6, 22.0);
    float fog = 1.0 - smoothstep(uFogNear, uFogFar, depth);
    vAlpha = fog * uOpacity * (0.7 - dust * 0.2 + synapse * 0.3);
    gl_Position = projectionMatrix * mv;
  }
`;

// Point sprites are squares by default; no discard, so they stay square.
const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(vColor, vAlpha);
    #include <colorspace_fragment>
  }
`;

function makePixelMaterial(size: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeU,
      uScale: scaleU,
      uFogNear: fogNearU,
      uFogFar: fogFarU,
      uSize: { value: size },
      uOpacity: { value: 1 },
      uColA: { value: new THREE.Color('#3EEA80') },
      uColB: { value: new THREE.Color('#84F1AE') },
      uSyn: { value: new THREE.Color('#BBF7D2') },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function cloudGeometry(cloud: Cloud) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(cloud.position, 3));
  g.setAttribute('aDist', new THREE.BufferAttribute(cloud.dist, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(cloud.seed, 1));
  g.setAttribute('aKind', new THREE.BufferAttribute(cloud.kind, 1));
  g.setAttribute('aRand', new THREE.BufferAttribute(cloud.rand, 1));
  return g;
}

type PixelsProps = {
  cloud: Cloud;
  material: THREE.ShaderMaterial;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
};

function Pixels({ cloud, material, position, rotation, scale }: PixelsProps) {
  const geometry = useMemo(() => cloudGeometry(cloud), [cloud]);
  return <points geometry={geometry} material={material} position={position} rotation={rotation} scale={scale} frustumCulled={false} />;
}

// ── field layout ────────────────────────────────────────────────────────────
type FieldNeuron = {
  seed: number;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  detail: 'full' | 'lite';
};

// Scatter neurons through the volume the camera flies down, keeping a
// corridor around its path clear so it never passes through a cell.
function buildField(axisX: number): FieldNeuron[] {
  const rng = mulberry32(20260);
  const out: FieldNeuron[] = [];
  for (let i = 0; i < 16; i++) {
    const z = -12 - i * 3.1 - rng() * 1.5;
    let x = 0;
    let y = 0;
    do {
      x = axisX + (rng() * 2 - 1) * 9;
      y = (rng() * 2 - 1) * 5.5;
    } while (Math.hypot(x - axisX, y) < 2.6);
    out.push({
      seed: 100 + i * 17,
      position: [x, y, z],
      rotation: [rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2],
      scale: 0.9 + rng() * 0.9,
      detail: i < 7 ? 'full' : 'lite',
    });
  }
  return out;
}

type Fade = { current: { shell: number; core: number } };

function Rig({
  progress,
  fade,
  axisX,
  heroX,
  field,
  materials,
}: {
  progress: MutableRefObject<number>;
  fade: Fade;
  axisX: number;
  heroX: number;
  field: MutableRefObject<THREE.Group | null>;
  materials: { shell: THREE.ShaderMaterial; core: THREE.ShaderMaterial };
}) {
  const { camera, gl } = useThree();
  const smooth = useRef(progress.current);
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    // ease toward the target so the dive glides
    smooth.current += (progress.current - smooth.current) * (1 - Math.exp(-5 * delta));
    const p = smooth.current;

    const inField = THREE.MathUtils.smoothstep(p, 0.45, 0.7);
    const settle = 1 - THREE.MathUtils.smoothstep(p, 0.85, 1);
    const sway = inField * settle;

    const x = axisX * THREE.MathUtils.smoothstep(p, 0, 0.25) + Math.sin(p * 9) * 0.35 * sway;
    const y = Math.cos(p * 7) * 0.22 * sway;
    const z = cameraZ(p);
    camera.position.set(x, y, z);
    look.set(x * 0.9 + heroX * 0.1 * inField, y * 0.5, z - 10);
    camera.lookAt(look);

    timeU.value = state.clock.elapsedTime;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    scaleU.value = gl.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));

    materials.shell.uniforms.uOpacity.value = 1 - THREE.MathUtils.smoothstep(p, 0.08, 0.24);
    materials.core.uniforms.uOpacity.value = 1 - THREE.MathUtils.smoothstep(p, 0.36, 0.5);
    fade.current.shell = materials.shell.uniforms.uOpacity.value;
    fade.current.core = materials.core.uniforms.uOpacity.value;

    // Keep the neuron field out of sight until we're inside the brain: the
    // fog starts tight and opens up as the camera clears the far side.
    const reveal = THREE.MathUtils.smoothstep(p, 0.3, 0.6);
    fogNearU.value = THREE.MathUtils.lerp(4, 6, reveal);
    fogFarU.value = THREE.MathUtils.lerp(11, 46, reveal);
    if (field.current) field.current.visible = p > 0.28;
  });

  return null;
}

function Scene({ progress }: { progress: MutableRefObject<number> }) {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const wide = useThree((s) => s.size.width >= 1024);
  // Wide screens park the brain at 70% of the width so the headline owns the
  // left (and the particle "AI" overlay, which sits at the same spot); the
  // camera slides onto that axis as it dives, ending on a cell just right of
  // center for the headline.
  const axisX = wide ? 1.28 * aspect : 0;
  const heroX = axisX + (wide ? 1.1 : 0.4);

  const fade = useRef({ shell: 1, core: 1 });
  const field = useMemo(() => buildField(axisX), [axisX]);
  const fieldGroup = useRef<THREE.Group>(null);
  const brainGroup = useRef<THREE.Group>(null);

  const clouds = useMemo(
    () => ({
      brain: buildBrainCloud(5200, 1800),
      hero: buildNeuronCloud(7, 120),
      field: field.map((n) => buildNeuronCloud(n.seed, n.detail === 'full' ? 60 : 32, n.detail)),
      dust: buildDustCloud(1800, 26, 14, 64),
    }),
    [field],
  );
  const materials = useMemo(
    () => ({
      shell: makePixelMaterial(0.04),
      core: makePixelMaterial(0.03),
      neuron: makePixelMaterial(0.03),
      dust: makePixelMaterial(0.05),
    }),
    [],
  );

  useFrame((_, delta) => {
    if (brainGroup.current) brainGroup.current.rotation.y += delta * 0.15;
  });

  return (
    <>
      <Suspense fallback={null}>
        <group position={[axisX, 0, 0]}>
          <group ref={brainGroup}>
            <Pixels cloud={clouds.brain.shell} material={materials.shell} />
            <Pixels cloud={clouds.brain.core} material={materials.core} />
          </group>
        </group>

        <group ref={fieldGroup} visible={false}>
          {field.map((n, i) => (
            <Pixels key={n.seed} cloud={clouds.field[i]} material={materials.neuron} position={n.position} rotation={n.rotation} scale={n.scale} />
          ))}
          <Pixels cloud={clouds.hero} material={materials.neuron} position={[heroX, 0, HERO_Z]} rotation={[0.25, 0.5, 0.1]} scale={1.15} />
        </group>

        <Pixels cloud={clouds.dust} material={materials.dust} position={[axisX, 0, 4]} />
      </Suspense>

      <Rig progress={progress} fade={fade} axisX={axisX} heroX={heroX} field={fieldGroup} materials={materials} />

      <EffectComposer multisampling={0}>
        {/* a soft glow around the brightest pixels; height caps the blur
            resolution, which a glow this soft doesn't need at full size */}
        <Bloom intensity={0.5} luminanceThreshold={0.5} luminanceSmoothing={0.8} mipmapBlur height={240} />
      </EffectComposer>
    </>
  );
}

export default function HeroDiveScene({
  progress,
  still,
  paused,
}: {
  progress: MutableRefObject<number>;
  still?: boolean;
  // stop rendering entirely (hero scrolled out of view)
  paused?: boolean;
}) {
  // rebuilds the canvas if the browser drops its WebGL context
  const recovery = useWebglRecovery();
  return (
    <Canvas
      key={recovery.key}
      onCreated={recovery.onCreated}
      className="w-full h-full"
      camera={{ position: [0, 0, 7.2], fov: 48, near: 0.1, far: 120 }}
      dpr={1}
      frameloop={paused ? 'never' : still ? 'demand' : 'always'}
      gl={{ antialias: false, alpha: true }}
    >
      {/* transparent canvas: the page's own backdrop shows through behind the
          pixels, and the hero fades a dark wash in as the dive begins */}
      <Scene progress={progress} />
      <CanvasSizeGuard />
    </Canvas>
  );
}
