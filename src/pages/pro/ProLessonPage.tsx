import { recordLearning } from '../../lib/learningEvents';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Award,
  Check,
  Copy,
  FlaskConical,
  RotateCcw,
  Lightbulb,
  ListChecks,
} from 'lucide-react';
import { LESSON_FIGURES } from '../../components/pro/figures';
import { PRO_LESSON_EXTRAS } from '../../data/proLessonExtras';
import { PRO_TRY_IT } from '../../data/proTryIt';
import TryIt from '../../components/pro/TryIt';
import PipTutor from '../../components/lesson/PipTutor';
import { PRO_TRACKS } from '../../data/proTracks';
import { PRO_LAB_TOOLS, proLabToolPath } from '../../data/proLabTools';
import {
  loadProProgress,
  markProLessonVisited,
  markProCheckpointPassed,
  markProLessonComplete,
  getMastery,
  PRO_PROGRESS_UPDATED_EVENT,
  type ProProgressMap,
} from '../../lib/proProgress';
import { useProgress } from '../../context/ProgressContext';
import { useProOutlet } from './ProLayout';

export default function ProLessonPage() {
  const { trackId, lessonId } = useParams<{ trackId: string; lessonId: string }>();
  const { hash } = useLocation();
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const { awardXp } = useProgress();

  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedCheckpoint, setSubmittedCheckpoint] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  // which checkpoint question Pip is helping with, if any
  const [pipQuestion, setPipQuestion] = useState<string | null>(null);

  const track = PRO_TRACKS.find((t) => t.id === trackId);
  const lesson = track?.lessons.find((l) => l.id === lessonId);
  const relatedTool = PRO_LAB_TOOLS.find((tool) => tool.lessonId === lessonId);

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [lessonId, hash]);

  // Lesson index in track
  const currentIdx = track?.lessons.findIndex((l) => l.id === lessonId) ?? -1;
  const prevLesson = currentIdx > 0 ? track?.lessons[currentIdx - 1] : null;
  const nextLesson =
    track && currentIdx >= 0 && currentIdx < track.lessons.length - 1
      ? track.lessons[currentIdx + 1]
      : null;

  // Mark visited on mount & route change
  useEffect(() => {
    if (!lessonId) return;
    const updated = markProLessonVisited(lessonId);
    setProProgress(updated);
    // Reset local quiz state on lesson navigation
    setSelectedAnswers({});
    setSubmittedCheckpoint(false);
    setPipQuestion(null);
  }, [lessonId]);

  // Sync breadcrumbs and outline headings
  useEffect(() => {
    if (!track || !lesson) return;
    setBreadcrumbs([
      { label: 'Promptly Pro', to: '/pro' },
      { label: track.title, to: `/pro/track/${track.id}` },
      { label: lesson.title },
    ]);

    const headings = lesson.sections.map((s) => ({
      id: s.id,
      text: s.heading,
    }));
    headings.push({ id: 'checkpoint', text: 'Knowledge Checkpoint' });
    setOutlineHeadings(headings);
  }, [track, lesson, setBreadcrumbs, setOutlineHeadings]);

  // Listen for storage / progress updates
  useEffect(() => {
    const handleUpdate = () => setProProgress(loadProProgress());
    window.addEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  if (!track || !lesson || !lessonId) {
    return (
      <div className="py-12 text-center space-y-4">
        <h2 className="text-xl font-normal text-[var(--pro-text)]">Lesson Not Found</h2>
        <p className="text-sm text-[var(--pro-text-muted)]">
          The requested lesson does not exist in this track.
        </p>
        <Link
          to="/pro"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--pro-bg-secondary)] border border-[var(--pro-border)] text-xs text-[var(--pro-text)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Tracks
        </Link>
      </div>
    );
  }

  const lessonState = proProgress[lessonId];
  const isCompleted = !!lessonState?.completed;
  const isCheckpointPassed = !!lessonState?.checkpointPassed;
  const mastery = getMastery(lessonId, proProgress);

  const handleCopyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleSelectAnswer = (qId: string, idx: number) => {
    if (submittedCheckpoint && isCheckpointPassed) return;
    setSelectedAnswers((prev) => ({ ...prev, [qId]: idx }));
  };

  const handleSubmitCheckpoint = () => {
    setSubmittedCheckpoint(true);
    // Check if all questions are correct
    lesson.checkpoint.forEach(q => recordLearning({ source: 'lab', concept: track?.id === 'using-ai-responsibly' ? 'ethics' : 'fundamentals', activity: `${lessonId}:${q.id}`, correct: selectedAnswers[q.id] === q.correctIndex }));
    const allCorrect = lesson.checkpoint.every(
      (q) => selectedAnswers[q.id] === q.correctIndex
    );

    if (allCorrect) {
      const updated = markProCheckpointPassed(lessonId);
      setProProgress(updated);
    }
  };

  const handleRetryCheckpoint = () => {
    setSelectedAnswers({});
    setSubmittedCheckpoint(false);
  };

  const handleMarkComplete = () => {
    awardXp(lessonId, lesson.xpReward, lesson.title);
    const updated = markProLessonComplete(lessonId);
    setProProgress(updated);
  };

  const extras = PRO_LESSON_EXTRAS[lessonId];
  const figure = LESSON_FIGURES[lessonId];
  const pipQ = lesson.checkpoint.find((q) => q.id === pipQuestion);

  const checkpointScore = lesson.checkpoint.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="space-y-12 py-2">
      {/* Lesson Header */}
      <header className="space-y-4 border-b border-[var(--pro-border)] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/pro/track/${track.id}`}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {track.title}
          </Link>

          {/* Mastery Tag */}
          <div className="flex items-center gap-2">
            {mastery === 'mastered' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[var(--pro-success-bg)] text-[var(--pro-success)] border border-[var(--pro-success)]/40">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Mastered
              </span>
            ) : mastery === 'practiced' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] border border-[var(--pro-accent-muted)]/40">
                <Award className="w-3.5 h-3.5" />
                Practiced
              </span>
            ) : mastery === 'introduced' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-[var(--pro-bg-secondary)] text-[var(--pro-text-muted)] border border-[var(--pro-border)]">
                Introduced
              </span>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-[var(--pro-text)]">
            {lesson.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--pro-text-muted)] pt-1">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--pro-text-subtle)]" />
              {lesson.estimatedMinutes} min read
            </span>
            <span className="flex items-center gap-1.5 text-[var(--pro-accent)]">
              <Sparkles className="w-3.5 h-3.5" />
              +{lesson.xpReward} XP Reward
            </span>
            {isCompleted && (
              <span className="flex items-center gap-1 text-[var(--pro-success)]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Lesson Completed
              </span>
            )}
          </div>
        </div>
      </header>

      {extras && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <aside className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-accent-bg)] p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--pro-accent)]"><Lightbulb className="h-3.5 w-3.5" aria-hidden="true" /> Why it matters</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text)] sm:text-base">{extras.hook}</p>
          </aside>
          <aside className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--pro-text-subtle)]">Key terms</p>
            <dl className="mt-2 space-y-2 text-sm">
              {extras.terms.map((t) => (
                <div key={t.term}>
                  <dt className="font-semibold text-[var(--pro-text)]">{t.term}</dt>
                  <dd className="text-[var(--pro-text-muted)] leading-relaxed">{t.definition}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      )}

      {/* Prose Sections */}
      <article className="space-y-12">
        {lesson.sections.map((section, idx) => (
          <section key={section.id} id={section.id} className="space-y-4 scroll-mt-[calc(var(--pro-nav-height)+1rem)]">
            <h2 className="text-xl sm:text-2xl font-normal text-[var(--pro-text)] tracking-tight flex items-baseline gap-2.5">
              <span className="text-sm text-[var(--pro-text-subtle)] font-normal">
                {idx + 1}.0
              </span>
              <span>{section.heading}</span>
            </h2>

            <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[var(--pro-text)] font-normal">
              {section.body.split('\n\n').map((paragraph, pIdx) => (
                <p key={pIdx} className="text-[var(--pro-text)] leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>

            {section.codeSnippet && (
              <div className="relative mt-4 group">
                <div className="flex items-center justify-between px-3 py-1.5 bg-[var(--pro-bg-tertiary)] border border-[var(--pro-border)] border-b-0 rounded-t-lg text-xs text-[var(--pro-text-subtle)]">
                  <span>{section.codeSnippet.language.toUpperCase()}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(section.id, section.codeSnippet!.code)}
                    className="flex items-center gap-1 text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] transition-colors p-1"
                    title="Copy code"
                  >
                    {copiedCodeId === section.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--pro-success)]" />
                        <span className="text-[11px] text-[var(--pro-success)]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="text-[11px]">Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="pro-code-block overflow-x-auto rounded-b-lg border border-[var(--pro-border)] bg-[var(--pro-code-bg)] p-4 text-xs sm:text-sm font-mono text-[var(--pro-text)] leading-relaxed">
                  <code>{section.codeSnippet.code}</code>
                </pre>
              </div>
            )}

            {figure?.sectionId === section.id && (
              <Suspense fallback={<div role="status" className="h-40 animate-pulse rounded-2xl border border-[var(--pro-border)] bg-[var(--pro-surface)]"><span className="sr-only">Loading interactive figure…</span></div>}>
                <figure.Figure />
              </Suspense>
            )}
            {figure?.sectionId === section.id && PRO_TRY_IT[lessonId] && <TryIt key={lessonId} data={PRO_TRY_IT[lessonId]} />}

            {relatedTool?.sectionId === section.id && (
              <Link to={proLabToolPath(relatedTool.id)} className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-accent-bg)] px-4 py-3 text-sm font-semibold text-[var(--pro-accent)] hover:border-[var(--pro-accent-muted)]">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Open {relatedTool.label} in the Lab <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </section>
        ))}
      </article>

      {extras && (
        <section aria-labelledby="takeaways" className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-6">
          <h2 id="takeaways" className="flex items-center gap-2 text-lg font-normal text-[var(--pro-text)]"><ListChecks className="h-4 w-4 text-[var(--pro-accent)]" aria-hidden="true" /> Key takeaways</h2>
          <ol className="mt-4 space-y-3">
            {extras.takeaways.map((t, i) => (
              <li key={t} className="flex items-start gap-3 text-sm leading-relaxed text-[var(--pro-text)]">
                <span className="w-5 shrink-0 text-sm font-semibold tabular-nums text-[var(--pro-accent)]">{i + 1}.</span>
                {t}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Checkpoint Section */}
      <section
        id="checkpoint"
        className="scroll-mt-[calc(var(--pro-nav-height)+1rem)] rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--pro-border-subtle)] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[var(--pro-accent)]" />
              <h2 className="text-lg font-normal text-[var(--pro-text)]">
                Knowledge Checkpoint
              </h2>
            </div>
            <p className="text-xs text-[var(--pro-text-muted)] mt-1">
              Verify your comprehension of the core mechanisms covered in this module.
            </p>
          </div>

          {isCheckpointPassed && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[var(--pro-success-bg)] text-[var(--pro-success)] border border-[var(--pro-success)]/40 self-start">
              <CheckCircle2 className="w-3.5 h-3.5" /> Checkpoint Passed
            </span>
          )}
        </div>

        {/* Checkpoint Questions */}
        <div className="space-y-6">
          {lesson.checkpoint.map((q, qIdx) => {
            const chosen = selectedAnswers[q.id];
            const isCorrect = chosen === q.correctIndex;

            return (
              <div key={q.id} className="space-y-3 pt-2">
                <div className="flex items-start gap-2">
                  <span className="text-xs font-bold text-[var(--pro-accent)] mt-0.5">
                    Q{qIdx + 1}.
                  </span>
                  <p className="flex-1 text-sm font-medium text-[var(--pro-text)] leading-snug">
                    {q.prompt}
                  </p>
                  {!submittedCheckpoint && (
                    <button
                      type="button"
                      onClick={() => setPipQuestion(q.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--pro-border)] px-2.5 py-1 text-xs font-medium text-[var(--pro-text-muted)] hover:border-[var(--pro-accent)] hover:text-[var(--pro-text)]"
                    >
                      <img src="/jollypip.png" alt="" className="h-4 w-4 object-contain" /> Ask Pip
                    </button>
                  )}
                </div>

                <div className="space-y-2 pl-6">
                  {q.choices.map((choice, cIdx) => {
                    const isSelected = chosen === cIdx;
                    let optionStyle =
                      'border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]/50 text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] hover:border-[var(--pro-border-subtle)]';

                    if (submittedCheckpoint) {
                      if (cIdx === q.correctIndex) {
                        optionStyle =
                          'border-[var(--pro-success)]/60 bg-[var(--pro-success-bg)] text-[var(--pro-text)] font-medium';
                      } else if (isSelected && !isCorrect) {
                        optionStyle =
                          'border-red-500/50 bg-red-950/20 text-red-200';
                      }
                    } else if (isSelected) {
                      optionStyle =
                        'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-text)] font-medium';
                    }

                    return (
                      <label
                        key={cIdx}
                        className={`flex items-start gap-3 p-3 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors ${optionStyle}`}
                      >
                        <input
                          type="radio"
                          name={`checkpoint-${q.id}`}
                          value={cIdx}
                          checked={isSelected}
                          onChange={() => handleSelectAnswer(q.id, cIdx)}
                          className="mt-0.5 text-[var(--pro-accent)] focus:ring-[var(--pro-accent)] bg-[var(--pro-bg)] border-[var(--pro-border)]"
                        />
                        <span className="flex-1 leading-relaxed">{choice}</span>
                      </label>
                    );
                  })}
                </div>

                {submittedCheckpoint && (
                  <div
                    className={`ml-6 p-3 rounded-md text-xs leading-relaxed border ${
                      isCorrect
                        ? 'border-[var(--pro-success)]/30 bg-[var(--pro-success-bg)] text-[var(--pro-text)]'
                        : 'border-[var(--pro-warning)]/30 bg-[var(--pro-warning-bg)] text-[var(--pro-text)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold mb-1">
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--pro-success)]" />
                          <span className="text-[var(--pro-success)]">Correct</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3.5 h-3.5 text-[var(--pro-warning)]" />
                          <span className="text-[var(--pro-warning)]">
                            Explanation (Target Answer: {q.choices[q.correctIndex]})
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[var(--pro-text-muted)]">{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Checkpoint Action Bar */}
        <div className="pt-4 border-t border-[var(--pro-border-subtle)] flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[var(--pro-text-subtle)]">
            {submittedCheckpoint ? (
              <span>
                Score: {checkpointScore} / {lesson.checkpoint.length}{' '}
                {checkpointScore === lesson.checkpoint.length ? '— Passed!' : '— Review answers above'}
              </span>
            ) : (
              <span>Select an answer for each question</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {submittedCheckpoint && !isCheckpointPassed && (
              <button
                type="button"
                onClick={handleRetryCheckpoint}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] hover:bg-[var(--pro-bg-tertiary)] border border-[var(--pro-border)] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry Quiz</span>
              </button>
            )}

            {!submittedCheckpoint && (
              <button
                type="button"
                onClick={handleSubmitCheckpoint}
                disabled={Object.keys(selectedAnswers).length < lesson.checkpoint.length}
                className="px-4 py-1.5 rounded-md text-xs font-semibold bg-[var(--pro-accent)] text-black hover:bg-[var(--pro-accent)]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Submit Checkpoint
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Completion & Navigation Footer */}
      <div className="pt-6 border-t border-[var(--pro-border)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)]">
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-[var(--pro-text)]">
              {isCompleted ? 'Module Completed' : 'Finish & Claim Experience'}
            </h3>
            <p className="text-xs text-[var(--pro-text-muted)]">
              {isCompleted
                ? `You have earned ${lesson.xpReward} XP for mastering this engineering specification.`
                : `Mark this module as complete to earn ${lesson.xpReward} XP and update your mastery profile.`}
            </p>
          </div>

          <button
            type="button"
            onClick={handleMarkComplete}
            disabled={isCompleted}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2 rounded-md text-xs font-semibold transition-all shadow-xs ${
              isCompleted
                ? 'bg-[var(--pro-success-bg)] text-[var(--pro-success)] border border-[var(--pro-success)]/40 cursor-default'
                : 'bg-[var(--pro-accent)] text-black hover:bg-[var(--pro-accent)]/90 cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
          </button>
        </div>

        {/* Previous / Next Lesson Links */}
        <div className="flex items-center justify-between gap-4 pt-2">
          {prevLesson ? (
            <Link
              to={`/pro/track/${track.id}/${prevLesson.id}`}
              className="flex items-center gap-2 text-xs text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] p-2 rounded-md hover:bg-[var(--pro-bg-secondary)] border border-transparent hover:border-[var(--pro-border)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Previous:</span>
              <span className="font-semibold truncate max-w-[150px]">{prevLesson.title}</span>
            </Link>
          ) : (
            <div />
          )}

          {nextLesson ? (
            <Link
              to={`/pro/track/${track.id}/${nextLesson.id}`}
              className="flex items-center gap-2 text-xs text-[var(--pro-accent)] hover:underline p-2 rounded-md hover:bg-[var(--pro-bg-secondary)] border border-transparent hover:border-[var(--pro-border)] transition-colors"
            >
              <span className="hidden sm:inline">Next:</span>
              <span className="font-semibold truncate max-w-[150px]">{nextLesson.title}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              to={`/pro/track/${track.id}`}
              className="flex items-center gap-2 text-xs text-[var(--pro-accent)] hover:underline p-2"
            >
              <span>Back to Track Overview</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Pip helps with one checkpoint question at a time, without giving the answer */}
      {pipQ && !submittedCheckpoint && (
        <div className="fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-5 sm:w-[360px]">
          <div className="h-[480px] shadow-2xl">
            <PipTutor
              key={pipQ.id}
              moduleId={lessonId}
              questionId={pipQ.id}
              question={{ prompt: pipQ.prompt, choices: pipQ.choices }}
              choiceIndex={selectedAnswers[pipQ.id]}
              onClose={() => setPipQuestion(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
