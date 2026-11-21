import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Canvas } from "../../lib/Canvas3D";
import * as THREE from "three";
import { Label3D } from "./world/Label3D";
import { CINEMA_SCENES, cinemaChapter, type CinemaClock } from "./cinema";
import { CanvasSizeGuard } from '../../lib/useWebglRecovery';

const STATIONS: [number, number, number][] = [
  [0, 0, 0],
  [0, 0, -35],
  [12, 3, -70],
  [-7, -2, -108],
  [0, 0, -145],
  [9, 1, -183],
  [0, 0, -223],
];
const COLORS = ["#1FB85A", "#3EEA80", "#136E37", "#BBF7D2"];
const dummy = new THREE.Object3D();
function seed(i: number, salt = 1) {
  const value = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}
type Props = {
  clock: RefObject<CinemaClock>;
  words: string[];
  prompt: string;
  answer: string;
  reduced: boolean;
  chapter: number;
  playing: boolean;
};

function CameraJourney({ clock, reduced }: Pick<Props, "clock" | "reduced">) {
  const { camera, size } = useThree();
  const position = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  const destination = useRef(new THREE.Vector3());
  const previousLook = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const time = clock.current.time;
    const chapter = cinemaChapter(time);
    const current = CINEMA_SCENES[chapter];
    const progress = Math.min(
      1,
      Math.max(0, (time - current.at) / current.duration),
    );
    const station = STATIONS[chapter];
    const previous = STATIONS[Math.max(0, chapter - 1)];
    const travel =
      reduced || clock.current.jump || chapter === 0
        ? 1
        : THREE.MathUtils.smootherstep(progress, 0, 0.27);
    const center = target.current.set(station[0], station[1], station[2]);
    const previousDepth = chapter === 1 ? 10.3 : chapter === 4 ? -10 : 12.5;
    const origin = position.current.set(
      previous[0],
      previous[1] + 0.7,
      previous[2] + previousDepth,
    );
    const depth =
      chapter === 0
        ? 13.5 - progress * 3.2
        : chapter === 3
          ? 12.5 - progress * 22.5
          : chapter === 6
            ? 14 + progress * 5
            : 12.5;
    destination.current.set(
      center.x + (reduced ? 0 : Math.sin(progress * Math.PI) * 1.8),
      center.y + 0.7,
      center.z + depth,
    );
    origin.lerp(destination.current, travel);
    if (reduced || !clock.current.playing) camera.position.copy(origin);
    else camera.position.lerp(origin, 1 - Math.exp(-Math.min(dt, 0.1) * 7));
    look.current.copy(center);
    if (chapter === 3) look.current.z -= progress * 23 + 4;
    if (travel < 1)
      look.current.lerp(
        previousLook.current.set(
          previous[0],
          previous[1],
          previous[2] - (chapter === 4 ? 27 : 0),
        ),
        (1 - travel) * 0.6,
      );
    camera.lookAt(look.current);
    const c = camera as THREE.PerspectiveCamera;
    const portrait = size.width < 768;
    const offset = portrait ? 0 : -size.width * 0.17;
    const oy = portrait ? size.height * 0.14 : 0;
    const fov = portrait ? 58 : 47 + Math.sin(travel * Math.PI) * 7;
    if (
      Math.abs(c.fov - fov) > 0.05 ||
      c.view?.offsetX !== offset ||
      c.view?.offsetY !== oy ||
      c.view?.fullWidth !== size.width ||
      c.view?.fullHeight !== size.height
    ) {
      c.fov = fov;
      c.setViewOffset(
        size.width,
        size.height,
        offset,
        oy,
        size.width,
        size.height,
      );
      c.updateProjectionMatrix();
    }
  });
  return null;
}

