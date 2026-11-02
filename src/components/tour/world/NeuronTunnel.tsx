import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CURVE, INSIDE_RANGE, ZONES } from './path';

// The inside of the AI: neurons line the whole route, wired together by
// connections with pulses racing along them, so the ride always feels like
// travelling through a living network.

const COLORS = ['#0F5230', '#1B673B', '#1F8549', '#26A75C', '#36C672', '#5ADC8C', '#8BE3AE', '#B9E3C9'];

const pointVertex = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixel;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor;
    vec3 p = position + 0.12 * vec3(sin(uTime * 0.6 + aSeed * 40.0), cos(uTime * 0.5 + aSeed * 31.0), sin(uTime * 0.7 + aSeed * 17.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float twinkle = 0.7 + 0.3 * sin(uTime * 2.2 + aSeed * 60.0);
    gl_PointSize = aSize * uPixel * twinkle * (10.0 / -mv.z);
    vAlpha = smoothstep(80.0, 18.0, -mv.z) * 0.9;
  }
`;
const pointFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.15, d) * vAlpha);
  }
`;
const lineVertex = /* glsl */ `
  attribute float aSeed;
  attribute float aEnd;
  uniform float uTime;
  varying float vFire;
  varying float vEnd;
  varying float vFade;
  void main() {
    vFire = fract(uTime * (0.25 + aSeed * 0.5) + aSeed * 7.0);
    vEnd = aEnd;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFade = smoothstep(70.0, 12.0, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const lineFragment = /* glsl */ `
  varying float vFire;
  varying float vEnd;
  varying float vFade;
  void main() {
    float pulse = smoothstep(0.18, 0.0, abs(vEnd - vFire));
    vec3 col = mix(vec3(0.62, 0.86, 0.72), vec3(0.1, 0.5, 0.28), pulse);
    gl_FragColor = vec4(col, (0.1 + pulse * 0.6) * vFade);
  }
`;

export default function NeuronTunnel({ reduced }: { reduced: boolean }) {
  const { points, lines, pointMat, lineMat } = useMemo(() => {
    const N = 9000;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const seed = new Float32Array(N);
    const tmp = new THREE.Color();
    const zones = Object.values(ZONES);
    const [t0, t1] = INSIDE_RANGE;
    const p = new THREE.Vector3();
    let n = 0;
    for (let tries = 0; n < N && tries < N * 3; tries += 1) {
      const t = t0 + Math.random() * (t1 - t0);
      CURVE.getPoint(t, p);
      const ang = Math.random() * Math.PI * 2;
      const r = 6 + Math.pow(Math.random(), 0.8) * 16;
      const x = p.x + Math.cos(ang) * r;
      const y = p.y + Math.sin(ang) * r * 0.85;
      const z = p.z + (Math.random() - 0.5) * 6;
      // Keep each zone's stage clear.
      let clear = true;
      for (const zc of zones) {
        if (Math.hypot(x - zc.x, y - zc.y, z - zc.z) < 9.5) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      pos[n * 3] = x;
      pos[n * 3 + 1] = y;
      pos[n * 3 + 2] = z;
      tmp.set(COLORS[Math.floor(Math.random() * COLORS.length)]);
      col[n * 3] = tmp.r;
      col[n * 3 + 1] = tmp.g;
      col[n * 3 + 2] = tmp.b;
      size[n] = 1 + Math.random() * 2.4;
      seed[n] = Math.random();
      n += 1;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, n * 3), 3));
    pg.setAttribute('aColor', new THREE.BufferAttribute(col.slice(0, n * 3), 3));
    pg.setAttribute('aSize', new THREE.BufferAttribute(size.slice(0, n), 1));
    pg.setAttribute('aSeed', new THREE.BufferAttribute(seed.slice(0, n), 1));

    // Wire neighbours: sort by z so nearby indices are near in space.
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => pos[a * 3 + 2] - pos[b * 3 + 2]);
    const lp: number[] = [];
    const ls: number[] = [];
    const le: number[] = [];
    for (let k = 0; k < order.length && lp.length / 6 < 5200; k += 1) {
      const a = order[k];
      for (let j = 1; j <= 3; j += 1) {
        const b = order[k + Math.floor(Math.random() * 12) + 1];
        if (b === undefined) continue;
        const dx = pos[a * 3] - pos[b * 3];
        const dy = pos[a * 3 + 1] - pos[b * 3 + 1];
        const dz = pos[a * 3 + 2] - pos[b * 3 + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > 4.2 || d < 0.6) continue;
        lp.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
        const s = Math.random();
        ls.push(s, s);
        le.push(0, 1);
      }
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lp), 3));
    lg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(ls), 1));
    lg.setAttribute('aEnd', new THREE.BufferAttribute(new Float32Array(le), 1));

    const pm = new THREE.ShaderMaterial({
      vertexShader: pointVertex,
      fragmentShader: pointFragment,
      uniforms: { uTime: { value: 0 }, uPixel: { value: 1 } },
      transparent: true,
      depthWrite: false,
    });
    const lm = new THREE.ShaderMaterial({
      vertexShader: lineVertex,
      fragmentShader: lineFragment,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });
    return { points: pg, lines: lg, pointMat: pm, lineMat: lm };
  }, []);

  useFrame((state) => {
    const t = reduced ? 0 : state.clock.elapsedTime;
    pointMat.uniforms.uTime.value = t;
    pointMat.uniforms.uPixel.value = state.gl.getPixelRatio() * (state.size.height / 900) * 3;
    lineMat.uniforms.uTime.value = t;
  });

  return (
    <>
      <lineSegments geometry={lines} material={lineMat} frustumCulled={false} />
      <points geometry={points} material={pointMat} frustumCulled={false} />
    </>
  );
}
