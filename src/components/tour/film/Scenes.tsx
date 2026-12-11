import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Label3D } from "./Label3D";
import { labelWidth, useFontEpoch } from "./labelKit";
import {
  CHAPTERS,
  IMPACTS,
  PLACE,
  SHATTER_AT,
  TOKEN_LIMIT,
  TUNNEL,
  attentionFocus,
  cardOpacity,
  cinemaChapter,
  ringZ,
  smooth,
  type Vec3,
} from "./timeline";
import {
  CORE_TOP,
  WORD_GAP,
  WORD_ROW,
  attentionWeight,
  currentWord,
  orbPose,
  seed,
  tokenColumns,
  tokenPose,
  wordColumns,
  wordFlagged,
  wordPose,
} from "./layout";
import type { FilmToken, Frame } from "./FilmWorld";
import { FILM } from "./theme";

type SceneProps = { frame: RefObject<Frame>; compact: boolean };

// Light on dark: the model's green glow, a hotter highlight, and dim structure.
const MINT = new THREE.Color(FILM.glow);
const WARM = new THREE.Color(FILM.hot);
const PALE = new THREE.Color(FILM.dim);
const PAPER = new THREE.Color(FILM.glass);
const setOpacity = (mesh: THREE.Mesh | null, value: number) => {
  if (!mesh) return;
  (mesh.material as THREE.MeshBasicMaterial).opacity = value;
  mesh.visible = value > 0.004;
};
const between = (t: number, a: number, b: number) => t >= a && t <= b;

/* ── Tokens: the question, as pieces ───────────────────────────────────── */

const cleanToken = (text: string) => (text.replace(/\s+/g, " ").trim() || "␣").slice(0, 12);

function Tokens({ frame, compact, tokens, prompt }: SceneProps & { tokens: FilmToken[]; prompt: string }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const edges = useRef<(THREE.LineBasicMaterial | null)[]>([]);
  const line = useRef<THREE.Mesh>(null);
  const plate = useMemo(() => new THREE.BoxGeometry(1, 1, 0.04), []);
  const outline = useMemo(() => new THREE.EdgesGeometry(plate), [plate]);
  useEffect(
    () => () => {
      plate.dispose();
      outline.dispose();
    },
    [plate, outline],
  );
  const cols = tokenColumns(compact);
  // Boxes are sized to their text, so they're measured again once the font arrives.
  const epoch = useFontEpoch();
  const widths = useMemo(
    () => tokens.map((token) => Math.min(2.4, Math.max(1.35, labelWidth(cleanToken(token.text), 0.36, { weight: 500 }) + 0.7))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tokens, epoch],
  );
  const quote = useMemo(() => {
    const limit = compact ? 24 : 52;
    const text = prompt.replace(/\s+/g, " ").trim();
    return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
  }, [prompt, compact]);

  useFrame(({ camera }) => {
    const { t } = frame.current;
    const focus = attentionFocus(t, tokens.length);
    tokens.forEach((_, i) => {
      const group = groups.current[i];
      if (!group) return;
      const pose = tokenPose(i, tokens.length, cols, t);
      group.visible = pose.visible;
      if (!pose.visible) return;
      group.position.set(...pose.pos);
      group.scale.setScalar(pose.scale * (compact ? 0.86 : 1));
      group.quaternion.copy(camera.quaternion);
      edges.current[i]?.color.copy(focus === i ? WARM : MINT);
    });
    if (line.current) {
      const shown = smooth(t, CHAPTERS[2].at + 1.8, CHAPTERS[2].at + 2.9) * (1 - smooth(t, SHATTER_AT - 0.1, SHATTER_AT + 0.5));
      setOpacity(line.current, shown);
      line.current.scale.setScalar(1 + smooth(t, SHATTER_AT - 0.1, SHATTER_AT + 0.5) * 0.3);
      line.current.quaternion.copy(camera.quaternion);
    }
  });

  return (
    <>
      {/* Just above the guiding light, so its glow doesn't wash out the words. */}
      <Label3D ref={line} text={quote} height={compact ? 0.3 : 0.52} position={[PLACE.tokens[0], PLACE.tokens[1] + 1.1, PLACE.tokens[2]]} style={{ fg: FILM.ink, weight: 300 }} />
      {tokens.map((token, i) => (
        <group
          key={`${i}-${token.id}`}
          visible={false}
          ref={(group) => {
            groups.current[i] = group;
          }}
        >
          <mesh geometry={plate} scale={[widths[i], 1.02, 1]} position={[0, -0.07, -0.04]} renderOrder={1}>
            <meshBasicMaterial color={FILM.glass} transparent opacity={0.94} depthWrite={false} />
          </mesh>
          <lineSegments geometry={outline} scale={[widths[i], 1.02, 1]} position={[0, -0.07, -0.04]} renderOrder={1}>
            <lineBasicMaterial
              ref={(material) => {
                edges.current[i] = material;
              }}
              color={FILM.glow}
              transparent
              opacity={0.9}
            />
          </lineSegments>
          <Label3D text={cleanToken(token.text)} height={0.36} position={[0, 0.1, 0]} style={{ fg: FILM.ink, weight: 500 }} />
          <Label3D text={`#${token.id}`} height={0.17} position={[0, -0.36, 0]} style={{ fg: FILM.glow }} />
        </group>
      ))}
    </>
  );
}

