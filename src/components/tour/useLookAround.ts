import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

// Looking and moving around inside the film. The film's camera keeps flying
// its path; this adds where the viewer is looking, and where they've flown,
// on top of it.
//  - W A S D fly forward, left, back and right; E and Q rise and sink;
//    holding Shift while flying goes faster.
//  - Shift lock: tap Shift and the mouse locks to the middle of the screen;
//    moving it turns the view all the way round, no click needed. Tap Shift
//    again (or Esc) to let go.
//  - Between places, clicking takes the mouse so it steers like a game.
//  - Drag (mouse or touch) to turn the view; it stays where you leave it.
//  - One finger on a trackpad is enough: just moving the cursor turns your
//    head towards it, no click needed. Between places, holding it near an
//    edge keeps turning you that way, like steering.
//  - On a phone, "Tilt to look" turns the view as you move the phone.
// After a few seconds without input the view drifts back to center, so the
// next stop is in front of you when it arrives. Double-click recenters at once.

export type LookAim = { yaw: number; pitch: number };
export type LookAround = {
  /** Where the viewer wants to look right now, in radians (yaw left +, pitch up +). */
  aim(now: number): LookAim;
  /** Which way the keys are steering: forward (+1 W, -1 S), right (+1 D, -1 A),
   *  up (+1 E, -1 Q), and whether Shift is boosting. */
  steer(): { forward: number; right: number; up: number; boost: boolean; idleFor: number };
  /** Free flight: the view turns all the way round and never drifts back. */
  setFree(free: boolean): void;
  /** Looks straight ahead again. */
  reset(): void;
  /** Presses or releases a flying key from an on-screen button (phones). */
  hold(key: string, down: boolean): void;
};

const MAX_YAW = 1.3; // about 75°
const MAX_PITCH = 0.7; // about 40°
const DRAG_SPEED = 0.0045; // radians per pixel
const RECENTER_AFTER = 3500;
// A Shift press shorter than this, with no other key during it, is a tap.
const SHIFT_TAP = 300;
const LOCK_SPEED = 0.0024; // radians per pixel of mouse movement
// How far the cursor alone turns your head at the edge of the screen.
const HOVER_YAW = 0.62; // about 35°
const HOVER_PITCH = 0.36; // about 20°
// Between places: past this much of the way to an edge, the view keeps turning.
const EDGE = 0.45;
const EDGE_SPEED = 1.5; // radians per second at the very edge
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

// Drags that start on the tour's own controls are clicks, not looks.
const INTERACTIVE = "button, a, input, textarea, select, label, form, nav, summary, .cinema-controls, .cinema-finale, .cinema-entry";

type Orientation = { alpha: number; beta: number };

