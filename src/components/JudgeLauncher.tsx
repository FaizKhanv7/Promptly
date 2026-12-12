import { useNavigate } from 'react-router-dom';
import { JUDGE_STOPS, startGuide, updateGuide, useJudgeGuide } from '../lib/judgeGuide';

/** The footer's entry point for TSA judges: one row on the footer's paper, above the landscape. */
export default function JudgeLauncher() {
  const guide = useJudgeGuide();
  const navigate = useNavigate();
  const start = () => {
    startGuide();
    navigate(JUDGE_STOPS[0].path);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <section aria-labelledby="judge-launcher" className="flex flex-col items-start justify-between gap-6 border-t border-[#E2DDD1] pt-10 md:flex-row md:items-center">
      <div>
        <h2 id="judge-launcher" className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Judging Promptly for TSA?</h2>
        <p className="mt-2 max-w-xl text-base leading-relaxed text-[#4E4338]">
          Pip walks you through every requirement in {JUDGE_STOPS.length} stops. Nothing to sign in to.
        </p>
      </div>
      {guide.active ? (
        <button type="button" onClick={() => updateGuide({ collapsed: false })} className="inline-flex flex-none items-center gap-2 rounded-2xl border-2 border-[#241C18] px-6 py-3 text-base font-semibold text-ink hover:bg-[#EDE9DF]">
          Tour is open · stop {guide.step + 1} of {JUDGE_STOPS.length}
        </button>
      ) : (
        <button type="button" onClick={start} className="inline-flex flex-none items-center gap-2 rounded-2xl bg-[#241C18] px-6 py-3.5 text-base font-semibold text-[#FBF1DE] hover:bg-[#3A302A]">
          Start the judge tour
        </button>
      )}
    </section>
  );
}
