// The tiny CNN: trained with TensorFlow.js, then run by hand in plain JS so
// every number on screen (and in the kernel walkthrough) comes from the same
// arithmetic the student sees.
//
// input 28×28×1 → conv 3×3 (4) → relu → maxpool 2 → conv 3×3 (8) → relu
// → maxpool 2 → flatten (5×5×8 = 200) → dense (5) → softmax

import { makeDataset, NUM_CLASSES, SIZE } from './shapes';

export const C1 = 4;
export const C2 = 8;

/** Kernels are indexed [ky][kx][inChannel][outChannel], as TensorFlow stores them. */
export type Kernel = number[][][][];

export type Weights = {
  k1: Kernel;
  b1: number[];
  k2: Kernel;
  b2: number[];
  /** Dense weights, [flatIndex][class]. */
  wd: number[][];
  bd: number[];
};

export type Maps = { w: number; h: number; maps: Float32Array[] };

export type Activations = {
  input: Maps;
  conv1: Maps;
  relu1: Maps;
  pool1: Maps;
  conv2: Maps;
  relu2: Maps;
  pool2: Maps;
  logits: number[];
  probs: number[];
};

export type Progress = {
  epoch: number;
  epochs: number;
  batch: number;
  batches: number;
  acc: number;
};

const TRAIN_N = 1500;
const EPOCHS = 8;
const BATCH = 32;

/** Trains a fresh network. Returns null if cancelled part-way. */
export async function trainNetwork(
  onProgress: (p: Progress) => void,
  isCancelled: () => boolean,
): Promise<{ weights: Weights; testAcc: number } | null> {
  const tf = await import('@tensorflow/tfjs');
  await tf.ready();

  const seed = Math.floor(Math.random() * 1e9);
  const train = makeDataset(TRAIN_N, seed);
  const xs = tf.tensor4d(train.xs, [TRAIN_N, SIZE, SIZE, 1]);
  const ys = tf.tensor2d(train.ys, [TRAIN_N, NUM_CLASSES]);

  const model = tf.sequential({
    layers: [
      tf.layers.conv2d({ inputShape: [SIZE, SIZE, 1], filters: C1, kernelSize: 3, activation: 'relu', kernelInitializer: 'heNormal' }),
      tf.layers.maxPooling2d({ poolSize: 2, strides: 2 }),
      tf.layers.conv2d({ filters: C2, kernelSize: 3, activation: 'relu', kernelInitializer: 'heNormal' }),
      tf.layers.maxPooling2d({ poolSize: 2, strides: 2 }),
      tf.layers.flatten(),
      tf.layers.dense({ units: NUM_CLASSES, activation: 'softmax' }),
    ],
  });
  model.compile({ optimizer: tf.train.adam(0.01), loss: 'categoricalCrossentropy', metrics: ['accuracy'] });

  const batches = Math.ceil(TRAIN_N / BATCH);
  let epoch = 0;
  let acc = 0;
  try {
    await model.fit(xs, ys, {
      epochs: EPOCHS,
      batchSize: BATCH,
      shuffle: true,
      callbacks: {
        onEpochBegin: async (e: number) => {
          epoch = e;
        },
        onBatchEnd: async (batch: number, logs?: Record<string, number>) => {
          if (isCancelled()) model.stopTraining = true;
          const a = logs?.acc ?? logs?.accuracy;
          // A running average so the number climbs smoothly instead of jumping per batch.
          if (typeof a === 'number') acc = acc === 0 ? a : acc * 0.9 + a * 0.1;
          onProgress({ epoch, epochs: EPOCHS, batch: batch + 1, batches, acc });
        },
      },
    });
    if (isCancelled()) return null;

    // Score it on shapes it has never seen.
    const test = makeDataset(400, seed + 1);
    const tx = tf.tensor4d(test.xs, [400, SIZE, SIZE, 1]);
    const ty = tf.tensor2d(test.ys, [400, NUM_CLASSES]);
    const result = model.evaluate(tx, ty) as import('@tensorflow/tfjs').Scalar[];
    const testAcc = (await result[1].data())[0];
    result.forEach((t) => t.dispose());
    tx.dispose();
    ty.dispose();

    const get = (layer: number, i: number) => model.layers[layer].getWeights()[i].arraySync();
    const weights: Weights = {
      k1: get(0, 0) as Kernel,
      b1: get(0, 1) as number[],
      k2: get(2, 0) as Kernel,
      b2: get(2, 1) as number[],
      wd: get(5, 0) as number[][],
      bd: get(5, 1) as number[],
    };
    return { weights, testAcc };
  } finally {
    xs.dispose();
    ys.dispose();
    model.dispose();
  }
}

