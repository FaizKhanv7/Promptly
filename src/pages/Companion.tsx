import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, FlaskConical, Network, Pencil, RotateCcw, ScanLine } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { TRAINING_CATEGORIES, type TrainingCategory, type TrainingCategoryId } from '../data/training';
import { PRO_LAB_TOOLS, proLabToolPath } from '../data/proLabTools';
import {
  COMPANION_UPDATED_EVENT,
  MASTERY_TIER_LABELS,
  evaluateAccuracy,
  extractFeatures,
  getCompanionMastery,
  getVocabulary,
  loadCompanionState,
  predictLabel,
  predictScore,
  resetCompanionState,
  saveCompanionState,
  trainOnLabel,
  type CompanionState,
} from '../lib/companion';
import { loadCompanionIdentity, saveCompanionIdentity } from '../lib/companionIdentity';
import { recordLearning } from '../lib/learningEvents';
import CompanionMasteryMeter from '../components/CompanionMasteryMeter';
import { useAccessibility } from '../context/AccessibilityContext';
import { useReducedMotion } from 'framer-motion';

const Orb = lazy(() => import('../components/InteractiveOrbStage'));
const PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#3EEA80] px-4 py-2.5 text-sm font-semibold text-[#04140A] transition-colors hover:bg-[#84F1AE] active:scale-[0.98] disabled:opacity-40';
const SECONDARY = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--pro-border)] px-4 py-2.5 text-sm font-semibold text-[var(--pro-text)] transition-colors hover:border-[var(--pro-accent-muted)] active:scale-[0.98] disabled:opacity-40';
const PANEL = 'min-w-0 rounded-3xl border border-[var(--pro-border)] bg-[var(--pro-surface)]';
const CONCEPTS: Record<TrainingCategoryId, string> = { prompts: 'tools', bias: 'ethics', hallucination: 'fundamentals' };

function pickExample(category: TrainingCategory, model: CompanionState) {
  const recent = new Set(model.trainingHistory.slice(-(category.pool.length - 1)).map((item) => item.exampleId));
  const candidates = category.pool.filter((item) => !recent.has(item.id));
  return candidates[Math.floor(Math.random() * candidates.length)] ?? category.pool[0];
}

const labelFor = (category: TrainingCategory, label: 0 | 1) => label === 1 ? category.positiveLabel : category.negativeLabel;

function PredictionPanel({ category, model }: { category: TrainingCategory; model: CompanionState }) {
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState('');
  const features = submitted ? extractFeatures(submitted, getVocabulary(category)) : [];
  const score = predictScore(model.weights, features);
  const contributions = features
    .map((word) => ({ word, weight: model.weights[word] ?? 0 }))
    .filter(({ weight }) => weight !== 0)
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
    .slice(0, 8);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(input.trim());
  };

  return (
    <section className={`${PANEL} p-5 sm:p-6`} aria-labelledby="lab-test">
      <h2 id="lab-test" className="text-xl font-semibold">Test your model</h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text-muted)]">Try fresh text and inspect the words that drive the prediction.</p>
      <form onSubmit={submit} className="mt-5">
        <label htmlFor="lab-test-text" className="text-sm font-medium">Text to classify</label>
        <textarea id="lab-test-text" value={input} onChange={(event) => setInput(event.target.value)} rows={3} maxLength={400} className="mt-2 block w-full resize-y rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg)] px-3 py-2.5 text-sm" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="submit" disabled={!input.trim()} className={PRIMARY}>Run prediction <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => { setInput(category.capstone.text); setSubmitted(category.capstone.text); }} className={SECONDARY}>Try a test example</button>
        </div>
      </form>
      {submitted && (
        <div className="mt-5 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] p-4" aria-live="polite">
          <p className="text-xs text-[var(--pro-text-muted)]">Prediction</p>
          <p className="mt-1 font-semibold text-[var(--pro-accent)]">{score === 0 ? 'No clear signal' : labelFor(category, predictLabel(model.weights, features))}</p>
          {submitted === category.capstone.text && <p className="mt-2 text-sm text-[var(--pro-text-muted)]">Reviewed label: {labelFor(category, category.capstone.label)}</p>}
          <p className="mt-2 text-xs text-[var(--pro-text-muted)]">Model score {score > 0 ? '+' : ''}{score}</p>
          {contributions.length ? <ul className="mt-3 flex flex-wrap gap-1.5">
            {contributions.map(({ word, weight }) => <li key={word} className="rounded-md border border-[var(--pro-border)] px-2 py-1 text-xs tabular-nums">{word} {weight > 0 ? '+' : ''}{weight}</li>)}
          </ul> : <p className="mt-2 text-sm text-[var(--pro-text-muted)]">The model has no learned weights for words in this example. Label more training examples and try again.</p>}
        </div>
      )}
    </section>
  );
}

