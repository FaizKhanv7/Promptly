import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CHAPTERS, FLIGHTS, cinemaChapter, gateFor, sampleCamera } from "./timeline";
import { seed } from "./layout";
import type { Explore } from "./explore";
import type { Frame } from "./FilmWorld";
import { buildNeuronCloud, mulberry32, type Cloud } from "../../pro/pixelClouds";

// Inside the brain: neurons along the whole route, drawn the way the expert
// intro draws them. Each one is thousands of tiny square pixels: a lumpy
// shell for the cell body and branching dendrites around it, with bright
// synapse pixels sitting on the branches. Pulses run out from the cell body
// along every branch. All neurons share one geometry and one shader, so the
// whole forest is a single draw call.

const NEURONS = 110;
// Distinct neuron shapes; every neuron is one of these, turned and sized
// differently, so the forest builds quickly without visible repeats.
const SHAPES = 14;

// One clock and one pixel scale shared by every pixel material in the film.
const timeU = { value: 0 };
const scaleU = { value: 800 };
// How far everything near the viewer is swept behind them right now: a
// spring that follows the camera's motion, so the pixels trail you while you
// move and wobble back into place when you stop.
const swayU = { value: new THREE.Vector3() };
// How far from the viewer pixels feel them, and how hard they make room.
const REACH = 7;
const SHOVE = 2.6;

// Making room for each stop: while a place's scene is on screen, pixels move
// out of a cone from the viewer to the scene, so it sits in a clear window.
// The cone's radius at the scene, for each chapter.
const CLEAR_RADIUS = [5.5, 5.5, 9.5, 12, 12, 16, 11, 10, 9];
const clearFromU = { value: new THREE.Vector3() };
const clearToU = { value: new THREE.Vector3(0, 0, -1) };
const clearRadiusU = { value: 6 };
const clearU = { value: 0 };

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
  uniform float uGain;
  uniform float uSpeed;
  uniform vec3 uColA;
  uniform vec3 uColB;
  uniform vec3 uSyn;
  uniform vec3 uSway;
  uniform vec3 uClearFrom;
  uniform vec3 uClearTo;
  uniform float uClearRadius;
  uniform float uClear;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    // You can push through them: pixels near the viewer bend out of the way
    // and get swept along behind, so branches flex around you as you pass.
    vec3 world = (modelMatrix * vec4(position, 1.0)).xyz;
    // Make room for the scene: everything near the line from the viewer to
    // it slides sideways, out to about the cone's radius. The push fades
    // to nothing at twice that, so nothing folds over itself.
    float pushed = 0.0;
    if (uClear > 0.001) {
      vec3 axis = uClearTo - uClearFrom;
      float span = max(0.001, length(axis));
      vec3 dir = axis / span;
      vec3 rel = world - uClearFrom;
      float along = dot(rel, dir);
      // A cone from the eye: it keeps widening past the scene, so pixels
      // slide out towards the edges of the screen at every depth.
      float zone = 2.0 * max(1.6, uClearRadius * max(along, 0.0) / span);
      vec3 side = rel - dir * along + (vec3(aRand, fract(aRand * 7.3), fract(aRand * 3.1)) - 0.5) * 0.02;
      float off = length(side);
      // It reaches back as far as the fog, so nothing clutters the view behind the scene either.
      float within = smoothstep(-2.0, 0.5, along) * (1.0 - smoothstep(60.0, 80.0, along));
      float fall = max(0.0, 1.0 - off / zone);
      pushed = uClear * within * fall * fall;
      world += normalize(side) * pushed * zone * 0.5;
    }
    vec3 away = world - cameraPosition;
    float touch = 1.0 - smoothstep(0.0, ${REACH.toFixed(1)}, length(away));
    touch *= touch;
    world += normalize(away + vec3(0.0001)) * touch * ${SHOVE.toFixed(1)};
    world += uSway * touch * (0.75 + aSeed * 0.5);
    vec4 mv = viewMatrix * vec4(world, 1.0);
    float depth = max(0.1, -mv.z);
    // an electric pulse: a sharp-headed band racing outward along each trunk
    float w = fract(aDist * 0.32 - uTime * (0.42 + aSeed * 0.25) * uSpeed + aSeed * 7.0);
    float head = smoothstep(0.0, 0.025, w) * (1.0 - smoothstep(0.025, 0.2, w));
    float tw = 0.6 + 0.4 * sin(uTime * (1.5 + aRand * 2.0) + aRand * 50.0);
    vec3 col = mix(uColA, uColB, aRand);
    float synapse = step(1.5, aKind) * (1.0 - step(2.5, aKind));
    float dim = step(0.5, aKind) * (1.0 - step(1.5, aKind));
    col = mix(col, uSyn, synapse);
    col *= 1.0 - dim * 0.45;
    vColor = (col * (0.42 + 0.3 * tw + synapse * 0.35 + touch * 0.5) + vec3(0.24, 0.92, 0.5) * head * 1.1) * uGain;
    float size = uSize * (1.0 + head * 1.1 + synapse * 0.7);
    // capped, so pixels passing right by the lens stay crisp squares, not blocks
    gl_PointSize = clamp(size * uScale / depth, 2.5, 12.0);
    // fade out with distance, and right in front of the lens
    float fog = (1.0 - smoothstep(uFogNear, uFogFar, depth)) * smoothstep(0.8, 3.0, depth);
    // Pixels that have been moved aside dim a little, so the edge of the
    // window stays soft instead of piling up into a bright ring.
    vAlpha = fog * (0.7 + synapse * 0.3) * (1.0 - pushed * 0.9);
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

