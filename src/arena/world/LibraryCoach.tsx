// The Library walkthrough's on-screen guidance: a banner that says what to do next (with a button that walks you there), and a marker that
// points at the thing to use. The book and the computer have their own hints inside them.

import { TUTORIAL_STEPS } from './libraryTutorial';

/** Dots for the four steps, the current one filled. */
export function StepDots({ at }: { at: number }) {
  return (
    <ol className="tut-dots" aria-label={`Step ${at + 1} of ${TUTORIAL_STEPS.length}`}>
      {TUTORIAL_STEPS.map((s, i) => (
        <li key={s} className={i < at ? 'is-done' : i === at ? 'is-now' : ''} aria-current={i === at ? 'step' : undefined}>
          <span>{i + 1}</span>
          <em>{s}</em>
        </li>
      ))}
    </ol>
  );
}

export function LibraryBanner({ at, title, text, onGo, goLabel, onSkip }: { at: number; title: string; text: string; onGo: () => void; goLabel: string; onSkip: () => void }) {
  return (
    <section role="region" aria-label="Library tutorial" className="tut-banner keep-white">
      <StepDots at={at} />
      <p className="tut-title">{title}</p>
      <p className="tut-text">{text}</p>
      <div className="tut-actions">
        <button type="button" className="tut-btn tut-btn-go" onClick={onGo}>
          {goLabel}
        </button>
        <button type="button" className="tut-btn" onClick={onSkip}>
          Skip tutorial
        </button>
      </div>
    </section>
  );
}

/** A pulsing frame and a bouncing arrow over a piece of the room, in the room's own pixels. */
export function TargetMarker({ left, top, width, height, label }: { left: number; top: number; width: number; height: number; label: string }) {
  return (
    <div className="tut-target pointer-events-none absolute z-[58]" style={{ left, top, width, height }} aria-hidden="true">
      <span className="tut-ring" />
      <span className="tut-arrow">
        <b>{label}</b>
        <i />
      </span>
    </div>
  );
}
