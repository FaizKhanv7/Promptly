import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CHAPTERS, PLACE, TUNNEL, cinemaChapter, easeOutBack, smooth } from "./timeline";
import { MORPH, SHAPE_COUNT, SHAPE_OF, TUNNEL_LENGTH, seed, shapePoint } from "./layout";
import type { Frame } from "./FilmWorld";
import { buildBrainGeometry } from "../../Brain";

// The light the film is made of: one swarm of tiny square pixels, drawn the
// same way as the neurons. It bursts out of a seed after the dive and gathers
// into a brain, spreads into a field behind the tokens, winds into a galaxy of
// meaning, streams through the layers, domes over the answer, scatters at
// the limits and settles into a brain again at the end. Each pixel leaves for
// its next shape at its own moment, so it arrives as a wave. Pixels near the
// viewer move out of the way, and trail a little behind them as they fly.

// How bright the swarm is at each stop. Dim behind the tokens and the answer,
// so the words in front stay easy to read.
const OPACITY = [0.4, 0.75, 0.24, 0.85, 0.6, 0.95, 0.24, 0.4, 1];
const COLORS = ["#3EEA80", "#26D46B", "#5CF294", "#84F1AE", "#2FDB72"];

const VERTEX = /* glsl */ `
  attribute vec3 aS0; attribute vec3 aS1; attribute vec3 aS2;
  attribute vec3 aS3; attribute vec3 aS4; attribute vec3 aS5;
  attribute vec3 aColor; attribute float aRand; attribute float aFold;
  uniform float uFrom[6]; uniform float uTo[6];
  uniform float uMix; uniform float uTime; uniform float uBurst;
  uniform float uScatter; uniform float uOpacity; uniform float uScale; uniform float uSize;
  uniform vec3 uVel;
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec3 s0 = aS0 * uBurst;
    // The layers' shape is a stream that keeps flowing past the camera.
    vec3 s3 = vec3(aS3.xy, ${(TUNNEL.z0 + 4 - TUNNEL_LENGTH).toFixed(1)} + mod(aS3.z + uTime * 5.0, ${TUNNEL_LENGTH.toFixed(1)}));
    vec3 a = s0 * uFrom[0] + aS1 * uFrom[1] + aS2 * uFrom[2] + s3 * uFrom[3] + aS4 * uFrom[4] + aS5 * uFrom[5];
    vec3 b = s0 * uTo[0] + aS1 * uTo[1] + aS2 * uTo[2] + s3 * uTo[3] + aS4 * uTo[4] + aS5 * uTo[5];
    // Each pixel leaves at its own moment, so the swarm arrives as a wave,
    // arcing up and out on the way.
    float m = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - aRand * 0.6, 0.0, 1.0));
    vec3 p = mix(a, b, m);
    float travel = sin(m * 3.14159);
    p += vec3(sin(aRand * 40.0) * 2.0, cos(aRand * 53.0) * 2.0 + 1.2, sin(aRand * 71.0)) * travel;
    // A slow breath, so a settled shape still feels alive.
    p += vec3(sin(uTime * 0.41 + aRand * 40.0), cos(uTime * 0.33 + aRand * 31.0), sin(uTime * 0.27 + aRand * 17.0)) * 0.08;
    p += (vec3(fract(aRand * 91.7), fract(aRand * 57.3), fract(aRand * 33.1)) - 0.5) * uScatter * 7.0;
    // Being inside it: pixels near the viewer move out of the way and get
    // dragged a little behind them as they fly.
    vec3 away = p - cameraPosition;
    float near = 1.0 - smoothstep(0.0, 4.5, length(away));
    p += normalize(away + vec3(0.0001)) * near * near * 1.8;
    p -= uVel * (0.18 + aRand * 0.2) * (1.0 - smoothstep(0.0, 9.0, length(away)));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = max(0.1, -mv.z);
    gl_Position = projectionMatrix * mv;
    // Square pixels, never bigger than a few screen pixels, so they stay crisp.
    gl_PointSize = clamp(uSize * (0.65 + aRand * 0.7) * uScale / depth, 1.5, 8.0);
    float tw = 0.75 + 0.25 * sin(uTime * (1.3 + aRand * 2.2) + aRand * 60.0);
    // While the swarm is a brain, ridges catch the light and grooves stay
    // dark: that's what makes the folds read.
    float asBrain = mix(uFrom[0] + uFrom[5], uTo[0] + uTo[5], m);
    vColor = aColor * tw * mix(1.0, 0.2 + aFold * 1.3, asBrain);
    vAlpha = uOpacity * (1.0 - smoothstep(46.0, 96.0, depth)) * smoothstep(0.8, 4.0, depth);
  }
`;