/* ── Meaning: example words that sit close together ────────────────────── */

const CLUSTERS: { at: Vec3; words: string[] }[] = [
  { at: [-8.4, 3.4, 2], words: ["river", "ocean", "rain"] },
  { at: [8.6, -2.6, 2.6], words: ["happy", "joyful", "glad"] },
  { at: [3.4, 5.6, -5], words: ["planet", "orbit", "moon"] },
];
const CHIP_HEIGHT = 0.34;

/** A word in a box, like a token's card but quieter: dark glass with a thin green edge. */
function chipWidth(word: string) {
  return labelWidth(word, CHIP_HEIGHT, { weight: 500 }) + 0.5;
}

function Neighbors({ frame }: SceneProps) {
  const chips = useRef<(THREE.Group | null)[]>([]);
  const materials = useRef<(THREE.Material | null)[]>([]);
  const plate = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const edge = useMemo(() => new THREE.EdgesGeometry(plate), [plate]);
  useEffect(
    () => () => {
      plate.dispose();
      edge.dispose();
    },
    [plate, edge],
  );
  const epoch = useFontEpoch();
  const words = useMemo(
    () =>
      CLUSTERS.flatMap((cluster, c) =>
        cluster.words.map((word, w) => ({
          word,
          index: c * 3 + w,
          width: chipWidth(word),
          // Three words in a loose triangle, close enough to read as a group.
          at: [cluster.at[0] + (w - 1) * 2.1, cluster.at[1] + (w === 1 ? 0.75 : -0.15), cluster.at[2] + (w - 1) * 0.4] as Vec3,
        })),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [epoch],
  );
  useFrame(({ camera }) => {
    const { t } = frame.current;
    words.forEach(({ index }) => {
      // Each word arrives a beat after the one before it.
      const shown =
        smooth(t, CHAPTERS[3].at + 6.2 + index * 0.12, CHAPTERS[3].at + 7.6 + index * 0.12) *
        (1 - smooth(t, CHAPTERS[5].at, CHAPTERS[5].at + 1.4));
      const chip = chips.current[index];
      if (!chip) return;
      chip.visible = shown > 0.004;
      chip.quaternion.copy(camera.quaternion);
      chip.scale.setScalar(0.85 + shown * 0.15);
      for (let k = 0; k < 3; k++) {
        const m = materials.current[index * 3 + k] as THREE.MeshBasicMaterial | null;
        if (m) m.opacity = shown * (k === 0 ? 0.9 : k === 1 ? 0.7 : 1);
      }
    });
  });
  const keep = (slot: number) => (m: THREE.Material | null) => {
    materials.current[slot] = m;
  };
  return (
    <group position={PLACE.galaxy}>
      {words.map(({ word, index, width, at }) => (
        <group
          key={word}
          position={at}
          visible={false}
          ref={(g) => {
            chips.current[index] = g;
          }}
        >
          <mesh geometry={plate} scale={[width, CHIP_HEIGHT + 0.36, 1]} renderOrder={1}>
            <meshBasicMaterial ref={keep(index * 3)} color={FILM.glass} transparent opacity={0} depthWrite={false} />
          </mesh>
          <lineSegments geometry={edge} scale={[width, CHIP_HEIGHT + 0.36, 1]} renderOrder={1}>
            <lineBasicMaterial ref={keep(index * 3 + 1)} color={FILM.glow} transparent opacity={0} />
          </lineSegments>
          <Label3D
            ref={(mesh) => {
              materials.current[index * 3 + 2] = (mesh?.material as THREE.Material) ?? null;
            }}
            text={word}
            height={CHIP_HEIGHT}
            opacity={0}
            position={[0, 0, 0.01]}
            style={{ fg: FILM.ink, weight: 500 }}
          />
        </group>
      ))}
    </group>
  );
}

/* ── Attention: light flowing between tokens ───────────────────────────── */

const ARC_STEPS = 18;
const PULSES = 3;

function Beams({ frame, compact, count }: SceneProps & { count: number }) {
  const beams = Math.max(0, count - 1);
  const lines = useRef<THREE.LineSegments>(null);
  const pulses = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const size = (TOKEN_LIMIT - 1) * ARC_STEPS * 2 * 3;
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(size), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(size), 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const cols = tokenColumns(compact);

  useFrame(() => {
    const { t } = frame.current;
    const focus = attentionFocus(t, count);
    const on = focus >= 0 && beams > 0;
    if (lines.current) lines.current.visible = on;
    if (pulses.current) pulses.current.visible = on;
    if (!on || !lines.current || !pulses.current) return;

    const start = CHAPTERS[4].at + 1.5;
    const since = (t - start) % 2.6;
    const fade = smooth(since, 0, 0.5) * (1 - smooth(since, 2.2, 2.6));
    const to = tokenPose(focus, count, cols, t).pos;
    const position = geometry.attributes.position.array as Float32Array;
    const color = geometry.attributes.color.array as Float32Array;
    const point = (from: Vec3, lift: number, u: number, out: number[]) => {
      const v = 1 - u;
      out[0] = v * v * from[0] + 2 * v * u * ((from[0] + to[0]) / 2) + u * u * to[0];
      out[1] = v * v * from[1] + 2 * v * u * ((from[1] + to[1]) / 2 + lift) + u * u * to[1];
      out[2] = v * v * from[2] + 2 * v * u * ((from[2] + to[2]) / 2) + u * u * to[2];
    };
    const a = [0, 0, 0];
    const b = [0, 0, 0];
    const ink = tint;
    let vertex = 0;
    let beam = 0;
    for (let other = 0; other < count; other++) {
      if (other === focus) continue;
      const from = tokenPose(other, count, cols, t).pos;
      const weight = attentionWeight(focus, other);
      const lift = 1 + weight * 1.6;
      const level = Math.min(1, (0.12 + weight * 1.9) * fade);
      ink.copy(MINT).lerp(WARM, Math.min(1, weight * 1.4));
      ink.lerpColors(PAPER, ink, level);
      for (let s = 0; s < ARC_STEPS; s++) {
        point(from, lift, s / ARC_STEPS, a);
        point(from, lift, (s + 1) / ARC_STEPS, b);
        position.set(a, vertex * 3);
        position.set(b, vertex * 3 + 3);
        for (let end = 0; end < 2; end++)
          color.set([ink.r, ink.g, ink.b], (vertex + end) * 3);
        vertex += 2;
      }
      for (let k = 0; k < PULSES; k++) {
        const u = (t * 0.55 + k / PULSES + seed(other, 61)) % 1;
        point(from, lift, u, a);
        dummy.position.set(a[0], a[1], a[2]);
        dummy.scale.setScalar((0.035 + weight * 0.1) * fade * Math.sin(u * Math.PI) + 0.0001);
        dummy.updateMatrix();
        pulses.current.setMatrixAt(beam * PULSES + k, dummy.matrix);
      }
      beam += 1;
    }
    geometry.setDrawRange(0, vertex);
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    pulses.current.count = beam * PULSES;
    pulses.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <lineSegments ref={lines} geometry={geometry} frustumCulled={false} visible={false}>
        <lineBasicMaterial vertexColors depthWrite={false} />
      </lineSegments>
      <instancedMesh ref={pulses} args={[undefined, undefined, (TOKEN_LIMIT - 1) * PULSES]} frustumCulled={false} visible={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color={FILM.glow} />
      </instancedMesh>
    </>
  );
}

/* ── The layers: a tunnel the signal travels through ───────────────────── */

function Tunnel({ frame, compact, count }: SceneProps & { count: number }) {
  const group = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const frames = useRef<(THREE.Mesh | null)[]>([]);
  const ring = useMemo(() => new THREE.TorusGeometry(TUNNEL.radius, 0.028, 8, 120), []);
  const hex = useMemo(() => new THREE.TorusGeometry(TUNNEL.radius + 0.45, 0.012, 4, 6), []);
  useEffect(
    () => () => {
      ring.dispose();
      hex.dispose();
    },
    [ring, hex],
  );
  useFrame(() => {
    const { t } = frame.current;
    if (!group.current) return;
    group.current.visible = between(t, CHAPTERS[5].at - 3, CHAPTERS[6].at + 5);
    if (!group.current.visible) return;
    const orbZ = orbPose(t, count, tokenColumns(compact)).pos[2];
    for (let i = 0; i < TUNNEL.rings; i++) {
      const near = Math.exp(-Math.abs(orbZ - ringZ(i)) * 0.42);
      rings.current[i]?.color.copy(PALE).lerp(i % 2 ? WARM : MINT, Math.min(1, 0.15 + near * 1.1));
      const mesh = frames.current[i];
      if (mesh) mesh.rotation.z = i * 0.26 + t * 0.06 * (i % 2 ? 1 : -1);
    }
  });
  return (
    <group ref={group} visible={false}>
      {Array.from({ length: TUNNEL.rings }, (_, i) => (
        <group key={i} position={[0, 0, ringZ(i)]}>
          <mesh geometry={ring}>
            <meshBasicMaterial
              ref={(material) => {
                rings.current[i] = material;
              }}
              color={FILM.dim}
            />
          </mesh>
          <mesh
            geometry={hex}
            ref={(mesh) => {
              frames.current[i] = mesh;
            }}
          >
            <meshBasicMaterial color={FILM.dim} />
          </mesh>
          <Label3D
            text={`LAYER ${String(Math.floor(i / 2) + 1).padStart(2, "0")} · ${i % 2 ? "FEED-FORWARD" : "ATTENTION"}`}
            height={0.17}
            position={[0, -TUNNEL.radius + 0.5, 0]}
            style={{ fg: FILM.glow }}
          />
        </group>
      ))}
    </group>
  );
}

/* ── A response: the answer, one token at a time ───────────────────────── */

const BARS = 5;

/** A soft-edged paper panel, so text in front of it reads cleanly against the particles. */
let panelTexture: THREE.CanvasTexture | null = null;
function softPanel() {
  if (panelTexture) return panelTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.filter = "blur(18px)";
  g.fillStyle = "#fff";
  g.beginPath();
  g.roundRect(46, 46, 420, 164, 36);
  g.fill();
  panelTexture = new THREE.CanvasTexture(canvas);
  return panelTexture;
}

function Answer({ frame, compact, words }: SceneProps & { words: string[] }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const plain = useRef<(THREE.Mesh | null)[]>([]);
  const doubt = useRef<(THREE.Mesh | null)[]>([]);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  const chart = useRef<THREE.Group>(null);
  const backing = useRef<THREE.Mesh>(null);
  // Each word sits in its own box, like the tokens did.
  const plates = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const edges = useRef<(THREE.LineBasicMaterial | null)[]>([]);
  const plate = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const edge = useMemo(() => new THREE.EdgesGeometry(plate), [plate]);
  useEffect(
    () => () => {
      plate.dispose();
      edge.dispose();
    },
    [plate, edge],
  );
  const epoch = useFontEpoch();
  const boxWidths = useMemo(
    () => words.map((word) => Math.min(WORD_GAP - 0.18, labelWidth(word.slice(0, 13), 0.32, { weight: 400 }) + 0.36)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [words, epoch],
  );
  const heights = useRef(new Float32Array(BARS).fill(0.1));
  const cols = wordColumns(compact);
  const size = compact ? 0.86 : 1;
  const rows = Math.max(1, Math.ceil(words.length / cols));

  useFrame((_, dt) => {
    const { t, snap } = frame.current;
    // The words step back while the statement about them is on screen.
    const limits = CHAPTERS[7].at;
    const level = 1 - smooth(t, limits + 5.2, limits + 6.6) * 0.84;
    setOpacity(
      backing.current,
      smooth(t, CHAPTERS[6].at + 2.2, CHAPTERS[6].at + 4.2) * (1 - smooth(t, CHAPTERS[8].at + 0.3, CHAPTERS[8].at + 2.4)) * 0.9,
    );
    words.forEach((_, i) => {
      const group = groups.current[i];
      if (!group) return;
      const pose = wordPose(i, words.length, cols, t);
      group.visible = pose.visible;
      if (!pose.visible) return;
      group.position.set(pose.pos[0] * size, pose.pos[1], pose.pos[2]);
      group.scale.setScalar(pose.scale * size);
      group.rotation.z = pose.spin;
      setOpacity(plain.current[i], (1 - pose.doubt) * level);
      setOpacity(doubt.current[i], pose.doubt * level);
      const fill = plates.current[i];
      if (fill) fill.opacity = 0.92 * level;
      const line = edges.current[i];
      if (line) {
        // A doubtful word's box lights up with it.
        line.opacity = (0.45 + pose.doubt * 0.55) * level;
        line.color.copy(PALE).lerp(MINT, 0.55 + pose.doubt * 0.45);
      }
    });

    // An illustrative probability chart: one bar is sampled for each new token.
    const word = currentWord(t, words.length);
    if (!chart.current) return;
    chart.current.visible = word >= 0 && t > CHAPTERS[6].at + 2.6;
    if (!chart.current.visible) return;
    const targets = Array.from({ length: BARS }, (_, k) => 0.16 + seed(word * BARS + k, 63) * 0.95);
    const best = targets.indexOf(Math.max(...targets));
    const second = targets.indexOf(Math.max(...targets.filter((_, k) => k !== best)));
    const chosen = seed(word, 64) < 0.72 ? best : second;
    const ease = snap ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 14);
    for (let k = 0; k < BARS; k++) {
      heights.current[k] += (targets[k] - heights.current[k]) * ease;
      const bar = bars.current[k];
      if (!bar) continue;
      bar.scale.y = heights.current[k];
      bar.position.y = heights.current[k] / 2;
      (bar.material as THREE.MeshBasicMaterial).color.copy(k === chosen ? WARM : PALE);
    }
  });

  return (
    <>
      {/* The texture's soft margin is about a fifth of its size, hence the extra scale. */}
      <mesh
        ref={backing}
        visible={false}
        position={[PLACE.core[0], PLACE.core[1] - 0.5, PLACE.core[2] - 0.4]}
        scale={[(cols * WORD_GAP + 2.2) * size * 1.25, (rows * WORD_ROW + 2.6) * 1.5, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={FILM.glass} map={softPanel()} transparent opacity={0} depthWrite={false} />
      </mesh>
      {words.map((word, i) => (
        <group
          key={`${i}-${word}`}
          visible={false}
          ref={(group) => {
            groups.current[i] = group;
          }}
        >
          <mesh geometry={plate} scale={[boxWidths[i], 0.6, 1]} position={[0, 0, -0.02]} renderOrder={1}>
            <meshBasicMaterial
              ref={(m) => {
                plates.current[i] = m;
              }}
              color={FILM.glass}
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
          <lineSegments geometry={edge} scale={[boxWidths[i], 0.6, 1]} position={[0, 0, -0.02]} renderOrder={1}>
            <lineBasicMaterial
              ref={(m) => {
                edges.current[i] = m;
              }}
              color={FILM.glow}
              transparent
              opacity={0}
            />
          </lineSegments>
          <Label3D
            ref={(mesh) => {
              plain.current[i] = mesh;
            }}
            text={word.slice(0, 13)}
            height={0.32}
            style={{ fg: i % 5 === 0 ? FILM.ink : FILM.muted, weight: 400 }}
          />
          {wordFlagged(i) && (
            <Label3D
              ref={(mesh) => {
                doubt.current[i] = mesh;
              }}
              text={word.slice(0, 13)}
              height={0.32}
              opacity={0}
              position={[0, 0, 0.01]}
              style={{ fg: FILM.glow, weight: 500 }}
            />
          )}
        </group>
      ))}
      <group ref={chart} visible={false} position={[CORE_TOP[0], CORE_TOP[1] - 1.75, CORE_TOP[2]]} scale={size}>
        {Array.from({ length: BARS }, (_, k) => (
          <mesh
            key={k}
            position={[(k - (BARS - 1) / 2) * 0.3, 0, 0]}
            ref={(mesh) => {
              bars.current[k] = mesh;
            }}
          >
            <boxGeometry args={[0.16, 1, 0.04]} />
            <meshBasicMaterial color={FILM.dim} />
          </mesh>
        ))}
        <Label3D
          text="NEXT-TOKEN PROBABILITIES · ILLUSTRATIVE"
          height={0.12}
          position={[0, -0.22, 0]}
          style={{ fg: FILM.glow }}
        />
      </group>
    </>
  );
}

/* ── Statements written in light ───────────────────────────────────────── */

function Statements({ frame, compact }: SceneProps) {
  const proof = useRef<THREE.Mesh>(null);
  const check = useRef<THREE.Mesh>(null);
  const curiosity = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const { t } = frame.current;
    const limits = CHAPTERS[7].at;
    const finale = CHAPTERS[8].at;
    const leaving = 1 - smooth(t, finale + 0.2, finale + 1.6);
    setOpacity(proof.current, smooth(t, limits + 5.4, limits + 6.6) * leaving);
    setOpacity(check.current, smooth(t, limits + 10.4, limits + 11.6) * leaving * 0.9);
    setOpacity(curiosity.current, smooth(t, finale + 9, finale + 11));
    if (proof.current) proof.current.scale.setScalar(0.94 + smooth(t, limits + 5.4, limits + 16) * 0.06);
  });
  const scale = compact ? 0.42 : 1;
  return (
    <group position={PLACE.core}>
      <Label3D ref={proof} text="FLUENCY ≠ PROOF" height={0.86 * scale} opacity={0} position={[0, 0.25, 2.8]} style={{ fg: FILM.ink, weight: 500 }} />
      <Label3D ref={check} text="CHECK WHAT MATTERS" height={0.2 * scale + 0.06} opacity={0} position={[0, -0.6 * scale - 0.25, 2.8]} style={{ fg: FILM.glow }} />
      <Label3D ref={curiosity} text="KEEP YOUR CURIOSITY" height={compact ? 0.3 : 0.4} opacity={0} position={[0, 5.9, 0]} style={{ fg: FILM.glow }} />
    </group>
  );
}

/* ── Titles written into the world ─────────────────────────────────────── */

const TITLE_STYLE = [
  { fg: FILM.ink, weight: 700, tracking: -0.03 },
  { fg: FILM.glow, weight: 700, tracking: -0.03 },
];

/**
 * Each stop's title hangs in the space in front of the viewer, in the site's
 * bold heading type, instead of a card laid over the picture. It sits a few
 * steps away, low and to the left, and follows the view with a little lag, so
 * it swings and settles as you look around and fly, the way a real thing in
 * the room would, but never drifts out of sight.
 */
function WorldTitles({ frame, compact }: SceneProps) {
  const epoch = useFontEpoch();
  const size = useThree((st) => st.size);
  const titles = useMemo(
    () =>
      CHAPTERS.map((c) =>
        c.title.length
          ? c.title.map((text, i) => ({ text, aspect: labelWidth(text, 1, TITLE_STYLE[Math.min(i, 1)]) }))
          : null,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [epoch],
  );
  const groups = useRef<(THREE.Group | null)[]>([]);
  const labels = useRef<(THREE.Mesh | null)[][]>([]);
  const shownBefore = useRef<number[]>([]);
  const goal = useMemo(() => ({ pos: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), fwd: new THREE.Vector3() }), []);

  useFrame(({ camera }, delta) => {
    const { t } = frame.current;
    const chapter = cinemaChapter(t);
    const fov = (camera as THREE.PerspectiveCamera).fov;
    const depth = 7;
    const halfH = depth * Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    const halfW = halfH * (size.width / Math.max(1, size.height));
    const height = halfH * (compact ? 0.1 : 0.13);
    goal.fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    goal.right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    goal.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    titles.forEach((lines, c) => {
      const group = groups.current[c];
      if (!lines || !group) return;
      const shown = chapter === c ? cardOpacity(t) : 0;
      group.visible = shown > 0.004;
      const wasShown = (shownBefore.current[c] ?? 0) > 0.004;
      shownBefore.current[c] = shown;
      if (!group.visible) return;
      // Low and to the left of the view, rising gently into place.
      goal.pos
        .copy(camera.position)
        .addScaledVector(goal.fwd, depth)
        .addScaledVector(goal.right, -halfW * (compact ? 0.86 : 0.8))
        .addScaledVector(goal.up, -halfH * (compact ? 0.42 : 0.28) - (1 - shown) * height * 0.6);
      const follow = wasShown ? 1 - Math.exp(-Math.min(delta, 0.1) * 3.5) : 1;
      group.position.lerp(goal.pos, follow);
      group.quaternion.slerp(camera.quaternion, follow);
      group.scale.setScalar(height);
      labels.current[c]?.forEach((mesh) => setOpacity(mesh, shown));
    });
  });
  return (
    <>
      {titles.map((lines, c) =>
        lines ? (
          <group
            key={c}
            visible={false}
            ref={(g) => {
              groups.current[c] = g;
            }}
          >
            {lines.map((line, i) => (
              <Label3D
                key={line.text}
                ref={(mesh) => {
                  (labels.current[c] ??= [])[i] = mesh;
                }}
                text={line.text}
                height={1}
                opacity={0}
                position={[line.aspect / 2, -i * 1.08, 0]}
                renderOrder={3}
                depthTest={false}
                style={TITLE_STYLE[Math.min(i, 1)]}
              />
            ))}
          </group>
        ) : null,
      )}
    </>
  );
}

/* ── Impacts and the finale's halo ─────────────────────────────────────── */

function Shockwave({ frame, at, hit }: { frame: RefObject<Frame>; at: Vec3; hit: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (!mesh.current) return;
    const age = frame.current.t - hit;
    mesh.current.visible = age > 0 && age < 1.8;
    if (!mesh.current.visible) return;
    mesh.current.scale.setScalar(0.4 + age * 15);
    mesh.current.quaternion.copy(camera.quaternion);
    (mesh.current.material as THREE.MeshBasicMaterial).opacity = (1 - age / 1.8) ** 2;
  });
  return (
    <mesh ref={mesh} position={at} visible={false}>
      <torusGeometry args={[1, 0.006, 6, 120]} />
      <meshBasicMaterial color={FILM.glow} transparent depthWrite={false} />
    </mesh>
  );
}

function Halo({ frame }: { frame: RefObject<Frame> }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!group.current) return;
    const { t } = frame.current;
    const shown = smooth(t, CHAPTERS[8].at + 3.5, CHAPTERS[8].at + 8);
    group.current.visible = shown > 0.01;
    group.current.scale.setScalar(0.6 + shown * 0.4);
    group.current.rotation.y = t * 0.12;
  });
  return (
    <group ref={group} position={PLACE.core} visible={false}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0.55 + i * 0.42, i * 0.7, 0.2]}>
          <torusGeometry args={[6.6 + i * 0.35, 0.012, 6, 180]} />
          <meshBasicMaterial color={i === 1 ? "#1FB85A" : FILM.glow} transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function Scenes({
  frame,
  compact,
  tokens,
  words,
  prompt,
}: SceneProps & { tokens: FilmToken[]; words: string[]; prompt: string }) {
  return (
    <>
      <Tokens frame={frame} compact={compact} tokens={tokens} prompt={prompt} />
      <Neighbors frame={frame} compact={compact} />
      <Beams frame={frame} compact={compact} count={tokens.length} />
      <Tunnel frame={frame} compact={compact} count={tokens.length} />
      <Answer frame={frame} compact={compact} words={words} />
      <Statements frame={frame} compact={compact} />
      <WorldTitles frame={frame} compact={compact} />
      <Shockwave frame={frame} at={PLACE.origin} hit={IMPACTS[0]} />
      <Shockwave frame={frame} at={PLACE.core} hit={IMPACTS[2]} />
      <Halo frame={frame} />
    </>
  );
}
