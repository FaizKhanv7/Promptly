import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, BookOpen, Award, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress, PRO_PROGRESS_UPDATED_EVENT, type ProProgressMap } from '../../lib/proProgress';
import { useProOutlet } from './ProLayout';

// The professional curriculum on its own page (it used to be a section of the
// hub). Neuron treatment: eyebrow + light headline, frosted track cards, and
// every lesson listed under its track so you can jump straight in.
export default function ProModules() {
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);

  useEffect(() => {
    setBreadcrumbs([{ label: 'Promptly Pro', to: '/pro' }, { label: 'Modules' }]);
    setOutlineHeadings([]);
  }, [setBreadcrumbs, setOutlineHeadings]);

  useEffect(() => {
    const handleUpdate = () => setProProgress(loadProProgress());
    window.addEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const totalLessons = PRO_TRACKS.reduce((acc, t) => acc + t.lessons.length, 0);
  const totalCompleted = PRO_TRACKS.reduce(
    (acc, t) => acc + t.lessons.filter((l) => proProgress[l.id]?.completed).length,
    0
  );

  return (
    <div className="px-6 sm:px-8 md:px-12 pt-16 pb-24">
      <div className="max-w-5xl mx-auto">
        <p className="text-sky-400 text-xs tracking-widest uppercase mb-4">Modules</p>
        <h1 className="text-white text-4xl sm:text-5xl font-light leading-[1.1] tracking-tight max-w-2xl">
          Four tracks, from tokens to shipping real AI features.
        </h1>
        <p className="text-white/50 text-sm font-light mt-5 max-w-lg leading-relaxed">
          {totalCompleted} of {totalLessons} lessons complete. Work through a track in order, or jump to any lesson.
        </p>

        <div className="space-y-6 mt-12">
          {PRO_TRACKS.map((track, trackIdx) => {
            const trackCompleted = track.lessons.filter((l) => proProgress[l.id]?.completed).length;
            const trackMinutes = track.lessons.reduce((acc, l) => acc + l.estimatedMinutes, 0);
            const percent = Math.round((trackCompleted / track.lessons.length) * 100);
            const isFinished = trackCompleted === track.lessons.length;
            const nextLesson = track.lessons.find((l) => !proProgress[l.id]?.completed) || track.lessons[0];
            const actionLabel = trackCompleted === 0 ? 'Start track' : isFinished ? 'Review track' : 'Continue track';

            return (
              <div key={track.id} id={track.id} className="rounded-2xl liquid-glass p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <span className="text-white/30 text-xs tracking-widest">TRACK 0{trackIdx + 1}</span>
                  {isFinished && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[var(--pro-success-bg)] text-[var(--pro-success)] border border-[var(--pro-success)]/30">
                      <CheckCircle2 className="w-3 h-3" />
                      Complete
                    </span>
                  )}
                </div>

                <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 mt-2">
                  <div className="max-w-xl">
                    <h2 className="text-white text-xl sm:text-2xl font-light tracking-tight">
                      <Link to={`/pro/track/${track.id}`} className="hover:text-sky-300 transition-colors">
                        {track.title}
                      </Link>
                    </h2>
                    <p className="text-white/50 text-sm font-light mt-2 leading-relaxed">{track.description}</p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/50 mt-4">
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-white/40" />
                        {track.lessons.length} lessons
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-white/40" />
                        {trackMinutes} min
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-sky-400" />
                        {trackCompleted}/{track.lessons.length} done ({percent}%)
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/pro/track/${track.id}/${nextLesson.id}`}
                    className="inline-flex shrink-0 items-center gap-2 bg-white text-black text-sm font-medium px-5 py-2 rounded-full hover:bg-white/90 transition-colors"
                  >
                    {actionLabel}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="mt-5 w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-400 transition-all duration-300" style={{ width: `${percent}%` }} />
                </div>

                <ol className="mt-6 divide-y divide-white/10 border-t border-white/10">
                  {track.lessons.map((lesson, idx) => {
                    const isDone = proProgress[lesson.id]?.completed;
                    return (
                      <li key={lesson.id}>
                        <Link
                          to={`/pro/track/${track.id}/${lesson.id}`}
                          className="group flex items-center justify-between gap-4 py-3.5 text-sm"
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="text-white/30 text-xs w-5 shrink-0">{idx + 1}</span>
                            <span className="truncate text-white/80 group-hover:text-sky-300 transition-colors">{lesson.title}</span>
                          </span>
                          <span className="flex items-center gap-4 shrink-0 text-xs text-white/40">
                            <span className="hidden sm:inline">{lesson.estimatedMinutes} min</span>
                            <span className="hidden sm:inline-flex items-center gap-1 text-sky-300/80">
                              <Sparkles className="w-3 h-3" />+{lesson.xpReward} XP
                            </span>
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-[var(--pro-success)]" />
                            ) : (
                              <span className="w-4 h-4 rounded-full border border-white/15" />
                            )}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
