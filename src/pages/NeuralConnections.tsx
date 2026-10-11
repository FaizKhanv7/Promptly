import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BrainCircuit, CircleDot } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TRAINING_CATEGORIES, type TrainingCategory, type TrainingCategoryId } from '../data/training';
import { COMPANION_UPDATED_EVENT, loadCompanionState } from '../lib/companion';

type LearnedPrompt = {
  key: string;
  category: TrainingCategory;
  text: string;
  assignedLabel: 0 | 1;
  count: number;
};

type Outcome = {
  key: string;
  category: TrainingCategory;
  label: 0 | 1;
  x: number;
  y: number;
};

type GlobePoint = LearnedPrompt & {
  x: number;
  y: number;
  depth: number;
  scale: number;
  outcomeKey: string;
};

const WIDTH = 1000;
const HEIGHT = 650;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const ORBIT_X = 335;
const ORBIT_Y = 242;
const CATEGORY_COLORS: Record<TrainingCategoryId, string> = {
  prompts: '#789B68',
  bias: '#91AE7D',
  hallucination: '#AAC494',
};

function promptKey(categoryId: string, text: string, label: 0 | 1) {
  return `${categoryId}:${label}:${text}`;
}

function outcomeKey(categoryId: string, label: 0 | 1) {
  return `${categoryId}:${label}`;
}

function shorten(text: string, limit = 58) {
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

function buildPrompts(): { prompts: LearnedPrompt[]; totalLabels: number } {
  let totalLabels = 0;
  const grouped = new Map<string, LearnedPrompt>();

  for (const category of TRAINING_CATEGORIES) {
    const state = loadCompanionState(category.id);
    totalLabels += state.labelsCount;
    for (const record of state.trainingHistory) {
      const key = promptKey(category.id, record.text, record.assignedLabel);
      const existing = grouped.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        grouped.set(key, {
          key,
          category,
          text: record.text,
          assignedLabel: record.assignedLabel,
          count: 1,
        });
      }
    }
  }

  return { prompts: [...grouped.values()], totalLabels };
}

function buildGlobePoints(prompts: LearnedPrompt[], rotation: number): GlobePoint[] {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return prompts.map((prompt, index) => {
    const latitude = Math.acos(1 - (2 * (index + 0.5)) / prompts.length) - Math.PI / 2;
    const longitude = index * goldenAngle + rotation;
    const depth = Math.cos(latitude) * Math.sin(longitude);
    const scale = 0.62 + ((depth + 1) / 2) * 0.38;
    return {
      ...prompt,
      x: CENTER_X + Math.cos(latitude) * Math.cos(longitude) * ORBIT_X * scale,
      y: CENTER_Y + Math.sin(latitude) * ORBIT_Y * scale,
      depth,
      scale,
      outcomeKey: outcomeKey(prompt.category.id, prompt.assignedLabel),
    };
  });
}

function buildOutcomes(categories: TrainingCategory[], rotation: number): Outcome[] {
  const outcomes = categories.flatMap((category) => ([
    { category, label: 1 as const },
    { category, label: 0 as const },
  ]));

  return outcomes.map((outcome, index) => {
    const angle = (index / outcomes.length) * Math.PI * 2 + rotation * 0.18 - Math.PI / 2;
    return {
      ...outcome,
      key: outcomeKey(outcome.category.id, outcome.label),
      x: CENTER_X + Math.cos(angle) * (ORBIT_X + 74),
      y: CENTER_Y + Math.sin(angle) * (ORBIT_Y + 51),
    };
  });
}

