import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { JUDGE_STOPS, startGuide, updateGuide, useJudgeGuide } from '../lib/judgeGuide';

/** The footer's entry point for TSA judges. Sits on the footer's dark green
 *  end, so it has no card of its own. */
export default function JudgeLauncher() {
  const guide = useJudgeGuide();
  const navigate = useNavigate();
  const start = () => {
    startGuide();
    navigate(JUDGE_STOPS[0].path);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <section aria-labelledby="judge-launcher" className="keep-white flex flex-col items-start justify-between gap-8 text-white md:flex-row md:items-end">
      <div>
        <h2 id="judge-launcher" className="text-3xl font-bold tracking-tight sm:text-4xl">Judging Promptly for TSA?</h2>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-white/75">
          Pip walks you through every requirement in {JUDGE_STOPS.length} stops. Nothing to sign in to.
        </p>
      </div>
      {guide.active ? (
        <button type="button" onClick={() => updateGuide({ collapsed: false })} className="inline-flex flex-none items-center gap-2 rounded-2xl bg-white/10 px-6 py-3.5 text-base font-semibold ring-1 ring-white/25 hover:bg-white/15">
          Tour is open · stop {guide.step + 1} of {JUDGE_STOPS.length}
        </button>
      ) : (
        <button type="button" onClick={start} className="inline-flex flex-none items-center gap-2 rounded-2xl bg-[#3EEA80] px-6 py-3.5 text-base font-semibold text-[#04140A] hover:bg-[#84F1AE]">
          Start the judge tour <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
