import { useEffect, useRef, useState } from "react";
import { learningTask, type LearningResult } from "../lib/learningAi";
import { recordLearning } from "../lib/learningEvents";
export default function PromptWorkbench() {
  const [prompt, setPrompt] = useState("Help me understand neural networks.");
  const [result, setResult] = useState<LearningResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [temperature, setTemperature] = useState(1.2);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const run = async (task: "prompt-review" | "compare") => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const value = await learningTask(
        { task, prompt, ...(task === "compare" ? { temperature } : {}) },
        abort.signal,
      );
      if (!abort.signal.aborted) {
        setResult(value);
        recordLearning({
          source: "lab",
          concept: "tools",
          activity:
            task === "compare" ? "response-comparison" : "prompt-review",
          correct: null,
        });
      }
    } catch (e) {
      if (!abort.signal.aborted)
        setError(
          e instanceof Error ? e.message : "The review didn’t finish. Try again.",
        );
    } finally {
      if (!abort.signal.aborted) setBusy(false);
    }
  };
  return (
    <section
      className="prompt-workbench"
      aria-labelledby="prompt-workbench-title"
    >
      <div>
        <span className="learning-kicker">A small experiment</span>
        <h2 id="prompt-workbench-title">Make your prompt more specific.</h2>
        <p>
          Give the model a clear goal, useful context, constraints, and a
          format. Inspect a revision before trying it.
        </p>
        <ul>
          <li>What do you want to understand?</li>
          <li>What does the model need to know?</li>
          <li>What should the answer look like?</li>
        </ul>
      </div>
      <div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run("prompt-review");
          }}
        >
          <label htmlFor="workbench-prompt">Your prompt</label>
          <textarea
            id="workbench-prompt"
            required
            maxLength={600}
            rows={3}
            value={prompt}
            onChange={(e) => {
              controller.current?.abort();
              setBusy(false);
              setResult(null);
              setError("");
              setPrompt(e.target.value);
            }}
          />
          <button type="submit" disabled={busy}>
            {busy ? "Working on your prompt…" : "Review this prompt ↗"}
          </button>
          <small>
            This sends your prompt to Groq. Keep personal information out.
          </small>
        </form>
        <details className="workbench-comparison">
          <summary>Compare two real answers</summary>
          <p>
            The same prompt, sent twice. The first answer uses temperature 0.2.
          </p>
          <label htmlFor="comparison-temperature">
            Second answer temperature · {temperature.toFixed(1)}
          </label>
          <input
            id="comparison-temperature"
            type="range"
            min="0.4"
            max="1.6"
            step="0.2"
            value={temperature}
            disabled={busy}
            onChange={(e) => setTemperature(Number(e.target.value))}
          />
          <small>
            Higher temperature can increase variation. It does not guarantee
            creativity or accuracy.
          </small>
          <button
            type="button"
            disabled={busy || !prompt.trim()}
            onClick={() => void run("compare")}
          >
            {busy ? "Working…" : "Generate both answers ↗"}
          </button>
        </details>
        {error && <p role="alert">{error}</p>}
        {result?.comparison ? (
          <div
            className="workbench-result"
            role="region"
            aria-label="Generated answer comparison"
          >
            <span>Two independent model calls · the same prompt</span>
            <div className="workbench-answers">
              <article>
                <h3>Temperature 0.2</h3>
                <p>{result.comparison.low}</p>
              </article>
              <article>
                <h3>Temperature {result.comparison.temperature.toFixed(1)}</h3>
                <p>{result.comparison.high}</p>
              </article>
            </div>
            <small>
              Both answers are AI-generated. Check important claims against
              reliable sources.
            </small>
          </div>
        ) : (
          result && (
            <div className="workbench-result">
              <span>{result.focus}</span>
              <p>{result.text}</p>
              <h3>A revision to inspect</h3>
              <blockquote>{result.detail}</blockquote>
              <button
                type="button"
                onClick={() => {
                  setPrompt(result.detail);
                  setResult(null);
                }}
              >
                Try this revision
              </button>
            </div>
          )
        )}
      </div>
    </section>
  );
}
