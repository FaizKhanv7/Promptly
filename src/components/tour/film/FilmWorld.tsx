import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Canvas } from "../../../lib/Canvas3D";
import { PerformanceMonitor } from "@react-three/drei";
import {
  ChromaticAberration,
  EffectComposer,
  Glitch,
  Noise,
  SMAA,
  Vignette,
} from "@react-three/postprocessing";
import { GlitchMode, type ChromaticAberrationEffect } from "postprocessing";
import * as THREE from "three";
import {
  CHAPTERS,
  TUNNEL,
  cinemaChapter,
  easeOutBack,
  heroTime,
  impactAt,
  sampleCamera,
  smooth,
  type CinemaClock,
} from "./timeline";
import { MORPH, SHAPE_COUNT, SHAPE_OF, TUNNEL_LENGTH, orbPose, seed, shapePoint, tokenColumns } from "./layout";
import { glowTexture } from "./labelKit";
import { Scenes } from "./Scenes";
import { CanvasSizeGuard } from '../../../lib/useWebglRecovery';

export type FilmToken = { id: number; text: string };

export type WorldProps = {
  clock: RefObject<CinemaClock>;
  tokens: FilmToken[];
  words: string[];
  prompt: string;
  /** Reduced motion: still frames and hard cuts instead of flights. */
  reduced: boolean;
  playing: boolean;
  /** Before the tour starts, the world idles on a still from the film. */
  poster: boolean;
  /** Narrow, portrait screens. */
  compact: boolean;
  chapter: number;
  /** Bumped on every seek so a paused film redraws. */
  seekTick: number;
};

/** The film time and cut state for the frame being drawn, shared by every scene. */
export type Frame = { t: number; snap: boolean };

const POSTER_TIME = CHAPTERS[3].at + 11;
// The film is light: a warm paper background with ink-colored particles.
export const FILM_BG = "#FFFFFF";
// The brain's greens, so the swarm reads as the same light as the landing-page brain.
const PALETTE = ["#3EEA80", "#26D46B", "#1FB85A", "#84F1AE", "#3EEA80"];
// Lower wherever text sits in front of the swarm, so the words stay readable.
const PARTICLE_OPACITY = [0.3, 1, 0.36, 0.9, 0.7, 1, 0.32, 0.45, 1];

/** Works out the film time once per frame, before anything else draws. */
function Clockwork({ frame, clock, reduced, poster }: Pick<WorldProps, "clock" | "reduced" | "poster"> & { frame: RefObject<Frame> }) {
  useFrame(({ clock: wall }) => {
    const time = clock.current.time;
    frame.current.t = poster
      ? POSTER_TIME + (reduced ? 0 : Math.sin(wall.elapsedTime * 0.11) * 2.6)
      : reduced
        ? heroTime(cinemaChapter(time))
        : time;
    frame.current.snap = reduced || poster || !clock.current.playing || Boolean(clock.current.jump);
  }, -2);
  // After every scene has drawn its cut, the seek is finished.
  useFrame(() => {
    clock.current.jump = false;
  }, 2);
  return null;
}

