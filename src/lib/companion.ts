// "Train Your Companion": a small bag-of-words perceptron trained on the
// labels the student gives each example, and scored on a held-out test set
// the student never labels. So mastery measures whether the model
// generalizes, not how many times they clicked, and wrong labels make the
// model (and its mastery) worse.

import type { TrainingCategory, TrainingExample } from '../data/training';
import { accountStorageKey } from './accountStorage';

export type Weights = Record<string, number>;

export type CompanionMasteryTier = 'untrained' | 'learning' | 'competent' | 'mastered';

export const MASTERY_TIER_ORDER: CompanionMasteryTier[] = ['untrained', 'learning', 'competent', 'mastered'];

export const MASTERY_TIER_LABELS: Record<CompanionMasteryTier, string> = {
  untrained: 'Untrained',
  learning: 'Learning',
  competent: 'Competent',
  mastered: 'Mastered',
};

// "Mastered" needs plenty of labels and an accuracy close to the best this
// classifier can reach on the category (getCeilingAccuracy). A fixed bar
// like 90% would be impossible for some categories: bag-of-words tops out
// well below that on short, varied sentences.
const MIN_LABELS_UNTRAINED_END = 15; // fewer than this: not enough signal to score at all
const MIN_LABELS_COMPETENT = 30;
const MIN_LABELS_MASTERED = 60;

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'and', 'in', 'on', 'for',
  'with', 'that', 'this', 'it', 'as', 'by', 'at', 'from', 'or', 'has', 'have', 'had', 'not', 'no',
  'than', 'then', 'so', 'but', 'its', 'their', 'they', 'them', 'you', 'your', 'i', 'me', 'my',
  'do', 'does', 'did', 'can', 'could', 'will', 'would', 'about', 'into', 'over', 'per', 'up', 'out',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

// The classifier's vocabulary is derived from the category's own corpus
// (pool + testSet + capstone) rather than hand-curated, so every example
// is guaranteed to produce at least some features.
function deriveVocabulary(category: TrainingCategory): string[] {
  const all = [...category.pool, ...category.testSet, category.capstone];
  const seen = new Set<string>();
  for (const ex of all) for (const token of tokenize(ex.text)) seen.add(token);
  return [...seen];
}

const vocabCache = new Map<string, string[]>();
export function getVocabulary(category: TrainingCategory): string[] {
  const cached = vocabCache.get(category.id);
  if (cached) return cached;
  const vocab = deriveVocabulary(category);
  vocabCache.set(category.id, vocab);
  return vocab;
}

export function extractFeatures(text: string, vocabulary: string[]): string[] {
  const tokens = new Set(tokenize(text));
  return vocabulary.filter((word) => tokens.has(word));
}

export function predictScore(weights: Weights, features: string[]): number {
  let sum = 0;
  for (const f of features) sum += weights[f] ?? 0;
  return sum;
}

export function predictLabel(weights: Weights, features: string[]): 0 | 1 {
  return predictScore(weights, features) > 0 ? 1 : 0;
}

// Standard perceptron update: when the current weights get the example wrong
// (judged against the label the student gave, right or not), each feature
// present moves toward that label by `learningRate`.
export function trainOnLabel(weights: Weights, features: string[], assignedLabel: 0 | 1, learningRate = 1): Weights {
  const target = assignedLabel === 1 ? 1 : -1;
  const predicted = predictScore(weights, features) > 0 ? 1 : -1;
  if (predicted === target || features.length === 0) return weights;

  const next = { ...weights };
  for (const f of features) next[f] = (next[f] ?? 0) + learningRate * target;
  return next;
}

export function evaluateAccuracy(weights: Weights, category: TrainingCategory): number {
  const vocabulary = getVocabulary(category);
  if (category.testSet.length === 0) return 0;
  let correct = 0;
  for (const ex of category.testSet) {
    const features = extractFeatures(ex.text, vocabulary);
    if (predictLabel(weights, features) === ex.label) correct++;
  }
  return correct / category.testSet.length;
}

// A reference model: the same perceptron trained on the correct labels for
// 200 epochs (it has converged well before that). The pools are tiny, so
// it's computed on the fly. Its accuracy is the ceiling used for mastery.
const referenceCache = new Map<string, Weights>();
function getReferenceWeights(category: TrainingCategory, epochs = 200): Weights {
  const cached = referenceCache.get(category.id);
  if (cached) return cached;

  const vocabulary = getVocabulary(category);
  let weights: Weights = {};
  for (let e = 0; e < epochs; e++) {
    for (const ex of category.pool) {
      const features = extractFeatures(ex.text, vocabulary);
      weights = trainOnLabel(weights, features, ex.label, 1);
    }
  }
  referenceCache.set(category.id, weights);
  return weights;
}

