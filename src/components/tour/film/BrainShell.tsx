import { useEffect, useMemo, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildBrainGeometry, buildInteriorPoints } from "../../Brain";
import { FILM } from "./theme";
import type { Frame } from "./FilmWorld";
import { fiberMaterial, polylines } from "./fiber";

// The brain the viewer dives into: its folded surface and a dimmer cloud
// inside, all as points of light. Sparks of activity flicker across it, and
// it turns slowly. It only exists on the start screen and during the dive;
// once the tour starts, the viewer is inside it.

const SCALE = 1.05;
const SURFACE = 22000;
const INSIDE = 2400;
const LINKS = 2600;

const vertexShader = /* glsl */ `
  attribute float aRand;
  attribute float aSurface;
  attribute float aFold;
  uniform float uTime;
  uniform float uPixel;
  uniform float uFade;
  varying float vGlow;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    // Diving through: points near the viewer move out of the way.
    vec4 world = modelMatrix * vec4(p, 1.0);
    vec3 away = world.xyz - cameraPosition;
    float near = 1.0 - smoothstep(0.0, 3.2, length(away));
    world.xyz += normalize(away + vec3(0.0001)) * near * near * 2.2;
    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    float dist = max(0.001, -mv.z);
    // A spark: each point fires now and then, briefly and brightly.
    float phase = fract(uTime * (0.08 + aRand * 0.22) + aRand * 13.7);
    float spark = smoothstep(0.03, 0.0, abs(phase - 0.5)) * 2.4;
    // Ridges catch the light, grooves stay dark: that's what reads as folds.
    vGlow = (0.25 + aSurface * (0.25 + aFold * 1.1)) + spark;
    gl_PointSize = clamp(uPixel * (0.008 + aSurface * 0.005 + spark * 0.008) / dist, 1.0, 7.0);
    vAlpha = uFade * (aSurface > 0.5 ? 0.75 : 0.18) * smoothstep(0.3, 2.5, dist);
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vGlow;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor * vGlow, a * vAlpha);
  }
`;

export function BrainShell({ frame, poster }: { frame: RefObject<Frame>; poster: boolean }) {
  const geometry = useMemo(() => {
    // Points spread evenly over the folded surface (by triangle area, so the
    // folds show), plus a faint cloud inside.
    const mesh = buildBrainGeometry();
    const tri = mesh.getAttribute("position") as THREE.BufferAttribute;
    const inside = buildInteriorPoints(INSIDE).getAttribute("position") as THREE.BufferAttribute;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const faces = tri.count / 3;
    const areas = new Float32Array(faces);
    let total = 0;
    for (let f = 0; f < faces; f++) {
      a.fromBufferAttribute(tri, f * 3);
      b.fromBufferAttribute(tri, f * 3 + 1);
      c.fromBufferAttribute(tri, f * 3 + 2);
      total += b.sub(a).cross(c.sub(a)).length() / 2;
      areas[f] = total;
    }
    mesh.dispose();
    const count = SURFACE + INSIDE;
    const positions = new Float32Array(count * 3);
    const rand = new Float32Array(count);
    const onSurface = new Float32Array(count);
    const fold = new Float32Array(count);
    for (let i = 0; i < SURFACE; i++) {
      const pick = Math.random() * total;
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
      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      a.multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
      positions.set([a.x, a.y, a.z], i * 3);
      // How far out this point sits: ridges are further out than grooves.
      fold[i] = a.length();
      rand[i] = Math.random();
      onSurface[i] = 1;
    }
    // Normalize the depth to 0 (deepest groove) .. 1 (highest ridge).
    let lowest = Infinity;
    let highest = -Infinity;
    for (let i = 0; i < SURFACE; i++) {
      lowest = Math.min(lowest, fold[i]);
      highest = Math.max(highest, fold[i]);
    }
    for (let i = 0; i < SURFACE; i++) fold[i] = Math.pow((fold[i] - lowest) / (highest - lowest), 1.6);
    for (let k = 0; k < INSIDE; k++) {
      positions.set([inside.getX(k), inside.getY(k), inside.getZ(k)], (SURFACE + k) * 3);
      rand[SURFACE + k] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    g.setAttribute("aSurface", new THREE.BufferAttribute(onSurface, 1));
    g.setAttribute("aFold", new THREE.BufferAttribute(fold, 1));
    // Connections across the surface, joining nearby points, with pulses
    // running along them: the network part of the brain.
    const links: { points: THREE.Vector3[]; seed: number }[] = [];
    const p = new THREE.Vector3();
    const q = new THREE.Vector3();
    for (let i = 0; i < LINKS * 4 && links.length < LINKS; i++) {
      const from = Math.floor(Math.random() * SURFACE);
      const to = Math.floor(Math.random() * SURFACE);
      p.fromArray(positions, from * 3);
      q.fromArray(positions, to * 3);
      if (p.distanceTo(q) > 0.55 || p.distanceTo(q) < 0.15) continue;
      links.push({ points: [p.clone(), q.clone()], seed: Math.random() });
    }
    return { points: g, links: polylines(links) };
  }, []);
  const linkMaterial = useMemo(() => fiberMaterial(0.3, 1.6, 0.5, 1), []);
  useEffect(() => () => {
    geometry.links.dispose();
    linkMaterial.dispose();
  }, [geometry, linkMaterial]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPixel: { value: 1000 },
          uFade: { value: 1 },
          uColor: { value: new THREE.Color(FILM.glow) },
        },
      }),
    [],
  );
  useEffect(() => () => geometry.points.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const group = useMemo(() => new THREE.Group(), []);
  useFrame(({ clock, size, gl, camera }) => {
    const shown = poster || frame.current.warp > 0;
    group.visible = shown;
    if (!shown) return;
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime;
    linkMaterial.uniforms.uTime.value = clock.elapsedTime;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    u.uPixel.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360));
    // It glows harder as you fall into it.
    u.uFade.value = 1 + frame.current.warp * 1.5;
    // Seen from a little above, so the fold between the halves shows.
    group.rotation.set(0.42, -0.6 + Math.sin(clock.elapsedTime * 0.12) * 0.5, 0);
  });

  return (
    <primitive object={group}>
      <points geometry={geometry.points} material={material} scale={SCALE} frustumCulled={false} />
      <lineSegments geometry={geometry.links} material={linkMaterial} scale={SCALE} frustumCulled={false} />
    </primitive>
  );
}
