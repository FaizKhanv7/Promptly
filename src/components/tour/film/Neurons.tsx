import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CHAPTERS, FLIGHTS, gateFor, sampleCamera } from "./timeline";
import { seed } from "./layout";
import { FILM } from "./theme";
import { glowTexture } from "./labelKit";
import { fiberMaterial, polylines } from "./fiber";
import type { Explore } from "./explore";
import type { Frame } from "./FilmWorld";

// Inside the brain: neurons along the whole route, with pulses of light
// running out along their branches, and the nerve fibers the viewer flies
// along between places. Everything is lines and points drawn by one shader
// each, so a few draw calls cover the whole interior.

const NEURONS = 460;
const BRANCHES = 6;

/** Neurons scattered around the route, each a bright body with branching dendrites. */
export function NeuronForest({ frame, poster, compact }: { frame: RefObject<Frame>; poster: boolean; compact: boolean }) {
  const built = useMemo(() => {
    const count = compact ? Math.round(NEURONS * 0.55) : NEURONS;
    const lines: { points: THREE.Vector3[]; seed: number }[] = [];
    const bodies = new Float32Array(count * 3);
    const bodySeeds = new Float32Array(count);
    const center = new THREE.Vector3();
    const dir = new THREE.Vector3();
    for (let n = 0; n < count; n++) {
      // Somewhere near the camera's route, but never in its way.
      const t = 11 + seed(n, 21) * 138;
      center.set(...sampleCamera(t).pos);
      dir.set(seed(n, 22) - 0.5, seed(n, 23) - 0.5, seed(n, 24) - 0.5).normalize();
      center.addScaledVector(dir, 6 + seed(n, 25) * 16);
      bodies.set([center.x, center.y, center.z], n * 3);
      bodySeeds[n] = seed(n, 26);
      for (let b = 0; b < BRANCHES; b++) {
        const heading = new THREE.Vector3(seed(n * 9 + b, 27) - 0.5, seed(n * 9 + b, 28) - 0.5, seed(n * 9 + b, 29) - 0.5).normalize();
        const length = 1.4 + seed(n * 9 + b, 30) * 3.6;
        const points = [center.clone()];
        const at = center.clone();
        for (let k = 1; k <= 6; k++) {
          // Each step bends a little, so branches curl like real dendrites.
          heading.x += (seed(n * 97 + b * 7 + k, 31) - 0.5) * 0.7;
          heading.y += (seed(n * 97 + b * 7 + k, 32) - 0.5) * 0.7;
          heading.z += (seed(n * 97 + b * 7 + k, 33) - 0.5) * 0.7;
          heading.normalize();
          at.addScaledVector(heading, length / 6);
          points.push(at.clone());
          // A side shoot from the middle of every other branch.
          if (k === 3 && b % 2 === 0) {
            const side = heading.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.1);
            const shoot = [at.clone()];
            const tip = at.clone();
            for (let j = 1; j <= 3; j++) {
              tip.addScaledVector(side, length / 9);
              shoot.push(tip.clone());
            }
            lines.push({ points: shoot, seed: seed(n * 13 + b, 34) });
          }
        }
        lines.push({ points, seed: seed(n * 11 + b, 35) });
      }
    }
    const branchGeometry = polylines(lines);
    const bodyGeometry = new THREE.BufferGeometry();
    bodyGeometry.setAttribute("position", new THREE.BufferAttribute(bodies, 3));
    bodyGeometry.setAttribute("aSeed", new THREE.BufferAttribute(bodySeeds, 1));
    return { branchGeometry, bodyGeometry };
  }, [compact]);
  const branchMaterial = useMemo(() => fiberMaterial(0.16, 0.9, 0.35, 1), []);
  const bodyMaterial = useMemo(
    () =>
      new THREE.PointsMaterial({ color: FILM.hot, map: glowTexture(), size: 0.5, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }),
    [],
  );
  useEffect(
    () => () => {
      built.branchGeometry.dispose();
      built.bodyGeometry.dispose();
      branchMaterial.dispose();
      bodyMaterial.dispose();
    },
    [built, branchMaterial, bodyMaterial],
  );
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.visible = !poster && frame.current.warp === 0;
    branchMaterial.uniforms.uTime.value = clock.elapsedTime;
    // The bodies breathe together, slowly.
    bodyMaterial.opacity = 0.65 + Math.sin(clock.elapsedTime * 1.3) * 0.2;
  });
  return (
    <group ref={group}>
      <lineSegments geometry={built.branchGeometry} material={branchMaterial} frustumCulled={false} />
      <points geometry={built.bodyGeometry} material={bodyMaterial} frustumCulled={false} />
    </group>
  );
}

const STRANDS = 9;

/** The nerve fibers between places: a twisting bundle from where the viewer stops to the next gate. */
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
        const lines = Array.from({ length: STRANDS }, (_, s) => {
          const radius = 0.25 + seed(s + chapter * 17, 41) * 0.55;
          const twist = seed(s + chapter * 17, 42) * Math.PI * 2;
          const points = Array.from({ length: 81 }, (_, i) => {
            const u = i / 80;
            const angle = twist + u * Math.PI * 4;
            return curve
              .getPoint(u)
              .addScaledVector(frames.normals[i], Math.cos(angle) * radius)
              .addScaledVector(frames.binormals[i], Math.sin(angle) * radius);
          });
          return { points, seed: seed(s + chapter * 17, 43) };
        });
        return { chapter, geometry: polylines(lines), material: fiberMaterial(0.12, 1.1, 0.25, 3) };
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
  useFrame(({ clock }) => {
    if (group.current) group.current.visible = !poster;
    const ex = explore.current;
    for (const r of routes) {
      const active = ex.mode === "travel" && ex.next === r.chapter;
      const u = r.material.uniforms;
      u.uTime.value = clock.elapsedTime;
      // The route you're on lights up and runs faster, pulling you along it.
      u.uBase.value += ((active ? 0.45 : 0.1) - u.uBase.value) * 0.05;
      u.uSpeed.value += ((active ? 0.55 : 0.2) - u.uSpeed.value) * 0.05;
    }
  });
  return (
    <group ref={group}>
      {routes.map((r) => (
        <lineSegments key={r.chapter} geometry={r.geometry} material={r.material} frustumCulled={false} />
      ))}
    </group>
  );
}