function pixelMaterial(size: number, fogNear: number, fogFar: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeU,
      uScale: scaleU,
      uSize: { value: size },
      uFogNear: { value: fogNear },
      uFogFar: { value: fogFar },
      uGain: { value: 1 },
      uSpeed: { value: 1 },
      uColA: { value: new THREE.Color("#3EEA80") },
      uColB: { value: new THREE.Color("#84F1AE") },
      uSyn: { value: new THREE.Color("#BBF7D2") },
      uSway: swayU,
      uClearFrom: clearFromU,
      uClearTo: clearToU,
      uClearRadius: clearRadiusU,
      uClear: clearU,
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function cloudGeometry(position: Float32Array, dist: Float32Array, seeds: Float32Array, kind: Float32Array, rand: Float32Array) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("aDist", new THREE.BufferAttribute(dist, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  g.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
  g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
  return g;
}

/** Keeps the pixel size right for the current camera and canvas, and runs the sway spring. */
function PixelClock({ frame, explore, poster }: { frame: RefObject<Frame>; explore: RefObject<Explore>; poster: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const spring = useMemo(
    () => ({ last: null as THREE.Vector3 | null, vel: new THREE.Vector3(), speed: new THREE.Vector3(), aim: new THREE.Vector3(), step: new THREE.Vector3() }),
    [],
  );
  useFrame(({ clock }, delta) => {
    timeU.value = clock.elapsedTime;
    scaleU.value = gl.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));

    const dt = Math.max(1e-3, Math.min(delta, 0.05));
    const s = spring;
    if (!s.last) s.last = camera.position.clone();
    s.step.subVectors(camera.position, s.last).divideScalar(dt);
    s.last.copy(camera.position);
    // A cut or a seek jumps the camera; that isn't motion.
    if (frame.current.snap || frame.current.warp > 0 || s.step.length() > 60) s.step.set(0, 0, 0);
    s.speed.lerp(s.step, 1 - Math.exp(-dt * 6));
    // Trail behind the motion, no further than a few units.
    s.aim.copy(s.speed).multiplyScalar(-0.14);
    if (s.aim.length() > 3) s.aim.setLength(3);
    // A loose spring, under-damped, so it overshoots once and settles.
    const sway = swayU.value;
    s.vel.addScaledVector(s.aim.sub(sway), 26 * dt).multiplyScalar(Math.exp(-dt * 4.2));
    sway.addScaledVector(s.vel, dt);

    // While a place's scene is up, part the pixels in front of it; on the
    // way to the next place, let them drift back so you fly through them.
    const { t } = frame.current;
    const showing = !poster && explore.current.mode !== "travel" && frame.current.warp === 0;
    const chapter = cinemaChapter(t);
    clearU.value += ((showing ? 1 : 0) - clearU.value) * (1 - Math.exp(-dt * (showing ? 1.4 : 0.8)));
    clearFromU.value.copy(camera.position);
    clearToU.value.set(...sampleCamera(t).look);
    clearRadiusU.value += (CLEAR_RADIUS[chapter] - clearRadiusU.value) * (1 - Math.exp(-dt * 2));
  });
  return null;
}

/** Neurons around the route, each a cloud of pixels like the ones in the expert intro. */
export function NeuronForest({ frame, explore, poster, compact }: { frame: RefObject<Frame>; explore: RefObject<Explore>; poster: boolean; compact: boolean }) {
  const geometry = useMemo(() => {
    const count = compact ? Math.round(NEURONS * 0.5) : NEURONS;
    const shapes: Cloud[] = Array.from({ length: SHAPES }, (_, i) =>
      compact || i % 3 === 2 ? buildNeuronCloud(700 + i * 31, 32, "lite") : buildNeuronCloud(700 + i * 31, 56, "full"),
    );
    let total = 0;
    for (let n = 0; n < count; n++) total += shapes[n % SHAPES].count;
    const position = new Float32Array(total * 3);
    const dist = new Float32Array(total);
    const seeds = new Float32Array(total);
    const kind = new Float32Array(total);
    const rand = new Float32Array(total);

    const center = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const p = new THREE.Vector3();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sc = new THREE.Vector3();
    let o = 0;
    for (let n = 0; n < count; n++) {
      // Somewhere near the camera's route, but never in its way.
      const t = 11 + seed(n, 21) * 138;
      center.set(...sampleCamera(t).pos);
      dir.set(seed(n, 22) - 0.5, seed(n, 23) - 0.5, seed(n, 24) - 0.5).normalize();
      center.addScaledVector(dir, 8 + seed(n, 25) * 16);
      e.set(seed(n, 28) * Math.PI * 2, seed(n, 29) * Math.PI * 2, seed(n, 30) * Math.PI * 2);
      const s = 2.2 + seed(n, 26) * 1.6;
      m.compose(center, q.setFromEuler(e), sc.set(s, s, s));

      const c = shapes[n % SHAPES];
      // Each neuron fires on its own rhythm, even when it shares a shape.
      const shift = seed(n, 31);
      for (let i = 0; i < c.count; i++, o++) {
        p.set(c.position[i * 3], c.position[i * 3 + 1], c.position[i * 3 + 2]).applyMatrix4(m);
        position[o * 3] = p.x;
        position[o * 3 + 1] = p.y;
        position[o * 3 + 2] = p.z;
        dist[o] = c.dist[i];
        seeds[o] = (c.seed[i] + shift) % 1;
        kind[o] = c.kind[i];
        rand[o] = c.rand[i];
      }
    }
    return cloudGeometry(position, dist, seeds, kind, rand);
  }, [compact]);
  const material = useMemo(() => pixelMaterial(0.06, 28, 74), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (group.current) group.current.visible = !poster && frame.current.warp === 0;
  });
  return (
    <group ref={group}>
      <PixelClock frame={frame} explore={explore} poster={poster} />
      {/* Drawn before everything else see-through, so boxes and words sit on top of them. */}
      <points geometry={geometry} material={material} frustumCulled={false} renderOrder={-2} />
    </group>
  );
}