function TrainingBench({ category }: { category: TrainingCategory }) {
  const [model, setModel] = useState(() => loadCompanionState(category.id));
  const [example, setExample] = useState(() => pickExample(category, model));
  const [feedback, setFeedback] = useState<{ label: 0 | 1; changed: boolean } | null>(null);
  const [storageError, setStorageError] = useState(false);
  const choice = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const answeredHere = useRef(false);
  const accuracy = Math.round(evaluateAccuracy(model.weights, category) * 100);
  const baseline = evaluateAccuracy({}, category);
  const best = Math.max(accuracy, Math.round(Math.max(baseline, model.peakAccuracy) * 100));
  const tier = getCompanionMastery(category, model.labelsCount, model.weights);
  const { reduceMotion } = useAccessibility();
  const deviceReduced = useReducedMotion();
  const still = reduceMotion || deviceReduced;

  useEffect(() => {
    const refresh = () => setModel(loadCompanionState(category.id));
    window.addEventListener(COMPANION_UPDATED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(COMPANION_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [category.id]);

  useEffect(() => {
    if (feedback) next.current?.focus({ preventScroll: true });
    else if (answeredHere.current) choice.current?.focus({ preventScroll: true });
  }, [feedback]);

  const label = (assigned: 0 | 1) => {
    if (feedback) return;
    const words = extractFeatures(example.text, getVocabulary(category));
    const weights = trainOnLabel(model.weights, words, assigned);
    const updated = {
      weights,
      labelsCount: model.labelsCount + 1,
      peakAccuracy: Math.max(baseline, model.peakAccuracy, evaluateAccuracy(weights, category)),
      trainingHistory: [...model.trainingHistory, { exampleId: example.id, text: example.text, assignedLabel: assigned }],
    };
    try {
      saveCompanionState(category.id, updated);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    setModel(updated);
    answeredHere.current = true;
    setFeedback({ label: assigned, changed: weights !== model.weights });
    recordLearning({ source: 'lab', concept: CONCEPTS[category.id], activity: `lab-train:${example.id}`, correct: assigned === example.label });
  };

  const more = () => {
    setExample(pickExample(category, model));
    setFeedback(null);
  };

  const reset = () => {
    if (!window.confirm(`Reset training for ${category.title}? This removes its labels and learned weights.`)) return;
    try {
      resetCompanionState(category.id);
      const fresh = loadCompanionState(category.id);
      setModel(fresh);
      setExample(pickExample(category, fresh));
      setFeedback(null);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  };

  return (
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.85fr)]">
      <div className="grid min-w-0 gap-5">
        <section className={`${PANEL} p-5 sm:p-6`} aria-labelledby="lab-train">
          <div className="flex items-center justify-between gap-2">
            <h2 id="lab-train" className="text-xl font-semibold">Label a training example</h2>
            <button type="button" disabled={model.labelsCount === 0} onClick={reset} title="Reset this model" aria-label="Reset this model" className="rounded-full p-2 text-[var(--pro-text-muted)] hover:bg-[var(--pro-accent-bg)] disabled:opacity-40"><RotateCcw className="h-4 w-4" aria-hidden="true" /></button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text-muted)]">{category.tagline}</p>
          <blockquote className="mt-5 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-5 py-6 text-base font-medium leading-relaxed sm:text-lg">{example.text}</blockquote>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Assign a label">
            <button ref={choice} type="button" disabled={Boolean(feedback)} onClick={() => label(1)} className={PRIMARY}>{category.positiveLabel}</button>
            <button type="button" disabled={Boolean(feedback)} onClick={() => label(0)} className={SECONDARY}>{category.negativeLabel}</button>
          </div>
          {feedback && (
            <div className="mt-5 border-t border-[var(--pro-border)] pt-5" aria-live="polite">
              <p className="inline-flex items-center gap-2 text-sm font-semibold">{feedback.label === example.label && <CheckCircle2 className="h-4 w-4 text-[var(--pro-accent)]" aria-hidden="true" />}{feedback.label === example.label ? 'Label matches the reviewed answer' : `Reviewed label: ${labelFor(category, example.label)}`}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--pro-text-muted)]">{example.explanation}</p>
              <p className="mt-2 text-xs text-[var(--pro-text-muted)]">{feedback.changed ? 'Your chosen label updated the model’s weights.' : 'The model already predicted the label you chose. Its weights stayed the same.'}</p>
              <button ref={next} type="button" onClick={more} className={`${PRIMARY} mt-4`}>Next example <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
            </div>
          )}
          {storageError && <p className="mt-4 text-sm text-red-300" role="alert">Browser storage is unavailable. This training session may reset when you leave.</p>}
        </section>
        <PredictionPanel category={category} model={model} />
      </div>

      <section className={`${PANEL} overflow-hidden`} aria-labelledby="lab-metrics">
        <div className="relative grid h-48 place-items-center overflow-hidden bg-[#071A10]" aria-hidden="true">
          <div className="absolute inset-0 opacity-65 [background:radial-gradient(ellipse_at_center,#16492B,transparent_66%),repeating-linear-gradient(0deg,#163421_0px,#163421_1px,transparent_1px,transparent_18px),repeating-linear-gradient(90deg,#163421_0px,#163421_1px,transparent_1px,transparent_18px)]" />
          <div className="absolute h-36 w-36 rounded-full border border-[#3EEA80]/30 ring-1 ring-[#3EEA80]/10 ring-offset-[14px] ring-offset-[#0A2013]" />
          {!still && <Suspense fallback={null}><Orb state={feedback ? 'thinking' : 'idle'} quality={accuracy / 100} size={184} /></Suspense>}
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="lab-metrics" className="text-xl font-semibold">Model performance</h2>
            <span className="rounded-full bg-[var(--pro-accent-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--pro-accent)]">{MASTERY_TIER_LABELS[tier]}</span>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div><dt className="text-xs text-[var(--pro-text-muted)]">Held-out accuracy</dt><dd className="mt-1 text-3xl font-semibold tabular-nums text-[var(--pro-accent)]">{accuracy}%</dd></div>
            <div><dt className="text-xs text-[var(--pro-text-muted)]">Labels submitted</dt><dd className="mt-1 text-3xl font-semibold tabular-nums">{model.labelsCount}</dd></div>
          </dl>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--pro-border)]" role="meter" aria-label="Held-out accuracy" aria-valuenow={accuracy} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full w-full origin-left rounded-full bg-[#3EEA80] transition-transform motion-reduce:transition-none" style={{ transform: `scaleX(${accuracy / 100})` }} />
          </div>
          <p className="mt-2 text-xs text-[var(--pro-text-muted)]">Best accuracy {best}% · {category.testSet.length} test examples</p>
          <div className="mt-5"><CompanionMasteryMeter tier={tier} /></div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pro-text-muted)]">After each label, your model is scored on examples it has never trained on. Accuracy can rise or fall as the weights change.</p>
          <Link to="/pro/lab/connections" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--pro-accent)] hover:underline"><Network className="h-4 w-4" aria-hidden="true" /> Explore learned connections <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
      </section>
    </div>
  );
}

