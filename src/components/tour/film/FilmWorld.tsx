import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Canvas } from "../../../lib/Canvas3D";
import { PerformanceMonitor } from "@react-three/drei";
import { XR, XROrigin } from "@react-three/xr";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Glitch,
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
  smooth,
  stationCamera,
  type CinemaClock,
} from "./timeline";
import { MORPH, SHAPE_COUNT, SHAPE_OF, TUNNEL_LENGTH, orbPose, seed, shapePoint, tokenColumns } from "./layout";
import { glowTexture } from "./labelKit";
import { Scenes } from "./Scenes";
import { CanvasSizeGuard } from '../../../lib/useWebglRecovery';
import type { LookAround } from "../useLookAround";
import { FILM } from "./theme";
import { useInVr, vrStore } from "./vr";
import { GATE_RADIUS, type Explore, type ExploreMode } from "./explore";
import { Label3D } from "./Label3D";
import { BrainShell } from "./BrainShell";
import { Fibers, NeuronForest } from "./Neurons";

export type FilmToken = { id: number; text: string };

type WorldProps = {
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
  /** Where the viewer is looking, on top of the camera path. */
  look: RefObject<LookAround>;
  /** Called every headset frame, since the page's own frame loop can pause in VR. */
  onVrFrame: (delta: number) => void;
  /** Flying between places: where the viewer is headed. */
  explore: RefObject<Explore>;
  /** The screen-edge arrow that points at the next gate. */
  guide: RefObject<HTMLDivElement | null>;
  /** What the next gate says, e.g. "NEXT · 03 TOKENS". */
  gateLabel: string;
  /** The dive into the model from the start screen, 0 to 1. */
  warp: RefObject<number>;
};

/** The film time and cut state for the frame being drawn, shared by every scene. */
export type Frame = { t: number; snap: boolean; warp: number };

// The start screen sits at the very beginning, outside the brain, where the
// swarm is still a single dim seed of light.
const POSTER_TIME = 0.3;
// The film happens in deep space; the light comes from the model itself.
const FILM_BG = FILM.space;
// Only greens: the film is black space and green light.
const PALETTE = ["#3EEA80", "#26D46B", "#1FB85A", "#5CF294", "#2FDB72"];
// Lower wherever text sits in front of the swarm, so the words stay readable.
const PARTICLE_OPACITY = [0.35, 1, 0.32, 0.85, 0.6, 1, 0.3, 0.42, 1];
// In a headset the viewer's eyes sit about this far above the rig's floor.
const EYE_HEIGHT = 1.6;