const STRANDS = 9;

/** The pixels of one fiber strand: a thin hollow tube of pixels around `points`, with synapse pixels along it. */
function strandPixels(points: THREE.Vector3[], radius: number, strandSeed: number, rng: () => number, out: number[][]) {
  const [pos, dist, seeds, kind, rand] = out;
  const curve = new THREE.CatmullRomCurve3(points);
  const length = curve.getLength();
  const steps = 160;
  const frames = curve.computeFrenetFrames(steps, false);
  const perStep = Math.max(3, Math.round((length / steps) * 70));
  const a = new THREE.Vector3();
  for (let i = 0; i < steps; i++) {
    for (let k = 0; k < perStep; k++) {
      const u = (i + rng()) / steps;
      curve.getPointAt(u, a);
      const ang = rng() * Math.PI * 2;
      const n = frames.normals[i];
      const b = frames.binormals[i];
      const synapse = rng() < 0.03;
      // mostly on the surface, so the strand reads as a hollow lattice of pixels
      const r = synapse ? radius * 1.15 : radius * (rng() < 0.8 ? 0.92 + rng() * 0.1 : rng());
      pos.push(
        a.x + (n.x * Math.cos(ang) + b.x * Math.sin(ang)) * r,
        a.y + (n.y * Math.cos(ang) + b.y * Math.sin(ang)) * r,
        a.z + (n.z * Math.cos(ang) + b.z * Math.sin(ang)) * r,
      );
      // in roughly a neuron's branch units, so pulses travel at a similar pace
      dist.push((u * length) / 2.6);
      seeds.push(strandSeed);
      kind.push(synapse ? 2 : 0);
      rand.push(rng());
    }
  }
}