export default function Companion() {
  const [categoryId, setCategoryId] = useState<TrainingCategoryId>('prompts');
  const [identity, setIdentity] = useState(loadCompanionIdentity);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(identity.name);
  const { hash } = useLocation();
  const category = TRAINING_CATEGORIES.find((item) => item.id === categoryId)!;

  useEffect(() => {
    if (hash === '#tools') document.getElementById('tools')?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [hash]);

  const rename = (event: FormEvent) => {
    event.preventDefault();
    const next = { ...identity, name: name.trim().slice(0, 24) || 'Companion' };
    try {
      saveCompanionIdentity(next);
    } catch {
      // The name can still be used for this session.
    }
    setIdentity(next);
    setRenaming(false);
  };

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[var(--pro-border)] pb-6">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[var(--pro-accent)]"><FlaskConical className="h-4 w-4" aria-hidden="true" /> Professional Lab</p>
          <h1 className="mt-3 text-3xl font-light tracking-tight sm:text-5xl">Train a model of your own</h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pro-text-muted)] sm:text-base">Label real examples, measure how your model performs on new ones, and inspect what made it choose a label.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/pro/lab/connections" className={SECONDARY}><Network className="h-4 w-4" aria-hidden="true" /> Connections</Link>
          <a href="#tools" className={SECONDARY}><ScanLine className="h-4 w-4" aria-hidden="true" /> Lab tools</a>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-2xl border border-[var(--pro-border)] p-1" role="group" aria-label="Training topic">
          {TRAINING_CATEGORIES.map((item) => <button key={item.id} type="button" onClick={() => setCategoryId(item.id)} aria-pressed={categoryId === item.id} className={`rounded-xl px-3 py-2 text-sm font-medium ${categoryId === item.id ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]'}`}>{item.title}</button>)}
        </div>
        {renaming ? (
          <form onSubmit={rename} className="flex items-center gap-2">
            <label htmlFor="companion-name" className="sr-only">Model name</label>
            <input id="companion-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} className="w-36 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg)] px-2.5 py-2 text-sm" />
            <button type="submit" className={PRIMARY}>Save</button>
            <button type="button" onClick={() => setRenaming(false)} className={SECONDARY}>Cancel</button>
          </form>
        ) : (
          <button type="button" onClick={() => { setName(identity.name); setRenaming(true); }} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--pro-text-muted)] hover:text-[var(--pro-accent)]"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /> {identity.name}<span className="sr-only">, rename model</span></button>
        )}
      </div>

      <TrainingBench key={category.id} category={category} />

      <section id="tools" className="mt-14 scroll-mt-[calc(var(--pro-nav-height)+1rem)] border-t border-[var(--pro-border)] pt-7">
        <h2 className="text-2xl font-semibold tracking-tight">Lab tools</h2>
        <Link to="/pro/lab/neural-network" className={`${PANEL} group mt-5 flex flex-col gap-4 overflow-hidden p-6 transition-colors hover:border-[var(--pro-accent-muted)] sm:flex-row sm:items-center sm:justify-between`}>
          <span>
            <span className="block text-xl font-semibold">Neural network lab</span>
            <span className="mt-1.5 block max-w-xl text-sm leading-relaxed text-[var(--pro-text-muted)]">Walk around a network in 3D while it learns. Watch the terrain bend toward the data, follow the gradients back through the layers, and take it into a VR headset.</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[var(--pro-accent)]">Open the lab <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
        </Link>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {PRO_LAB_TOOLS.map((tool) => (
            <Link key={tool.id} to={proLabToolPath(tool.id)} className={`${PANEL} group p-5 transition-colors hover:border-[var(--pro-accent-muted)]`}>
              <h3 className="flex items-start justify-between gap-3 font-semibold">{tool.label}<ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pro-accent)] transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text-muted)]">{tool.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </section>
  );
}