// ---------------------------------------------------------------------------
// The forward pass, by hand.

export function convolve(input: Maps, k: Kernel, b: number[]): Maps {
  const w = input.w - 2;
  const h = input.h - 2;
  const inC = input.maps.length;
  const maps = b.map((bias, oc) => {
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = bias;
        for (let ic = 0; ic < inC; ic++) {
          const src = input.maps[ic];
          for (let ky = 0; ky < 3; ky++) {
            for (let kx = 0; kx < 3; kx++) sum += src[(y + ky) * input.w + x + kx] * k[ky][kx][ic][oc];
          }
        }
        out[y * w + x] = sum;
      }
    }
    return out;
  });
  return { w, h, maps };
}

export function relu(input: Maps): Maps {
  return { w: input.w, h: input.h, maps: input.maps.map((m) => m.map((v) => (v > 0 ? v : 0))) };
}

export function maxPool(input: Maps): Maps {
  const w = Math.floor(input.w / 2);
  const h = Math.floor(input.h / 2);
  const maps = input.maps.map((m) => {
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = 2 * y * input.w + 2 * x;
        out[y * w + x] = Math.max(m[i], m[i + 1], m[i + input.w], m[i + input.w + 1]);
      }
    }
    return out;
  });
  return { w, h, maps };
}

export function forward(image: Float32Array, W: Weights): Activations {
  const input: Maps = { w: SIZE, h: SIZE, maps: [image] };
  const conv1 = convolve(input, W.k1, W.b1);
  const relu1 = relu(conv1);
  const pool1 = maxPool(relu1);
  const conv2 = convolve(pool1, W.k2, W.b2);
  const relu2 = relu(conv2);
  const pool2 = maxPool(relu2);

  // Flatten in TensorFlow's order: row, then column, then channel.
  const C = pool2.maps.length;
  const logits = W.bd.slice();
  for (let y = 0; y < pool2.h; y++) {
    for (let x = 0; x < pool2.w; x++) {
      for (let c = 0; c < C; c++) {
        const v = pool2.maps[c][y * pool2.w + x];
        if (v === 0) continue;
        const row = W.wd[(y * pool2.w + x) * C + c];
        for (let k = 0; k < logits.length; k++) logits[k] += v * row[k];
      }
    }
  }
  const max = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - max));
  const total = exps.reduce((a, b) => a + b, 0);
  return { input, conv1, relu1, pool1, conv2, relu2, pool2, logits, probs: exps.map((e) => e / total) };
}

/** The numbers behind one output cell of a convolution, for the walkthrough. */
export function convCell(input: Maps, k: Kernel, b: number[], oc: number, x: number, y: number) {
  const rows = input.maps.map((src, ic) => {
    const patch: number[] = [];
    const kernel: number[] = [];
    let partial = 0;
    for (let ky = 0; ky < 3; ky++) {
      for (let kx = 0; kx < 3; kx++) {
        const v = src[(y + ky) * input.w + x + kx];
        const wgt = k[ky][kx][ic][oc];
        patch.push(v);
        kernel.push(wgt);
        partial += v * wgt;
      }
    }
    return { patch, kernel, partial };
  });
  const bias = b[oc];
  return { rows, bias, out: rows.reduce((s, r) => s + r.partial, bias) };
}

/** Largest absolute value across a set of maps (at least a tiny number, to avoid dividing by zero). */
export function absMax(...sets: Maps[]) {
  let m = 1e-6;
  for (const s of sets) for (const map of s.maps) for (const v of map) m = Math.max(m, Math.abs(v));
  return m;
}
