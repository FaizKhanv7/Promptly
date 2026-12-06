import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Grid, Html, OrbitControls, Stars } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { XR, XROrigin, useXR, type XRStore } from '@react-three/xr';
import * as THREE from 'three';
import { translateText } from '../../../lib/pageTranslator';
import { forward, predict, trainStep } from '../../../lib/tinyNet';
import { addLoss, HEIGHT, LANDSCAPE, measure, neuronLayout, toWorld, type Lab, type LabStats } from './lab';

// Colours. Values above 1 are brighter than white on purpose: with tone mapping
// off on those materials, only they cross the bloom threshold and glow.
const GREEN = new THREE.Color('#3EEA80');
const AMBER = new THREE.Color('#F2A65A');
const FLOOR = new THREE.Color('#0A1C13');
const N = 44; // landscape resolution, vertices per side

type LabRef = MutableRefObject<Lab>;

type SceneProps = {
  lab: LabRef;
  version: number;
  glow: boolean;
  reducedMotion: boolean;
  running: boolean;
  onStats: (stats: LabStats) => void;
  onAddPoint: (x: number, y: number) => void;
  onProbe: (p: number | null) => void;
  vrStore: XRStore;
  vr: { toggle: () => void; reset: () => void; next: () => void };
};

/** Trains inside the render loop and reports stats about ten times a second. */
function Trainer({ lab, onStats }: { lab: LabRef; onStats: (s: LabStats) => void }) {
  const frame = useRef(0);
  useFrame(() => {
    const l = lab.current;
    frame.current++;
    if (l.running && l.train.length) {
      for (let i = 0; i < l.speed; i++) l.grads = trainStep(l.net, l.train, l.rate);
      l.epoch += l.speed;
      if (frame.current % 3 === 0) l.history = addLoss(l.history, measure(l).loss);
    }
    if (l.running && frame.current % 6 === 0) onStats(measure(l));
  });
  return null;
}