/** Works out the film time once per frame, before anything else draws. */
function Clockwork({ frame, clock, reduced, poster, warp }: Pick<WorldProps, "clock" | "reduced" | "poster" | "warp"> & { frame: RefObject<Frame> }) {
  useFrame(() => {
    const time = clock.current.time;
    // The dive speeds up as it goes.
    frame.current.warp = Math.pow(warp.current, 2.2);
    frame.current.t = poster
      ? POSTER_TIME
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

// How fast W A S D fly (world units a second) and how far from the path.
const FLY_SPEED = 4.5;
const FLY_RANGE = 14;
/** Cruising speed between places, in world units a second. */
const TRAVEL_SPEED = 11;

// On the start screen the camera tips down a little and zooms out, so the
// brain floats above the question box.
const POSTER_AIM = { yaw: 0, pitch: -0.11, zoomOut: 1.12 };

function CameraDirector({ frame, reduced, compact, look, rig, poster, explore }: { frame: RefObject<Frame>; reduced: boolean; compact: boolean; look: RefObject<LookAround>; rig: RefObject<THREE.Group | null>; poster: boolean; explore: RefObject<Explore> }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const inVr = useInVr();
  const pos = useMemo(() => new THREE.Vector3(0, 0.1, 9.2), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const goal = useMemo(() => new THREE.Vector3(), []);
  const fov = useRef(36);
  const gaze = useRef({ yaw: 0, pitch: 0 });
  // Small W A S D drift while a chapter plays, as an offset from its path.
  const fly = useMemo(() => new THREE.Vector3(), []);
  const flyVel = useMemo(() => new THREE.Vector3(), []);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const wish = useMemo(() => new THREE.Vector3(), []);
  // Free flight between places.
  const player = useMemo(() => new THREE.Vector3(), []);
  const playerVel = useMemo(() => new THREE.Vector3(), []);
  const heading = useMemo(() => new THREE.Quaternion(), []);
  const turn = useMemo(() => new THREE.Quaternion(), []);
  const euler = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  const gate = useMemo(() => new THREE.Vector3(), []);
  const aimAt = useMemo(() => new THREE.Matrix4(), []);
  const pathQuat = useMemo(() => new THREE.Quaternion(), []);
  const dock = useMemo(() => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 50, start: 0 }), []);
  const lastMode = useRef<ExploreMode>("film");

  const setFov = (value: number) => {
    if (Math.abs(camera.fov - value) > 0.01) {
      camera.fov = value;
      camera.updateProjectionMatrix();
    }
  };

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.1);
    const now = performance.now();
    const ex = explore.current;
    const { t, snap } = frame.current;
    const pose = stationCamera(t);
    const k = snap ? 1 : 1 - Math.exp(-step * 9);
    pos.lerp(goal.set(...pose.pos), k);
    target.lerp(goal.set(...pose.look), k);
    fov.current += (pose.fov - fov.current) * k;
    const filmFov = fov.current * (compact ? 1.28 : 1) * (poster && !compact ? POSTER_AIM.zoomOut : 1);

    // Switching between watching, flying and docking.
    if (ex.mode !== lastMode.current) {
      if (ex.mode === "travel") {
        player.copy(camera.position);
        heading.copy(camera.quaternion);
        playerVel.set(0, 0, 0);
        look.current.reset();
        look.current.setFree(true);
      } else {
        look.current.setFree(false);
        look.current.reset();
        gaze.current.yaw = gaze.current.pitch = 0;
        fly.set(0, 0, 0);
        flyVel.set(0, 0, 0);
      }
      if (ex.mode === "dock") {
        dock.pos.copy(camera.position);
        dock.quat.copy(camera.quaternion);
        dock.fov = camera.fov;
        dock.start = now;
        pos.set(...pose.pos);
        target.set(...pose.look);
      }
      lastMode.current = ex.mode;
    }

    if (ex.mode === "travel") {
      const steer = look.current.steer();
      if (ex.gate) gate.set(...ex.gate);
      if (ex.autopilot && ex.gate) {
        // Autopilot: turn toward the gate and fly in, slowing on approach.
        aimAt.lookAt(player, gate, camera.up);
        turn.setFromRotationMatrix(aimAt);
        camera.quaternion.slerp(turn, 1 - Math.exp(-step * 2.5));
        heading.copy(camera.quaternion);
        look.current.reset();
        wish.copy(gate).sub(player);
        wish.setLength(Math.min(TRAVEL_SPEED * 1.3, wish.length() * 1.4 + 2));
      } else {
        const aim = look.current.aim(now);
        euler.set(aim.pitch, aim.yaw, 0);
        camera.quaternion.copy(heading).multiply(turn.setFromEuler(euler));
        camera.getWorldDirection(forward);
        right.crossVectors(forward, camera.up).normalize();
        wish.set(0, 0, 0).addScaledVector(forward, steer.forward).addScaledVector(right, steer.right).addScaledVector(camera.up, steer.up);
        if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(TRAVEL_SPEED * (steer.boost ? 2.2 : 1));
      }
      playerVel.lerp(wish, 1 - Math.exp(-step * 3.5));
      player.addScaledVector(playerVel, step);
      camera.position.copy(player);
      if (rig.current && inVr) {
        rig.current.position.set(player.x, player.y - EYE_HEIGHT, player.z);
        rig.current.quaternion.copy(camera.quaternion);
      }
      // Speed widens the view a little, so flying fast feels fast.
      setFov(camera.fov + (58 + playerVel.length() * 0.9 - camera.fov) * (1 - Math.exp(-step * 3)));
      if (ex.gate && player.distanceTo(gate) < GATE_RADIUS) ex.arrived = true;
      return;
    }

    if (ex.mode === "dock") {
      // Through the gate: settle onto the next chapter's camera path.
      const e = smooth((now - dock.start) / 1600);
      aimAt.lookAt(pos, target, camera.up);
      pathQuat.setFromRotationMatrix(aimAt);
      camera.position.lerpVectors(dock.pos, pos, e);
      camera.quaternion.slerpQuaternions(dock.quat, pathQuat, e);
      setFov(dock.fov + (filmFov - dock.fov) * e);
      if (e >= 1) ex.mode = "film";
      return;
    }

    if (inVr) {
      // The headset owns the view: move the rig along the path and turn it
      // to face the action (yaw only, which is far easier on the stomach).
      if (!rig.current) return;
      rig.current.position.set(pos.x, pos.y - EYE_HEIGHT, pos.z);
      rig.current.rotation.set(0, Math.atan2(-(target.x - pos.x), -(target.z - pos.z)), 0);
      return;
    }

    // While a chapter plays, the keys drift a little off its path, with some
    // momentum; left alone, the drift settles back so the action stays in view.
    const steer = look.current.steer();
    camera.getWorldDirection(forward);
    right.crossVectors(forward, camera.up).normalize();
    wish.set(0, 0, 0).addScaledVector(forward, steer.forward).addScaledVector(right, steer.right).addScaledVector(camera.up, steer.up);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(FLY_SPEED);
    flyVel.lerp(wish, 1 - Math.exp(-step * 5));
    fly.addScaledVector(flyVel, step);
    if (steer.idleFor > 2500) fly.multiplyScalar(Math.exp(-step * 0.8));
    if (fly.length() > FLY_RANGE) fly.setLength(FLY_RANGE);

    const chapter = cinemaChapter(t);
    const rumble = chapter === 5 ? 0.012 + smooth(t, CHAPTERS[5].at + 4, CHAPTERS[6].at - 2) * 0.03 : 0;
    const amp = reduced ? 0 : impactAt(t) * 0.32 + rumble;
    camera.position.set(pos.x + Math.sin(t * 47.1) * amp + fly.x, pos.y + Math.sin(t * 53.3 + 1.7) * amp + fly.y, pos.z + fly.z);
    camera.lookAt(goal.copy(target).add(fly));
    // Then turn the head: where the viewer is looking, eased so it feels weighty.
    const aim = look.current.aim(now);
    const yaw = aim.yaw + (poster ? POSTER_AIM.yaw : 0);
    const pitch = aim.pitch + (poster ? POSTER_AIM.pitch * (compact ? 1.6 : 1) : 0);
    const ease = 1 - Math.exp(-step * 6);
    gaze.current.yaw += (yaw - gaze.current.yaw) * ease;
    gaze.current.pitch += (pitch - gaze.current.pitch) * ease;
    camera.rotateY(gaze.current.yaw);
    camera.rotateX(gaze.current.pitch);
    // Entering: plunge straight ahead into the swarm as the view stretches wide.
    const dive = frame.current.warp;
    if (dive > 0) camera.translateZ(-dive * 30);
    setFov(Math.min(120, filmFov + dive * 62));
  }, -1);
  return null;
}

