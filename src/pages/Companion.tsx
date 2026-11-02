import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, FlaskConical, MessagesSquare, Network, Pencil, RotateCcw, Send, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { TRAINING_CATEGORIES, type TrainingCategoryId, type TrainingExample } from '../data/training';
import {
  evaluateAccuracy,
  extractFeatures,
  getCompanionMastery,
  getOverallQuality,
  getVocabulary,
  loadCompanionState,
  resetCompanionState,
  saveCompanionState,
  trainOnLabel,
} from '../lib/companion';
import InteractiveOrbStage from '../components/InteractiveOrbStage';
import CompanionMasteryMeter from '../components/CompanionMasteryMeter';
import { loadCompanionIdentity, saveCompanionIdentity } from '../lib/companionIdentity';
import { useProOutlet } from './pro/ProLayout';

type TrainingChatMessage = {
  role: 'assistant' | 'user';
  content: string;
  kind?: 'example' | 'feedback' | 'hint';
};

function pickExample(pool: TrainingExample[], avoidId?: string): TrainingExample {
  if (pool.length === 1) return pool[0];
  let choice = pool[Math.floor(Math.random() * pool.length)];
  let guard = 0;
  while (choice.id === avoidId && guard++ < 10) choice = pool[Math.floor(Math.random() * pool.length)];
  return choice;
}

function normaliseLabel(value: string) {
  return value.trim().toLocaleLowerCase().replace(/[.!?]+$/g, '').replace(/\s+/g, ' ');
}

/** The companion's quiet home. Safe adversarial practice happens in the arena. */
export default function Companion() {
  const navigate = useNavigate();
  const { setBreadcrumbs, setOutlineHeadings } = useProOutlet();
  const [identity, setIdentity] = useState(loadCompanionIdentity);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(identity.name);
  const overallQuality = getOverallQuality(TRAINING_CATEGORIES);

  const commitName = () => {
    const trimmed = nameDraft.trim().slice(0, 24) || 'Companion';
    const next = { ...identity, name: trimmed };
    setIdentity(next);
    saveCompanionIdentity(next);
    setNameDraft(trimmed);
    setEditingName(false);
  };

  useEffect(() => {
    setBreadcrumbs([{ label: 'Promptly Pro', to: '/pro' }, { label: 'Experiment' }]);
    setOutlineHeadings([]);
  }, [setBreadcrumbs, setOutlineHeadings]);

  return (
    <section className="space-y-7 py-2">
      <div className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-5 sm:p-7">
        <div className="flex flex-col gap-5 border-b border-[var(--pro-border)] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--pro-accent)]">
              <FlaskConical className="h-3.5 w-3.5" /> Pro experiment
            </div>
            {editingName ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  commitName();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  autoFocus
                  type="text"
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  onBlur={commitName}
                  maxLength={24}
                  className="w-full max-w-56 rounded-md border border-[var(--pro-border)] bg-[var(--pro-bg)] px-3 py-1.5 text-xl text-[var(--pro-text)] outline-none focus:border-[var(--pro-accent)]"
                />
                <button type="submit" aria-label="Save name" className="text-[var(--pro-accent)] hover:text-[var(--pro-text)]">
                  <Check className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(identity.name);
                  setEditingName(true);
                }}
                className="inline-flex items-center gap-2 text-2xl font-semibold tracking-tight text-[var(--pro-text)] transition-colors hover:text-[var(--pro-accent)] sm:text-3xl"
              >
                {identity.name}
                <Pencil className="h-3.5 w-3.5 text-[var(--pro-text-subtle)]" />
              </button>
            )}
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--pro-text-muted)]">Your local AI training companion. Label examples, inspect what it learned, and make the model behavior tangible.</p>
          </div>

          <div className="rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] px-4 py-3 sm:text-right">
            <p className="text-[10px] uppercase tracking-widest text-[var(--pro-text-subtle)]">Overall mastery</p>
            <p className="mt-1 text-xl font-bold text-[var(--pro-accent)]">{Math.round(overallQuality * 100)}%</p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-stretch">
          <div className="flex min-h-[27rem] flex-col items-center justify-center rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg)] p-5 text-center">
            <InteractiveOrbStage state="idle" quality={overallQuality} size={320} />
            <p className="mt-2 text-xs text-[var(--pro-text-subtle)]">The particle field brightens as held-out accuracy improves.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <button
              type="button"
              onClick={() => navigate('/pro/experiment/training')}
              className="group rounded-xl border border-[var(--pro-accent-muted)]/50 bg-[var(--pro-accent-bg)] p-5 text-left transition-colors hover:border-[var(--pro-accent)]"
            >
              <MessagesSquare className="h-5 w-5 text-[var(--pro-accent)]" />
              <h2 className="mt-4 text-base font-normal text-[var(--pro-text)]">Train your chatbot</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--pro-text-muted)]">Classify examples to update the companion’s local model and evaluate its understanding.</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--pro-accent)]">Open training <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/pro/experiment/connections')}
              className="group rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] p-5 text-left transition-colors hover:border-[var(--pro-accent-muted)]"
            >
              <Network className="h-5 w-5 text-[var(--pro-accent)]" />
              <h2 className="mt-4 text-base font-normal text-[var(--pro-text)]">Visualize neural connections</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--pro-text-muted)]">Rotate the network and trace each saved training example to its learned outcome.</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--pro-accent)]">Open network <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A focused, full-viewport chat that trains the same persistent companion. */