/** The network's belief over the whole input square, as terrain: height and colour are the probability of green. */
function Landscape({ lab, version, onAddPoint, onProbe }: { lab: LabRef; version: number; onAddPoint: SceneProps['onAddPoint']; onProbe: SceneProps['onProbe'] }) {
  const surface = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(N * N * 3);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const k = (r * N + c) * 3;
      pos[k] = (c / (N - 1)) * 2 * LANDSCAPE - LANDSCAPE;
      pos[k + 2] = (r / (N - 1)) * 2 * LANDSCAPE - LANDSCAPE;
    }
    const index: number[] = [];
    for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
      const a = r * N + c, b = a + 1, d = a + N, e = d + 1;
      index.push(a, d, b, b, d, e);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * N * 3), 3));
    g.setIndex(index);
    return g;
  }, []);
  const contour = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N - 1) * (N - 1) * 4 * 3), 3));
    return g;
  }, []);
  const values = useMemo(() => new Float32Array(N * N), []);
  const seen = useRef({ epoch: -1, version: -1 });
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const l = lab.current;
    if (seen.current.epoch === l.epoch && seen.current.version === version) return;
    seen.current = { epoch: l.epoch, version };
    const pos = surface.attributes.position as THREE.BufferAttribute;
    const col = surface.attributes.color as THREE.BufferAttribute;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const i = r * N + c;
      const x = (c / (N - 1)) * 2 - 1, y = 1 - (r / (N - 1)) * 2;
      const p = predict(l.net, x, y);
      values[i] = p;
      pos.setY(i, p * HEIGHT);
      if (p >= 0.5) color.copy(FLOOR).lerp(GREEN, (p - 0.5) * 2 * 0.85);
      else color.copy(FLOOR).lerp(AMBER, (0.5 - p) * 2 * 0.85);
      col.setXYZ(i, color.r, color.g, color.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;

    // The decision boundary: where the terrain crosses 0.5, by marching squares.
    const out = contour.attributes.position as THREE.BufferAttribute;
    let n = 0;
    const cross = (i1: number, i2: number, pts: number[]) => {
      const a = values[i1] - 0.5, b = values[i2] - 0.5;
      if ((a < 0) === (b < 0)) return;
      const t = a / (a - b);
      const x1 = pos.getX(i1), z1 = pos.getZ(i1), x2 = pos.getX(i2), z2 = pos.getZ(i2);
      pts.push(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t);
    };
    for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
      const a = r * N + c, b = a + 1, d = a + N, e = d + 1;
      const pts: number[] = [];
      cross(a, b, pts); cross(b, e, pts); cross(e, d, pts); cross(d, a, pts);
      for (let s = 0; s + 3 < pts.length; s += 4) {
        out.setXYZ(n++, pts[s], HEIGHT * 0.5 + 0.01, pts[s + 1]);
        out.setXYZ(n++, pts[s + 2], HEIGHT * 0.5 + 0.01, pts[s + 3]);
      }
    }
    contour.setDrawRange(0, n);
    out.needsUpdate = true;
  });

  const move = (e: ThreeEvent<PointerEvent>) => {
    const x = e.point.x / LANDSCAPE, y = -e.point.z / LANDSCAPE;
    lab.current.probe = { x, y };
    onProbe(predict(lab.current.net, x, y));
  };

  return (
    <group>
      <mesh geometry={surface}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} transparent opacity={0.92} />
      </mesh>
      <mesh geometry={surface} position={[0, 0.004, 0]}>
        <meshBasicMaterial color="#7CF5AE" wireframe transparent opacity={0.09} />
      </mesh>
      <lineSegments geometry={contour}>
        <lineBasicMaterial color={[2.4, 2.4, 2.4]} toneMapped={false} />
      </lineSegments>
      {/* A flat, invisible plate catches the pointer, so the probe sits under the cursor however the terrain bends. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        onPointerMove={move}
        onPointerLeave={() => { lab.current.probe = null; onProbe(null); }}
        onClick={(e) => { e.stopPropagation(); onAddPoint(e.point.x / LANDSCAPE, -e.point.z / LANDSCAPE); }}
      >
        <planeGeometry args={[LANDSCAPE * 2, LANDSCAPE * 2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <lineLoop position={[0, 0.003, 0]}>
        <bufferGeometry attach="geometry" onUpdate={(g) => g.setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * LANDSCAPE, 0, z * LANDSCAPE)))} />
        <lineBasicMaterial color={[0.6, 1.6, 0.9]} toneMapped={false} />
      </lineLoop>
    </group>
  );
}

/** Training points float at their answer: green ones up at 1, amber ones on the floor at 0. Test points are wire rings. */
function DataPoints({ lab, version }: { lab: LabRef; version: number }) {
  const train = useRef<THREE.InstancedMesh>(null);
  const test = useRef<THREE.InstancedMesh>(null);
  const seen = useRef('');
  const obj = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const l = lab.current;
    const key = `${version}:${l.train.length}:${l.test.length}`;
    if (key === seen.current) return;
    seen.current = key;
    for (const [mesh, points] of [[train.current, l.train], [test.current, l.test]] as const) {
      if (!mesh) continue;
      points.forEach((p, i) => {
        const [x, z] = toWorld(p.x, p.y);
        obj.position.set(x, p.label ? HEIGHT : 0.05, z);
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
        mesh.setColorAt(i, (p.label ? GREEN : AMBER).clone().multiplyScalar(1.6));
      });
      mesh.count = points.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });
  return (
    <>
      <instancedMesh ref={train} args={[undefined, undefined, 800]} frustumCulled={false}>
        <sphereGeometry args={[0.05, 12, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={test} args={[undefined, undefined, 200]} frustumCulled={false}>
        <octahedronGeometry args={[0.075, 0]} />
        <meshBasicMaterial wireframe toneMapped={false} />
      </instancedMesh>
    </>
  );
}

/** The network itself, floating behind the landscape. Neurons light up with their activation for the probed input; connections show each weight. */
function Network({ lab, version, reducedMotion, running }: { lab: LabRef; version: number; reducedMotion: boolean; running: boolean }) {
  // The network's shape lives in a ref; version is what says it changed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => neuronLayout(lab.current.net.sizes), [lab, version]);
  const links = useMemo(() => {
    const out: { l: number; i: number; j: number }[] = [];
    for (let l = 0; l < layout.length - 1; l++) for (let j = 0; j < layout[l + 1].length; j++) for (let i = 0; i < layout[l].length; i++) out.push({ l, i, j });
    return out;
  }, [layout]);
  const neuronCount = layout.reduce((s, c) => s + c.length, 0);
  const wires = useRef<THREE.InstancedMesh>(null);
  const cells = useRef<THREE.InstancedMesh>(null);
  const pulses = useRef<THREE.InstancedMesh>(null);
  const obj = useMemo(() => new THREE.Object3D(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), c: new THREE.Color() }), []);
  const orbit = useRef(0);

  // Signal pulses: green ones carry an input forward, amber ones carry the error back.
  const PULSES = 140;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const state = useMemo(() => Array.from({ length: PULSES }, (_, k) => ({ l: 0, i: 0, j: 0, t: Math.random(), back: k % 2 === 1 })), [version]);
  const pick = (n: number) => Math.floor(Math.random() * n);
  const restart = (p: (typeof state)[number]) => {
    const last = layout.length - 2;
    p.t = 0;
    if (p.back) { p.l = last; p.j = pick(layout[last + 1].length); p.i = pick(layout[last].length); }
    else { p.l = 0; p.i = pick(layout[0].length); p.j = pick(layout[1].length); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { state.forEach((p) => { restart(p); p.t = Math.random(); }); }, [state]);

  useFrame((_, dt) => {
    const l = lab.current;
    const net = l.net;
    if (net.sizes.length !== layout.length) return;
    // With no pointer on the landscape, the probe drifts in a slow circle so the neurons keep changing.
    if (!reducedMotion) orbit.current += dt * 0.45;
    const probe = l.probe ?? { x: Math.cos(orbit.current) * 0.6, y: Math.sin(orbit.current * 1.3) * 0.6 };
    const acts = forward(net, probe.x, probe.y);

    if (wires.current) {
      links.forEach(({ l: li, i, j }, k) => {
        const w = net.weights[li]?.[j]?.[i] ?? 0;
        tmp.a.set(...layout[li][i]);
        tmp.b.set(...layout[li + 1][j]);
        tmp.d.subVectors(tmp.b, tmp.a);
        const len = tmp.d.length();
        obj.position.addVectors(tmp.a, tmp.b).multiplyScalar(0.5);
        obj.quaternion.setFromUnitVectors(up, tmp.d.normalize());
        const r = Math.min(0.045, 0.006 + Math.abs(w) * 0.011);
        obj.scale.set(r, len, r);
        obj.updateMatrix();
        wires.current!.setMatrixAt(k, obj.matrix);
        tmp.c.copy(w >= 0 ? GREEN : AMBER).multiplyScalar(0.25 + Math.min(Math.abs(w), 2.5) * 0.55);
        wires.current!.setColorAt(k, tmp.c);
      });
      wires.current.instanceMatrix.needsUpdate = true;
      if (wires.current.instanceColor) wires.current.instanceColor.needsUpdate = true;
    }

    if (cells.current) {
      let k = 0;
      layout.forEach((col, li) => col.forEach((p, i) => {
        const a = acts[li]?.[i] ?? 0;
        // The output is a probability (0 to 1); hidden and input values are signed.
        const signed = li === layout.length - 1 ? (a - 0.5) * 2 : Math.max(-1, Math.min(1, a));
        obj.position.set(...p);
        obj.quaternion.identity();
        obj.scale.setScalar(1 + Math.abs(signed) * 0.35);
        obj.updateMatrix();
        cells.current!.setMatrixAt(k, obj.matrix);
        tmp.c.copy(signed >= 0 ? GREEN : AMBER).multiplyScalar(0.35 + Math.abs(signed) * 2.1);
        cells.current!.setColorAt(k, tmp.c);
        k++;
      }));
      cells.current.instanceMatrix.needsUpdate = true;
      if (cells.current.instanceColor) cells.current.instanceColor.needsUpdate = true;
    }

    if (pulses.current) {
      const active = reducedMotion ? 0 : running ? PULSES : 44;
      const speed = running ? 1.5 : 0.45;
      const gradMax = Math.max(1e-6, ...l.grads);
      state.forEach((p, k) => {
        if (k >= active || (!running && p.back)) {
          obj.scale.setScalar(0);
          obj.updateMatrix();
          pulses.current!.setMatrixAt(k, obj.matrix);
          return;
        }
        p.t += dt * speed;
        if (p.t >= 1) {
          // Carry on through the next layer, or start over at the far end.
          if (!p.back && p.l + 1 < layout.length - 1) { p.l += 1; p.i = p.j; p.j = pick(layout[p.l + 1].length); p.t = 0; }
          else if (p.back && p.l > 0) { p.j = p.i; p.l -= 1; p.i = pick(layout[p.l].length); p.t = 0; }
          else restart(p);
        }
        const from = p.back ? layout[p.l + 1][p.j] : layout[p.l][p.i];
        const to = p.back ? layout[p.l][p.i] : layout[p.l + 1][p.j];
        tmp.a.set(...from); tmp.b.set(...to);
        obj.position.lerpVectors(tmp.a, tmp.b, p.t);
        obj.scale.setScalar(1);
        obj.updateMatrix();
        pulses.current!.setMatrixAt(k, obj.matrix);
        if (p.back) tmp.c.copy(AMBER).multiplyScalar(1.2 + ((l.grads[p.l] ?? 0) / gradMax) * 1.8);
        else tmp.c.setRGB(1.6, 2.6, 1.9);
        pulses.current!.setColorAt(k, tmp.c);
      });
      pulses.current.instanceMatrix.needsUpdate = true;
      if (pulses.current.instanceColor) pulses.current.instanceColor.needsUpdate = true;
    }
  });

  const names = layout.map((_, li) => (li === 0 ? 'Input' : li === layout.length - 1 ? 'Output' : `Hidden ${li}`));
  return (
    <group>
      <instancedMesh key={`w${version}`} ref={wires} args={[undefined, undefined, Math.max(1, links.length)]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 6, 1, true]} />
        <meshBasicMaterial toneMapped={false} transparent opacity={0.85} />
      </instancedMesh>
      <instancedMesh key={`n${version}`} ref={cells} args={[undefined, undefined, neuronCount]} frustumCulled={false}>
        <sphereGeometry args={[0.13, 20, 20]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh key={`p${version}`} ref={pulses} args={[undefined, undefined, PULSES]} frustumCulled={false}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {layout.map((col, li) => (
        <Html key={`${version}-${li}`} position={[col[0][0], col[col.length - 1][1] + 0.45, col[0][2]]} center zIndexRange={[10, 0]}>
          <span className="pointer-events-none select-none whitespace-nowrap text-xs font-medium tracking-wide text-white/70">{names[li]}</span>
        </Html>
      ))}
      <Html position={[layout[0][0][0] - 0.45, layout[0][0][1], layout[0][0][2]]} center zIndexRange={[10, 0]}><span className="pointer-events-none select-none font-mono text-xs text-white/80">x</span></Html>
      {layout[0][1] && <Html position={[layout[0][1][0] - 0.45, layout[0][1][1], layout[0][1][2]]} center zIndexRange={[10, 0]}><span className="pointer-events-none select-none font-mono text-xs text-white/80">y</span></Html>}
      <Html position={[layout.at(-1)![0][0] + 0.5, layout.at(-1)![0][1], layout.at(-1)![0][2]]} center zIndexRange={[10, 0]}><span className="pointer-events-none select-none font-mono text-xs text-white/80">p</span></Html>
    </group>
  );
}

/** A beam from the floor up to the probability at the probed spot. */
function ProbeBeam({ lab }: { lab: LabRef }) {
  const beam = useRef<THREE.Mesh>(null);
  const tip = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const l = lab.current;
    const show = Boolean(l.probe);
    if (!beam.current || !tip.current) return;
    beam.current.visible = tip.current.visible = show;
    if (!l.probe) return;
    const p = predict(l.net, l.probe.x, l.probe.y);
    const [x, z] = toWorld(l.probe.x, l.probe.y);
    const h = Math.max(0.02, p * HEIGHT);
    beam.current.position.set(x, h / 2, z);
    beam.current.scale.set(1, h, 1);
    tip.current.position.set(x, h + 0.02, z);
    const c = (p >= 0.5 ? GREEN : AMBER).clone().multiplyScalar(2.2);
    (beam.current.material as THREE.MeshBasicMaterial).color.copy(c);
    (tip.current.material as THREE.MeshBasicMaterial).color.copy(c);
  });
  return (
    <>
      <mesh ref={beam} visible={false}><cylinderGeometry args={[0.012, 0.012, 1, 8]} /><meshBasicMaterial toneMapped={false} /></mesh>
      <mesh ref={tip} visible={false}><sphereGeometry args={[0.06, 16, 16]} /><meshBasicMaterial toneMapped={false} /></mesh>
    </>
  );
}

