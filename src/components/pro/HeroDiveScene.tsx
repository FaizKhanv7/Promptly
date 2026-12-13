import { Suspense, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from '../../lib/Canvas3D';
import { useWebglRecovery, CanvasSizeGuard } from '../../lib/useWebglRecovery';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { buildBrainCloud, buildDustCloud, buildNeuronCloud, mulberry32, type Cloud } from './pixelClouds';

// The professional hero: a brain that the camera dives into, then down a
// winding nerve that banks left and right, and out into a field of neurons,
// ending on one in close-up. Like the particle "AI" it is built from nothing
// but tiny square pixels (point sprites), no meshes. Progress (0..1) comes in
// through a ref driven by the intro timeline in ProHub. The render loop is
// paused whenever the hero is off screen.

const HERO_Z = -58;
const END_Z = HERO_Z + 6;

// The timeline, in dive progress: fly into the brain, ride the nerve, then
// glide out of its mouth across the neuron field to the final cell.
const ENTER_END = 0.22;
const NERVE_END = 0.74;
const START_Z = 7.2;

// The nerve's centre line, relative to the brain's axis: it starts inside
// the brain and swings left and right before straightening out, staying
// inside the corridor buildField keeps clear of neurons.
const NERVE_POINTS: Array<[number, number, number]> = [
  [0, 0, 0.8],
  [0, 0, -2],
  [-1.5, 0.45, -5.5],
  [1.35, -0.55, -9.5],
  [-1.45, 0.7, -13.5],
  [1.25, -0.45, -17.5],
  [-0.8, 0.3, -21.5],
  [0, 0, -25.5],
  [0, 0, -30],
];
const NERVE_RADIUS = 0.9;

function makeNerveCurve(axisX: number) {
  return new THREE.CatmullRomCurve3(
    NERVE_POINTS.map(([x, y, z]) => new THREE.Vector3(axisX + x, y, z)),
    false,
    'centripetal',
  );
}

// Rings of pixels around the curve: myelin sheath segments (body pixels)
// broken every couple of units by a pinched, bright node of Ranvier, plus a
// few specks drifting inside. Arc length is the pulse phase, so bands of
// light race down the nerve ahead of the camera.
function buildNerveCloud(curve: THREE.CatmullRomCurve3): Cloud {
  const rng = mulberry32(9090);
  const length = curve.getLength();
  const rings = Math.round(length / 0.06);
  const perRing = 26;
  const pos: number[] = [];
  const dist: number[] = [];
  const seed: number[] = [];
  const kind: number[] = [];
  const rand: number[] = [];
  const frames = curve.computeFrenetFrames(rings, false);
  const p = new THREE.Vector3();
  const push = (v: THREE.Vector3, d: number, k: number) => {
    pos.push(v.x, v.y, v.z);
    dist.push(d);
    seed.push(0.3);
    kind.push(k);
    rand.push(rng());
  };
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const d = u * length;
    curve.getPointAt(u, p);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    const segment = (d % 2.2) / 2.2;
    const node = segment > 0.9;
    // the sheath bulges between nodes and pinches in at each one
    const r = NERVE_RADIUS * (node ? 0.62 : 0.92 + 0.08 * Math.sin(segment * Math.PI));
    for (let j = 0; j < perRing; j++) {
      const a = (j / perRing) * Math.PI * 2 + rng() * 0.2 + i * 0.37;
      const rr = r * (0.94 + rng() * 0.12);
      const v = p.clone()
        .addScaledVector(n, Math.cos(a) * rr)
        .addScaledVector(b, Math.sin(a) * rr);
      push(v, d, node ? 2 : rng() < 0.3 ? 1 : 0);
    }
  }
  // specks inside the nerve, for a sense of speed
  for (let i = 0; i < 1400; i++) {
    const u = rng();
    curve.getPointAt(u, p);
    const frame = Math.min(rings, Math.round(u * rings));
    const a = rng() * Math.PI * 2;
    const rr = NERVE_RADIUS * 0.75 * Math.sqrt(rng());
    const v = p.clone()
      .addScaledVector(frames.normals[frame], Math.cos(a) * rr)
      .addScaledVector(frames.binormals[frame], Math.sin(a) * rr);
    push(v, u * length, 3);
  }
  return {
    count: dist.length,
    position: new Float32Array(pos),
    dist: new Float32Array(dist),
    seed: new Float32Array(seed),
    kind: new Float32Array(kind),
    rand: new Float32Array(rand),
  };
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

type Materials = { shell: THREE.ShaderMaterial; core: THREE.ShaderMaterial; nerve: THREE.ShaderMaterial };

function Rig({
  progress,
  axisX,
  heroX,
  curve,
  field,
  materials,
}: {
  progress: MutableRefObject<number>;
  axisX: number;
  heroX: number;
  curve: THREE.CatmullRomCurve3;
  field: MutableRefObject<THREE.Group | null>;
  materials: Materials;
}) {
  const { camera, gl } = useThree();
  const smooth = useRef(progress.current);
  const roll = useRef(0);
  const look = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const tanA = useMemo(() => new THREE.Vector3(), []);
  const tanB = useMemo(() => new THREE.Vector3(), []);
  const nerveStart = useMemo(() => curve.getPointAt(0), [curve]);
  const nerveEnd = useMemo(() => curve.getPointAt(1), [curve]);

  useFrame((state, delta) => {
    // ease toward the target so the dive glides
    smooth.current += (progress.current - smooth.current) * (1 - Math.exp(-5 * delta));
    const p = smooth.current;
    let rollTarget = 0;

    if (p <= ENTER_END) {
      // into the brain, sliding onto its axis
      const q = p / ENTER_END;
      pos.set(axisX * THREE.MathUtils.smoothstep(q, 0, 0.9), 0, THREE.MathUtils.lerp(START_Z, nerveStart.z, q));
      look.set(pos.x, 0, pos.z - 10);
    } else if (p <= NERVE_END) {
      // down the nerve, looking ahead along it and banking into each turn
      const u = (p - ENTER_END) / (NERVE_END - ENTER_END);
      curve.getPointAt(u, pos);
      curve.getPointAt(Math.min(1, u + 0.04), look);
      curve.getTangentAt(u, tanA);
      curve.getTangentAt(Math.min(1, u + 0.03), tanB);
      rollTarget = THREE.MathUtils.clamp((tanB.x - tanA.x) * -9, -0.55, 0.55);
    } else {
      // out of the nerve's mouth, across the field to the final cell
      const q = (p - NERVE_END) / (1 - NERVE_END);
      const inField = THREE.MathUtils.smoothstep(q, 0, 0.3);
      const sway = inField * (1 - THREE.MathUtils.smoothstep(q, 0.5, 1));
      pos.set(
        nerveEnd.x + Math.sin(q * 6) * 0.35 * sway,
        Math.cos(q * 5) * 0.22 * sway,
        THREE.MathUtils.lerp(nerveEnd.z, END_Z, q),
      );
      look.set(pos.x + (heroX - axisX) * 0.1 * inField, pos.y * 0.5, pos.z - 10);
    }

    roll.current += (rollTarget - roll.current) * (1 - Math.exp(-4 * delta));
    camera.position.copy(pos);
    camera.up.set(Math.sin(roll.current), Math.cos(roll.current), 0);
    camera.lookAt(look);

    timeU.value = state.clock.elapsedTime;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    scaleU.value = gl.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));

    materials.shell.uniforms.uOpacity.value = 1 - THREE.MathUtils.smoothstep(p, 0.06, 0.18);
    materials.core.uniforms.uOpacity.value = 1 - THREE.MathUtils.smoothstep(p, 0.13, 0.26);
    materials.nerve.uniforms.uOpacity.value =
      THREE.MathUtils.smoothstep(p, 0.12, 0.22) * (1 - THREE.MathUtils.smoothstep(p, NERVE_END - 0.02, NERVE_END + 0.08));

    // Tight fog inside the nerve, so it glows away into the dark ahead; it
    // opens up once the camera clears the mouth and the field comes in.
    const inside = THREE.MathUtils.smoothstep(p, 0.15, 0.25);
    const reveal = THREE.MathUtils.smoothstep(p, NERVE_END - 0.02, NERVE_END + 0.14);
    fogNearU.value = THREE.MathUtils.lerp(THREE.MathUtils.lerp(4, 2.5, inside), 6, reveal);
    fogFarU.value = THREE.MathUtils.lerp(THREE.MathUtils.lerp(11, 10, inside), 46, reveal);
    if (field.current) field.current.visible = p > NERVE_END - 0.03;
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

  const field = useMemo(() => buildField(axisX), [axisX]);
  const curve = useMemo(() => makeNerveCurve(axisX), [axisX]);
  const fieldGroup = useRef<THREE.Group>(null);
  const brainGroup = useRef<THREE.Group>(null);

  const clouds = useMemo(
    () => ({
      brain: buildBrainCloud(5200, 1800),
      hero: buildNeuronCloud(7, 120),
      field: field.map((n) => buildNeuronCloud(n.seed, n.detail === 'full' ? 60 : 32, n.detail)),
      dust: buildDustCloud(1800, 26, 14, 64),
      nerve: buildNerveCloud(curve),
    }),
    [field, curve],
  );
  const materials = useMemo(
    () => ({
      shell: makePixelMaterial(0.04),
      core: makePixelMaterial(0.03),
      neuron: makePixelMaterial(0.03),
      dust: makePixelMaterial(0.05),
      nerve: makePixelMaterial(0.022),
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

        <Pixels cloud={clouds.nerve} material={materials.nerve} />

        <Pixels cloud={clouds.dust} material={materials.dust} position={[axisX, 0, 4]} />
      </Suspense>

      <Rig progress={progress} axisX={axisX} heroX={heroX} curve={curve} field={fieldGroup} materials={materials} />

      <EffectComposer multisampling={0}>
        {/* a soft glow around the brightest pixels; height caps the blur
            resolution, which a glow this soft doesn't need at full size */}
        <Bloom intensity={0.3} luminanceThreshold={0.6} luminanceSmoothing={0.8} mipmapBlur height={240} />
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
