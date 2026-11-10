import { recordLearning } from '../../lib/learningEvents';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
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
  RotateCcw,
} from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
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

const TokenizerVisualizer = lazy(() => import('../../components/pro/TokenizerVisualizer'));
const NextWordPredictor = lazy(() => import('../../components/pro/NextWordPredictor'));
const TrainAModelLab = lazy(() => import('../../components/pro/TrainAModelLab'));

function LabLoading() {
  return (
    <div className="rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-5 text-xs text-[var(--pro-text-muted)]">
      Loading interactive lab…
    </div>
  );
}

export default function ProLessonPage() {
  const { trackId, lessonId } = useParams<{ trackId: string; lessonId: string }>();
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const { awardXp } = useProgress();

  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedCheckpoint, setSubmittedCheckpoint] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const track = PRO_TRACKS.find((t) => t.id === trackId);
  const lesson = track?.lessons.find((l) => l.id === lessonId);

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

  const handleLabComplete = (labId: string, label: string) => {
    awardXp(`pro-lab-${labId}`, 35, `${label} lab complete`);
  };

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

      {/* Prose Sections */}
      <article className="space-y-12">
        {lesson.sections.map((section, idx) => (
          <section key={section.id} id={section.id} className="space-y-4 scroll-mt-20">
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

            {lesson.id === 'tokenization' && section.id === 'bpe-algorithm' && (
              <Suspense fallback={<LabLoading />}>
                <TokenizerVisualizer onComplete={() => handleLabComplete('tokenizer', 'Tokenizer')} />
              </Suspense>
            )}

            {lesson.id === 'next-token-prediction' && section.id === 'teacher-forcing' && (
              <Suspense fallback={<LabLoading />}>
                <NextWordPredictor onComplete={() => handleLabComplete('next-word', 'Next-word predictor')} />
              </Suspense>
            )}

            {lesson.id === 'bias-from-data' && section.id === 'mitigation-strategies' && (
              <Suspense fallback={<LabLoading />}>
                <TrainAModelLab onComplete={() => handleLabComplete('bias-training', 'Train-a-model')} />
              </Suspense>
            )}
          </section>
        ))}
      </article>

      {/* Checkpoint Section */}
      <section
        id="checkpoint"
        className="scroll-mt-20 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-6 space-y-6"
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
                  <p className="text-sm font-medium text-[var(--pro-text)] leading-snug">
                    {q.prompt}
                  </p>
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
    </div>
  );
}