// Instanced sculptures keep the whole flight inside a textured pixel world.
// A single draw call per sculpture also keeps the mobile version practical.
function PixelSculpture({
  kind,
  clock,
  reduced,
}: Pick<Props, "clock" | "reduced"> & { kind: 1 | 2 | 3 | 4 }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);
  const width = useThree((s) => s.size.width);
  const count = width < 768 ? 1400 : 2800;
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const angle = t * Math.PI * 24;
      const scatter = seed(i, kind + 30);
      if (kind === 1) {
        const radius = 4.6 + Math.sin(t * 31) * 0.35 + scatter * 0.4;
        dummy.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius * 0.65,
          -1.6 + Math.sin(angle * 0.5) * 2.2,
        );
      } else if (kind === 2) {
        const y = 1 - 2 * t;
        const radius = Math.sqrt(1 - y * y);
        const phi = i * 2.39996323;
        const r = 3.9 + Math.sin(phi * 3 + y * 11) * 0.35;
        dummy.position.set(
          Math.cos(phi) * radius * r,
          y * 3.8,
          Math.sin(phi) * radius * r,
        );
      } else if (kind === 3) {
        const radius = 3.6 + scatter * 1.2;
        dummy.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          -t * 27,
        );
      } else {
        const side = i % 2 ? 1 : -1;
        dummy.position.set(
          (t - 0.5) * 10,
          Math.sin(t * Math.PI * 3) * 1.6 + side * 2.2,
          -1.5 + Math.cos(t * Math.PI * 3) * 2.1 + scatter * 0.5,
        );
      }
      dummy.rotation.set(seed(i, 41) * 0.6, seed(i, 42) * 0.6, 0);
      dummy.scale.setScalar((kind === 3 ? 0.035 : 0.025) + scatter * 0.035);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      color.set(COLORS[i % COLORS.length]).multiplyScalar(0.6 + scatter * 0.4);
      mesh.current.setColorAt(i, color);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [count, kind]);
  useFrame(() => {
    if (!group.current) return;
    const time = reduced
      ? 0
      : Math.max(0, clock.current.time - CINEMA_SCENES[kind].at);
    group.current.rotation.z =
      kind === 3 ? time * 0.025 : Math.sin(time * 0.1) * 0.07;
    if (kind === 2) group.current.rotation.y = time * 0.06;
  });
  return (
    <group ref={group} position={STATIONS[kind]}>
      <instancedMesh
        key={count}
        ref={mesh}
        args={[undefined, undefined, count]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent opacity={kind === 4 ? 0.72 : 0.55} />
      </instancedMesh>
    </group>
  );
}

function PixelBrain({
  position,
  clock,
  closing = false,
  reduced,
}: {
  position: [number, number, number];
  clock: RefObject<CinemaClock>;
  closing?: boolean;
  reduced: boolean;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);
  const count = 3600;
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count;
      const angle = i * 2.39996323;
      const radius = Math.sqrt(1 - y * y);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const fold =
        0.13 * Math.sin(angle * 4 + y * 16) +
        0.1 * Math.sin(angle * 7 - y * 21);
      const side = Math.sign(x);
      const density = 0.85 + seed(i, 5) * 0.19;
      dummy.position.set(
        side * (0.16 + Math.abs(x) * (3.5 + fold)) * density,
        (y * 2.4 + fold) * density,
        z * (2.4 + fold) * density,
      );
      const cube = 0.055 + seed(i, 3) * 0.055;
      dummy.scale.set(cube, cube * (1.1 + seed(i, 9)), cube);
      dummy.rotation.set(0, seed(i, 4) * 0.4, 0);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      color
        .set(COLORS[Math.floor(seed(i, 8) * COLORS.length)])
        .multiplyScalar(0.65 + Math.abs(z) * 0.6);
      mesh.current.setColorAt(i, color);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, []);
  useFrame(() => {
    if (group.current) {
      group.current.rotation.y =
        -0.36 + (reduced ? 0 : clock.current.time * 0.018);
      group.current.rotation.z = 0.08;
    }
  });
  return (
    <group ref={group} position={position}>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.72} metalness={0.08} />
      </instancedMesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0.55 + i * 0.4, i * 0.65, 0.2]}>
          <torusGeometry args={[4.1 + i * 0.2, 0.008, 4, 160]} />
          <meshBasicMaterial color="#188F46" transparent opacity={0.28} />
        </mesh>
      ))}
      {closing && (
        <Label3D
          text="KEEP YOUR CURIOSITY"
          height={0.27}
          position={[0, -3.8, 0]}
          style={{ fg: "#3EEA80" }}
        />
      )}
    </group>
  );
}

