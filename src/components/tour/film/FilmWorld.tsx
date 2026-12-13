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
  cinemaChapter,
  heroTime,
  impactAt,
  smooth,
  stationCamera,
  type CinemaClock,
} from "./timeline";
import { orbPose, seed, tokenColumns } from "./layout";
import { glowTexture } from "./labelKit";
import { Scenes } from "./Scenes";
import { CanvasSizeGuard } from '../../../lib/useWebglRecovery';
import type { LookAround } from "../useLookAround";
import { FILM } from "./theme";
import { useInVr, vrStore } from "./vr";
import { GATE_RADIUS, type Explore, type ExploreMode } from "./explore";
import { Label3D } from "./Label3D";
import { BrainShell } from "./BrainShell";
import { Swarm } from "./Swarm";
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
    // The short way round: after spinning in shift lock, letting go
    // shouldn't unwind every turn.
    const turnBy = Math.atan2(Math.sin(yaw - gaze.current.yaw), Math.cos(yaw - gaze.current.yaw));
    gaze.current.yaw += turnBy * ease;
    gaze.current.pitch += (pitch - gaze.current.pitch) * ease;
    camera.rotateY(gaze.current.yaw);
    camera.rotateX(gaze.current.pitch);
    // Entering: plunge into the brain as the view stretches wide. The start
    // screen looks slightly down, so the dive turns to face the brain's
    // center first and flies straight through it, not underneath it.
    const dive = frame.current.warp;
    if (dive > 0) {
      // Aimed from the resting spot, not the moving camera, so the heading
      // doesn't flip round once the camera passes the center.
      goal.set(0, 0, 0);
      aimAt.lookAt(pos, goal, camera.up);
      pathQuat.setFromRotationMatrix(aimAt);
      camera.quaternion.slerp(pathQuat, smooth(dive, 0, 0.25));
      forward.subVectors(goal, pos).normalize();
      // Far enough to end deep inside, near the far wall, never out the back.
      camera.position.addScaledVector(forward, dive * 11.5);
    }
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
        <NeuronForest frame={frame} explore={explore} poster={poster} compact={compact} />
        <Swarm frame={frame} reduced={reduced} compact={compact} poster={poster} />
        <Fibers explore={explore} poster={poster} />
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
