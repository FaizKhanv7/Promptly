import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FileDown } from 'lucide-react';
import { courseProgressMeters, useProgress } from '../context/ProgressContext';
import { SaveStatus } from './Dashboard';
import { TRAINING_CATEGORIES } from '../data/training';
import { COMPANION_UPDATED_EVENT, evaluateAccuracy, loadCompanionState } from '../lib/companion';

export default function Report() {
  const progress = useProgress();

  const [companionVersion, setCompanionVersion] = useState(0);
  useEffect(() => {
    const bump = () => setCompanionVersion((v) => v + 1);
    window.addEventListener(COMPANION_UPDATED_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(COMPANION_UPDATED_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  const companionRows = useMemo(() => TRAINING_CATEGORIES.map((category) => {
    const state = loadCompanionState(category.id);
    const percent = state.labelsCount >= 5 ? Math.round(evaluateAccuracy(state.weights, category) * 100) : null;
    return {
      label: category.title,
      percent,
      detail: percent === null ? 'Not enough training yet' : `${percent}% held-out accuracy after ${state.labelsCount} labels`,
    };
    // The version changes when companion storage is updated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [companionVersion]);
  const rows = [...courseProgressMeters(progress), ...companionRows];

  return (
    <section className="px-6 sm:px-8 md:px-12 pt-28 md:pt-36 pb-24 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">Your AI literacy report</p>
        <h1 className="text-white text-3xl sm:text-4xl md:text-5xl font-light leading-tight tracking-tight">
          Your progress, broken down
        </h1>
        <p className="text-white/50 text-sm mt-4 max-w-xl font-light">
          Course completion, best quiz results, optional practice, and Explorer progress.
        </p>

        <div className="mt-10 pt-8 border-t border-white/10">
          <SaveStatus />
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <p className="text-white/40 text-xs uppercase tracking-widest mb-6">By category</p>
          <div className="flex flex-col gap-5">
            {rows.map((row) => (
              <div key={row.label}>
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-white text-sm">{row.label}</span>

                </div>
                {row.percent !== null && <div className="h-2.5 w-full rounded-full bg-white/8 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-sky-400"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, Math.max(0, row.percent))}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  />
                </div>}
                <p className="text-white/30 text-xs mt-1.5">{row.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-white text-sm font-normal mb-1">Save this report</p>
            <p className="text-white/40 text-xs font-light">
              This data lives only in this browser (companion training never leaves your device), so there's no
              shareable link. Print to PDF to keep a copy.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 text-sm bg-white text-black rounded-full px-4 py-2 hover:bg-white/90 transition-colors shrink-0"
          >
            <FileDown className="w-4 h-4" />
            Save as PDF
          </button>
        </div>
      </div>
    </section>
  );
}
