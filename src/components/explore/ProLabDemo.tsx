import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Network, Pencil, RotateCcw } from 'lucide-react';
import { TRAINING_CATEGORIES } from '../../data/training';
import {
  MASTERY_TIER_LABELS,
  evaluateAccuracy,
  extractFeatures,
  getCompanionMastery,
  getVocabulary,
  predictLabel,
  predictScore,
  trainOnLabel,
  type Weights,
} from '../../lib/companion';
import CompanionMasteryMeter from '../CompanionMasteryMeter';
import { Cursor, DemoWindow, aimAt, useBeats, useOnScreen, useTargets, useTyping, type Beat } from './demoKit';

const Orb = lazy(() => import('../InteractiveOrbStage'));

// The Lab page (pages/Companion.tsx) as it really looks, played by a cursor.
// Same panels, classes and copy; the real classifier from lib/companion
// trains on each label, so every number shown is what the Lab would report.
const PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#3EEA80] px-4 py-2.5 text-sm font-semibold text-[#04140A] transition-colors';
const SECONDARY = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--pro-border)] px-4 py-2.5 text-sm font-semibold text-[var(--pro-text)]';
const PANEL = 'min-w-0 rounded-3xl border border-[var(--pro-border)] bg-[var(--pro-surface)]';

const CATEGORY = TRAINING_CATEGORIES[0];
const WORDS = getVocabulary(CATEGORY);
// chosen so held-out accuracy rises with every label (50% -> 63% -> 75% -> 81%)
const EXAMPLES = [1, 5, 7].map((i) => CATEGORY.pool[i]);
type Snapshot = { weights: Weights; accuracy: number; changed: boolean };
const SNAPSHOTS = EXAMPLES.reduce<Snapshot[]>(
  (list, ex) => {
    const prev = list[list.length - 1].weights;
    const weights = trainOnLabel(prev, extractFeatures(ex.text, WORDS), ex.label);
    return [...list, { weights, accuracy: Math.round(evaluateAccuracy(weights, CATEGORY) * 100), changed: weights !== prev }];
  },
  [{ weights: {}, accuracy: Math.round(evaluateAccuracy({}, CATEGORY) * 100), changed: false }],
);
const FINAL = SNAPSHOTS[SNAPSHOTS.length - 1].weights;
const TEST = CATEGORY.testSet.find((t) => t.label === 1 && predictLabel(FINAL, extractFeatures(t.text, WORDS)) === 1) ?? CATEGORY.capstone;
const TEST_FEATURES = extractFeatures(TEST.text, WORDS);
const TEST_SCORE = predictScore(FINAL, TEST_FEATURES);
const CONTRIBUTIONS = TEST_FEATURES.map((word) => ({ word, weight: FINAL[word] ?? 0 }))
  .filter(({ weight }) => weight !== 0)
  .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
  .slice(0, 8);
const labelFor = (label: 0 | 1) => (label === 1 ? CATEGORY.positiveLabel : CATEGORY.negativeLabel);

type B = 'read0' | 'aim0' | 'label0' | 'next0' | 'read1' | 'aim1' | 'label1' | 'next1' | 'read2' | 'aim2' | 'label2' | 'toTest' | 'typing' | 'aimRun' | 'predicted';
const BEATS: Beat<B>[] = [
  { beat: 'read0', ms: 1300 }, { beat: 'aim0', ms: 800 }, { beat: 'label0', ms: 2600 }, { beat: 'next0', ms: 700 },
  { beat: 'read1', ms: 1000 }, { beat: 'aim1', ms: 800 }, { beat: 'label1', ms: 2400 }, { beat: 'next1', ms: 700 },
  { beat: 'read2', ms: 1000 }, { beat: 'aim2', ms: 800 }, { beat: 'label2', ms: 2400 },
  { beat: 'toTest', ms: 1100 }, { beat: 'typing', ms: 2900 }, { beat: 'aimRun', ms: 700 }, { beat: 'predicted', ms: 4200 },
];
const order = (b: B) => BEATS.findIndex((x) => x.beat === b);

