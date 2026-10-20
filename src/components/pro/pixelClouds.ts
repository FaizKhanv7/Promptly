// Point clouds for the professional hero. Everything on that page is drawn the
// way the particle "AI" is: as lots of tiny square pixels, never as a smooth
// mesh. A neuron is a soma shell plus tapering, branching dendrites, each made
// of thousands of pixels scattered around its centreline.

export type Cloud = {
  count: number;
  position: Float32Array;
  // distance from the soma along the branch tree, and a seed shared by a
  // whole trunk: the shader uses both to send electric pulses outward
  dist: Float32Array;
  seed: Float32Array;
  // 0 = body pixel, 1 = dim interior pixel, 2 = bright synapse, 3 = dust
  kind: Float32Array;
  rand: Float32Array;
};

type V3 = [number, number, number];
type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class CloudBuilder {
  pos: number[] = [];
  dist: number[] = [];
  seed: number[] = [];
  kind: number[] = [];
  rand: number[] = [];
  rng: Rng;
  constructor(rng: Rng) {
    this.rng = rng;
  }

  push(x: number, y: number, z: number, dist: number, seed: number, kind: number) {
    this.pos.push(x, y, z);
    this.dist.push(dist);
    this.seed.push(seed);
    this.kind.push(kind);
    this.rand.push(this.rng());
  }

  build(): Cloud {
    return {
      count: this.dist.length,
      position: new Float32Array(this.pos),
      dist: new Float32Array(this.dist),
      seed: new Float32Array(this.seed),
      kind: new Float32Array(this.kind),
      rand: new Float32Array(this.rand),
    };
  }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function normalize(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

const SOMA_RADIUS = 0.5;

function growBranch(
  b: CloudBuilder,
  start: V3,
  dir: V3,
  length: number,
  radius: number,
  depth: number,
  maxDepth: number,
  startDist: number,
  seed: number,
  density: number,
) {
  const { rng } = b;
  const steps = depth === 0 ? 14 : 9;
  const stepLen = length / steps;
  const endRadius = radius * (depth === maxDepth ? 0.28 : 0.45);

  const pts: V3[] = [start];
  let d = normalize(dir);
  for (let i = 0; i < steps; i++) {
    d = normalize([d[0] + (rng() - 0.5) * 0.55, d[1] + (rng() - 0.5) * 0.55, d[2] + (rng() - 0.5) * 0.55]);
    const p = pts[i];
    pts.push([p[0] + d[0] * stepLen, p[1] + d[1] * stepLen, p[2] + d[2] * stepLen]);
  }

  for (let i = 0; i < steps; i++) {
    const a = pts[i];
    const c = pts[i + 1];
    const tan = normalize([c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    const up: V3 = Math.abs(tan[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const n1 = normalize(cross(tan, up));
    const n2 = cross(tan, n1);
    const t = i / steps;
    const r = lerp(radius, endRadius, Math.pow(t, 0.7)) * (1 + (1 - t) * 0.18);
    // more pixels where the branch is thick, fewer toward the thin tips
    const n = Math.max(2, Math.round(stepLen * density * (0.3 + r * 3.2)));
    for (let k = 0; k < n; k++) {
      const u = rng();
      const ang = rng() * Math.PI * 2;
      // mostly on the surface, so the branch reads as a hollow lattice of pixels
      const rr = r * (rng() < 0.8 ? 0.92 + rng() * 0.1 : rng());
      const cx = Math.cos(ang) * rr;
      const cy = Math.sin(ang) * rr;
      b.push(
        a[0] + (c[0] - a[0]) * u + n1[0] * cx + n2[0] * cy,
        a[1] + (c[1] - a[1]) * u + n1[1] * cx + n2[1] * cy,
        a[2] + (c[2] - a[2]) * u + n1[2] * cx + n2[2] * cy,
        startDist + (i + u) * stepLen,
        seed,
        0,
      );
    }
  }

  // bright synapse pixels sitting on the branch
  const dots = Math.round(length * (depth === 0 ? 4 : 5.5) * (density / 160));
  for (let k = 0; k < dots; k++) {
    const t = 0.08 + rng() * 0.92;
    const idx = Math.min(steps - 1, Math.floor(t * steps));
    const a = pts[idx];
    const r = lerp(radius, endRadius, t) * 1.12;
    const o = normalize([rng() - 0.5, rng() - 0.5, rng() - 0.5]);
    b.push(a[0] + o[0] * r, a[1] + o[1] * r, a[2] + o[2] * r, startDist + t * length, seed, 2);
  }

  if (depth < maxDepth) {
    const children = depth === 0 ? 2 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 2);
    for (let c = 0; c < children; c++) {
      const t = 0.35 + rng() * 0.55;
      const idx = Math.min(steps, Math.round(t * steps));
      const origin = pts[idx];
      const next = pts[Math.min(idx + 1, steps)];
      const prev = pts[Math.max(idx - 1, 0)];
      const heading = normalize([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]]);
      const dirChild: V3 = [
        heading[0] + (rng() - 0.5) * 1.6,
        heading[1] + (rng() - 0.5) * 1.6,
        heading[2] + (rng() - 0.5) * 1.6,
      ];
      growBranch(
        b,
        origin,
        dirChild,
        length * (0.5 + rng() * 0.3),
        lerp(radius, endRadius, t) * 0.8,
        depth + 1,
        maxDepth,
        startDist + idx * stepLen,
        seed,
        density,
      );
    }
  }
}

// `density` is roughly pixels per unit of branch length; ~160 is a close-up
// hero cell, ~50 a distant one.
export function buildNeuronCloud(seed: number, density: number, detail: 'full' | 'lite' = 'full'): Cloud {
  const rng = mulberry32(seed);
  const b = new CloudBuilder(rng);

  // soma: a lumpy shell of pixels
  const somaCount = Math.round(260 + density * 5);
  const phase = rng() * 10;
  for (let i = 0; i < somaCount; i++) {
    const dir = normalize([rng() - 0.5, rng() - 0.5, rng() - 0.5]);
    const n =
      Math.sin(dir[0] * 7 + phase) * 0.5 + Math.sin(dir[1] * 9 + phase * 1.3) * 0.3 + Math.sin(dir[2] * 8 + phase * 0.7) * 0.2;
    const r = SOMA_RADIUS * (1 + n * 0.09) * (rng() < 0.75 ? 0.95 + rng() * 0.07 : 0.4 + rng() * 0.5);
    b.push(dir[0] * r, dir[1] * r * 0.88, dir[2] * r, 0, 0.5, rng() < 0.12 ? 2 : 0);
  }

  const primaries = detail === 'full' ? 6 + Math.floor(rng() * 3) : 5;
  const maxDepth = detail === 'full' ? 3 : 2;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < primaries; i++) {
    const y = 1 - ((i + 0.5) / primaries) * 2;
    const r = Math.sqrt(1 - y * y);
    const phi = i * golden + rng() * 0.6;
    const dir = normalize([Math.cos(phi) * r, y * 0.8, Math.sin(phi) * r]);
    const start: V3 = [dir[0] * SOMA_RADIUS * 0.8, dir[1] * SOMA_RADIUS * 0.8, dir[2] * SOMA_RADIUS * 0.8];
    growBranch(b, start, dir, 1.7 + rng() * 1.5, 0.19 + rng() * 0.05, 0, maxDepth, SOMA_RADIUS * 0.8, rng(), density);
  }
  return b.build();
}

// The brain from the Standard hero, as pixels: a folded shell plus a sparse
// dim interior. Same radius function as the 3D version, so the silhouette
// matches.
function noise3(x: number, y: number, z: number) {
  return Math.sin(x * 1.8 + y * 0.6) * 0.5 + Math.sin(y * 2.4 + z * 1.3) * 0.3 + Math.sin(z * 1.5 + x * 2.2) * 0.2;
}

function fbm(x: number, y: number, z: number) {
  let value = 0;
  let amp = 1;
  let freq = 1;
  for (let o = 0; o < 3; o++) {
    value += noise3(x * freq, y * freq, z * freq) * amp;
    amp *= 0.5;
    freq *= 2.15;
  }
  return value;
}

function brainRadius(dx: number, dy: number, dz: number) {
  const folds = fbm(dx * 2.5, dy * 2.5, dz * 2.5) * 0.24;
  const groove = Math.exp(-Math.pow(dx * 3.2, 2)) * 0.34;
  const temporal = Math.exp(-Math.pow((Math.abs(dx) - 0.75) * 4, 2)) * Math.max(0, -dy) * 0.18;
  let radius = 2 + folds - groove + temporal;
  if (dy < 0) radius *= 1 - 0.18 * Math.min(1, -dy);
  return radius;
}

export function buildBrainCloud(shellCount: number, coreCount: number): { shell: Cloud; core: Cloud } {
  const rng = mulberry32(4242);
  const shell = new CloudBuilder(rng);
  const core = new CloudBuilder(rng);

  const sample = (): V3 => {
    const u = rng() * 2 - 1;
    const th = rng() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    return [s * Math.cos(th), u, s * Math.sin(th)];
  };

  for (let i = 0; i < shellCount; i++) {
    const d = sample();
    const r = brainRadius(d[0], d[1], d[2]) * (0.97 + rng() * 0.05);
    const x = d[0] * r;
    const y = d[1] * r * 0.86;
    const z = d[2] * r * 1.08;
    // radial distance doubles as the pulse phase, so waves ripple through the brain
    shell.push(x, y, z, Math.hypot(x, y, z) * 1.1, 0.3, rng() < 0.05 ? 2 : 0);
  }
  for (let i = 0; i < coreCount; i++) {
    const d = sample();
    const r = brainRadius(d[0], d[1], d[2]) * 0.8 * Math.cbrt(rng());
    const x = d[0] * r;
    const y = d[1] * r * 0.86;
    const z = d[2] * r * 1.08;
    core.push(x, y, z, Math.hypot(x, y, z) * 1.1, 0.3, 1);
  }
  return { shell: shell.build(), core: core.build() };
}

// Loose pixels drifting through the corridor the camera flies down.
export function buildDustCloud(count: number, width: number, height: number, depth: number): Cloud {
  const rng = mulberry32(777);
  const b = new CloudBuilder(rng);
  for (let i = 0; i < count; i++) {
    b.push((rng() - 0.5) * width, (rng() - 0.5) * height, -rng() * depth, rng() * 6, rng(), 3);
  }
  return b.build();
}