/** Text drawn on a canvas, for labels that also show inside a headset (where page HTML can't). */
function useLabel(text: string, width = 512, height = 128, background = 'rgba(6,22,13,0.92)') {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(4, 4, width - 8, height - 8, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(62,234,128,0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 ${Math.round(height * 0.36)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    translateText(text).split('\n').forEach((line, i, all) => ctx.fillText(line, width / 2, height / 2 + (i - (all.length - 1) / 2) * height * 0.4));
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, width, height, background]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function VrButton({ label, position, onPress }: { label: string; position: [number, number, number]; onPress: () => void }) {
  const map = useLabel(label);
  const [hover, setHover] = useState(false);
  return (
    <mesh position={position} scale={hover ? 1.06 : 1} onClick={onPress} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
      <planeGeometry args={[0.56, 0.14]} />
      <meshBasicMaterial map={map} transparent />
    </mesh>
  );
}

/** In a headset: buttons and a live readout at arm's length, aimed with a controller. */
function VrPanel({ lab, running, vr }: { lab: LabRef; running: boolean; vr: SceneProps['vr'] }) {
  const inVr = useXR((s) => Boolean(s.session));
  const [readout, setReadout] = useState('Steps 0\nLoss –');
  const frame = useRef(0);
  useFrame(() => {
    if (!inVr || ++frame.current % 20) return;
    const s = measure(lab.current);
    setReadout(`Steps ${s.epoch}  ·  Train ${Math.round(s.trainAcc * 100)}%\nLoss ${s.loss.toFixed(3)}  ·  Test ${s.hasTest ? `${Math.round(s.testAcc * 100)}%` : '–'}`);
  });
  const board = useLabel(readout, 1024, 220);
  if (!inVr) return null;
  return (
    <group position={[0, 1.05, 3.9]} rotation={[-0.35, 0, 0]}>
      <mesh position={[0, 0.26, 0]}><planeGeometry args={[1.2, 0.26]} /><meshBasicMaterial map={board} transparent /></mesh>
      <VrButton label={running ? 'Pause' : 'Train'} position={[-0.6, 0, 0]} onPress={vr.toggle} />
      <VrButton label="Reset" position={[0, 0, 0]} onPress={vr.reset} />
      <VrButton label="Next pattern" position={[0.6, 0, 0]} onPress={vr.next} />
    </group>
  );
}

const TARGET: [number, number, number] = [0, 1.8, -1.6];

/** Frames the landscape and the network for the screen's shape: further back and wider on a tall phone. */
function Framing({ held }: { held: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  useEffect(() => {
    if (held) return;
    const portrait = width / height < 1;
    camera.position.set(0, portrait ? 4.4 : 3.5, portrait ? 13.5 : 9.4);
    camera.fov = portrait ? 56 : 46;
    camera.updateProjectionMatrix();
    controls?.target.set(...TARGET);
    controls?.update();
  }, [camera, controls, width, height, held]);
  return null;
}

function Effects({ glow }: { glow: boolean }) {
  // Post-processing doesn't render correctly in a headset, so the glow turns off there.
  const inVr = useXR((s) => Boolean(s.session));
  if (!glow || inVr) return null;
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={1.15} radius={0.7} />
    </EffectComposer>
  );
}

export default function NeuralScene(props: SceneProps) {
  const { lab, version, glow, reducedMotion, running, onStats, onAddPoint, onProbe, vrStore, vr } = props;
  // The camera turns slowly on its own until you take hold of it or point at the landscape.
  const [held, setHeld] = useState(false);
  const probe = (p: number | null) => { if (p !== null) setHeld(true); onProbe(p); };
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 3.5, 9.4], fov: 46 }} gl={{ antialias: true }} onCreated={({ gl }) => gl.setClearColor('#000000')}>
      <XR store={vrStore}>
        <fog attach="fog" args={['#000000', 11, 26]} />
        <Stars radius={70} depth={30} count={1800} factor={3} fade speed={reducedMotion ? 0 : 0.5} />
        <Grid position={[0, -0.02, 0]} args={[40, 40]} cellSize={0.5} sectionSize={2} cellColor="#0E3320" sectionColor="#1C6B3D" fadeDistance={24} fadeStrength={1.5} infiniteGrid />
        <Trainer lab={lab} onStats={onStats} />
        <Landscape lab={lab} version={version} onAddPoint={onAddPoint} onProbe={probe} />
        <DataPoints lab={lab} version={version} />
        <Network lab={lab} version={version} reducedMotion={reducedMotion} running={running} />
        <ProbeBeam lab={lab} />
        <VrPanel lab={lab} running={running} vr={vr} />
        <XROrigin position={[0, 0, 5.4]} />
        <OrbitControls
          makeDefault
          target={TARGET}
          enableDamping
          enablePan={false}
          minDistance={4.5}
          maxDistance={15}
          maxPolarAngle={1.45}
          autoRotate={!reducedMotion && !held}
          autoRotateSpeed={0.3}
          onStart={() => setHeld(true)}
        />
        <Framing held={held} />
        <Effects glow={glow} />
      </XR>
    </Canvas>
  );
}
