import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Clock, CheckCircle2, Circle, ArrowLeft, ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress, getMastery, PRO_PROGRESS_UPDATED_EVENT, type ProProgressMap } from '../../lib/proProgress';
import { useProOutlet } from './ProLayout';

export default function ProTrackPage() {
  const { trackId } = useParams<{ trackId: string }>();
  const navigate = useNavigate();
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);

  const track = PRO_TRACKS.find((t) => t.id === trackId);

  useEffect(() => {
    if (!track) return;
    setBreadcrumbs([
      { label: 'Promptly Pro', to: '/pro' },
      { label: track.title },
    ]);
    setOutlineHeadings(
      track.lessons.map((l) => ({
        id: l.id,
        text: l.title,
      }))
    );
  }, [track, setBreadcrumbs, setOutlineHeadings]);

  useEffect(() => {
    const handleUpdate = () => setProProgress(loadProProgress());
    window.addEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  if (!track) {
    return (
      <div className="py-12 text-center space-y-4">
        <h2 className="text-xl font-bold text-[var(--pro-text)]">Track Not Found</h2>
        <p className="text-sm text-[var(--pro-text-muted)]">
          The requested track does not exist.
        </p>
        <Link
          to="/pro"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--pro-bg-secondary)] border border-[var(--pro-border)] text-xs text-[var(--pro-text)] hover:bg-[var(--pro-bg-tertiary)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Tracks
        </Link>
      </div>
    );
  }

  const completedCount = track.lessons.filter((l) => proProgress[l.id]?.completed).length;
  const totalMinutes = track.lessons.reduce((acc, l) => acc + l.estimatedMinutes, 0);
  const totalXp = track.lessons.reduce((acc, l) => acc + l.xpReward, 0);

  return (
    <div className="space-y-8 py-2">
      {/* Header */}
      <div className="space-y-4 border-b border-[var(--pro-border)] pb-6">
        <Link
          to="/pro"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Tracks Overview
        </Link>

        <div className="space-y-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--pro-accent)] font-semibold">
            Track Curriculum
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--pro-text)]">
            {track.title}
          </h1>
          <p className="text-sm text-[var(--pro-text-muted)] leading-relaxed max-w-2xl">
            {track.description}
          </p>
        </div>

        {/* Track Meta Stats */}
        <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-mono text-[var(--pro-text-muted)]">
          <span className="flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[var(--pro-text-subtle)]" />
            {track.lessons.length} Modules
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[var(--pro-text-subtle)]" />
            {totalMinutes} min runtime
          </span>
          <span className="flex items-center gap-1.5 text-[var(--pro-accent)]">
            <Sparkles className="w-4 h-4" />
            {totalXp} Total XP
          </span>
          <span className="flex items-center gap-1.5 text-[var(--pro-success)]">
            <CheckCircle2 className="w-4 h-4" />
            {completedCount} / {track.lessons.length} completed
          </span>
        </div>
      </div>

      {/* Lesson Table / List */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-[var(--pro-text-muted)] font-mono">
          Course Modules & Mastery Syllabus
        </h2>

        <div className="border border-[var(--pro-border)] rounded-lg overflow-hidden bg-[var(--pro-bg-secondary)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--pro-bg-tertiary)] border-b border-[var(--pro-border)] text-[var(--pro-text-subtle)] font-mono uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 w-16 text-center">#</th>
                  <th scope="col" className="px-4 py-3">Lesson Title</th>
                  <th scope="col" className="px-4 py-3 w-28">Est. Time</th>
                  <th scope="col" className="px-4 py-3 w-32">Status</th>
                  <th scope="col" className="px-4 py-3 w-32">Mastery Tag</th>
                  <th scope="col" className="px-4 py-3 w-24 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pro-border-subtle)]">
                {track.lessons.map((lesson, idx) => {
                  const item = proProgress[lesson.id];
                  const isCompleted = item?.completed;
                  const isStarted = item?.visited || item?.checkpointPassed;
                  const mastery = getMastery(lesson.id, proProgress);

                  const statusLabel = isCompleted
                    ? 'Complete'
                    : isStarted
                    ? 'In progress'
                    : 'Not started';

                  return (
                    <tr
                      key={lesson.id}
                      id={lesson.id}
                      onClick={() => navigate(`/pro/track/${track.id}/${lesson.id}`)}
                      className="hover:bg-[var(--pro-bg-tertiary)]/70 transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3.5 text-center font-mono text-[var(--pro-text-subtle)]">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[var(--pro-text)] group-hover:text-[var(--pro-accent)] transition-colors">
                        <div className="flex items-center gap-2">
                          <span>{lesson.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[var(--pro-text-muted)]">
                        {lesson.estimatedMinutes} min
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono ${
                            isCompleted
                              ? 'bg-[var(--pro-success-bg)] text-[var(--pro-success)] border border-[var(--pro-success)]/30'
                              : isStarted
                              ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] border border-[var(--pro-accent-muted)]/40'
                              : 'bg-[var(--pro-bg-tertiary)] text-[var(--pro-text-subtle)] border border-[var(--pro-border)]'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : isStarted ? (
                            <Circle className="w-2.5 h-2.5 fill-current" />
                          ) : (
                            <Circle className="w-2.5 h-2.5" />
                          )}
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {mastery === 'mastered' ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-[var(--pro-success-bg)] text-[var(--pro-success)] border border-[var(--pro-success)]/40">
                            Mastered
                          </span>
                        ) : mastery === 'practiced' ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] border border-[var(--pro-accent-muted)]/40">
                            Practiced
                          </span>
                        ) : mastery === 'introduced' ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--pro-bg-tertiary)] text-[var(--pro-text-muted)] border border-[var(--pro-border)]">
                            Introduced
                          </span>
                        ) : (
                          <span className="text-[var(--pro-text-subtle)] font-mono text-[11px]">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="inline-flex items-center text-[var(--pro-text-muted)] group-hover:text-[var(--pro-accent)]">
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