/** The nerve fibers between places: a twisting bundle of pixel strands from where the viewer stops to the next gate. */
export function Fibers({ explore, poster }: { explore: RefObject<Explore>; poster: boolean }) {
  const routes = useMemo(
    () =>
      Object.keys(FLIGHTS).map((key) => {
        const chapter = Number(key);
        const from = new THREE.Vector3(...sampleCamera(CHAPTERS[chapter].at - 0.05).pos);
        const to = new THREE.Vector3(...gateFor(chapter)!);
        // Bow the fiber up and to the side so it reads as a curve, not a ruler.
        const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3(3, 4, 0));
        const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
        const frames = curve.computeFrenetFrames(80, false);
        const rng = mulberry32(9100 + chapter * 37);
        const out: number[][] = [[], [], [], [], []];
        for (let st = 0; st < STRANDS; st++) {
          const radius = 0.25 + seed(st + chapter * 17, 41) * 0.55;
          const twist = seed(st + chapter * 17, 42) * Math.PI * 2;
          const points = Array.from({ length: 41 }, (_, i) => {
            const u = i / 40;
            const angle = twist + u * Math.PI * 4;
            return curve
              .getPoint(u)
              .addScaledVector(frames.normals[i * 2], Math.cos(angle) * radius)
              .addScaledVector(frames.binormals[i * 2], Math.sin(angle) * radius);
          });
          strandPixels(points, 0.05 + seed(st + chapter * 17, 44) * 0.05, seed(st + chapter * 17, 43), rng, out);
        }
        const [pos, dist, seeds, kind, rand] = out.map((a) => new Float32Array(a));
        return { chapter, geometry: cloudGeometry(pos, dist, seeds, kind, rand), material: pixelMaterial(0.05, 30, 80) };
      }),
    [],
  );
  useEffect(
    () => () => {
      for (const r of routes) {
        r.geometry.dispose();
        r.material.dispose();
      }
    },
    [routes],
  );
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const ex = explore.current;
    for (const r of routes) {
      const active = ex.mode === "travel" && ex.next === r.chapter;
      const u = r.material.uniforms;
      // The route you're on lights up and runs faster, pulling you along it;
      // while a place's scene is up, the fibers fade back out of its way.
      u.uGain.value += ((active ? 1.0 : ex.mode === "travel" ? 0.45 : 0) - u.uGain.value) * 0.05;
      u.uSpeed.value += ((active ? 2.6 : 1) - u.uSpeed.value) * 0.05;
    }
    // Faded right out, they aren't drawn at all.
    if (group.current) group.current.visible = !poster && routes.some((r) => r.material.uniforms.uGain.value > 0.01);
  });
  return (
    <group ref={group}>
      {routes.map((r) => (
        <points key={r.chapter} geometry={r.geometry} material={r.material} frustumCulled={false} renderOrder={-2} />
      ))}
    </group>
  );
}
