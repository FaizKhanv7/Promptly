import { useEffect, useRef, useState } from "react";
import { learnerForPip } from "../../lib/learner";
import { loadLearner } from "../../lib/useLearner";
import { learningTask, type LearningResult } from "../../lib/learningAi";
import { getSource } from "../../data/sources";
import type { LearningTask } from "../../lib/learningContract";

export default function LessonAssist({
  moduleId,
  sectionId,
  questionId,
  choiceIndex,
  reviewed,
}: {
  moduleId: string;
  sectionId?: string;
  questionId?: string;
  choiceIndex?: number;
  reviewed: string;
}) {
  const [result, setResult] = useState<LearningResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [local, setLocal] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const actions: { task: LearningTask; label: string }[] = questionId
    ? [{ task: "feedback", label: "Help me understand this choice" }]
    : [
        { task: "simplify", label: "Explain simply" },
        { task: "example", label: "Show an example" },
        { task: "deeper", label: "Go deeper" },
      ];
  const run = async (task: LearningTask, label: string) => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setBusy(label);
    setError("");
    setLocal(false);
    try {
      // Explanations of a section use the learner's interests and style;
      // answer feedback stays the same for everyone.
      const learner = task === "feedback" ? undefined : learnerForPip(loadLearner());
      const value = await learningTask(
        { task, moduleId, sectionId, questionId, choiceIndex, ...(learner ? { learner } : {}) },
        abort.signal,
      );
      if (!abort.signal.aborted) setResult(value);
    } catch (e) {
      if (!abort.signal.aborted)
        setError(
          e instanceof Error ? e.message : "This explanation could not load.",
        );
    } finally {
      if (!abort.signal.aborted) setBusy(null);
    }
  };
  return (
    <div className="lesson-assist">
      <div className="lesson-assist-actions" aria-label="Explore this concept">
        {actions.map((a) => (
          <button
            type="button"
            key={a.task}
            disabled={busy !== null}
            onClick={() => void run(a.task, a.label)}
          >
            {a.label}
            <span aria-hidden="true"> ↗</span>
          </button>
        ))}
      </div>
      {busy && (
        <div className="lesson-assist-skeleton" role="status" aria-label={busy}>
          <span />
          <span />
        </div>
      )}
      {error && (
        <div className="lesson-assist-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setLocal(true);
              setResult(null);
              setError("");
            }}
          >
            Read the reviewed takeaway
          </button>
        </div>
      )}
      {(result || local) && !busy && (
        <div
          className="lesson-assist-result"
          role="region"
          aria-label="Concept explanation"
        >
          <div>
            <span>
              {local
                ? "Reviewed lesson takeaway"
                : "AI explanation · grounded in this lesson"}
            </span>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setLocal(false);
              }}
              aria-label="Close explanation"
            >
              ×
            </button>
          </div>
          <p>{local ? reviewed : result?.text}</p>
          {result?.detail && <p>{result.detail}</p>}
          {result?.sourceIds.map((id) => {
            const source = getSource(id);
            return source ? (
              <a key={id} href={source.url} target="_blank" rel="noreferrer">
                {source.title} ↗
              </a>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