export function CompanionSandbox() {
  const navigate = useNavigate();
  const { setBreadcrumbs, setOutlineHeadings } = useProOutlet();
  const [categoryId, setCategoryId] = useState<TrainingCategoryId>('prompts');
  const category = useMemo(() => TRAINING_CATEGORIES.find((item) => item.id === categoryId)!, [categoryId]);
  const [identity] = useState(loadCompanionIdentity);
  const [, setVersion] = useState(0);
  const companionState = loadCompanionState(categoryId);
  const vocabulary = useMemo(() => getVocabulary(category), [category]);
  const tier = useMemo(
    () => getCompanionMastery(category, companionState.labelsCount, companionState.weights),
    [category, companionState.labelsCount, companionState.weights],
  );

  const [current, setCurrent] = useState<TrainingExample>(() => pickExample(category.pool));
  const [messages, setMessages] = useState<TrainingChatMessage[]>(() => [
    { role: 'assistant', content: current.text, kind: 'example' },
  ]);
  const [input, setInput] = useState('');
  const scrollContainer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBreadcrumbs([
      { label: 'Promptly Pro', to: '/pro' },
      { label: 'Experiment', to: '/pro/experiment' },
      { label: 'Train chatbot' },
    ]);
    setOutlineHeadings([]);
  }, [setBreadcrumbs, setOutlineHeadings]);

  useEffect(() => {
    const next = pickExample(category.pool);
    setCurrent(next);
    setInput('');
    setMessages([{ role: 'assistant', content: next.text, kind: 'example' }]);
  }, [category]);

  useEffect(() => {
    const container = scrollContainer.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const submitClassification = () => {
    const submitted = input.trim();
    if (!submitted) return;

    const normalised = normaliseLabel(submitted);
    const positive = normaliseLabel(category.positiveLabel);
    const negative = normaliseLabel(category.negativeLabel);
    setInput('');

    if (normalised !== positive && normalised !== negative) {
      setMessages((previous) => [
        ...previous,
        { role: 'user', content: submitted },
        {
          role: 'assistant',
          content: `Please classify it by sending “${category.positiveLabel}” or “${category.negativeLabel}”.`,
          kind: 'hint',
        },
      ]);
      return;
    }

    const studentLabel: 0 | 1 = normalised === positive ? 1 : 0;
    const example = current;
    const features = extractFeatures(example.text, vocabulary);
    const nextWeights = trainOnLabel(companionState.weights, features, studentLabel, 1);
    const nextAccuracy = evaluateAccuracy(nextWeights, category);
    const nextExample = pickExample(category.pool, example.id);
    const correct = studentLabel === example.label;

    saveCompanionState(categoryId, {
      weights: nextWeights,
      labelsCount: companionState.labelsCount + 1,
      peakAccuracy: Math.max(companionState.peakAccuracy, nextAccuracy),
      trainingHistory: [
        ...companionState.trainingHistory,
        { exampleId: example.id, text: example.text, assignedLabel: studentLabel },
      ],
    });
    setVersion((value) => value + 1);
    setCurrent(nextExample);
    setMessages((previous) => [
      ...previous,
      { role: 'user', content: submitted },
      {
        role: 'assistant',
        content: correct
          ? `Correct — ${example.explanation}`
          : `The answer was ${example.label === 1 ? category.positiveLabel : category.negativeLabel}. ${example.explanation}`,
        kind: 'feedback',
      },
      { role: 'assistant', content: nextExample.text, kind: 'example' },
    ]);
  };

  const handleReset = () => {
    if (!window.confirm(`Reset this companion's training on ${category.title}? This can't be undone.`)) return;
    resetCompanionState(categoryId);
    const next = pickExample(category.pool);
    setVersion((value) => value + 1);
    setCurrent(next);
    setMessages([{ role: 'assistant', content: next.text, kind: 'example' }]);
  };

  return (
    <section className="min-h-[calc(100vh-9rem)] overflow-hidden rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] text-[var(--pro-text)] shadow-sm">
      <div className="mx-auto flex min-h-[calc(100vh-9rem)] max-w-[1100px] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]/60 px-5 py-4 sm:px-7">
          <div className="inline-flex items-center gap-2 rounded-md border border-[var(--pro-accent-muted)]/50 bg-[var(--pro-accent-bg)] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[var(--pro-accent)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--pro-accent)] shadow-[0_0_10px_var(--pro-accent)]" />
            TRAINING SANDBOX
          </div>

          <CompanionMasteryMeter tier={tier} />

          <button
            type="button"
            onClick={() => navigate('/pro/experiment')}
            aria-label="Exit sandbox"
            title="Exit sandbox"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--pro-border)] text-[var(--pro-text-muted)] transition-colors hover:border-[var(--pro-accent-muted)] hover:bg-[var(--pro-bg)] hover:text-[var(--pro-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex min-h-0 w-full max-w-4xl flex-1 flex-col self-center px-4 py-5 sm:px-7 sm:py-7">
          <div role="radiogroup" aria-label="Training type" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] uppercase tracking-widest text-[var(--pro-text-subtle)]">Training type</span>
            {TRAINING_CATEGORIES.map((item) => {
              const active = item.id === categoryId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setCategoryId(item.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                    active
                      ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]'
                      : 'border-[var(--pro-border)] text-[var(--pro-text-muted)] hover:border-[var(--pro-accent-muted)] hover:text-[var(--pro-text)]'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
          </div>

          <div ref={scrollContainer} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 py-5 sm:px-3">
            <div className="self-start max-w-[88%] text-xs leading-relaxed text-[var(--pro-text-muted)]">
              Label the message <span className="text-[var(--pro-accent)]">“{category.positiveLabel}”</span> or <span className="text-[var(--pro-accent)]">“{category.negativeLabel}”</span> to train {identity.name}.
            </div>

            <AnimatePresence initial={false}>
              {messages.map((message, index) => (
                <motion.div
                  key={`${index}-${message.content}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      message.role === 'user'
                        ? 'bg-[var(--pro-accent)] text-black rounded-br-md'
                        : message.kind === 'example'
                          ? 'border border-[var(--pro-border)] bg-[var(--pro-bg)] text-[var(--pro-text)] rounded-bl-md'
                          : 'border border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)] text-[var(--pro-text-muted)] rounded-bl-md'
                    }`}
                  >
                    {message.kind === 'example' && <p className="mb-1.5 text-[10px] uppercase tracking-widest text-[var(--pro-accent)]">{identity.name}</p>}
                    <p>{message.kind === 'example' ? `“${message.content}”` : message.content}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitClassification();
            }}
            className="shrink-0 pt-3"
          >
            <div className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg)] px-4 py-3 shadow-sm sm:px-5 sm:py-4">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      submitClassification();
                    }
                  }}
                  placeholder={`Send “${category.positiveLabel}” or “${category.negativeLabel}”`}
                  className="mb-4 max-h-28 w-full resize-none border-0 !bg-transparent py-1.5 text-sm !text-[var(--pro-text)] placeholder:text-[var(--pro-text-subtle)] outline-none"
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] text-[var(--pro-text-subtle)]">Enter to send · Shift + Enter for a new line</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      aria-label="Send classification"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--pro-accent)] text-black transition-colors hover:bg-[var(--pro-accent)]/90 disabled:opacity-35"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
            </div>
            <div className="mt-2 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-[11px] text-[var(--pro-text-subtle)] transition-colors hover:text-[var(--pro-accent)]"
              >
                <RotateCcw className="w-3 h-3" />
                Reset training
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
