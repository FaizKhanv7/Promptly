import { lazy, Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useProgress } from '../../context/ProgressContext';
import { PRO_LAB_TOOLS } from '../../data/proLabTools';

const TOOLS = {
  'tokenizer-visualizer': lazy(() => import('../../components/pro/TokenizerVisualizer')),
  'next-word-predictor': lazy(() => import('../../components/pro/NextWordPredictor')),
  'train-a-model': lazy(() => import('../../components/pro/TrainAModelLab')),
};

export default function ProLabTool() {
  const { toolId } = useParams();
  const { awardXp } = useProgress();
  const tool = PRO_LAB_TOOLS.find((item) => item.id === toolId);
  const Widget = tool ? TOOLS[tool.id] : null;
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <Link to="/pro/lab#tools" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--pro-accent)] hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Lab tools</Link>
      <h1 className="mt-4 text-3xl font-light tracking-tight sm:text-4xl">{tool?.label ?? 'No lab tool at this address'}</h1>
      {tool && Widget && (
        <>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pro-text-muted)]">{tool.description}</p>
          <div className="mt-7">
            <Suspense fallback={<div role="status" className="rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5 text-sm text-[var(--pro-text-muted)]">Loading lab tool…</div>}>
              <Widget onComplete={() => awardXp(tool.awardId, 35, tool.awardLabel)} />
            </Suspense>
          </div>
        </>
      )}
    </section>
  );
}
