import * as THREE from "three";
import { FILM } from "./theme";

// Glowing lines with pulses running along them, shared by the neurons, the
// nerve fibers and the brain's surface links.

// A line where pulses travel from start (along = 0) to end (along = 1).
const fiberVertex = /* glsl */ `
  attribute float aAlong;
  attribute float aSeed;
  varying float vAlong;
  varying float vSeed;
  varying float vFade;
  void main() {
    vAlong = aAlong;
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float dist = -mv.z;
    vFade = (1.0 - smoothstep(30.0, 80.0, dist)) * smoothstep(0.4, 2.0, dist);
    gl_Position = projectionMatrix * mv;
  }
`;
const fiberFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uBase;
  uniform float uPulse;
  uniform float uSpeed;
  uniform float uRepeat;
  varying float vAlong;
  varying float vSeed;
  varying float vFade;
  void main() {
    float x = fract(vAlong * uRepeat - uTime * uSpeed * (0.6 + vSeed * 0.8) + vSeed * 7.0);
    float pulse = smoothstep(0.86, 0.995, x) * (1.0 - smoothstep(0.995, 1.0, x));
    float a = (uBase * (1.0 - vAlong * 0.6) + pulse * uPulse) * vFade;
    gl_FragColor = vec4(uColor * (1.0 + pulse * 1.5), a);
  }
`;

export function fiberMaterial(base: number, pulse: number, speed: number, repeat: number) {
  return new THREE.ShaderMaterial({
    vertexShader: fiberVertex,
    fragmentShader: fiberFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(FILM.glow) },
      uTime: { value: 0 },
      uBase: { value: base },
      uPulse: { value: pulse },
      uSpeed: { value: speed },
      uRepeat: { value: repeat },
    },
  });
}

/** Line segments from polylines, with how far along each vertex is. */
export function polylines(lines: { points: THREE.Vector3[]; seed: number }[]) {
  const segments = lines.reduce((n, l) => n + l.points.length - 1, 0);
  const positions = new Float32Array(segments * 6);
  const along = new Float32Array(segments * 2);
  const seeds = new Float32Array(segments * 2);
  let s = 0;
  for (const line of lines) {
    const last = line.points.length - 1;
    for (let i = 0; i < last; i++) {
      const a = line.points[i];
      const b = line.points[i + 1];
      positions.set([a.x, a.y, a.z, b.x, b.y, b.z], s * 6);
      along.set([i / last, (i + 1) / last], s * 2);
      seeds.set([line.seed, line.seed], s * 2);
      s++;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("aAlong", new THREE.BufferAttribute(along, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  return g;
}