export default function ProLabDemo() {
  const root = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const testPanel = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(root);
  const { beat, reduced } = useBeats(BEATS, onScreen, 'predicted');
  const { refs, set } = useTargets<'good' | 'next' | 'input' | 'run'>();
  const [cursor, setCursor] = useState({ x: 420, y: 330 });
  const [scroll, setScroll] = useState(0);

  const n = order(beat);
  const testing = n >= order('toTest');
  const exIndex = testing ? 2 : Math.min(2, Math.floor(n / 4));
  const example = EXAMPLES[exIndex];
  const labeled = testing || beat.startsWith('label') || beat.startsWith('next');
  const labels = exIndex + (labeled ? 1 : 0);
  const snap = SNAPSHOTS[labels];
  const best = Math.max(...SNAPSHOTS.slice(0, labels + 1).map((s) => s.accuracy));
  const tier = getCompanionMastery(CATEGORY, labels, snap.weights);
  const typed = useTyping(TEST.text, beat === 'typing', 34);
  const input = testing && n > order('typing') ? TEST.text : beat === 'typing' ? typed : '';
  const predicted = beat === 'predicted';
  const thinking = (labeled && !testing && !beat.startsWith('next')) || predicted;

  useLayoutEffect(() => {
    if (beat === 'read0') setScroll(0);
    if (beat === 'toTest' || (reduced && beat === 'predicted')) {
      const panel = testPanel.current;
      setScroll(panel ? Math.max(0, panel.offsetTop - 8) : 0);
    }
    if (reduced) return;
    const aim = (k: 'good' | 'next' | 'input' | 'run', fx = 0.4) => {
      const p = aimAt(root.current, refs.current[k] ?? null, fx);
      if (p) setCursor(p);
    };
    if (beat.startsWith('aim') && beat !== 'aimRun') aim('good');
    if (beat === 'next0' || beat === 'next1') aim('next');
    if (beat === 'typing') aim('input', 0.15);
    if (beat === 'aimRun') aim('run');
  }, [beat, refs, reduced]);

  return (
    <DemoWindow tone="pro" path="pro / lab">
      <div ref={root} className="keep-white relative h-[640px] overflow-hidden bg-[var(--pro-bg)] px-5 py-5 text-[var(--pro-text)] sm:px-7">
        {/* Topic switcher and the model's name, as on the Lab page */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-2xl border border-[var(--pro-border)] p-1">
            {TRAINING_CATEGORIES.map((item) => (
              <span key={item.id} className={`rounded-xl px-3 py-2 text-sm font-medium ${item.id === CATEGORY.id ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)]'}`}>{item.title}</span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--pro-text-muted)]"><Pencil className="h-3.5 w-3.5" /> Companion</span>
        </div>

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.85fr)]">
          {/* Left column: labeling, then testing. It scrolls like the page would. */}
          <div className="h-[560px] overflow-hidden">
            <div ref={column} className="grid min-w-0 gap-5 transition-transform duration-[900ms] ease-[cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none" style={{ transform: `translateY(${-scroll}px)` }}>
              <section className={`${PANEL} p-5 sm:p-6`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xl font-semibold">Label a training example</p>
                  <span className={`rounded-full p-2 text-[var(--pro-text-muted)] ${labels === 0 ? 'opacity-40' : ''}`}><RotateCcw className="h-4 w-4" /></span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text-muted)]">{CATEGORY.tagline}</p>
                <blockquote key={exIndex} className="td-scene mt-5 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] px-5 py-6 text-base font-medium leading-relaxed sm:text-lg">{example.text}</blockquote>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span ref={set('good')} className={`${PRIMARY} ${labeled ? 'opacity-40' : ''}`}>{CATEGORY.positiveLabel}</span>
                  <span className={`${SECONDARY} ${labeled ? 'opacity-40' : ''}`}>{CATEGORY.negativeLabel}</span>
                </div>
                {labeled && (
                  <div className="qb-msg mt-5 border-t border-[var(--pro-border)] pt-5">
                    <p className="inline-flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="h-4 w-4 text-[var(--pro-accent)]" /> Label matches the reviewed answer</p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--pro-text-muted)]">{example.explanation}</p>
                    <p className="mt-2 text-xs text-[var(--pro-text-muted)]">{snap.changed ? 'Your chosen label updated the model’s weights.' : 'The model already predicted the label you chose. Its weights stayed the same.'}</p>
                    <span ref={set('next')} className={`${PRIMARY} mt-4`}>Next example <ArrowRight className="h-4 w-4" /></span>
                  </div>
                )}
              </section>

              <section ref={testPanel} className={`${PANEL} p-5 sm:p-6`}>
                <p className="text-xl font-semibold">Test your model</p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text-muted)]">Try fresh text and inspect the words that drive the prediction.</p>
                <div className="mt-5">
                  <p className="text-sm font-medium">Text to classify</p>
                  <div ref={set('input')} className="mt-2 min-h-[84px] rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg)] px-3 py-2.5 text-sm leading-relaxed">
                    {input}
                    {beat === 'typing' && <span className="qb-caret" />}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span ref={set('run')} className={`${PRIMARY} ${input ? '' : 'opacity-40'}`}>Run prediction <ArrowRight className="h-4 w-4" /></span>
                    <span className={SECONDARY}>Try a test example</span>
                  </div>
                </div>
                {predicted && (
                  <div className="qb-msg mt-5 rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] p-4">
                    <p className="text-xs text-[var(--pro-text-muted)]">Prediction</p>
                    <p className="mt-1 font-semibold text-[var(--pro-accent)]">{TEST_SCORE === 0 ? 'No clear signal' : labelFor(predictLabel(FINAL, TEST_FEATURES))}</p>
                    <p className="mt-2 text-xs text-[var(--pro-text-muted)]">Model score {TEST_SCORE > 0 ? '+' : ''}{TEST_SCORE}</p>
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {CONTRIBUTIONS.map(({ word, weight }, i) => (
                        <li key={word} className="ld-chip rounded-md border border-[var(--pro-border)] px-2 py-1 text-xs tabular-nums" style={{ animationDelay: `${i * 70}ms` }}>{word} {weight > 0 ? '+' : ''}{weight}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* Right column: model performance with the orb */}
          <section className={`${PANEL} hidden overflow-hidden lg:block`}>
            <div className="relative grid h-48 place-items-center overflow-hidden bg-[#071A10]">
              <div className="absolute inset-0 opacity-65 [background:radial-gradient(ellipse_at_center,#16492B,transparent_66%),repeating-linear-gradient(0deg,#163421_0px,#163421_1px,transparent_1px,transparent_18px),repeating-linear-gradient(90deg,#163421_0px,#163421_1px,transparent_1px,transparent_18px)]" />
              <div className="absolute h-36 w-36 rounded-full border border-[#3EEA80]/30 ring-1 ring-[#3EEA80]/10 ring-offset-[14px] ring-offset-[#0A2013]" />
              {!reduced && <Suspense fallback={null}><Orb state={thinking ? 'thinking' : 'idle'} quality={snap.accuracy / 100} size={184} /></Suspense>}
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xl font-semibold">Model performance</p>
                <span className="rounded-full bg-[var(--pro-accent-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--pro-accent)]">{MASTERY_TIER_LABELS[tier]}</span>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs text-[var(--pro-text-muted)]">Held-out accuracy</dt>
                  <dd key={snap.accuracy} className={`mt-1 text-3xl font-semibold tabular-nums text-[var(--pro-accent)] ${labels ? 'ld-pop' : ''}`}>{snap.accuracy}%</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--pro-text-muted)]">Labels submitted</dt>
                  <dd key={labels} className={`mt-1 text-3xl font-semibold tabular-nums ${labels ? 'ld-pop' : ''}`}>{labels}</dd>
                </div>
              </dl>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--pro-border)]">
                <div className="h-full w-full origin-left rounded-full bg-[#3EEA80] transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `scaleX(${snap.accuracy / 100})` }} />
              </div>
              <p className="mt-2 text-xs text-[var(--pro-text-muted)]">Best accuracy {best}% · {CATEGORY.testSet.length} test examples</p>
              <div className="mt-5"><CompanionMasteryMeter tier={tier} /></div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--pro-text-muted)]">After each label, your model is scored on examples it has never trained on. Accuracy can rise or fall as the weights change.</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--pro-accent)]"><Network className="h-4 w-4" /> Explore learned connections <ArrowRight className="h-4 w-4" /></span>
            </div>
          </section>
        </div>

        <Cursor x={cursor.x} y={cursor.y} clicking={(beat.startsWith('label') || beat === 'read1' || beat === 'read2' || beat === 'predicted') && !reduced} hidden={beat === 'read0' || beat === 'toTest'} />
      </div>
    </DemoWindow>
  );
}