/**
 * The gate to the next place: a turning ring of light with a beam through it,
 * so it can be found from far away. An arrow on the screen's edge points to it
 * when it's out of view.
 */
function Gate({ explore, guide, label }: { explore: RefObject<Explore>; guide: RefObject<HTMLDivElement | null>; label: string }) {
  const group = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Points>(null);
  const size = useThree((s) => s.size);
  const geometries = useMemo(() => {
    const around = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const a = (i / 900) * Math.PI * 2;
      const r = GATE_RADIUS * 1.1 + (seed(i, 3) - 0.5) * 0.4;
      around.set([Math.cos(a) * r, Math.sin(a) * r, (seed(i, 5) - 0.5) * 0.3], i * 3);
    }
    const beam = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) beam.set([(seed(i, 7) - 0.5) * 0.12, (i / 320 - 0.5) * 90, (seed(i, 9) - 0.5) * 0.12], i * 3);
    const ringGeometry = new THREE.BufferGeometry();
    ringGeometry.setAttribute("position", new THREE.BufferAttribute(around, 3));
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute("position", new THREE.BufferAttribute(beam, 3));
    return { ringGeometry, beamGeometry };
  }, []);
  useEffect(() => () => {
    geometries.ringGeometry.dispose();
    geometries.beamGeometry.dispose();
  }, [geometries]);
  const where = useMemo(() => new THREE.Vector3(), []);
  const toGate = useMemo(() => new THREE.Vector3(), []);
  const ahead = useMemo(() => new THREE.Vector3(), []);
  // Passing through fires the junction: a ring of light that bursts outward.
  const burst = useRef<THREE.Points>(null);
  const fired = useRef({ at: -10, wasTravel: false, gate: new THREE.Vector3() });

  useFrame(({ camera, clock }) => {
    const ex = explore.current;
    const shown = ex.mode === "travel" && Boolean(ex.gate);
    const f = fired.current;
    if (shown && ex.gate) f.gate.set(...ex.gate);
    if (f.wasTravel && ex.mode === "dock") f.at = clock.elapsedTime;
    f.wasTravel = ex.mode === "travel";
    if (burst.current) {
      const age = clock.elapsedTime - f.at;
      burst.current.visible = age < 1.1;
      if (age < 1.1) {
        burst.current.position.copy(f.gate);
        burst.current.quaternion.copy(camera.quaternion);
        burst.current.scale.setScalar(1 + age * 7);
        (burst.current.material as THREE.PointsMaterial).opacity = (1 - age / 1.1) ** 2;
      }
    }
    if (group.current) group.current.visible = shown;
    const arrow = guide.current;
    if (arrow) arrow.hidden = !shown;
    if (!shown || !ex.gate || !group.current) return;
    group.current.position.set(...ex.gate);
    if (ring.current) {
      ring.current.quaternion.copy(camera.quaternion);
      ring.current.rotateZ(clock.elapsedTime * 0.6);
      ring.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.05);
    }
    if (!arrow) return;
    // Point the screen-edge arrow at the gate, or sit it on the gate when in view.
    toGate.set(...ex.gate).sub(camera.position);
    const distance = toGate.length();
    camera.getWorldDirection(ahead);
    const behind = toGate.dot(ahead) < 0;
    where.set(...ex.gate).project(camera);
    let x = where.x;
    let y = where.y;
    if (behind) {
      x = -x;
      y = -y;
    }
    const inView = !behind && Math.abs(x) < 0.92 && Math.abs(y) < 0.86;
    if (!inView) {
      const angle = Math.atan2(y, x);
      x = Math.cos(angle) * 0.88;
      y = Math.sin(angle) * 0.8;
    }
    const px = ((x + 1) / 2) * size.width;
    const py = ((1 - y) / 2) * size.height;
    arrow.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    arrow.dataset.view = inView ? "in" : "out";
    arrow.style.setProperty("--turn", `${(-Math.atan2(y, x) * 180) / Math.PI}deg`);
    const meters = arrow.querySelector("[data-distance]");
    const text = `${Math.round(distance)} m`;
    if (meters && meters.textContent !== text) meters.textContent = text;
  });

  return (
    <>
    <points ref={burst} geometry={geometries.ringGeometry} visible={false}>
      <pointsMaterial size={0.2} color={FILM.hot} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
    <group ref={group} visible={false}>
      <points ref={ring} geometry={geometries.ringGeometry}>
        <pointsMaterial size={0.11} color={FILM.glow} transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
      <points geometry={geometries.beamGeometry}>
        <pointsMaterial size={0.16} color={FILM.glow} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
      <Label3D text={label} height={0.42} billboard position={[0, GATE_RADIUS * 1.1 + 1.1, 0]} style={{ fg: FILM.glow, weight: 600 }} />
    </group>
    </>
  );
}

