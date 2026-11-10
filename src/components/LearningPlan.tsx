import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MODULES, STEP_LABELS, STEP_ORDER, stepId } from "../data/modules";
import {
  LEARNING_UPDATED,
  loadLearningEvents,
  recommendConcept,
} from "../lib/learningEvents";
import { accountStorageKey } from "../lib/accountStorage";
import { useProgress } from "../context/ProgressContext";

export default function LearningPlan() {
  const [events, setEvents] = useState(loadLearningEvents);
  const { completedSteps } = useProgress();
  useEffect(() => {
    const refresh = () => setEvents(loadLearningEvents());
    window.addEventListener(LEARNING_UPDATED, refresh);
    return () => window.removeEventListener(LEARNING_UPDATED, refresh);
  }, []);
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
        <Link to="/challenges">
          <span>03 / Practice with a purpose</span>
          <strong>
            Check a claim. Spot a misconception.{" "}
            <span aria-hidden="true">↗</span>
          </strong>
          <p>Short activities that build the habits behind your scores.</p>
        </Link>
      </div>
    </section>
  );
}