/**
 * The brain the swarm gathers into after the dive: points spread evenly over
 * the same folded surface the viewer just dived through (by triangle area, so
 * the folds show), turned the same way, so it reads as that brain re-forming.
 */
function brainSurface(count: number): { points: Float32Array<ArrayBuffer>; fold: Float32Array<ArrayBuffer> } {
  const mesh = buildBrainGeometry();
  const tri = mesh.getAttribute("position") as THREE.BufferAttribute;
  const faces = tri.count / 3;
  const areas = new Float32Array(faces);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  let total = 0;
  for (let f = 0; f < faces; f++) {
    a.fromBufferAttribute(tri, f * 3);
    b.fromBufferAttribute(tri, f * 3 + 1);
    c.fromBufferAttribute(tri, f * 3 + 2);
    total += b.sub(a).cross(c.sub(a)).length() / 2;
    areas[f] = total;
  }
  const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.42, -0.6, 0)).scale(new THREE.Vector3(1.45, 1.45, 1.45));
  const out = new Float32Array(count * 3);
  const fold = new Float32Array(count);
  const radius = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    // Most of the swarm makes the brain; the rest hangs around it as faint
    // dust, so it never packs into one solid glowing mass.
    if (seed(k, 66) > 0.42) {
      const dir = new THREE.Vector3(seed(k, 67) - 0.5, seed(k, 68) - 0.5, seed(k, 69) - 0.5).normalize();
      const p = dir.multiplyScalar(7 + seed(k, 70) * 16);
      out.set([p.x, p.y, p.z], k * 3);
      fold[k] = 0.25;
      radius[k] = -1;
      continue;
    }
    const pick = seed(k, 61) * total;
    let lo = 0;
    let hi = faces - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (areas[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    a.fromBufferAttribute(tri, lo * 3);
    b.fromBufferAttribute(tri, lo * 3 + 1);
    c.fromBufferAttribute(tri, lo * 3 + 2);
    let u = seed(k, 62);
    let v = seed(k, 63);
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    a.multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
    // A few pixels sit just inside the surface, for depth.
    // How far out this point sits: ridges are further out than grooves.
    radius[k] = a.length();
    if (seed(k, 64) < 0.12) {
      a.multiplyScalar(0.55 + seed(k, 65) * 0.4);
      radius[k] = -2;
    }
    a.applyMatrix4(turn);
    out.set([a.x, a.y, a.z], k * 3);
  }
  mesh.dispose();
  // Depth on the surface, from 0 (deepest groove) to 1 (highest ridge).
  let lowest = Infinity;
  let highest = -Infinity;
  for (let k = 0; k < count; k++)
    if (radius[k] > 0) {
      lowest = Math.min(lowest, radius[k]);
      highest = Math.max(highest, radius[k]);
    }
  for (let k = 0; k < count; k++) {
    if (radius[k] > 0) fold[k] = Math.pow((radius[k] - lowest) / Math.max(1e-6, highest - lowest), 1.6);
    else if (radius[k] === -2) fold[k] = 0.15;
  }
  return { points: out, fold };
}

const FRAGMENT = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main() {
    gl_FragColor = vec4(vColor, vAlpha);
    #include <colorspace_fragment>
  }
