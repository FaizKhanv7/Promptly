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
        <h2 id="judge-launcher" className="lp-display text-4xl text-[var(--lp-gold)] sm:text-5xl">Judging Promptly for TSA?</h2>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-[rgba(255,244,220,0.8)]">
          Pip walks you through every requirement in {JUDGE_STOPS.length} stops. Nothing to sign in to.
        </p>
      </div>
      {guide.active ? (
        <button type="button" onClick={() => updateGuide({ collapsed: false })} className="lp-btn lp-btn--paper flex-none">
          Tour is open · stop {guide.step + 1} of {JUDGE_STOPS.length}
        </button>
      ) : (
        <button type="button" onClick={start} className="lp-btn lp-btn--green flex-none">
          Start the judge tour <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
