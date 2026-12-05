// A small fully connected neural network, written out by hand so the math is
// visible: forward pass, binary cross-entropy loss, backpropagation and plain
// gradient descent. Two inputs (x, y), one output (probability of class 1).

export type Activation = 'tanh' | 'relu';
export type Point = { x: number; y: number; label: 0 | 1 };
export type DatasetId = 'blobs' | 'circle' | 'xor' | 'spiral';

export type Net = {
  sizes: number[]; // e.g. [2, 4, 4, 1]
  weights: number[][][]; // weights[l][out][in]
  biases: number[][]; // biases[l][out]
  activation: Activation;
};

export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createNet(hidden: number[], activation: Activation, seed = 1): Net {
  const rand = random(seed);
  const sizes = [2, ...hidden, 1];
  const weights: number[][][] = [];
  const biases: number[][] = [];
  for (let l = 1; l < sizes.length; l++) {
    // Xavier-style scale keeps early activations from saturating.
    const scale = Math.sqrt(2 / (sizes[l - 1] + sizes[l]));
    weights.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l - 1] }, () => (rand() * 2 - 1) * scale * 1.7)));
    biases.push(Array.from({ length: sizes[l] }, () => 0.1 * (rand() * 2 - 1)));
  }
  return { sizes, weights, biases, activation };
}

const act = (a: Activation, z: number) => (a === 'tanh' ? Math.tanh(z) : Math.max(0, z));
// Derivative written in terms of the activation's output.
const actGrad = (a: Activation, out: number) => (a === 'tanh' ? 1 - out * out : out > 0 ? 1 : 0);
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

// Returns every layer's outputs; the last entry holds the probability.
export function forward(net: Net, x: number, y: number): number[][] {
  const layers = [[x, y]];
  for (let l = 0; l < net.weights.length; l++) {
    const input = layers[l];
    const last = l === net.weights.length - 1;
    layers.push(
      net.weights[l].map((row, j) => {
        let z = net.biases[l][j];
        for (let i = 0; i < row.length; i++) z += row[i] * input[i];
        return last ? sigmoid(z) : act(net.activation, z);
      }),
    );
  }
  return layers;
}

export const predict = (net: Net, x: number, y: number) => forward(net, x, y).at(-1)![0];

// Mean binary cross-entropy: -[y log p + (1 - y) log(1 - p)].
export function loss(net: Net, points: Point[]) {
  let total = 0;
  for (const p of points) {
    const prob = Math.min(Math.max(predict(net, p.x, p.y), 1e-7), 1 - 1e-7);
    total -= p.label * Math.log(prob) + (1 - p.label) * Math.log(1 - prob);
  }
  return total / points.length;
}

export function accuracy(net: Net, points: Point[]) {
  if (!points.length) return 0;
  return points.filter((p) => (predict(net, p.x, p.y) >= 0.5 ? 1 : 0) === p.label).length / points.length;
}

// One step of full-batch gradient descent. Mutates the net in place and
// returns the mean size of each layer's weight gradients, so a view can show
// how strongly the error signal reaches each layer.
export function trainStep(net: Net, points: Point[], learningRate: number): number[] {
  if (!points.length) return net.weights.map(() => 0);
  const L = net.weights.length;
  const gw = net.weights.map((layer) => layer.map((row) => row.map(() => 0)));
  const gb = net.biases.map((layer) => layer.map(() => 0));

  for (const p of points) {
    const outs = forward(net, p.x, p.y);
    // With a sigmoid output and cross-entropy loss, dLoss/dz is just p - y.
    let delta = [outs[L][0] - p.label];
    for (let l = L - 1; l >= 0; l--) {
      const input = outs[l];
      for (let j = 0; j < delta.length; j++) {
        gb[l][j] += delta[j];
        for (let i = 0; i < input.length; i++) gw[l][j][i] += delta[j] * input[i];
      }
      if (l > 0) {
        delta = input.map((out, i) => {
          let sum = 0;
          for (let j = 0; j < delta.length; j++) sum += net.weights[l][j][i] * delta[j];
          return sum * actGrad(net.activation, out);
        });
      }
    }
  }

  const n = points.length;
  const sizes: number[] = [];
  for (let l = 0; l < L; l++) {
    let total = 0, count = 0;
    for (let j = 0; j < net.weights[l].length; j++) {
      net.biases[l][j] -= (learningRate * gb[l][j]) / n;
      for (let i = 0; i < net.weights[l][j].length; i++) {
        net.weights[l][j][i] -= (learningRate * gw[l][j][i]) / n;
        total += Math.abs(gw[l][j][i]) / n;
        count++;
      }
    }
    sizes.push(count ? total / count : 0);
  }
  return sizes;
}

// Toy datasets in the square [-1, 1] x [-1, 1].
export function makeDataset(id: DatasetId, count = 200, seed = 7): Point[] {
  const rand = random(seed);
  const noise = () => (rand() * 2 - 1) * 0.08;
  const points: Point[] = [];
  for (let k = 0; k < count; k++) {
    const label = (k % 2) as 0 | 1;
    if (id === 'blobs') {
      const c = label ? 0.45 : -0.45;
      points.push({ x: c + (rand() * 2 - 1) * 0.35, y: c + (rand() * 2 - 1) * 0.35, label });
    } else if (id === 'circle') {
      const r = label ? rand() * 0.4 : 0.6 + rand() * 0.35;
      const a = rand() * Math.PI * 2;
      points.push({ x: r * Math.cos(a) + noise(), y: r * Math.sin(a) + noise(), label });
    } else if (id === 'xor') {
      const x = rand() * 2 - 1, y = rand() * 2 - 1;
      const pad = (v: number) => v + Math.sign(v) * 0.05;
      points.push({ x: pad(x), y: pad(y), label: x * y > 0 ? 1 : 0 });
    } else {
      const t = (k / count) * 2 * 1.75 * Math.PI;
      const r = 0.1 + (t / (3.5 * Math.PI)) * 0.85;
      const a = t + (label ? Math.PI : 0);
      points.push({ x: r * Math.cos(a) + noise() * 0.6, y: r * Math.sin(a) + noise() * 0.6, label });
    }
  }
  return points;
}

// Every fifth point is held out, so test accuracy shows generalization.
export function splitData(points: Point[]) {
  return { train: points.filter((_, i) => i % 5 !== 0), test: points.filter((_, i) => i % 5 === 0) };
}
