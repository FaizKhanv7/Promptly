import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Pencil, RotateCcw, Send } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { TRAINING_CATEGORIES, type TrainingCategoryId, type TrainingExample } from '../data/training';
import {
  evaluateAccuracy,
  extractFeatures,
  getCeilingAccuracy,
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

/** The companion's quiet home. Training itself happens in the sandbox. */
export default function Companion() {
  const navigate = useNavigate();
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

  return (
    <section className="px-5 sm:px-8 md:px-12 pt-24 md:pt-28 pb-16 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 border-b border-white/10 pb-7">
          <div>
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
                  className="bg-white/5 border border-white/15 rounded-full px-3 py-1.5 text-xl text-white outline-none focus:border-sky-400/40 w-full max-w-56"
                />
                <button type="submit" aria-label="Save name" className="text-sky-300 hover:text-sky-200">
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
                className="inline-flex items-center gap-2 text-white text-2xl sm:text-3xl font-light hover:text-sky-300 transition-colors"
              >
                {identity.name}
                <Pencil className="w-3.5 h-3.5 text-white/30" />
              </button>
            )}
            <p className="text-white/35 text-xs mt-2">Your AI training companion</p>
          </div>

          <div className="sm:text-right">
            <p className="text-white/40 text-xs uppercase tracking-widest">Overall mastery</p>
            <p className="text-white text-lg mt-1">{Math.round(overallQuality * 100)}%</p>
          </div>
        </div>

        <div className="min-h-[calc(100vh-17rem)] flex flex-col items-center justify-center text-center">
          <InteractiveOrbStage state="idle" quality={overallQuality} size={360} />
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/companion/sandbox')}
              className="rounded-full bg-white px-6 py-3 text-sm font-medium text-black hover:bg-sky-100 transition-colors"
            >
              Enter sandbox
            </button>
            <button
              type="button"
              onClick={() => navigate('/companion/connections')}
              className="rounded-full border border-[#A8C096] bg-[#E7F0DF] px-6 py-3 text-sm font-medium text-[#35522C] hover:bg-[#DCEBD1] transition-colors"
            >
              Visualize neural connections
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
  const [categoryId, setCategoryId] = useState<TrainingCategoryId>('prompts');
  const category = useMemo(() => TRAINING_CATEGORIES.find((item) => item.id === categoryId)!, [categoryId]);
  const [identity] = useState(loadCompanionIdentity);
  const [, setVersion] = useState(0);
  const companionState = loadCompanionState(categoryId);
  const vocabulary = useMemo(() => getVocabulary(category), [category]);
  const accuracy = useMemo(() => evaluateAccuracy(companionState.weights, category), [companionState.weights, category]);
  const ceilingAccuracy = useMemo(() => getCeilingAccuracy(category), [category]);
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
    <section className="h-screen overflow-hidden bg-[#F5EFE6] px-4 sm:px-6 py-4 sm:py-6 text-[#241C18]">
      <div className="h-full max-w-6xl mx-auto flex flex-col">
        <header className="grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)_minmax(300px,430px)] items-center gap-4 pb-5 border-b border-[#D8CBB9] shrink-0">
          <button
            type="button"
            onClick={() => navigate('/companion')}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[#D8CBB9] bg-white/70 px-3.5 py-2 text-sm text-[#52473D] hover:bg-[#E7F0DF] hover:text-[#35522C] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit sandbox
          </button>

          <div className="lg:text-center">
            <p className="text-[#241C18] text-sm font-medium">{identity.name}&rsquo;s sandbox</p>
            <p className="text-[#8C7C6D] text-xs mt-0.5">Train one message at a time.</p>
          </div>

          <CompanionMasteryMeter
            tier={tier}
            accuracy={accuracy}
            ceilingAccuracy={ceilingAccuracy}
            labelsCount={companionState.labelsCount}
            peakAccuracy={companionState.peakAccuracy}
          />
        </header>

        <div className="flex-1 min-h-0 w-full max-w-4xl mx-auto flex flex-col pt-5">
          <div ref={scrollContainer} className="flex-1 min-h-0 overflow-y-auto px-1 sm:px-3 py-5 flex flex-col gap-4">
            <div className="self-start max-w-[88%] text-xs leading-relaxed text-[#8C7C6D]">
              Send <span className="text-[#35522C]">“{category.positiveLabel}”</span> or <span className="text-[#35522C]">“{category.negativeLabel}”</span> to label the next message.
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
                        ? 'keep-white bg-[#527343] text-white rounded-br-md'
                        : message.kind === 'example'
                          ? 'bg-[#E7F0DF] border border-[#C5D7B7] text-[#2B4225] rounded-bl-md'
                          : 'bg-[#FFFDF8] border border-[#E2D6C6] text-[#63564A] rounded-bl-md'
                    }`}
                  >
                    {message.kind === 'example' && <p className="text-[#648657] text-[10px] uppercase tracking-widest mb-1.5">{identity.name}</p>}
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
            className="pt-3 border-t border-[#D8CBB9] shrink-0"
          >
            <div className="sandbox-prompt-shimmer rounded-[24px] p-[2px]">
              <div className="rounded-[22px] bg-[#FFFDF8] px-4 py-3 sm:px-5 sm:py-4 shadow-[0_10px_30px_rgba(78,112,64,0.08)]">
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
                  className="!bg-transparent mb-4 w-full resize-none border-0 text-sm text-[#241C18] placeholder:text-[#9C8E80] outline-none py-1.5 max-h-28"
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[#8C7C6D] text-[11px]">Enter to send · Shift + Enter for a new line</p>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <label className="sr-only" htmlFor="training-type">Training type</label>
                      <select
                        id="training-type"
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value as TrainingCategoryId)}
                        className="appearance-none rounded-full !border-[#C5D7B7] !bg-[#E7F0DF] py-1.5 pl-3 pr-8 text-xs text-[#35522C] outline-none focus:!border-[#789B68]"
                      >
                        {TRAINING_CATEGORIES.map((item) => (
                          <option key={item.id} value={item.id}>{item.title}</option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-[#527343]" />
                    </div>
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      aria-label="Send classification"
                      className="keep-white w-9 h-9 shrink-0 rounded-full bg-[#527343] text-white flex items-center justify-center disabled:opacity-35 hover:bg-[#3F5F33] transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between mt-2 px-1">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-[#A39384] hover:text-[#527343] text-[11px] transition-colors"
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
