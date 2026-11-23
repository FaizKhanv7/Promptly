import { Link } from 'react-router-dom';
import { ArrowUpRight, Cpu, FlaskConical } from 'lucide-react';
import { goDeeperFor, labsFor } from '../../data/goDeeper';

export default function GoDeeper({ moduleId }: { moduleId: string }) {
  const lessons = goDeeperFor(moduleId);
  const labs = labsFor(moduleId);
  if (!lessons.length && !labs.length) return null;

  return (
    <section aria-labelledby="go-deeper" className="mt-12 border-t border-white/10 pt-8">
      <div className="flex items-center gap-2">
        <Cpu className="h-4 w-4 text-sky-300" aria-hidden="true" />
        <h2 id="go-deeper" className="text-white text-base font-normal">Go deeper: the technical side</h2>
      </div>
      <p className="mt-1 max-w-2xl text-white/50 text-sm font-light">
        Pro lessons that open up how this actually works, with interactive diagrams and the math behind them.
      </p>
      <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {labs.map((lab) => (
          <li key={lab.to}>
            <Link
              to={lab.to}
              className="group flex h-full flex-col rounded-2xl border border-sky-400/40 bg-sky-400/5 p-4 transition-colors hover:border-sky-400/70"
            >
              <span className="inline-flex items-center gap-1.5 text-sky-300/80 text-[11px] uppercase tracking-widest">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Hands-on lab
              </span>
              <span className="mt-1.5 flex items-start justify-between gap-2 text-white text-sm font-medium">
                {lab.title}
                <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-white/40 transition-colors group-hover:text-sky-300" aria-hidden="true" />
              </span>
              <span className="mt-1 text-white/50 text-xs font-light leading-relaxed">{lab.why}</span>
            </Link>
          </li>
        ))}
        {lessons.map(({ trackId, trackTitle, lesson, why }) => (
          <li key={lesson.id}>
            <Link
              to={`/pro/track/${trackId}/${lesson.id}`}
              className="group flex h-full flex-col rounded-2xl border border-white/10 p-4 transition-colors hover:border-sky-400/40"
            >
              <span className="text-sky-300/80 text-[11px] uppercase tracking-widest">{trackTitle}</span>
              <span className="mt-1.5 flex items-start justify-between gap-2 text-white text-sm font-medium">
                {lesson.title}
                <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-white/40 transition-colors group-hover:text-sky-300" aria-hidden="true" />
              </span>
              <span className="mt-1 text-white/50 text-xs font-light leading-relaxed">{why}</span>
              <span className="mt-auto pt-3 text-white/40 text-xs">{lesson.estimatedMinutes} min · {lesson.xpReward} XP</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
