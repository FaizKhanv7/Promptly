import type { Vec3 } from "./timeline";

// What the viewer is doing, shared between the page (which runs the film's
// clock) and the 3D world (which moves the camera). Mutated in place every
// frame, so it lives in a ref rather than React state.
//  - film:   a chapter is playing; the camera follows its path.
//  - travel: the film holds while the viewer flies to the next gate.
//  - dock:   they reached it; the camera settles onto the next chapter's path.
export type ExploreMode = "film" | "travel" | "dock";

export type Explore = {
  mode: ExploreMode;
  /** The chapter waiting behind the gate. */
  next: number;
  /** Where the gate is, while traveling. */
  gate: Vec3 | null;
  /** Fly there automatically (the F key, the Autopilot button, VR). */
  autopilot: boolean;
  /** Set by the world when the camera passes through the gate. */
  arrived: boolean;
};

export const newExplore = (): Explore => ({ mode: "film", next: 0, gate: null, autopilot: false, arrived: false });

/** How close counts as through the gate, in world units. */
export const GATE_RADIUS = 3.2;
