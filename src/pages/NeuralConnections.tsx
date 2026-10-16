import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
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

type ConnectionPoint = LearnedPrompt & {
  x: number;
  y: number;
  z: number;
  outcomeKey: string;
};

const WIDTH = 1000;
const HEIGHT = 650;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const CATEGORY_COLORS: Record<TrainingCategoryId, string> = {
  prompts: '#55AE77',
  bias: '#6CBF8C',
  hallucination: '#85D3A3',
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

function rotateAndProject(
  point: { x: number; y: number; z: number },
  rotation: { x: number; y: number },
) {
  const xTilt = point.x;
  const yTilt = point.y * Math.cos(rotation.x) - point.z * Math.sin(rotation.x);
  const zTilt = point.y * Math.sin(rotation.x) + point.z * Math.cos(rotation.x);
  const xTurn = xTilt * Math.cos(rotation.y) - zTilt * Math.sin(rotation.y);
  const zTurn = xTilt * Math.sin(rotation.y) + zTilt * Math.cos(rotation.y);
  const perspective = 1 / (1.55 - zTurn * 0.42);

  return {
    screenX: CENTER_X + xTurn * 355 * perspective,
    screenY: CENTER_Y + yTilt * 255 * perspective,
    depth: zTurn,
    size: perspective,
  };
}

function buildConnectionPoints(prompts: LearnedPrompt[]): ConnectionPoint[] {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return prompts.map((prompt, index) => {
    const latitude = Math.acos(1 - (2 * (index + 0.5)) / prompts.length) - Math.PI / 2;
    const longitude = index * goldenAngle;
    return {
      ...prompt,
      x: Math.cos(latitude) * Math.cos(longitude),
      y: Math.sin(latitude),
      z: Math.cos(latitude) * Math.sin(longitude),
      outcomeKey: outcomeKey(prompt.category.id, prompt.assignedLabel),
    };
  });
}

function buildOutcomes(categories: TrainingCategory[]): Outcome[] {
  const outcomes = categories.flatMap((category) => ([
    { category, label: 1 as const },
    { category, label: 0 as const },
  ]));

  return outcomes.map((outcome, index) => {
    const angle = (index / outcomes.length) * Math.PI * 2 - Math.PI / 2;
    return {
      ...outcome,
      key: outcomeKey(outcome.category.id, outcome.label),
      x: Math.cos(angle) * 1.28,
      y: Math.sin(angle) * 0.92,
    };
  });
}

function AllTrainingNetwork({
  prompts,
  categories,
  rotation,
  hoveredKey,
  onHover,
  onRotateStart,
  onRotate,
  onRotateEnd,
}: {
  prompts: LearnedPrompt[];
  categories: TrainingCategory[];
  rotation: { x: number; y: number };
  hoveredKey: string | null;
  onHover: (key: string | null) => void;
  onRotateStart: (event: ReactPointerEvent<SVGSVGElement>) => void;
  onRotate: (event: ReactPointerEvent<SVGSVGElement>) => void;
  onRotateEnd: (event: ReactPointerEvent<SVGSVGElement>) => void;
}) {
  const points = useMemo(
    () => buildConnectionPoints(prompts).map((point) => ({ ...point, ...rotateAndProject(point, rotation) })),
    [prompts, rotation],
  );
  const outcomes = useMemo(
    () => buildOutcomes(categories).map((outcome) => ({ ...outcome, ...rotateAndProject({ ...outcome, z: -0.1 }, rotation) })),
    [categories, rotation],
  );
  const outcomesByKey = new Map(outcomes.map((outcome) => [outcome.key, outcome]));
  const hub = rotateAndProject({ x: 0, y: 0, z: 0 }, rotation);
  const drawPoints = [...points].sort((a, b) => a.depth - b.depth);
  const drawOutcomes = [...outcomes].sort((a, b) => a.depth - b.depth);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-full h-auto min-h-[26rem] touch-none select-none cursor-grab active:cursor-grabbing"
      role="img"
      aria-labelledby="connection-map-title connection-map-description"
      onPointerDown={onRotateStart}
      onPointerMove={onRotate}
      onPointerUp={onRotateEnd}
      onPointerCancel={onRotateEnd}
    >
      <title id="connection-map-title">Rotatable all-training connection map</title>
      <desc id="connection-map-description">Small square nodes represent saved prompts and their outcome connections. Drag to rotate the network and hover a square to trace one connection.</desc>

      <g aria-hidden="true">
        {points.map((point) => {
          const outcome = outcomesByKey.get(point.outcomeKey);
          const highlighted = point.key === hoveredKey;
          if (!outcome) return null;
          return (
            <g key={`links-${point.key}`}>
              <line
                x1={hub.screenX}
                y1={hub.screenY}
                x2={point.screenX}
                y2={point.screenY}
                stroke={highlighted ? '#338352' : '#B5E1C6'}
                strokeWidth={highlighted ? 1.8 : 0.72}
                opacity={highlighted ? 0.9 : 0.46}
              />
              <line
                x1={point.screenX}
                y1={point.screenY}
                x2={outcome.screenX}
                y2={outcome.screenY}
                stroke={highlighted ? CATEGORY_COLORS[point.category.id] : '#CBE9D6'}
                strokeWidth={highlighted ? 2.2 : 0.82}
                opacity={highlighted ? 1 : 0.55}
              />
            </g>
          );
        })}
      </g>

      {drawOutcomes.map((outcome) => {
        const isPositive = outcome.label === 1;
        const size = (9 + outcome.size * 4) * (0.78 + ((outcome.depth + 1) / 2) * 0.22);
        return (
          <rect
            key={outcome.key}
            x={outcome.screenX - size / 2}
            y={outcome.screenY - size / 2}
            width={size}
            height={size}
            rx="1"
            fill={isPositive ? '#3CB66B' : '#C6926B'}
            stroke="#FFFFFF"
            strokeWidth="1.5"
            opacity={0.7 + ((outcome.depth + 1) / 2) * 0.3}
          >
            <title>{`${outcome.category.title}: ${isPositive ? outcome.category.positiveLabel : outcome.category.negativeLabel}`}</title>
          </rect>
        );
      })}

      {drawPoints.map((point) => {
        const highlighted = point.key === hoveredKey;
        const size = (4.5 + point.size * 4.5) * (0.72 + ((point.depth + 1) / 2) * 0.3);
        return (
          <g
            key={point.key}
            className="cursor-pointer"
            onPointerEnter={(event) => {
              event.stopPropagation();
              onHover(point.key);
            }}
            onPointerLeave={() => onHover(null)}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <rect
              x={point.screenX - (highlighted ? size + 5 : size) / 2}
              y={point.screenY - (highlighted ? size + 5 : size) / 2}
              width={highlighted ? size + 5 : size}
              height={highlighted ? size + 5 : size}
              rx="1"
              fill={highlighted ? '#205E38' : CATEGORY_COLORS[point.category.id]}
              stroke={highlighted ? '#EAFAF0' : '#FFFFFF'}
              strokeWidth={highlighted ? 2 : 1}
              opacity={0.68 + ((point.depth + 1) / 2) * 0.32}
            >
              <title>{`${shorten(point.text)} → ${point.assignedLabel === 1 ? point.category.positiveLabel : point.category.negativeLabel}`}</title>
            </rect>
          </g>
        );
      })}

      <rect
        x={hub.screenX - 8}
        y={hub.screenY - 8}
        width="16"
        height="16"
        rx="1"
        fill="#205E38"
        stroke="#FFFFFF"
        strokeWidth="2"
      >
        <title>All training</title>
      </rect>
    </svg>
  );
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
      <text x="110" y={centerY - 34} textAnchor="middle" fill="#338352" fontSize="16" fontWeight="500">{category.title}</text>
      <circle cx="110" cy={centerY} r="25" fill="#DAF5E4" stroke="#88CEA3" strokeWidth="2" />
      <text x="110" y={centerY + 5} textAnchor="middle" fill="#205E38" fontSize="12">training</text>

      <circle cx="880" cy={positiveY} r="31" fill="#DAF5E4" stroke="#66BC87" strokeWidth="2" />
      <circle cx="880" cy={negativeY} r="31" fill="#F3F4F6" stroke="#D2AD91" strokeWidth="2" />
      <text x="880" y={positiveY + 4} textAnchor="middle" fill="#205E38" fontSize="10" fontWeight="500">{category.positiveLabel}</text>
      <text x="880" y={negativeY + 4} textAnchor="middle" fill="#89664F" fontSize="10" fontWeight="500">{category.negativeLabel}</text>

      {prompts.map((prompt, index) => {
        const y = ((index + 1) / (prompts.length + 1)) * height;
        const positive = prompt.assignedLabel === 1;
        const outcomeY = positive ? positiveY : negativeY;
        const hovered = prompt.key === hoveredKey;
        return (
          <g key={prompt.key} onPointerEnter={() => onHover(prompt.key)} onPointerLeave={() => onHover(null)}>
            <line x1="135" y1={centerY} x2="440" y2={y} stroke="#9ED4B3" strokeWidth="1.5" opacity="0.48" />
            <line x1="460" y1={y} x2="849" y2={outcomeY} stroke={positive ? '#59B17B' : '#B58E72'} strokeWidth="2" opacity="0.62" />
            <circle cx="450" cy={y} r={hovered ? 11 : 7} fill={hovered ? '#205E38' : CATEGORY_COLORS[category.id]} stroke="#FFFFFF" strokeWidth="2">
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
  const [rotation, setRotation] = useState({ x: -0.12, y: -0.38 });
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const dragStart = useRef<{ x: number; y: number; rotation: { x: number; y: number } } | null>(null);

  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1);
    window.addEventListener(COMPANION_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(COMPANION_UPDATED_EVENT, refresh);
  }, []);

  const { prompts, totalLabels } = buildPrompts();
  const visibleCategories = TRAINING_CATEGORIES.filter((category) => categoryFilter === 'all' || category.id === categoryFilter);
  const visiblePrompts = prompts.filter((prompt) => categoryFilter === 'all' || prompt.category.id === categoryFilter);
  const hoveredPrompt = visiblePrompts.find((prompt) => prompt.key === hoveredKey) ?? null;
  const hasLegacyTraining = totalLabels > 0 && prompts.length === 0;

  const selectFilter = (filter: 'all' | TrainingCategoryId) => {
    setCategoryFilter(filter);
    setHoveredKey(null);
  };

  const beginRotation = (event: ReactPointerEvent<SVGSVGElement>) => {
    dragStart.current = { x: event.clientX, y: event.clientY, rotation };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const rotateNetwork = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragStart.current) return;
    const deltaX = event.clientX - dragStart.current.x;
    const deltaY = event.clientY - dragStart.current.y;
    setRotation({
      x: dragStart.current.rotation.x - deltaY / 180,
      y: dragStart.current.rotation.y + deltaX / 180,
    });
  };

  const stopRotation = (event: ReactPointerEvent<SVGSVGElement>) => {
    dragStart.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <section className="min-h-screen px-5 sm:px-8 md:px-12 pt-24 md:pt-28 pb-16 bg-[#FFFFFF] text-[#241C18]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col gap-5 border-b border-[#D1D5DB] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate('/companion')}
              className="inline-flex items-center gap-2 text-sm text-[#75675A] hover:text-[#205E38] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to companion
            </button>
            <div className="flex items-center gap-3 mt-5">
              <BrainCircuit className="w-7 h-7 text-[#338352]" />
              <div>
                <h1 className="text-2xl sm:text-3xl font-light tracking-tight">Neural connections</h1>
                <p className="text-sm text-[#75675A] mt-1">
                  {categoryFilter === 'all'
                    ? 'Rotate your learned network and trace every saved prompt to its outcome.'
                    : 'Trace each saved prompt from its training type to the label you selected.'}
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-[#75675A] sm:text-right">
            <span className="text-[#205E38] font-medium">{visiblePrompts.length}</span> saved prompt connections · {totalLabels} labels
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mt-6" aria-label="Connection type filter">
          <button
            type="button"
            onClick={() => selectFilter('all')}
            className={`rounded-full px-3.5 py-2 text-sm transition-colors ${
              categoryFilter === 'all' ? 'keep-white bg-[#338352] text-white' : 'bg-white/75 text-[#63564A] hover:bg-[#DAF5E4]'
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
                categoryFilter === category.id ? 'keep-white bg-[#338352] text-white' : 'bg-white/75 text-[#63564A] hover:bg-[#DAF5E4]'
              }`}
            >
              {category.title}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-3xl border border-[#E5E7EB] bg-[#FFFFFF] p-3 sm:p-6 shadow-[0_14px_40px_rgba(49, 127, 79,0.08)]">
          {visiblePrompts.length > 0 ? (
            <>
              {categoryFilter === 'all' ? (
                <AllTrainingNetwork
                  prompts={visiblePrompts}
                  categories={visibleCategories}
                  rotation={rotation}
                  hoveredKey={hoveredKey}
                  onHover={setHoveredKey}
                  onRotateStart={beginRotation}
                  onRotate={rotateNetwork}
                  onRotateEnd={stopRotation}
                />
              ) : (
                <CategoryNetwork
                  category={visibleCategories[0]}
                  prompts={visiblePrompts}
                  hoveredKey={hoveredKey}
                  onHover={setHoveredKey}
                />
              )}

              <div className="min-h-16 mt-3 rounded-2xl bg-[#F3F4F6] px-4 py-3" aria-live="polite">
                {hoveredPrompt ? (
                  <p className="text-sm text-[#52473D]">
                    <span className="font-medium text-[#205E38]">{hoveredPrompt.category.title}:</span> “{hoveredPrompt.text}” → <span className="font-medium">{hoveredPrompt.assignedLabel === 1 ? hoveredPrompt.category.positiveLabel : hoveredPrompt.category.negativeLabel}</span>{hoveredPrompt.count > 1 ? ` · labeled ${hoveredPrompt.count} times` : ''}
                  </p>
                ) : (
                  <p className="text-sm text-[#75675A]">
                    {categoryFilter === 'all'
                      ? 'Hover a square to reveal and highlight its connection. Drag the map in any direction to rotate it.'
                      : 'Hover a prompt node to reveal its exact connection.'}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="min-h-[32rem] flex flex-col items-center justify-center text-center px-8">
              <CircleDot className="w-9 h-9 text-[#66BC87] mb-4" />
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