/** Keeps the film's clock running in a headset, where the page's own frame loop may stop. */
function VrClock({ onVrFrame }: { onVrFrame: (delta: number) => void }) {
  const inVr = useInVr();
  useFrame((_, dt) => {
    if (inVr) onVrFrame(Math.min(0.08, dt));
  }, -3);
  return null;
}

/** One swarm of light for the whole film. It flies between places and reshapes itself at each stop. */
function ParticleField({ frame, reduced, count, poster }: { frame: RefObject<Frame>; reduced: boolean; count: number; poster: boolean }) {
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
        // Light adds up on the dark, so dense parts of the swarm glow.
        blending: THREE.AdditiveBlending,
        uniforms: {
          uFrom: { value: [1, 0, 0, 0, 0, 0] },
          uTo: { value: [1, 0, 0, 0, 0, 0] },
          uMix: { value: 1 },
          uTime: { value: 0 },
          uBurst: { value: 0.03 },
          uScatter: { value: 0 },
          uOpacity: { value: 1 },
          uPixel: { value: 1000 },
          uVel: { value: new THREE.Vector3() },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aS0; attribute vec3 aS1; attribute vec3 aS2;
          attribute vec3 aS3; attribute vec3 aS4; attribute vec3 aS5;
          attribute vec3 aColor; attribute float aRand;
          uniform float uFrom[6]; uniform float uTo[6];
          uniform float uMix; uniform float uTime; uniform float uBurst;
          uniform float uScatter; uniform float uOpacity; uniform float uPixel;
          uniform vec3 uVel;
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
            // Being inside it: particles near the viewer move out of the way,
            // and get dragged a little behind them as they fly.
            vec3 away = p - cameraPosition;
            float near = 1.0 - smoothstep(0.0, 4.0, length(away));
            p += normalize(away + vec3(0.0001)) * near * near * 1.6;
            p -= uVel * (0.18 + aRand * 0.2) * (1.0 - smoothstep(0.0, 9.0, length(away)));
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
            gl_FragColor = vec4(vColor * 1.25, min(1.0, a * vAlpha * 0.9));
          }
        `,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const lastCam = useRef<THREE.Vector3 | null>(null);
  const camVel = useMemo(() => new THREE.Vector3(), []);

  const points = useRef<THREE.Points>(null);
  useFrame(({ size, gl, camera }, dt) => {
    const u = material.uniforms;
    // Outside the brain, the swarm doesn't exist yet.
    if (points.current) points.current.visible = !poster && frame.current.warp === 0;
    // The viewer's velocity, smoothed, so the swarm can trail behind them.
    if (!lastCam.current) lastCam.current = camera.position.clone();
    const step = Math.max(1e-3, Math.min(dt, 0.1));
    const moved = camera.position.clone().sub(lastCam.current).divideScalar(step);
    // A cut or seek jumps the camera; that isn't motion.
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

    // A tiny seed of light that draws in, then bursts on the title hit.
    const hit = t - CHAPTERS[1].at - 0.6;
    u.uBurst.value = chapter > 1 ? 1 : hit < 0 ? 0.03 * (1 - smooth(hit, -0.6, 0) * 0.7) : Math.max(0.01, easeOutBack(hit / 1.7));
    const limits = CHAPTERS[7].at;
    u.uScatter.value = reduced ? 0 : smooth(t, limits + 0.2, limits + 2) * (1 - smooth(t, CHAPTERS[8].at, CHAPTERS[8].at + 3));
    const before = PARTICLE_OPACITY[Math.max(0, chapter - 1)];
    // Packed into the seed, every particle adds up on one spot and the glow
    // floods the frame, so the swarm stays dim until it bursts open.
    const seedDim = 0.02 + 0.98 * smooth(u.uBurst.value, 0.05, 0.7);
    u.uOpacity.value = (before + (PARTICLE_OPACITY[chapter] - before) * smooth(local, 0, 2)) * seedDim;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    u.uPixel.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360));
    // The dive: light flares as you fall into it.
    const dive = frame.current.warp;
    if (dive > 0) {
      u.uOpacity.value *= 1 + dive * 1.4;
      u.uPixel.value *= 1 + dive * 2;
    }
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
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
      <pointsMaterial size={0.12} color="#3EEA80" transparent opacity={0.6} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} />
    </points>
  );
}

/** The guiding light: it leads the camera between stops and rests where the action is. */
function Orb({ frame, count, compact, poster }: { frame: RefObject<Frame>; count: number; compact: boolean; poster: boolean }) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Sprite>(null);
  const goal = useMemo(() => new THREE.Vector3(), []);
  const core = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(FILM.hot) }), []);
  useEffect(() => () => core.dispose(), [core]);
  useFrame((_, dt) => {
    if (!group.current || !halo.current) return;
    // Outside the brain there's no guiding light yet.
    group.current.visible = !poster && frame.current.warp === 0;
    const { t, snap } = frame.current;
    const orb = orbPose(t, count, tokenColumns(compact));
    goal.set(...orb.pos);
    if (snap) group.current.position.copy(goal);
    else group.current.position.lerp(goal, 1 - Math.exp(-Math.min(dt, 0.1) * 10));
    const pulse = 1 + Math.sin(t * 3.1) * 0.08 + impactAt(t) * 2.5;
    halo.current.scale.setScalar(0.95 * orb.glow * pulse + 0.001);
    halo.current.material.opacity = Math.min(1, orb.glow) * 0.32;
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
    const amount = reduced ? 0 : impactAt(t) * 2.4 + speed + unease + frame.current.warp * 6;
    aberration.current.offset.set(amount * 0.0022, amount * 0.0011);
  });
  return (
    <EffectComposer multisampling={0}>
      {/* The swarm, the orb and the labels are the only light, so bloom makes them glow. */}
      <Bloom intensity={0.8} luminanceThreshold={0.32} luminanceSmoothing={0.5} mipmapBlur />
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
      <Vignette offset={0.25} darkness={0.7} />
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
  const { clock, tokens, words, prompt, reduced, poster, compact, chapter, seekTick, look, onVrFrame, explore, guide, gateLabel, warp } = props;
  const frame = useRef<Frame>({ t: 0, snap: true, warp: 0 });
  const rig = useRef<THREE.Group>(null);
  const inVr = useInVr();
  const [dpr, setDpr] = useState(() => Math.min(1.5, window.devicePixelRatio || 1));
  // Keep drawing even when paused: you can still look around a paused frame.
  // With gentler motion on, the film only redraws when something changes.
  const moving = inVr || !reduced;
  return (
    <Canvas
      aria-hidden="true"
      className="cinema-canvas"
      dpr={dpr}
      frameloop={moving ? "always" : "demand"}
      camera={{ position: [0, 0.1, 9.2], fov: 36, near: 0.1, far: 420 }}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
    >
      <XR store={vrStore}>
        <color attach="background" args={[FILM_BG]} />
        <fog attach="fog" args={[FILM_BG, 24, 96]} />
        <PerformanceMonitor onDecline={() => setDpr(1)} />
        <Redraw signal={[chapter, seekTick, tokens, words, prompt, compact, reduced, poster, dpr]} />
        <VrClock onVrFrame={onVrFrame} />
        <Clockwork frame={frame} clock={clock} reduced={reduced} poster={poster} warp={warp} />
        <XROrigin ref={rig} />
        <CameraDirector frame={frame} reduced={reduced} compact={compact} look={look} rig={rig} poster={poster} explore={explore} />
        <Gate explore={explore} guide={guide} label={gateLabel} />
        <Stars />
        <BrainShell frame={frame} poster={poster} />
        <NeuronForest frame={frame} poster={poster} compact={compact} />
        <Fibers explore={explore} poster={poster} />
        <ParticleField frame={frame} reduced={reduced} count={compact ? 9000 : 24000} poster={poster} />
        <Orb frame={frame} count={tokens.length} compact={compact} poster={poster} />
        {/* Until the tour starts there are only particles: no words or labels. */}
        {!poster && <Scenes frame={frame} tokens={tokens} words={words} prompt={prompt} compact={compact} />}
        {/* Post-processing can't render to a headset, so VR shows the scene as it is. */}
        {!inVr && <PostFX frame={frame} reduced={reduced} glitch={chapter === 7 && !poster} />}
        <CanvasSizeGuard />
      </XR>
    </Canvas>
  );
}
