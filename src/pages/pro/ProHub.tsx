import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, BookOpen, Award, ArrowRight, CheckCircle2, Sparkles, Terminal } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress, PRO_PROGRESS_UPDATED_EVENT, type ProProgressMap } from '../../lib/proProgress';
import { useProOutlet } from './ProLayout';
import { useProgress } from '../../context/ProgressContext';

export default function ProHub() {
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const { xp } = useProgress();
  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);

  useEffect(() => {
    setBreadcrumbs([{ label: 'Professional Track' }]);
    setOutlineHeadings(
      PRO_TRACKS.map((t) => ({
        id: t.id,
        text: t.title,
      }))
    );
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
  const totalPossibleXp = PRO_TRACKS.reduce(
    (acc, t) => acc + t.lessons.reduce((sum, l) => sum + l.xpReward, 0),
    0
  );
  const totalMinutes = PRO_TRACKS.reduce(
    (acc, t) => acc + t.lessons.reduce((sum, l) => sum + l.estimatedMinutes, 0),
    0
  );

  return (
    <div className="space-y-10 py-2">
      {/* Hero Header */}
      <div className="space-y-4 border-b border-[var(--pro-border)] pb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] border border-[var(--pro-accent-muted)]/40">
          <Terminal className="w-3.5 h-3.5" />
          <span>ENGINEERING SPECIFICATION // PRO MODE</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--pro-text)]">
          Professional Track
        </h1>
        <p className="text-base text-[var(--pro-text-muted)] max-w-2xl leading-relaxed">
          In-depth technical curricula for AI engineers, researchers, and systems architects.
          Explore the mathematical foundations of transformers, dataset engineering, evaluation pipelines, and rigorous deployment governance.
        </p>

        {/* Global Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
          <div className="p-3.5 rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)]">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--pro-text-subtle)] block">
              Lessons Completed
            </span>
            <span className="text-lg font-bold font-mono text-[var(--pro-text)]">
              {totalCompleted} / {totalLessons}
            </span>
          </div>
          <div className="p-3.5 rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)]">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--pro-text-subtle)] block">
              Overall Progress
            </span>
            <span className="text-lg font-bold font-mono text-[var(--pro-text)]">
              {Math.round((totalCompleted / (totalLessons || 1)) * 100)}%
            </span>
          </div>
          <div className="p-3.5 rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)]">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--pro-text-subtle)] block">
              Curriculum Time
            </span>
            <span className="text-lg font-bold font-mono text-[var(--pro-text)]">
              ~{Math.round(totalMinutes / 60)} hrs
            </span>
          </div>
          <div className="p-3.5 rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)]">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--pro-text-subtle)] block">
              Earned / Total XP
            </span>
            <span className="text-lg font-bold font-mono text-[var(--pro-accent)] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {xp.toLocaleString()} / {totalPossibleXp.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Track Cards */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--pro-text)]">
            Available Curricula
          </h2>
          <span className="text-xs font-mono text-[var(--pro-text-subtle)]">
            3 Specialized Tracks
          </span>
        </div>

        <div className="space-y-6">
          {PRO_TRACKS.map((track, trackIdx) => {
            const trackCompleted = track.lessons.filter((l) => proProgress[l.id]?.completed).length;
            const trackMinutes = track.lessons.reduce((acc, l) => acc + l.estimatedMinutes, 0);
            const percent = Math.round((trackCompleted / track.lessons.length) * 100);
            const isFinished = trackCompleted === track.lessons.length;
            const nextLesson = track.lessons.find((l) => !proProgress[l.id]?.completed) || track.lessons[0];
            const actionLabel = trackCompleted === 0 ? 'Start Track' : isFinished ? 'Review Track' : 'Continue Track';

            return (
              <div
                key={track.id}
                id={track.id}
                className="group relative rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-6 transition-all hover:border-[var(--pro-accent)]/50"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--pro-border-subtle)]">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[var(--pro-accent)]">
                        TRACK 0{trackIdx + 1}
                      </span>
                      {isFinished && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--pro-success-bg)] text-[var(--pro-success)] border border-[var(--pro-success)]/30">
                          <CheckCircle2 className="w-3 h-3" />
                          Complete
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-[var(--pro-text)] group-hover:text-[var(--pro-accent)] transition-colors">
                      <Link to={`/pro/track/${track.id}`}>{track.title}</Link>
                    </h3>
                    <p className="text-sm text-[var(--pro-text-muted)] leading-relaxed">
                      {track.description}
                    </p>
                  </div>
                </div>

                {/* Track Metrics & Action */}
                <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-5 text-xs text-[var(--pro-text-muted)] font-mono">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[var(--pro-text-subtle)]" />
                      {track.lessons.length} Lessons
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[var(--pro-text-subtle)]" />
                      {trackMinutes} min
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[var(--pro-accent)]" />
                      {trackCompleted}/{track.lessons.length} done ({percent}%)
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Link
                      to={`/pro/track/${track.id}`}
                      className="px-3.5 py-1.5 rounded-md text-xs font-medium text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] hover:bg-[var(--pro-bg-tertiary)] border border-[var(--pro-border)] transition-colors"
                    >
                      Syllabus
                    </Link>
                    <Link
                      to={`/pro/track/${track.id}/${nextLesson.id}`}
                      className="inline-flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-semibold bg-[var(--pro-accent)] text-[#0d1117] hover:bg-[var(--pro-accent)]/90 transition-colors shadow-xs"
                    >
                      <span>{actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4 w-full h-1.5 bg-[var(--pro-bg-tertiary)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--pro-accent)] transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