// The best held-out accuracy this perceptron reaches on a category: the
// reference model's accuracy. Some test sentences share almost no words
// with the training pool, so for some categories it's well under 100%.
const ceilingCache = new Map<string, number>();
function getCeilingAccuracy(category: TrainingCategory): number {
  const cached = ceilingCache.get(category.id);
  if (cached !== undefined) return cached;
  const ceiling = evaluateAccuracy(getReferenceWeights(category), category);
  ceilingCache.set(category.id, ceiling);
  return ceiling;
}

export function getCompanionMastery(category: TrainingCategory, labelsCount: number, weights: Weights): CompanionMasteryTier {
  const accuracy = evaluateAccuracy(weights, category);
  const ceiling = getCeilingAccuracy(category);
  // Where a perceptron ends up depends on the order of its labels, so even
  // a run of correct labels can stop just short of the ceiling. Allow two
  // test items of slack.
  const masteredBar = ceiling - 2 / category.testSet.length - 0.001;

  if (labelsCount < MIN_LABELS_UNTRAINED_END) return 'untrained';
  if (labelsCount < MIN_LABELS_COMPETENT || accuracy < ceiling * 0.5) return 'learning';
  if (labelsCount < MIN_LABELS_MASTERED || accuracy < ceiling * 0.85) return 'competent';
  if (accuracy < masteredBar) return 'competent';
  return 'mastered';
}

export function classify(weights: Weights, category: TrainingCategory, example: TrainingExample) {
  const features = extractFeatures(example.text, getVocabulary(category));
  return predictLabel(weights, features);
}

// --- Persistence -----------------------------------------------------
// One localStorage entry per category: the weights, the labels given so far
// and `peakAccuracy`, so the UI can say "down from your best" when bad
// labels make the model worse.

export type CompanionState = {
  weights: Weights;
  labelsCount: number;
  peakAccuracy: number;
  /** Every example the learner labeled. A correct label can leave the weights
   *  unchanged, but it still belongs in the history the connection view shows. */
  trainingHistory: CompanionTrainingRecord[];
};

type CompanionTrainingRecord = {
  exampleId: string;
  text: string;
  assignedLabel: 0 | 1;
};

const EMPTY_STATE: CompanionState = { weights: {}, labelsCount: 0, peakAccuracy: 0, trainingHistory: [] };

function storageKey(categoryId: string) {
  return accountStorageKey(`neuron-companion-${categoryId}-v1`);
}

export const COMPANION_UPDATED_EVENT = 'neuron-companion-updated';

export function loadCompanionState(categoryId: string): CompanionState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(categoryId));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    return {
      weights: typeof parsed.weights === 'object' && parsed.weights ? parsed.weights : {},
      labelsCount: typeof parsed.labelsCount === 'number' ? parsed.labelsCount : 0,
      peakAccuracy: typeof parsed.peakAccuracy === 'number' ? parsed.peakAccuracy : 0,
      trainingHistory: (Array.isArray(parsed.trainingHistory) ? parsed.trainingHistory : []).filter(
        (record: unknown): record is CompanionTrainingRecord => {
          if (!record || typeof record !== 'object') return false;
          const candidate = record as Record<string, unknown>;
          return typeof candidate.exampleId === 'string'
            && typeof candidate.text === 'string'
            && (candidate.assignedLabel === 0 || candidate.assignedLabel === 1);
        },
      ),
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveCompanionState(categoryId: string, state: CompanionState) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(storageKey(categoryId), JSON.stringify(state));
  // Same-tab listeners (ProgressContext's badge recompute) don't get the
  // native `storage` event. That only fires in *other* tabs. So this
  // panel dispatches its own so anything caring about companion mastery
  // can react without polling localStorage on every render.
  window.dispatchEvent(new Event(COMPANION_UPDATED_EVENT));
}

export function resetCompanionState(categoryId: string) {
  saveCompanionState(categoryId, EMPTY_STATE);
}

// Used by badges.ts (via ProgressContext). Doesn't need per-category
// detail, just "has the student mastered at least one companion".
export function getMasteredCompanionCount(categories: TrainingCategory[]): number {
  let count = 0;
  for (const category of categories) {
    const state = loadCompanionState(category.id);
    if (getCompanionMastery(category, state.labelsCount, state.weights) === 'mastered') count++;
  }
  return count;
}
