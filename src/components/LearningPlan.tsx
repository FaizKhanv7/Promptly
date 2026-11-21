import { Link } from "react-router-dom";
import { MODULES, STEP_LABELS, STEP_ORDER, stepId } from "../data/modules";
import { recommendConcept, type LearningEvent } from "../lib/learningEvents";
import { accountStorageKey } from "../lib/accountStorage";
import { useProgress } from "../context/ProgressContext";

export default function LearningPlan({ events }: { events: LearningEvent[] }) {
  const { completedSteps } = useProgress();
  const suggestion = recommendConcept(events);
  const current = MODULES.find((m) =>
    STEP_ORDER.some((step) => !completedSteps.has(stepId(m.id, step))),
  );
  const step = current
    ? STEP_ORDER.find((s) => !completedSteps.has(stepId(current.id, s)))!
    : "article";
  let last: { moduleId: string; step: string } | null = null;
  try {
    last = JSON.parse(
      localStorage.getItem(accountStorageKey("promptly-last-lesson")) || "null",
    );
  } catch {
    /* No current lesson yet. */
  }
  const module = MODULES.find((m) => m.id === last?.moduleId) ?? current;
  const resumeStep =
    last && STEP_ORDER.includes(last.step as typeof step)
      ? (last.step as typeof step)
      : step;
  return (
    <section className="learning-plan" aria-label="Your next steps">
      <div className="learning-plan-intro">
        <span>Your next move</span>
        <h2>
          A little direction.
          <br />
          Room to explore.
        </h2>
        <p>
          {events.some((e) => e.correct !== null)
            ? "Suggestions based on the checks you have tried across lessons and practice."
            : "Start with one idea. As you try checks and experiments, your next steps will become more personal."}
        </p>
      </div>
      <div className="learning-plan-actions">
        <Link
          to={
            module ? `/modules/${module.id}?step=${resumeStep}` : "/challenges"
          }
        >
          <span>
            01 /{" "}
            {last
              ? "Pick up where you left off"
              : current
                ? "Start here"
                : "Keep practicing"}
          </span>
          <strong>
            {module?.title || "Try a new challenge"}{" "}
            <span aria-hidden="true">↗</span>
          </strong>
          <p>
            {module
              ? STEP_LABELS[resumeStep]
              : "Put your knowledge into practice."}
          </p>
        </Link>
        {suggestion ? (
          <Link to={`/modules/${suggestion.concept}`}>
            <span>02 / Recommended review</span>
            <strong>
              {MODULES.find((m) => m.id === suggestion.concept)?.title}{" "}
              <span aria-hidden="true">↗</span>
            </strong>
            <p>{suggestion.reason}</p>
          </Link>
        ) : (
          <Link to="/tour">
            <span>02 / A cinematic journey</span>
            <strong>
              Follow your question through AI <span aria-hidden="true">↗</span>
            </strong>
            <p>
              Follow a question through tokens, context, and generation in a
              continuous 94-second film.
            </p>
          </Link>
        )}
        <Link to="/blasts">
          <span>03 / Quick review</span>
          <strong>
            Watch a Blast{" "}
            <span aria-hidden="true">↗</span>
          </strong>
          <p>Short videos with a quick quiz, for a few minutes of review.</p>
        </Link>
      </div>
    </section>
  );
}