function PixelField({ clock, reduced }: Pick<Props, "clock" | "reduced">) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const field = useMemo(() => {
    const positions = new Float32Array(2200 * 3);
    for (let i = 0; i < 2200; i++) {
      positions[i * 3] = (seed(i, 12) - 0.5) * 86;
      positions[i * 3 + 1] = (seed(i, 14) - 0.5) * 48;
      positions[i * 3 + 2] = -seed(i, 18) * 260 + 20;
    }
    return positions;
  }, []);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const color = new THREE.Color();
    for (let i = 0; i < 2200; i++) {
      dummy.position.set(field[i * 3], field[i * 3 + 1], field[i * 3 + 2]);
      dummy.rotation.set(seed(i) * Math.PI, seed(i, 2) * Math.PI, 0);
      dummy.scale.setScalar(0.02 + seed(i, 3) * 0.07);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      color.set(i % 8 ? "#136E37" : "#3EEA80");
      mesh.current.setColorAt(i, color);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [field]);
  useFrame(() => {
    if (mesh.current)
      mesh.current.position.y = reduced
        ? 0
        : Math.sin(clock.current.time * 0.04) * 0.4;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 2200]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial transparent opacity={0.5} />
    </instancedMesh>
  );
}

function TokenConstellation({
  words,
  clock,
  reduced,
}: Pick<Props, "words" | "clock" | "reduced">) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (group.current)
      group.current.rotation.y = reduced
        ? 0
        : Math.sin(clock.current.time * 0.12) * 0.12;
  });
  return (
    <group position={STATIONS[1]} ref={group}>
      {words.slice(0, 12).map((word, i) => {
        const row = Math.floor(i / 4);
        const x = ((i % 4) - 1.5) * 2.15;
        const y = 1.7 - row * 1.45;
        return (
          <group key={i} position={[x, y, -Math.abs((i % 4) - 1.5) * 0.7]}>
            <mesh>
              <boxGeometry args={[1.9, 0.8, 0.18]} />
              <meshStandardMaterial
                color={i % 3 === 0 ? "#3EEA80" : "#136E37"}
                roughness={0.6}
              />
            </mesh>
            <Label3D
              text={word.trim().replace(/�/g, "·").slice(0, 10) || "·"}
              height={0.3}
              position={[0, 0, 0.12]}
              style={{ fg: i % 3 === 0 ? "#14271C" : "#D4E2CB", weight: 500 }}
            />
            {Array.from({ length: 6 }, (_, n) => (
              <mesh
                key={n}
                position={[(n - 2.5) * 0.17, -0.62 - seed(i + n) * 0.18, 0]}
              >
                <boxGeometry args={[0.055, 0.055, 0.055]} />
                <meshBasicMaterial color="#1FB85A" />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function ConnectionField({
  prompt,
  clock,
  reduced,
}: Pick<Props, "prompt" | "clock" | "reduced">) {
  const lines = useRef<THREE.LineSegments>(null);
  const group = useRef<THREE.Group>(null);
  const { focus, context } = useMemo(() => {
    const terms = [...new Set(prompt.match(/[\p{L}\p{N}]+/gu) || [])];
    const common = new Set([
      "why",
      "what",
      "when",
      "how",
      "the",
      "and",
      "with",
      "this",
      "that",
      "does",
      "explain",
      "can",
      "is",
      "a",
      "an",
      "to",
      "of",
    ]);
    const focus =
      terms.find(
        (word) => word.length > 2 && !common.has(word.toLowerCase()),
      ) ||
      terms[0] ||
      "context";
    return {
      focus,
      context: terms.filter((word) => word !== focus).slice(0, 8),
    };
  }, [prompt]);
  const nodes = useMemo(
    () =>
      context.map((word, i) => {
        const angle = (i / Math.max(4, context.length)) * Math.PI * 2 + 0.3;
        return {
          word,
          position: [
            Math.cos(angle) * 3.55,
            Math.sin(angle) * 2.8,
            Math.sin(angle * 2) * 0.6 - 0.5,
          ] as [number, number, number],
        };
      }),
    [context],
  );
  const points = useMemo(() => {
    const vertices: number[] = [];
    for (let i = 0; i < 70; i++) {
      const a = new THREE.Vector3(
        (seed(i, 1) - 0.5) * 10,
        (seed(i, 2) - 0.5) * 7,
        (seed(i, 3) - 0.5) * 5,
      );
      const b = a.clone().multiplyScalar(0.3);
      b.x += Math.sin(i) * 2;
      vertices.push(...a.toArray(), ...b.toArray());
    }
    for (const node of nodes) vertices.push(0, 0, 0, ...node.position);
    return new Float32Array(vertices);
  }, [nodes]);
  useFrame(() => {
    if (lines.current)
      lines.current.rotation.z = reduced
        ? 0
        : Math.sin(clock.current.time * 0.08) * 0.04;
    if (group.current)
      group.current.rotation.y = reduced
        ? 0
        : Math.sin(Math.max(0, clock.current.time - 25) * 0.15) * 0.1;
  });
  return (
    <group position={STATIONS[2]} ref={group}>
      <lineSegments ref={lines}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[points, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#188F46" transparent opacity={0.45} />
      </lineSegments>
      <mesh rotation={[0.25, 0.4, 0]}>
        <boxGeometry args={[1.65, 1.65, 1.65]} />
        <meshStandardMaterial color="#1FB85A" roughness={0.5} />
      </mesh>
      <Label3D
        text={focus.slice(0, 12)}
        height={0.38}
        position={[0, 0, 1.2]}
        style={{ fg: "#E2EBD5", weight: 500 }}
      />
      {nodes.map(({ word, position }, i) => (
        <group key={word} position={position}>
          <mesh>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshBasicMaterial color={i % 2 ? "#3EEA80" : "#188F46"} />
          </mesh>
          <Label3D
            text={word.slice(0, 12)}
            height={0.29}
            position={[0, 0.4, 0]}
            style={{ fg: "#3EEA80" }}
          />
        </group>
      ))}
    </group>
  );
}

function LayerCorridor({ clock, reduced }: Pick<Props, "clock" | "reduced">) {
  const packet = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (packet.current) {
      const time = reduced ? 0.5 : ((clock.current.time - 37) % 6) / 6;
      packet.current.position.z = 4 - time * 20;
      packet.current.rotation.z = reduced ? 0 : time * Math.PI;
    }
  });
  return (
    <group position={STATIONS[3]}>
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} position={[0, 0, -i * 2.8]} rotation={[0, 0, i * 0.045]}>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * 3.9, 0, 0]}>
                <boxGeometry args={[0.06, 6.2, 0.06]} />
                <meshBasicMaterial color="#188F46" />
              </mesh>
              <mesh position={[0, side * 3.1, 0]}>
                <boxGeometry args={[7.8, 0.06, 0.06]} />
                <meshBasicMaterial color="#188F46" />
              </mesh>
            </group>
          ))}
          {Array.from({ length: 12 }, (_, j) => (
            <mesh
              key={j}
              position={[((j % 4) - 1.5) * 2, (Math.floor(j / 4) - 1) * 2, 0]}
            >
              <boxGeometry args={[0.12, 0.12, 0.12]} />
              <meshBasicMaterial color={i % 2 ? "#1FB85A" : "#136E37"} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh ref={packet}>
        <boxGeometry args={[0.48, 0.48, 0.48]} />
        <meshStandardMaterial color="#BBF7D2" roughness={0.4} />
      </mesh>
    </group>
  );
}

function ResponseStream({
  answer,
  clock,
  reduced,
}: Pick<Props, "answer" | "clock" | "reduced">) {
  const cubes = useRef<THREE.Group>(null);
  const pieces = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    if (cubes.current)
      cubes.current.rotation.y = reduced
        ? 0
        : Math.sin(clock.current.time * 0.13) * 0.12;
    const count = reduced
      ? 24
      : Math.floor(Math.max(0, clock.current.time - 51 - 0.8) * 2.5);
    pieces.current.forEach((piece, i) => {
      if (piece) piece.visible = i < count;
    });
  });
  const words = answer.split(/\s+/).slice(0, 24);
  return (
    <group position={STATIONS[4]} ref={cubes}>
      {words.map((word, i) => (
        <group
          ref={(group) => {
            pieces.current[i] = group;
          }}
          visible={false}
          key={`${i}-${word}`}
          position={[
            ((i % 5) - 2) * 1.65,
            2.3 - Math.floor(i / 5) * 1.05,
            -Math.floor(i / 5) * 0.65,
          ]}
        >
          <Label3D
            text={word.slice(0, 13)}
            height={0.26}
            style={{ fg: i % 4 === 0 ? "#BBF7D2" : "#1FB85A", weight: 400 }}
          />
          <mesh position={[0, -0.3, -0.05]}>
            <boxGeometry args={[0.06, 0.06, 0.06]} />
            <meshBasicMaterial color="#1FB85A" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
function Limits({ clock, reduced }: Pick<Props, "clock" | "reduced">) {
  const pixels = useRef<THREE.InstancedMesh>(null);
  const count = 625;
  useFrame(() => {
    if (!pixels.current) return;
    const phase = Math.max(0, clock.current.time - 68);
    const scatter = reduced ? 0.3 : THREE.MathUtils.smoothstep(phase, 2.5, 7);
    for (let i = 0; i < count; i++) {
      const x = ((i % 25) - 12) * 0.2;
      const y = (Math.floor(i / 25) - 12) * 0.2;
      dummy.position.set(
        x + (seed(i, 3) - 0.5) * scatter * 4,
        y + (seed(i, 4) - 0.5) * scatter * 2,
        (seed(i, 6) - 0.5) * scatter * 8,
      );
      dummy.rotation.set(scatter * seed(i), scatter * seed(i, 2), 0);
      dummy.scale.setScalar(0.07 + (1 - scatter) * 0.03);
      dummy.updateMatrix();
      pixels.current.setMatrixAt(i, dummy.matrix);
    }
    pixels.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={STATIONS[5]}>
      <instancedMesh
        ref={pixels}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1FB85A" roughness={0.55} />
      </instancedMesh>
      <Label3D
        text="FLUENCY  ≠  PROOF"
        height={0.43}
        position={[0, 0, 1.8]}
        style={{ fg: "#DFE6CD", weight: 500 }}
      />
    </group>
  );
}
function InvalidateOnScene({ chapter }: { chapter: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [chapter, invalidate]);
  return null;
}
export default function CinemaWorld(props: Props) {
  return (
    <Canvas
      aria-hidden="true"
      className="cinema-canvas"
      dpr={[1, 1.35]}
      frameloop={props.reduced || !props.playing ? "demand" : "always"}
      camera={{ position: [0, 0.7, 13.5], fov: 47, near: 0.1, far: 340 }}
      gl={{
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      }}
    >
      <color attach="background" args={["#091A12"]} />
      <fog attach="fog" args={["#091A12", 18, 80]} />
      <ambientLight intensity={1.4} />
      <directionalLight
        position={[12, 18, 25]}
        intensity={2.8}
        color="#BBF7D2"
      />
      <pointLight
        position={[-10, 0, -80]}
        color="#1FB85A"
        intensity={30}
        distance={45}
      />
      <InvalidateOnScene chapter={props.chapter} />
      <CameraJourney clock={props.clock} reduced={props.reduced} />
      <PixelField clock={props.clock} reduced={props.reduced} />
      <PixelBrain
        position={STATIONS[0]}
        clock={props.clock}
        reduced={props.reduced}
      />
      <TokenConstellation
        words={props.words}
        clock={props.clock}
        reduced={props.reduced}
      />
      {([1, 2, 3, 4] as const).map((kind) => (
        <PixelSculpture
          key={kind}
          kind={kind}
          clock={props.clock}
          reduced={props.reduced}
        />
      ))}
      <ConnectionField
        prompt={props.prompt}
        clock={props.clock}
        reduced={props.reduced}
      />
      <LayerCorridor clock={props.clock} reduced={props.reduced} />
      <ResponseStream
        answer={props.answer}
        clock={props.clock}
        reduced={props.reduced}
      />
      <Limits clock={props.clock} reduced={props.reduced} />
      <PixelBrain
        position={STATIONS[6]}
        clock={props.clock}
        reduced={props.reduced}
        closing
      />
      <CanvasSizeGuard />
    </Canvas>
  );
}
