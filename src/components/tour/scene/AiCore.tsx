import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// The AI model at the heart of the tour: a cloud of thousands of "neurons"
// wired by connections that fire as it thinks. It's the lab's CARVIS orb
// redrawn for a light page: the brain's mint greens with normal blending (additive glow
// disappears on white) and soft round points.

export type CoreMood = {
  /** 0 calm … 1 thinking hard: tighter cloud, faster spin, more firing. */
  energy: number;
  /** Show the stacked layer rings around the model. */
  layers: boolean;
  /** Particles stream between the model and the current station. */
  flow: 'in' | 'out' | 'none';
};

const BRAIN_GREEN = '#3EEA80';
const POINT_COLORS = [BRAIN_GREEN, '#84F1AE', '#84F1AE', '#BBF7D2'];

const pointVertex = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;
  uniform float uTime;
  uniform float uEnergy;
  uniform float uPixel;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor;
    vec3 p = position;
    // Breathing + a little per-neuron wander.
    float r = length(p);
    float squeeze = mix(1.0, 0.82, uEnergy);
    p *= squeeze + 0.03 * sin(uTime * 1.2 + aSeed * 6.2831);
    p += 0.06 * vec3(sin(uTime * 0.7 + aSeed * 40.0), cos(uTime * 0.9 + aSeed * 31.0), sin(uTime * 0.8 + aSeed * 17.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float twinkle = 0.75 + 0.25 * sin(uTime * (2.0 + uEnergy * 4.0) + aSeed * 50.0);
    gl_PointSize = aSize * uPixel * twinkle * (10.0 / -mv.z);
    vAlpha = mix(0.55, 0.95, smoothstep(3.2, 0.0, r));
  }
`;

const pointFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.2, d) * vAlpha;
    gl_FragColor = vec4(vColor, a);
    #include <colorspace_fragment>
  }
`;

const lineVertex = /* glsl */ `
  attribute float aSeed;
  attribute float aEnd;
  uniform float uTime;
  uniform float uEnergy;
  varying float vFire;
  varying float vEnd;
  void main() {
    vec3 p = position * mix(1.0, 0.82, uEnergy);
    // A pulse races along each connection; more of them fire at high energy.
    float speed = 0.35 + uEnergy * 1.4;
    float phase = fract(uTime * speed * (0.6 + aSeed) + aSeed * 13.0);
    vFire = phase;
    vEnd = aEnd;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const lineFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uEnergy;
  varying float vFire;
  varying float vEnd;
  void main() {
    float pulse = smoothstep(0.22, 0.0, abs(vEnd - vFire));
    float a = 0.08 + 0.16 * uEnergy + pulse * (0.45 + 0.5 * uEnergy);
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

// Starburst rays shooting out of the core, like the lab orb mid-thought.
const rayVertex = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  uniform float uTime;
  uniform float uEnergy;
  varying float vA;
  void main() {
    float flicker = 0.55 + 0.45 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 30.0);
    float reach = mix(0.55, 1.0, uEnergy) * (0.8 + 0.2 * sin(uTime * 0.8 + aSeed * 12.0));
    vec3 p = position * mix(1.0, reach, aT);
    vA = (1.0 - aT) * flicker;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const rayFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uEnergy;
  varying float vA;
  void main() {
    gl_FragColor = vec4(uColor, vA * (0.22 + 0.45 * uEnergy));
    #include <colorspace_fragment>
  }
`;

function softDisc(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(187,247,210,0.95)');
  grad.addColorStop(0.35, 'rgba(132, 241, 174,0.45)');
  grad.addColorStop(1, 'rgba(221, 251, 232,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function AiCore({ mood, stationRef, reduced }: { mood: CoreMood; stationRef: React.RefObject<THREE.Vector3>; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const flow = useRef<THREE.Points>(null);
  const energy = useRef(mood.energy);
  const ringFade = useRef(0);

  const N = 6500;
  const { pointGeo, lineGeo, rayGeo } = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const seed = new Float32Array(N);
    const tmp = new THREE.Color();
    for (let i = 0; i < N; i += 1) {
      // Denser at the center, with a few long "dendrite" spikes like the lab orb.
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spike = Math.random() < 0.12;
      const r = spike ? 1.2 + Math.pow(Math.random(), 1.6) * 3.6 : Math.pow(Math.random(), 0.55) * 2.6;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      const shade = Math.min(POINT_COLORS.length - 1, Math.floor((r / 3.2) * POINT_COLORS.length + Math.random() * 1.5));
      tmp.set(POINT_COLORS[shade]);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
      size[i] = 0.7 + Math.random() * 1.6;
      seed[i] = Math.random();
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pg.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    pg.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

    // Connections between nearby neurons (sampled, not all pairs).
    const lp: number[] = [];
    const ls: number[] = [];
    const le: number[] = [];
    const M = 1600;
    for (let k = 0; k < 9000 && lp.length / 6 < M; k += 1) {
      const a = Math.floor(Math.random() * N);
      const b = Math.floor(Math.random() * N);
      const dx = pos[a * 3] - pos[b * 3];
      const dy = pos[a * 3 + 1] - pos[b * 3 + 1];
      const dz = pos[a * 3 + 2] - pos[b * 3 + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 0.35 || d > 1.5) continue;
      lp.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
      const s = Math.random();
      ls.push(s, s);
      le.push(0, 1);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lp), 3));
    lg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(ls), 1));
    lg.setAttribute('aEnd', new THREE.BufferAttribute(new Float32Array(le), 1));
    // Rays: long thin spokes from the center with a fading tail.
    const rp: number[] = [];
    const rt: number[] = [];
    const rs: number[] = [];
    for (let k = 0; k < 220; k += 1) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph));
      const len = 2.4 + Math.pow(Math.random(), 2) * 4.2;
      const s0 = Math.random();
      rp.push(dir.x * 0.25, dir.y * 0.25, dir.z * 0.25, dir.x * len, dir.y * len, dir.z * len);
      rt.push(0, 1);
      rs.push(s0, s0);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rp), 3));
    rg.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(rt), 1));
    rg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(rs), 1));
    return { pointGeo: pg, lineGeo: lg, rayGeo: rg };
  }, []);

  const pointMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: pointVertex,
        fragmentShader: pointFragment,
        uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 }, uPixel: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  const lineMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: lineVertex,
        fragmentShader: lineFragment,
        uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 }, uColor: { value: new THREE.Color(BRAIN_GREEN) } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  const rayMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: rayVertex,
        fragmentShader: rayFragment,
        uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 }, uColor: { value: new THREE.Color(BRAIN_GREEN) } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  const glow = useMemo(() => softDisc(), []);

  // Flow particles between the model and the active station.
  const F = 320;
  const flowData = useMemo(() => {
    const pos = new Float32Array(F * 3);
    const off = Array.from({ length: F }, () => ({
      t: Math.random(),
      speed: 0.18 + Math.random() * 0.3,
      ox: (Math.random() - 0.5) * 1.4,
      oy: (Math.random() - 0.5) * 1.4,
      oz: (Math.random() - 0.5) * 1.4,
    }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { g, off };
  }, []);
  const flowOpacity = useRef(0);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.1);
    energy.current += (mood.energy - energy.current) * Math.min(1, dt * 1.5);
    pointMat.uniforms.uTime.value = t;
    pointMat.uniforms.uEnergy.value = energy.current;
    pointMat.uniforms.uPixel.value = state.gl.getPixelRatio() * (state.size.height / 900) * 3.2;
    lineMat.uniforms.uTime.value = t;
    lineMat.uniforms.uEnergy.value = energy.current;
    rayMat.uniforms.uTime.value = t;
    rayMat.uniforms.uEnergy.value = energy.current;
    if (group.current && !reduced) {
      group.current.rotation.y += dt * (0.08 + energy.current * 0.35);
      group.current.rotation.x = Math.sin(t * 0.15) * 0.18;
    }

    // Layer rings fade in for the Layers chapter and light up in sequence.
    ringFade.current += ((mood.layers ? 1 : 0) - ringFade.current) * Math.min(1, dt * 2);
    if (rings.current) {
      rings.current.visible = ringFade.current > 0.01;
      rings.current.rotation.y = t * 0.2;
      rings.current.children.forEach((ring, i) => {
        const mat = (ring as THREE.Mesh).material as THREE.MeshBasicMaterial;
        const lit = Math.max(0, Math.sin(t * 2.2 - i * 0.7));
        mat.opacity = ringFade.current * (0.18 + 0.55 * Math.pow(lit, 6));
        ring.position.y = (i - 2.5) * 0.75;
      });
    }

    // Stream particles along a curve between the model and the station.
    const st = stationRef.current;
    flowOpacity.current += ((mood.flow !== 'none' && st ? 1 : 0) - flowOpacity.current) * Math.min(1, dt * 2);
    if (flow.current && st) {
      const arr = flowData.g.attributes.position.array as Float32Array;
      const ctrl = st.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 2.2, 0));
      const from = mood.flow === 'out' ? new THREE.Vector3() : st;
      const to = mood.flow === 'out' ? st : new THREE.Vector3();
      for (let i = 0; i < F; i += 1) {
        const o = flowData.off[i];
        o.t = (o.t + dt * o.speed) % 1;
        const u = o.t;
        const a = (1 - u) * (1 - u);
        const b = 2 * (1 - u) * u;
        const c = u * u;
        const spread = Math.sin(u * Math.PI);
        arr[i * 3] = a * from.x + b * ctrl.x + c * to.x + o.ox * spread;
        arr[i * 3 + 1] = a * from.y + b * ctrl.y + c * to.y + o.oy * spread;
        arr[i * 3 + 2] = a * from.z + b * ctrl.z + c * to.z + o.oz * spread;
      }
      flowData.g.attributes.position.needsUpdate = true;
      (flow.current.material as THREE.PointsMaterial).opacity = flowOpacity.current * 0.85;
      flow.current.visible = flowOpacity.current > 0.01;
    }
  });

  return (
    <>
      <sprite scale={[9, 9, 1]} renderOrder={-1}>
        <spriteMaterial map={glow} transparent depthWrite={false} opacity={0.9} />
      </sprite>
      <group ref={group}>
        <lineSegments geometry={rayGeo} material={rayMat} />
        <lineSegments geometry={lineGeo} material={lineMat} />
        <points geometry={pointGeo} material={pointMat} />
      </group>
      <group ref={rings} visible={false}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[3.6 - Math.abs(i - 2.5) * 0.25, 0.025, 8, 120]} />
            <meshBasicMaterial color={BRAIN_GREEN} transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}
      </group>
      <points ref={flow} geometry={flowData.g}>
        <pointsMaterial color={BRAIN_GREEN} size={0.09} sizeAttenuation transparent opacity={0} depthWrite={false} />
      </points>
    </>
  );
}