function CategoryNetwork({
  category,
  prompts,
  hoveredKey,
  onHover,
}: {
  category: TrainingCategory;
  prompts: LearnedPrompt[];
  hoveredKey: string | null;
  onHover: (key: string | null) => void;
}) {
  const height = Math.max(440, Math.min(860, prompts.length * 58 + 110));
  const centerY = height / 2;
  const positiveY = centerY - 108;
  const negativeY = centerY + 108;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      className="w-full h-auto"
      role="img"
      aria-labelledby="category-network-title category-network-description"
    >
      <title id="category-network-title">{category.title} training connections</title>
      <desc id="category-network-description">Each center node is a prompt labeled in the sandbox, linked to the outcome selected for it.</desc>
      <text x="110" y={centerY - 34} textAnchor="middle" fill="#527343" fontSize="16" fontWeight="500">{category.title}</text>
      <circle cx="110" cy={centerY} r="25" fill="#E7F0DF" stroke="#A8C096" strokeWidth="2" />
      <text x="110" y={centerY + 5} textAnchor="middle" fill="#35522C" fontSize="12">training</text>

      <circle cx="880" cy={positiveY} r="31" fill="#E7F0DF" stroke="#8EAA78" strokeWidth="2" />
      <circle cx="880" cy={negativeY} r="31" fill="#F3E8DE" stroke="#D2AD91" strokeWidth="2" />
      <text x="880" y={positiveY + 4} textAnchor="middle" fill="#35522C" fontSize="10" fontWeight="500">{category.positiveLabel}</text>
      <text x="880" y={negativeY + 4} textAnchor="middle" fill="#89664F" fontSize="10" fontWeight="500">{category.negativeLabel}</text>

      {prompts.map((prompt, index) => {
        const y = ((index + 1) / (prompts.length + 1)) * height;
        const positive = prompt.assignedLabel === 1;
        const outcomeY = positive ? positiveY : negativeY;
        const hovered = prompt.key === hoveredKey;
        return (
          <g key={prompt.key} onPointerEnter={() => onHover(prompt.key)} onPointerLeave={() => onHover(null)}>
            <line x1="135" y1={centerY} x2="440" y2={y} stroke="#B7C9A9" strokeWidth="1.5" opacity="0.48" />
            <line x1="460" y1={y} x2="849" y2={outcomeY} stroke={positive ? '#7C9E6C' : '#B58E72'} strokeWidth="2" opacity="0.62" />
            <circle cx="450" cy={y} r={hovered ? 11 : 7} fill={hovered ? '#35522C' : CATEGORY_COLORS[category.id]} stroke="#FFFDF8" strokeWidth="2">
              <title>{`${shorten(prompt.text)} → ${positive ? category.positiveLabel : category.negativeLabel}`}</title>
            </circle>
            <text x="466" y={y + 4} fill="#63564A" fontSize="12">{shorten(prompt.text, 46)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function NeuralConnections() {
  const navigate = useNavigate();
  const [, setVersion] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<'all' | TrainingCategoryId>('all');
  const [rotation, setRotation] = useState(-0.35);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const dragStart = useRef<{ x: number; rotation: number } | null>(null);

  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1);
    window.addEventListener(COMPANION_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(COMPANION_UPDATED_EVENT, refresh);
  }, []);

  const { prompts, totalLabels } = buildPrompts();
  const visibleCategories = TRAINING_CATEGORIES.filter((category) => categoryFilter === 'all' || category.id === categoryFilter);
  const visiblePrompts = prompts.filter((prompt) => categoryFilter === 'all' || prompt.category.id === categoryFilter);
  const points = useMemo(() => buildGlobePoints(visiblePrompts, rotation).sort((a, b) => a.depth - b.depth), [visiblePrompts, rotation]);
  const outcomes = useMemo(() => buildOutcomes(visibleCategories, rotation), [visibleCategories, rotation]);
  const outcomesByKey = new Map(outcomes.map((outcome) => [outcome.key, outcome]));
  const hoveredPrompt = visiblePrompts.find((prompt) => prompt.key === hoveredKey) ?? null;
  const hasLegacyTraining = totalLabels > 0 && prompts.length === 0;

  const selectFilter = (filter: 'all' | TrainingCategoryId) => {
    setCategoryFilter(filter);
    setHoveredKey(null);
  };

  return (
    <section className="min-h-screen px-5 sm:px-8 md:px-12 pt-24 md:pt-28 pb-16 bg-[#F5EFE6] text-[#241C18]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col gap-5 border-b border-[#D8CBB9] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate('/companion')}
              className="inline-flex items-center gap-2 text-sm text-[#75675A] hover:text-[#35522C] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to companion
            </button>
            <div className="flex items-center gap-3 mt-5">
              <BrainCircuit className="w-7 h-7 text-[#527343]" />
              <div>
                <h1 className="text-2xl sm:text-3xl font-light tracking-tight">Neural connections</h1>
                <p className="text-sm text-[#75675A] mt-1">
                  {categoryFilter === 'all'
                    ? 'Drag the globe to explore each prompt and the label you taught it.'
                    : 'Trace each saved prompt from its training type to the label you selected.'}
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-[#75675A] sm:text-right">
            <span className="text-[#35522C] font-medium">{visiblePrompts.length}</span> saved prompt connections · {totalLabels} labels
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mt-6" aria-label="Connection type filter">
          <button
            type="button"
            onClick={() => selectFilter('all')}
            className={`rounded-full px-3.5 py-2 text-sm transition-colors ${
              categoryFilter === 'all' ? 'keep-white bg-[#527343] text-white' : 'bg-white/75 text-[#63564A] hover:bg-[#E7F0DF]'
            }`}
          >
            All training
          </button>
          {TRAINING_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => selectFilter(category.id)}
              className={`rounded-full px-3.5 py-2 text-sm transition-colors ${
                categoryFilter === category.id ? 'keep-white bg-[#527343] text-white' : 'bg-white/75 text-[#63564A] hover:bg-[#E7F0DF]'
              }`}
            >
              {category.title}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-3xl border border-[#DED1C0] bg-[#FFFDF8] p-3 sm:p-6 shadow-[0_14px_40px_rgba(78,112,64,0.08)]">
          {points.length > 0 ? (
            <>
              {categoryFilter === 'all' ? (
              <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                className="w-full h-auto touch-none select-none"
                role="img"
                aria-labelledby="neural-globe-title neural-globe-description"
                onPointerDown={(event) => {
                  dragStart.current = { x: event.clientX, rotation };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (dragStart.current) setRotation(dragStart.current.rotation + (event.clientX - dragStart.current.x) / 120);
                }}
                onPointerUp={(event) => {
                  dragStart.current = null;
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }}
                onPointerCancel={() => { dragStart.current = null; }}
              >
                <title id="neural-globe-title">Rotatable learned prompt network</title>
                <desc id="neural-globe-description">Each inner dot is a prompt you labeled in the sandbox. Its line ends at the label you selected for it.</desc>

                <ellipse cx={CENTER_X} cy={CENTER_Y} rx={ORBIT_X} ry={ORBIT_Y} fill="#F9F5EE" stroke="#D8CBB9" strokeWidth="1.5" />
                <ellipse cx={CENTER_X} cy={CENTER_Y} rx={ORBIT_X * 0.68} ry={ORBIT_Y} fill="none" stroke="#E4DACE" strokeWidth="1" />
                <ellipse cx={CENTER_X} cy={CENTER_Y} rx={ORBIT_X * 0.32} ry={ORBIT_Y} fill="none" stroke="#E4DACE" strokeWidth="1" />
                <ellipse cx={CENTER_X} cy={CENTER_Y} rx={ORBIT_X} ry={ORBIT_Y * 0.42} fill="none" stroke="#E4DACE" strokeWidth="1" />
                <circle cx={CENTER_X} cy={CENTER_Y} r="36" fill="#E7F0DF" stroke="#A8C096" strokeWidth="2" />
                <text x={CENTER_X} y={CENTER_Y - 3} textAnchor="middle" fill="#35522C" fontSize="14" fontWeight="500">Companion</text>
                <text x={CENTER_X} y={CENTER_Y + 15} textAnchor="middle" fill="#648657" fontSize="11">learned links</text>

                {points.map((point) => {
                  const outcome = outcomesByKey.get(point.outcomeKey);
                  if (!outcome) return null;
                  return (
                    <line
                      key={`line-${point.key}`}
                      x1={point.x}
                      y1={point.y}
                      x2={outcome.x}
                      y2={outcome.y}
                      stroke={point.assignedLabel === 1 ? '#7C9E6C' : '#B58E72'}
                      strokeWidth={1 + point.scale}
                      opacity={0.2 + point.scale * 0.35}
                    />
                  );
                })}

                {outcomes.map((outcome) => {
                  const label = outcome.label === 1 ? outcome.category.positiveLabel : outcome.category.negativeLabel;
                  return (
                    <g key={outcome.key}>
                      <circle
                        cx={outcome.x}
                        cy={outcome.y}
                        r="28"
                        fill={outcome.label === 1 ? '#E7F0DF' : '#F3E8DE'}
                        stroke={outcome.label === 1 ? '#8EAA78' : '#D2AD91'}
                        strokeWidth="2"
                      />
                      <text x={outcome.x} y={outcome.y + 4} textAnchor="middle" fill={outcome.label === 1 ? '#35522C' : '#89664F'} fontSize="10" fontWeight="500">
                        {label}
                      </text>
                    </g>
                  );
                })}

                {points.map((point) => {
                  const hovered = point.key === hoveredKey;
                  const colour = CATEGORY_COLORS[point.category.id];
                  return (
                    <g
                      key={point.key}
                      onPointerEnter={() => setHoveredKey(point.key)}
                      onPointerLeave={() => setHoveredKey(null)}
                    >
                      <circle cx={point.x} cy={point.y} r={hovered ? 12 : 6 + point.scale * 4} fill={colour} opacity={0.22} />
                      <circle cx={point.x} cy={point.y} r={hovered ? 7 : 3.5 + point.scale * 2} fill={hovered ? '#35522C' : colour} stroke="#FFFDF8" strokeWidth="1.5">
                        <title>{`${shorten(point.text)} → ${point.assignedLabel === 1 ? point.category.positiveLabel : point.category.negativeLabel}`}</title>
                      </circle>
                    </g>
                  );
                })}
              </svg>
              ) : (
                <CategoryNetwork
                  category={visibleCategories[0]}
                  prompts={visiblePrompts}
                  hoveredKey={hoveredKey}
                  onHover={setHoveredKey}
                />
              )}

              <div className="min-h-16 mt-3 rounded-2xl bg-[#F4EEE4] px-4 py-3" aria-live="polite">
                {hoveredPrompt ? (
                  <p className="text-sm text-[#52473D]">
                    <span className="font-medium text-[#35522C]">{hoveredPrompt.category.title}:</span> “{hoveredPrompt.text}” → <span className="font-medium">{hoveredPrompt.assignedLabel === 1 ? hoveredPrompt.category.positiveLabel : hoveredPrompt.category.negativeLabel}</span>{hoveredPrompt.count > 1 ? ` · labeled ${hoveredPrompt.count} times` : ''}
                  </p>
                ) : (
                  <p className="text-sm text-[#75675A]">
                    {categoryFilter === 'all'
                      ? 'Hover a dot to reveal the prompt and its connection. Drag anywhere on the globe to rotate it.'
                      : 'Hover a prompt node to reveal its exact connection.'}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="min-h-[32rem] flex flex-col items-center justify-center text-center px-8">
              <CircleDot className="w-9 h-9 text-[#8EAA78] mb-4" />
              <p className="text-[#241C18]">No saved prompt connections yet.</p>
              <p className="text-sm text-[#75675A] mt-2 max-w-md">
                {hasLegacyTraining
                  ? 'Earlier training stored model weights but not the individual prompts. Send a new label in the sandbox and it will appear here with its exact connection.'
                  : 'Send labels in the sandbox to add each prompt and its selected outcome to this network.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