export function useLookAround(root: RefObject<HTMLElement | null>, enabled: boolean) {
  const state = useRef({
    drag: { yaw: 0, pitch: 0 },
    hover: { yaw: 0, pitch: 0 },
    /** Where the cursor is, -1..1 each way, and the eased head turn that follows it. */
    cursor: { x: 0, y: 0, on: false },
    eased: { yaw: 0, pitch: 0 },
    tilt: { yaw: 0, pitch: 0 },
    lastInput: 0,
    lastTick: 0,
    keys: new Set<string>(),
    lastKey: 0,
    free: false,
    /** When Shift went down, and whether another key was used while it was held. */
    shiftAt: 0,
    shiftUsed: false,
  });
  const [locked, setLocked] = useState(false);
  const [moved, setMoved] = useState(false);
  const [tilting, setTilting] = useState(false);
  const tiltBase = useRef<Orientation | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !enabled) return;
    let dragging: { id: number; x: number; y: number; yaw: number; pitch: number } | null = null;
    const s = state.current;

    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest(INTERACTIVE)) return;
      if (e.pointerType === "mouse" && s.free && document.pointerLockElement !== el) {
        // In free flight the mouse steers like a game: click to take it, Esc to let go.
        void el.requestPointerLock?.()?.catch?.(() => undefined);
        return;
      }
      dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: s.drag.yaw, pitch: s.drag.pitch };
      el.setPointerCapture?.(e.pointerId);
      el.classList.add("is-looking");
    };
    const move = (e: PointerEvent) => {
      if (document.pointerLockElement === el) {
        s.drag.yaw -= e.movementX * LOCK_SPEED;
        s.drag.pitch = clamp(s.drag.pitch - e.movementY * LOCK_SPEED, 1.45);
        s.lastInput = performance.now();
        setMoved(true);
        return;
      }
      if (dragging && e.pointerId === dragging.id) {
        const yaw = dragging.yaw + (e.clientX - dragging.x) * DRAG_SPEED;
        s.drag.yaw = s.free ? yaw : clamp(yaw, MAX_YAW);
        s.drag.pitch = clamp(dragging.pitch + (e.clientY - dragging.y) * DRAG_SPEED, s.free ? 1.45 : MAX_PITCH);
        s.lastInput = performance.now();
        setMoved(true);
      } else if (e.pointerType === "mouse") {
        // Over the tour's own buttons the view holds still, so you can reach them.
        if ((e.target as Element | null)?.closest?.(INTERACTIVE)) {
          s.cursor.on = false;
          return;
        }
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        s.cursor = { x: nx, y: ny, on: true };
        s.hover.yaw = -nx * HOVER_YAW;
        s.hover.pitch = -ny * HOVER_PITCH;
        if (Math.abs(nx) > 0.2 || Math.abs(ny) > 0.2) setMoved(true);
      }
    };
    const leave = () => {
      s.cursor.on = false;
    };
    const up = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== dragging.id) return;
      dragging = null;
      s.lastInput = performance.now();
      el.classList.remove("is-looking");
    };
    const recenter = (e: MouseEvent) => {
      if ((e.target as Element).closest(INTERACTIVE)) return;
      s.drag.yaw = 0;
      s.drag.pitch = 0;
    };
    // W A S D: fly. Ignored while typing in the question box.
    const typing = (target: EventTarget | null) =>
      target instanceof HTMLElement && Boolean(target.closest("input, textarea, select, [contenteditable]"));
    const keyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "shift") {
        if (!e.repeat) {
          s.shiftAt = performance.now();
          s.shiftUsed = false;
        }
        s.keys.add("shift");
        return;
      }
      s.shiftUsed = true;
      if (!"wasdqe".includes(key) || key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      s.keys.add(key);
      s.lastKey = performance.now();
      setMoved(true);
    };
    const keyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      s.keys.delete(key);
      s.lastKey = performance.now();
      // A quick tap of Shift on its own toggles shift lock.
      if (key === "shift" && !s.shiftUsed && performance.now() - s.shiftAt < SHIFT_TAP && !typing(e.target)) {
        if (document.pointerLockElement === el) document.exitPointerLock();
        else void el.requestPointerLock?.()?.catch?.(() => undefined);
      }
    };
    const lockChange = () => {
      const on = document.pointerLockElement === el;
      setLocked(on);
      if (on) {
        // Carry on from wherever the cursor had turned the head, so locking doesn't jolt the view.
        s.drag.yaw += s.eased.yaw;
        s.drag.pitch = clamp(s.drag.pitch + s.eased.pitch, 1.45);
        s.eased.yaw = s.eased.pitch = 0;
        s.cursor.on = false;
        setMoved(true);
      } else s.lastInput = performance.now();
    };
    const clearKeys = () => s.keys.clear();
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearKeys);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    el.addEventListener("dblclick", recenter);
    document.addEventListener("mouseleave", leave);
    document.addEventListener("pointerlockchange", lockChange);
    return () => {
      document.removeEventListener("pointerlockchange", lockChange);
      if (document.pointerLockElement === el) document.exitPointerLock();
      document.removeEventListener("mouseleave", leave);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearKeys);
      s.keys.clear();
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("dblclick", recenter);
      el.classList.remove("is-looking");
      s.hover.yaw = s.hover.pitch = 0;
    };
  }, [root, enabled]);

  // Phone tilt: the phone's orientation when tilt was switched on is "ahead".
  useEffect(() => {
    if (!tilting || !enabled) return;
    const s = state.current;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.alpha === null || e.beta === null) return;
      if (!tiltBase.current) tiltBase.current = { alpha: e.alpha, beta: e.beta };
      let turn = e.alpha - tiltBase.current.alpha;
      if (turn > 180) turn -= 360;
      if (turn < -180) turn += 360;
      s.tilt.yaw = clamp((turn * Math.PI) / 180, MAX_YAW);
      s.tilt.pitch = clamp(((e.beta - tiltBase.current.beta) * Math.PI) / 180, MAX_PITCH);
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => {
      window.removeEventListener("deviceorientation", onOrient);
      s.tilt.yaw = s.tilt.pitch = 0;
      tiltBase.current = null;
    };
  }, [tilting, enabled]);

  /** Turns phone tilt on or off. iOS asks permission, which needs this click. */
  const toggleTilt = useCallback(async () => {
    if (tilting) {
      setTilting(false);
      return;
    }
    const Orientation = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    try {
      if (Orientation?.requestPermission && (await Orientation.requestPermission()) !== "granted") return;
      tiltBase.current = null;
      setTilting(true);
    } catch {
      /* Permission refused: dragging still works. */
    }
  }, [tilting]);

  const on = useRef(enabled);
  on.current = enabled;
  const look = useRef<LookAround>({
    aim(now) {
      const s = state.current;
      if (!on.current) return { yaw: 0, pitch: 0 };
      // Drift back to center once the viewer lets go for a while.
      const dt = s.lastTick ? Math.min(0.1, (now - s.lastTick) / 1000) : 0;
      s.lastTick = now;
      const lockedNow = document.pointerLockElement !== null;
      // Shift lock: the mouse alone decides where you look, all the way round.
      if (lockedNow && !s.free) return { yaw: s.drag.yaw + s.tilt.yaw, pitch: clamp(s.drag.pitch + s.tilt.pitch, 1.45) };
      if (!s.free && now - s.lastInput > RECENTER_AFTER) {
        const k = 1 - Math.exp(-dt * 0.9);
        s.drag.yaw -= s.drag.yaw * k;
        s.drag.pitch -= s.drag.pitch * k;
      }
      // The head follows the cursor with a little weight, never snapping.
      const follow = 1 - Math.exp(-dt * 3.2);
      const aimYaw = s.cursor.on ? s.hover.yaw : 0;
      const aimPitch = s.cursor.on ? s.hover.pitch : 0;
      s.eased.yaw += (aimYaw - s.eased.yaw) * follow;
      s.eased.pitch += (aimPitch - s.eased.pitch) * follow;
      if (s.free) {
        // Steering with the cursor alone: hold it towards an edge to keep turning.
        if (s.cursor.on && document.pointerLockElement === null) {
          const push = (v: number) => (Math.abs(v) > EDGE ? (Math.sign(v) * (Math.abs(v) - EDGE)) / (1 - EDGE) : 0);
          s.drag.yaw -= push(s.cursor.x) * EDGE_SPEED * dt;
          s.drag.pitch = clamp(s.drag.pitch - push(s.cursor.y) * EDGE_SPEED * 0.6 * dt, 1.2);
        }
        return { yaw: s.drag.yaw + s.tilt.yaw + s.eased.yaw * 0.5, pitch: clamp(s.drag.pitch + s.tilt.pitch + s.eased.pitch * 0.5, 1.45) };
      }
      return {
        yaw: clamp(s.drag.yaw + s.eased.yaw + s.tilt.yaw, MAX_YAW),
        pitch: clamp(s.drag.pitch + s.eased.pitch + s.tilt.pitch, MAX_PITCH),
      };
    },
    setFree(free) {
      // Shift lock stays on across places; it's the viewer's to turn off.
      state.current.free = free;
    },
    reset() {
      const s = state.current;
      s.drag.yaw = s.drag.pitch = s.hover.yaw = s.hover.pitch = 0;
      s.eased.yaw = s.eased.pitch = 0;
      tiltBase.current = null;
    },
    hold(key, down) {
      const s = state.current;
      if (down) s.keys.add(key);
      else s.keys.delete(key);
      s.lastKey = performance.now();
    },
    steer() {
      const s = state.current;
      if (!on.current) return { forward: 0, right: 0, up: 0, boost: false, idleFor: Infinity };
      const k = s.keys;
      const flying = ["w", "a", "s", "d", "q", "e"].some((key) => k.has(key));
      return {
        forward: (k.has("w") ? 1 : 0) - (k.has("s") ? 1 : 0),
        right: (k.has("d") ? 1 : 0) - (k.has("a") ? 1 : 0),
        up: (k.has("e") ? 1 : 0) - (k.has("q") ? 1 : 0),
        boost: k.has("shift"),
        idleFor: flying ? 0 : performance.now() - s.lastKey,
      };
    },
  });

  return { look, moved, tilting, toggleTilt, locked };
}