`;

export function Swarm({ frame, reduced, compact, poster }: { frame: RefObject<Frame>; reduced: boolean; compact: boolean; poster: boolean }) {
  const count = compact ? 7000 : 18000;
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const shapes = Array.from({ length: SHAPE_COUNT }, () => new Float32Array(count * 3));
    const colors = new Float32Array(count * 3);
    const rand = new Float32Array(count);
    const palette = COLORS.map((hex) => new THREE.Color(hex));
    for (let k = 0; k < count; k++) {
      shapes.forEach((array, shape) => {
        if (shape > 0 && shape < 5) array.set(shapePoint(shape, k, count), k * 3);
      });
      const tint = palette[Math.floor(seed(k, 8) * palette.length)];
      // A few pixels burn brighter, like the synapses on the neurons.
      const level = seed(k, 9) < 0.06 ? 1.6 : 0.55 + seed(k, 10) * 0.4;
      colors.set([tint.r * level, tint.g * level, tint.b * level], k * 3);
      rand[k] = seed(k, 11);
    }
    const brain = brainSurface(count);
    shapes[0] = brain.points;
    // The end: the same brain again, larger, at the core where the answer was made.
    for (let k = 0; k < count; k++)
      shapes[5].set(
        [PLACE.core[0] + brain.points[k * 3] * 1.55, PLACE.core[1] + brain.points[k * 3 + 1] * 1.55, PLACE.core[2] + brain.points[k * 3 + 2] * 1.55],
        k * 3,
      );
    g.setAttribute("position", new THREE.BufferAttribute(shapes[0], 3));
    g.setAttribute("aFold", new THREE.BufferAttribute(brain.fold, 1));
    shapes.forEach((array, i) => g.setAttribute(`aS${i}`, new THREE.BufferAttribute(array, 3)));
    g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    return g;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uFrom: { value: [1, 0, 0, 0, 0, 0] },
          uTo: { value: [1, 0, 0, 0, 0, 0] },
          uMix: { value: 1 },
          uTime: { value: 0 },
          uBurst: { value: 0.03 },
          uScatter: { value: 0 },
          uOpacity: { value: 1 },
          uScale: { value: 800 },
          uSize: { value: 0.05 },
          uVel: { value: new THREE.Vector3() },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const gl = useThree((s) => s.gl);
  const lastCam = useRef<THREE.Vector3 | null>(null);
  const camVel = useMemo(() => new THREE.Vector3(), []);
  const moved = useMemo(() => new THREE.Vector3(), []);
  const points = useRef<THREE.Points>(null);

  useFrame(({ camera }, dt) => {
    const u = material.uniforms;
    // Outside the brain, before the dive, the swarm doesn't exist yet.
    if (points.current) points.current.visible = !poster && frame.current.warp === 0;
    // The viewer's velocity, smoothed, so the swarm can trail behind them.
    if (!lastCam.current) lastCam.current = camera.position.clone();
    const step = Math.max(1e-3, Math.min(dt, 0.1));
    moved.copy(camera.position).sub(lastCam.current).divideScalar(step);
    // A cut or a seek jumps the camera; that isn't motion.
    if (moved.length() > 40 || frame.current.snap) moved.set(0, 0, 0);
    camVel.lerp(moved, 1 - Math.exp(-step * 4));
    lastCam.current.copy(camera.position);
    (u.uVel.value as THREE.Vector3).copy(reduced ? moved.set(0, 0, 0) : camVel);

    const { t } = frame.current;
    const chapter = cinemaChapter(t);
    const local = t - CHAPTERS[chapter].at;
    const from = SHAPE_OF[Math.max(0, chapter - 1)];
    const to = SHAPE_OF[chapter];
    for (let i = 0; i < SHAPE_COUNT; i++) {
      u.uFrom.value[i] = i === from ? 1 : 0;
      u.uTo.value[i] = i === to ? 1 : 0;
    }
    u.uMix.value = MORPH[chapter] ? smooth(local, 0, MORPH[chapter]) : 1;
    u.uTime.value = reduced ? 0 : t;

    // A tiny seed of light that bursts open on the title hit.
    const hit = t - CHAPTERS[1].at - 0.6;
    u.uBurst.value = chapter > 1 ? 1 : hit < 0 ? 0.03 * (1 - smooth(hit, -0.6, 0) * 0.7) : Math.max(0.01, easeOutBack(hit / 1.7));
    const limits = CHAPTERS[7].at;
    u.uScatter.value = reduced ? 0 : smooth(t, limits + 0.2, limits + 2) * (1 - smooth(t, CHAPTERS[8].at, CHAPTERS[8].at + 3));
    const before = OPACITY[Math.max(0, chapter - 1)];
    // Packed into the seed, every pixel lands on one spot, so the swarm stays
    // dim until it bursts open.
    const seedDim = 0.03 + 0.97 * smooth(u.uBurst.value, 0.05, 0.7);
    u.uOpacity.value = (before + (OPACITY[chapter] - before) * smooth(local, 0, 2)) * seedDim;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    u.uScale.value = gl.domElement.height / (2 * Math.tan((fov * Math.PI) / 360));
  });

  // Drawn after the neurons but before boxes and words, which stay on top.
  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} renderOrder={-1} />;
}