function CameraDirector({ frame, reduced, compact }: { frame: RefObject<Frame>; reduced: boolean; compact: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const pos = useMemo(() => new THREE.Vector3(0, 0.1, 9.2), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const goal = useMemo(() => new THREE.Vector3(), []);
  const fov = useRef(36);
  useFrame((_, dt) => {
    const { t, snap } = frame.current;
    const pose = sampleCamera(t);
    const k = snap ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 9);
    pos.lerp(goal.set(...pose.pos), k);
    look.lerp(goal.set(...pose.look), k);
    fov.current += (pose.fov - fov.current) * k;

    const chapter = cinemaChapter(t);
    const rumble = chapter === 5 ? 0.012 + smooth(t, CHAPTERS[5].at + 4, CHAPTERS[6].at - 2) * 0.03 : 0;
    const amp = reduced ? 0 : impactAt(t) * 0.32 + rumble;
    camera.position.set(pos.x + Math.sin(t * 47.1) * amp, pos.y + Math.sin(t * 53.3 + 1.7) * amp, pos.z);
    camera.lookAt(look);
    const next = fov.current * (compact ? 1.28 : 1);
    if (Math.abs(camera.fov - next) > 0.01) {
      camera.fov = next;
      camera.updateProjectionMatrix();
    }
  }, -1);
  return null;
}

/** One swarm of light for the whole film. It flies between places and reshapes itself at each stop. */
function ParticleField({ frame, reduced, count }: { frame: RefObject<Frame>; reduced: boolean; count: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const shapes = Array.from({ length: SHAPE_COUNT }, () => new Float32Array(count * 3));
    const colors = new Float32Array(count * 3);
    const rand = new Float32Array(count);
    const palette = PALETTE.map((hex) => new THREE.Color(hex));
    for (let k = 0; k < count; k++) {
      shapes.forEach((array, shape) => array.set(shapePoint(shape, k, count), k * 3));
      const tint = palette[Math.floor(seed(k, 8) * palette.length)];
      const level = 0.75 + seed(k, 9) * 0.45;
      colors.set([tint.r * level, tint.g * level, tint.b * level], k * 3);
      rand[k] = seed(k, 11);
    }
    g.setAttribute("position", new THREE.BufferAttribute(shapes[0], 3));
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
        blending: THREE.NormalBlending,
        uniforms: {
          uFrom: { value: [1, 0, 0, 0, 0, 0] },
          uTo: { value: [1, 0, 0, 0, 0, 0] },
          uMix: { value: 1 },
          uTime: { value: 0 },
          uBurst: { value: 0.03 },
          uScatter: { value: 0 },
          uOpacity: { value: 1 },
          uPixel: { value: 1000 },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aS0; attribute vec3 aS1; attribute vec3 aS2;
          attribute vec3 aS3; attribute vec3 aS4; attribute vec3 aS5;
          attribute vec3 aColor; attribute float aRand;
          uniform float uFrom[6]; uniform float uTo[6];
          uniform float uMix; uniform float uTime; uniform float uBurst;
          uniform float uScatter; uniform float uOpacity; uniform float uPixel;
          varying vec3 vColor; varying float vAlpha;
          void main() {
            vec3 s0 = aS0 * uBurst;
            // The tunnel shape is a stream that keeps flowing past the camera.
            vec3 s3 = vec3(aS3.xy, ${(TUNNEL.z0 + 4 - TUNNEL_LENGTH).toFixed(1)} + mod(aS3.z + uTime * 5.0, ${TUNNEL_LENGTH.toFixed(1)}));
            vec3 a = s0 * uFrom[0] + aS1 * uFrom[1] + aS2 * uFrom[2] + s3 * uFrom[3] + aS4 * uFrom[4] + aS5 * uFrom[5];
            vec3 b = s0 * uTo[0] + aS1 * uTo[1] + aS2 * uTo[2] + s3 * uTo[3] + aS4 * uTo[4] + aS5 * uTo[5];
            // Each particle leaves at its own moment, so the swarm arrives as a wave.
            float m = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - aRand * 0.6, 0.0, 1.0));
            vec3 p = mix(a, b, m);
            float travel = sin(m * 3.14159);
            p += vec3(sin(aRand * 40.0) * 2.0, cos(aRand * 53.0) * 2.0 + 1.2, sin(aRand * 71.0)) * travel;
            p += vec3(sin(uTime * 0.41 + aRand * 40.0), cos(uTime * 0.33 + aRand * 31.0), sin(uTime * 0.27 + aRand * 17.0)) * 0.1;
            p += (vec3(fract(aRand * 91.7), fract(aRand * 57.3), fract(aRand * 33.1)) - 0.5) * uScatter * 7.0;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float dist = max(0.001, -mv.z);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(uPixel * (0.03 + aRand * 0.06) / dist, 1.0, uPixel * 0.011);
            vAlpha = uOpacity * (1.0 - smoothstep(46.0, 96.0, dist)) * smoothstep(0.8, 4.5, dist);
            vColor = aColor;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor; varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.05, d);
            gl_FragColor = vec4(vColor, min(1.0, a * vAlpha * 1.15));
          }
        `,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ size, gl, camera }) => {
    const u = material.uniforms;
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

    // A tiny seed of light that draws in, then bursts on the title hit.
    const hit = t - CHAPTERS[1].at - 0.6;
    u.uBurst.value = chapter > 1 ? 1 : hit < 0 ? 0.03 * (1 - smooth(hit, -0.6, 0) * 0.7) : Math.max(0.01, easeOutBack(hit / 1.7));
    const limits = CHAPTERS[7].at;
    u.uScatter.value = reduced ? 0 : smooth(t, limits + 0.2, limits + 2) * (1 - smooth(t, CHAPTERS[8].at, CHAPTERS[8].at + 3));
    const before = PARTICLE_OPACITY[Math.max(0, chapter - 1)];
    u.uOpacity.value = before + (PARTICLE_OPACITY[chapter] - before) * smooth(local, 0, 2);
    const fov = (camera as THREE.PerspectiveCamera).fov;
    u.uPixel.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360));
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

/** Faint dust along the whole route, so the flights have something to pass. */
function Stars() {
  const geometry = useMemo(() => {
    const count = 3200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++)
      positions.set([(seed(i, 12) - 0.5) * 130, (seed(i, 14) - 0.5) * 80, 30 - seed(i, 18) * 290], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry}>
      <pointsMaterial size={0.11} color="#9DB3A4" transparent opacity={0.6} depthWrite={false} sizeAttenuation />
    </points>
  );
}

/** The guiding light: it leads the camera between stops and rests where the action is. */
function Orb({ frame, count, compact }: { frame: RefObject<Frame>; count: number; compact: boolean }) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Sprite>(null);
  const goal = useMemo(() => new THREE.Vector3(), []);
  const core = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#188F46") }), []);
  useEffect(() => () => core.dispose(), [core]);
  useFrame((_, dt) => {
    if (!group.current || !halo.current) return;
    const { t, snap } = frame.current;
    const orb = orbPose(t, count, tokenColumns(compact));
    goal.set(...orb.pos);
    if (snap) group.current.position.copy(goal);
    else group.current.position.lerp(goal, 1 - Math.exp(-Math.min(dt, 0.1) * 10));
    const pulse = 1 + Math.sin(t * 3.1) * 0.08 + impactAt(t) * 2.5;
    halo.current.scale.setScalar(0.95 * orb.glow * pulse + 0.001);
    halo.current.material.opacity = Math.min(1, orb.glow) * 0.45;
    group.current.scale.setScalar(0.4 + orb.glow * 0.6);
  });
  return (
    <group ref={group}>
      <sprite ref={halo}>
        <spriteMaterial map={glowTexture()} color="#3EEA80" transparent depthWrite={false} />
      </sprite>
      <mesh material={core}>
        <sphereGeometry args={[0.06, 16, 12]} />
      </mesh>
    </group>
  );
}

function PostFX({ frame, reduced, glitch }: { frame: RefObject<Frame>; reduced: boolean; glitch: boolean }) {
  const aberration = useRef<ChromaticAberrationEffect>(null);
  const zero = useMemo(() => new THREE.Vector2(0, 0), []);
  const delay = useMemo(() => new THREE.Vector2(2.2, 4.4), []);
  const duration = useMemo(() => new THREE.Vector2(0.08, 0.22), []);
  const strength = useMemo(() => new THREE.Vector2(0.06, 0.2), []);
  useFrame(() => {
    if (!aberration.current) return;
    const { t } = frame.current;
    const chapter = cinemaChapter(t);
    const speed = chapter === 5 ? 0.35 + smooth(t, CHAPTERS[5].at + 4, CHAPTERS[6].at - 2) * 0.5 : 0;
    const unease = chapter === 7 ? 0.5 + 0.3 * Math.sin(t * 7) : 0;
    const amount = reduced ? 0 : impactAt(t) * 2.4 + speed + unease;
    aberration.current.offset.set(amount * 0.0022, amount * 0.0011);
  });
  return (
    <EffectComposer multisampling={0}>
      {/* No bloom or tone mapping: both are built for glow on black and wash out a light scene. */}
      {/* The library's prop types drop these two options, so they are passed untyped. */}
      <ChromaticAberration ref={aberration} offset={zero} {...({ radialModulation: true, modulationOffset: 0.25 } as object)} />
      <Glitch
        active={glitch && !reduced}
        mode={GlitchMode.SPORADIC}
        delay={delay}
        duration={duration}
        strength={strength}
        ratio={0.3}
      />
      <Noise premultiply opacity={reduced ? 0 : 0.05} />
      <Vignette offset={0.3} darkness={0.22} />
      <SMAA />
    </EffectComposer>
  );
}

function Redraw({ signal }: { signal: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => invalidate(), signal);
  return null;
}

/** The 3D film. Every part reads the shared clock each frame; React does not re-render during playback. */
export default function FilmWorld(props: WorldProps) {
  const { clock, tokens, words, prompt, reduced, playing, poster, compact, chapter, seekTick } = props;
  const frame = useRef<Frame>({ t: 0, snap: true });
  const [dpr, setDpr] = useState(() => Math.min(1.5, window.devicePixelRatio || 1));
  const moving = !reduced && (playing || poster);
  return (
    <Canvas
      aria-hidden="true"
      className="cinema-canvas"
      dpr={dpr}
      frameloop={moving ? "always" : "demand"}
      camera={{ position: [0, 0.1, 9.2], fov: 36, near: 0.1, far: 420 }}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
    >
      <color attach="background" args={[FILM_BG]} />
      <fog attach="fog" args={[FILM_BG, 20, 86]} />
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Redraw signal={[chapter, seekTick, tokens, words, prompt, compact, reduced, poster, dpr]} />
      <Clockwork frame={frame} clock={clock} reduced={reduced} poster={poster} />
      <CameraDirector frame={frame} reduced={reduced} compact={compact} />
      <Stars />
      <ParticleField frame={frame} reduced={reduced} count={compact ? 9000 : 24000} />
      <Orb frame={frame} count={tokens.length} compact={compact} />
      <Scenes frame={frame} tokens={tokens} words={words} prompt={prompt} compact={compact} />
      <PostFX frame={frame} reduced={reduced} glitch={chapter === 7 && !poster} />
      <CanvasSizeGuard />
    </Canvas>
  );
}
