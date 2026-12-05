import { accuracy, createNet, loss, makeDataset, splitData, type Activation, type DatasetId, type Net, type Point } from '../../../lib/tinyNet';

// The lab's live state. The 3D scene trains and draws from this object every
// frame (inside the renderer's loop, so it keeps running in a VR headset,
// where the page's own animation frames stop). React only hears about it a
// few times a second, through onStats.

export type LabDataset = DatasetId | 'custom';
export type LabSettings = { dataset: LabDataset; layers: number; neurons: number; activation: Activation };
export type LabStats = { epoch: number; loss: number; trainAcc: number; testAcc: number; hasTest: boolean; history: number[]; points: number };

export type Lab = {
  net: Net;
  train: Point[];
  test: Point[];
  running: boolean;
  rate: number;
  speed: number;
  epoch: number;
  history: number[];
  /** Mean gradient size per layer from the last step, for the backward pulses. */
  grads: number[];
  /** The input the network is shown, from the pointer on the landscape, or null. */
  probe: { x: number; y: number } | null;
  /** Bumps when the network's shape or the data changes, so the scene rebuilds. */
  version: number;
  addClass: 0 | 1;
  custom: boolean;
};

export const LANDSCAPE = 2; // data runs from -1 to 1; the landscape is 4 world units across
export const HEIGHT = 1.4; // a probability of 1 stands this tall

/** Data (x, y) to world position on the floor: x goes right, y goes away from you. */
export const toWorld = (x: number, y: number) => [x * LANDSCAPE, -y * LANDSCAPE] as const;

export function freshNet(s: LabSettings) {
  return createNet(Array(s.layers).fill(s.neurons), s.activation, Math.floor(Math.random() * 1e6));
}

export function freshData(s: LabSettings, previous?: Lab) {
  if (s.dataset === 'custom') {
    // Keep what was drawn when only the network changes.
    return previous?.custom ? { train: previous.train, test: previous.test } : { train: [], test: [] };
  }
  return splitData(makeDataset(s.dataset, 220));
}

export function createLab(s: LabSettings): Lab {
  const data = freshData(s);
  return { net: freshNet(s), ...data, running: false, rate: 0.3, speed: 10, epoch: 0, history: [], grads: [], probe: null, version: 0, addClass: 1, custom: s.dataset === 'custom' };
}

export function measure(lab: Lab): LabStats {
  const hasTrain = lab.train.length > 0;
  return {
    epoch: lab.epoch,
    loss: hasTrain ? loss(lab.net, lab.train) : 0,
    trainAcc: hasTrain ? accuracy(lab.net, lab.train) : 0,
    testAcc: lab.test.length ? accuracy(lab.net, lab.test) : 0,
    hasTest: lab.test.length > 0,
    history: lab.history,
    points: lab.train.length + lab.test.length,
  };
}

/** Keeps the whole run on the chart: once it's full, drop every other point. */
export const addLoss = (history: number[], value: number) => {
  const next = [...history, value];
  return next.length > 300 ? next.filter((_, i) => i % 2 === 0) : next;
};

/** Where each neuron floats, behind the landscape: one column per layer. */
export function neuronLayout(sizes: number[]) {
  const columns = sizes.length;
  const span = columns === 2 ? 3.6 : 6.4;
  return sizes.map((count, l) => {
    const x = columns === 1 ? 0 : -span / 2 + (l * span) / (columns - 1);
    return Array.from({ length: count }, (_, i) => [x, 2.7 + (i - (count - 1) / 2) * 0.5, -3.6] as [number, number, number]);
  });
}
