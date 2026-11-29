import { ArrowRight, Gavel } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { JUDGE_STOPS, startGuide, updateGuide, useJudgeGuide } from '../lib/judgeGuide';

/** The footer's entry point for TSA judges. */
export default function JudgeLauncher() {
  const guide = useJudgeGuide();
  const navigate = useNavigate();
  const start = () => {
    startGuide();
    navigate(JUDGE_STOPS[0].path);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <section aria-labelledby="judge-launcher" className="keep-white relative isolate overflow-hidden rounded-3xl bg-[#0B1F14] px-6 py-6 text-white sm:px-8">
      <div aria-hidden="true" className="absolute -left-10 -top-16 -z-10 h-44 w-44 rounded-full bg-[#3EEA80]/25 blur-3xl" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:linear-gradient(90deg,transparent,black_40%)]" />
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-[#3EEA80] text-[#04140A]">
            <Gavel className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="judge-launcher" className="text-base font-semibold">Judging Promptly for TSA?</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/70">
              A {JUDGE_STOPS.length}-stop guided review of every requirement: the modules, gamification, progress tracking, technical depth and documentation. Nothing to sign in to.
            </p>
          </div>
        </div>
        {guide.active ? (
          <button type="button" onClick={() => updateGuide({ collapsed: false })} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold ring-1 ring-white/20 hover:bg-white/15">
            Guide is open · stop {guide.step + 1} of {JUDGE_STOPS.length}
          </button>
        ) : (
          <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-full bg-[#3EEA80] px-5 py-2.5 text-sm font-semibold text-[#04140A] hover:bg-[#84F1AE]">
            Start the judge guide <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
