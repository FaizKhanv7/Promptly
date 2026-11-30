import { Link } from 'react-router-dom';
import { Award, Lock, Printer } from 'lucide-react';
import { MODULES } from '../data/modules';
import { useProgress } from '../context/ProgressContext';
import { useLearner } from '../lib/useLearner';

const fmt = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

/** A printable certificate with the learner's name and the modules they've mastered. */
export default function Certificate() {
  const learner = useLearner();
  const { moduleProgress, quizAttempts, xp, level } = useProgress();
  const mastered = MODULES.filter((m) => moduleProgress[m.id]?.isComplete);
  const complete = mastered.length === MODULES.length;

  if (!mastered.length) {
    return (
      <section className="min-h-screen bg-[#FFFFFF] px-6 pb-24 pt-28 md:pt-36">
        <div className="mx-auto max-w-xl rounded-3xl border border-[#E3E8E4] p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-[#9A8F86]" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-light text-[#241C18]">Your certificate unlocks with your first module</h1>
          <p className="mt-2 text-sm text-[#5B4F45]">Master a module by finishing its five steps and passing the quiz. Each one you master is added to the certificate.</p>
          <Link to="/modules" className="keep-white mt-6 inline-flex rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24]">Go to modules</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#F6F8F6] px-4 pb-24 pt-28 sm:px-6 md:pt-32">
      <div className="mx-auto max-w-4xl">
        <div className="print-hide mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#136E37]">Your certificate</p>
            <p className="mt-1 text-sm text-[#5B4F45]">
              {complete ? 'Every module mastered. Print it or save it as a PDF.' : `${MODULES.length - mastered.length} more ${MODULES.length - mastered.length === 1 ? 'module' : 'modules'} to a full completion certificate. This one updates as you go.`}
            </p>
          </div>
          <div className="flex gap-2">
            {!learner && <Link to="/welcome" className="rounded-full border border-[#DFE5DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37]">Add your name</Link>}
            <button type="button" onClick={() => window.print()} className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24]">
              <Printer className="h-4 w-4" aria-hidden="true" /> Print or save as PDF
            </button>
          </div>
        </div>

        <article id="certificate" aria-label="Certificate" className="relative overflow-hidden rounded-[2rem] border-[10px] border-double border-[#1FB85A]/50 bg-white px-8 py-12 text-center shadow-[0_24px_60px_rgba(6,44,24,0.12)] sm:px-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.4rem] border border-[#BBF7D2]" />
          <div className="relative">
            <div className="flex items-center justify-center gap-2">
              <img src="/edupip.png" alt="" className="h-9 w-9 object-contain" />
              <span translate="no" className="text-lg font-semibold tracking-wider text-[#241C18]">PROMPTLY</span>
            </div>
            <p className="mt-8 text-xs font-semibold uppercase tracking-[0.3em] text-[#136E37]">{complete ? 'Certificate of completion' : 'Certificate of achievement'}</p>
            <p className="mt-6 text-sm text-[#5B4F45]">This is to recognize that</p>
            <p className="mt-2 font-serif text-4xl italic text-[#241C18] sm:text-5xl">{learner?.name ?? 'A Promptly learner'}</p>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#3A302A]">
              {complete
                ? 'has mastered all seven modules of Promptly’s AI literacy course, passing each mastery quiz.'
                : `has mastered ${mastered.length} of ${MODULES.length} modules of Promptly’s AI literacy course, passing each mastery quiz.`}
            </p>

            <ul className="mx-auto mt-8 grid max-w-2xl gap-2 text-left sm:grid-cols-2">
              {mastered.map((m) => (
                <li key={m.id} className="flex items-center gap-2.5 rounded-xl bg-[#F0FDF5] px-3.5 py-2.5">
                  <Award className="h-4 w-4 flex-none text-[#136E37]" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#241C18]">{m.title}</span>
                    {quizAttempts[m.id] && (
                      <span className="block text-xs text-[#5B4F45]">
                        Quiz {quizAttempts[m.id].score}/{quizAttempts[m.id].total} · {fmt.format(new Date(quizAttempts[m.id].attemptedAt))}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-[#EEF1EF] pt-6 text-xs text-[#5B4F45]">
              <p><span className="block text-base font-semibold text-[#241C18]">{xp}</span>XP earned</p>
              <p><span className="block text-base font-semibold text-[#241C18]">{level.name}</span>Level</p>
              <p><span className="block text-base font-semibold text-[#241C18]">{fmt.format(new Date())}</span>Issued</p>
            </div>
            <p className="mt-8 text-[11px] text-[#75685B]">Issued by Promptly from progress saved on the learner’s own device.</p>
          </div>
        </article>
      </div>
    </section>
  );
}
