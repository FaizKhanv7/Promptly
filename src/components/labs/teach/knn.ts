// A tiny k-nearest-neighbours classifier and a 2D PCA, written out by hand so
// students could read it. Examples are plain number arrays; nothing leaves
// the browser.

export type Example = { label: number; features: Float32Array };

function norm(v: Float32Array) {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  return Math.sqrt(s) || 1;
}

/** Scales a vector to length 1 so a dot product is the cosine similarity. */
export function normalize(v: Float32Array) {
  const n = norm(v);
  const out = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) out[i] = v[i] / n;
  return out;
}

function dot(a: Float32Array, b: Float32Array) {
  let s = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) s += a[i] * b[i];
  return s;
}

/**
 * Votes of the k most similar examples, as a share per class (sums to 1).
 * Examples and the query are expected to be normalized already.
 */
export function knnPredict(examples: Example[], query: Float32Array, classCount: number, k = 7): number[] {
  const scores = new Array(classCount).fill(0);
  if (examples.length === 0) return scores;
  const sims = examples
    .filter((e) => e.label < classCount)
    .map((e) => ({ label: e.label, sim: dot(e.features, query) }));
  sims.sort((a, b) => b.sim - a.sim);
  const top = sims.slice(0, Math.min(k, sims.length));
  for (const t of top) scores[t.label] += 1;
  const total = top.length || 1;
  return scores.map((s) => s / total);
}

/**
 * The same vote by straight-line distance. Used for sound, where loudness
 * matters: cosine similarity would make a quiet hum and a loud clap with the
 * same shape look alike.
 */
export function knnPredictEuclidean(examples: Example[], query: Float32Array, classCount: number, k = 5): number[] {
  const scores = new Array(classCount).fill(0);
  if (examples.length === 0) return scores;
  const dists = examples
    .filter((e) => e.label < classCount)
    .map((e) => {
      let d = 0;
      const len = Math.min(e.features.length, query.length);
      for (let i = 0; i < len; i++) {
        const diff = e.features[i] - query[i];
        d += diff * diff;
      }
      return { label: e.label, d };
    });
  dists.sort((a, b) => a.d - b.d);
  const top = dists.slice(0, Math.min(k, dists.length));
  for (const t of top) scores[t.label] += 1;
  const total = top.length || 1;
  return scores.map((s) => s / total);
}

/** Removes class `index` and shifts later labels down by one. */
export function dropClass(examples: Example[], index: number): Example[] {
  return examples
    .filter((e) => e.label !== index)
    .map((e) => (e.label > index ? { ...e, label: e.label - 1 } : e));
}

export type Projection = {
  mean: Float32Array;
  axes: [Float32Array, Float32Array];
  /** Range of the projected examples, for scaling to a canvas. */
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
};

/** Top two principal components by power iteration (good enough for a picture). */
export function pca2(vectors: Float32Array[]): Projection | null {
  if (vectors.length < 2) return null;
  const dim = vectors[0].length;
  const mean = new Float32Array(dim);
  for (const v of vectors) for (let i = 0; i < dim; i++) mean[i] += v[i] / vectors.length;
  const centered = vectors.map((v) => {
    const c = new Float32Array(dim);
    for (let i = 0; i < dim; i++) c[i] = v[i] - mean[i];
    return c;
  });

  const powerIteration = (deflate?: Float32Array) => {
    let axis = new Float32Array(dim);
    for (let i = 0; i < dim; i++) axis[i] = Math.sin(i * 12.9898 + (deflate ? 1.7 : 0.3)) + 0.01;
    for (let iter = 0; iter < 25; iter++) {
      const next = new Float32Array(dim);
      for (const c of centered) {
        let p = dot(c, axis);
        if (deflate) {
          // Remove the part along the first axis so the second is orthogonal.
          const along = dot(c, deflate);
          p -= along * dot(deflate, axis);
          for (let i = 0; i < dim; i++) next[i] += p * (c[i] - along * deflate[i]);
        } else {
          for (let i = 0; i < dim; i++) next[i] += p * c[i];
        }
      }
      axis = normalize(next);
    }
    return axis;
  };

  const first = powerIteration();
  const second = powerIteration(first);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const c of centered) {
    const x = dot(c, first);
    const y = dot(c, second);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return { mean, axes: [first, second], bounds: { minX, maxX, minY, maxY } };
}

export function project(p: Projection, v: Float32Array): [number, number] {
  const dim = p.mean.length;
  let x = 0, y = 0;
  for (let i = 0; i < dim; i++) {
    const c = v[i] - p.mean[i];
    x += c * p.axes[0][i];
    y += c * p.axes[1][i];
  }
  return [x, y];
}
