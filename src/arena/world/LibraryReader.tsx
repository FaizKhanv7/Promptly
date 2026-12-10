// What opens when you use a computer in the Library: a module's video and flashcards.
// They are the same lesson components the module pages use, and finishing one completes
// the same course step, so progress counts in both places. (Books open in LibraryBook.)

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useProgress } from "../../context/ProgressContext";
import { MODULES } from "../../data/modules";
import FlashcardsStep from "../../components/lesson/FlashcardsStep";
import VideoStep from "../../components/lesson/VideoStep";
import { STUDY_TOTAL, type Learned, type StudyStep } from "../lib/knowledge";

/** One cover colour per module, dark enough for cream lettering (the bookcases and monitors use the same). */
export const COVER: Record<string, string> = {
  fundamentals: "#2F5E9E",
  tools: "#A04E1C",
  ethics: "#6A4391",
  "real-world": "#246F50",
  creativity: "#A23A5E",
  future: "#1F6E79",
  sustainability: "#566F22",
};
export const cover = (id: string) => COVER[id] ?? "#4A3A30";
const SHORT: Record<string, string> = {
  fundamentals: "Fundamentals",
  tools: "Tools",
  ethics: "Ethics",
  "real-world": "Real World",
  creativity: "Creativity",
  future: "The Future",
  sustainability: "Sustainability",
};
/** A module's name short enough for a label over a bookcase. */
export const shortTitle = (id: string) =>
  SHORT[id] ?? MODULES.find((m) => m.id === id)?.title ?? id;

export type ReaderView = {
  kind: "computer";
  id: string;
  tab: "video" | "cards";
};

export default function LibraryReader({
  view,
  onChange,
  onClose,
}: {
  view: ReaderView;
  onChange: (v: ReaderView) => void;
  onClose: () => void;
}) {
  const { isStepComplete, completeStep } = useProgress();
  const boxRef = useRef<HTMLDivElement>(null);
  const mod = MODULES.find((m) => m.id === view.id) ?? MODULES[0];
  const index = MODULES.indexOf(mod);
  const done = (step: StudyStep) => isStepComplete(mod.id, step);

  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    boxRef.current?.querySelector("[data-scroll]")?.scrollTo({ top: 0 });
  }, [view.kind, view.id]);

  const label = `Computer ${index + 1}: ${mod.title}`;

  return (
    <div className="absolute inset-0 z-[90] flex items-center justify-center bg-[#140C08]/70 p-2 sm:p-5">
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={{ scale: 0.94, y: 14, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="flex h-full w-full max-w-4xl flex-col border-2 border-[#241C18] bg-[#EFE4D2]"
      >
        <div className="flex flex-wrap items-center gap-3 border-b-2 border-[#241C18] bg-[#4A3226] px-4 py-2.5 text-[#FBF1DE]">
          <span
            className="h-6 w-2.5"
            style={{ background: cover(mod.id) }}
            aria-hidden="true"
          />
          <p className="min-w-0 flex-1 truncate text-sm font-bold">{label}</p>
          <div
            className="flex gap-1.5"
            role="tablist"
            aria-label={`${mod.title} computer`}
          >
            {(["cards", "video"] as const).map((tab) => {
              const step: StudyStep = tab === "cards" ? "flashcards" : "video";
              const on = view.tab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() =>
                    onChange({ kind: "computer", id: mod.id, tab })
                  }
                  className={`border-2 border-[#FBF1DE] px-3 py-1 text-sm font-bold ${on ? "bg-[#FBF1DE] text-[#241C18]" : "text-[#FBF1DE] hover:bg-[#6B4A39]"}`}
                >
                  {tab === "cards" ? "Flashcards" : "Video"}
                  {done(step) ? " ✓" : ""}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            data-autofocus=""
            onClick={onClose}
            aria-label="Put it back and return to the room"
            className="flex h-9 items-center gap-1.5 border-2 border-[#FBF1DE] px-2.5 text-sm font-bold hover:bg-[#6B4A39]"
          >
            <X className="h-4 w-4" aria-hidden="true" /> Close
          </button>
        </div>

        <div
          data-scroll=""
          className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-6"
        >
          <div
            key={`${view.id}-${view.tab}`}
            className="lib-crt lib-read lib-screen mx-auto max-w-3xl border-[12px] border-[#2B2F3A] bg-[#EEF5F0] px-4 py-5 sm:px-7 sm:py-6"
            role="tabpanel"
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#1F8549]">
              {view.tab === "cards"
                ? "Flashcards: finish the deck and drifters can ask you these terms"
                : "Video: watch it and drifters can ask harder questions"}
            </p>
            {view.tab === "cards" ? (
              <FlashcardsStep
                key={mod.id}
                cards={mod.steps.flashcards.cards}
                complete={done("flashcards")}
                onComplete={() => completeStep(mod.id, "flashcards")}
              />
            ) : (
              <VideoStep
                title={mod.steps.video.title}
                embedUrl={mod.steps.video.embedUrl}
                description={mod.steps.video.description}
                complete={done("video")}
                onComplete={() => completeStep(mod.id, "video")}
              />
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/** What's studied as 21 cells, three per module (book, flashcards, video), coloured with that module's cover. */
export function StudyMeter({
  learned,
  count,
}: {
  learned: Learned;
  count: number;
}) {
  return (
    <div
      className="flex items-center gap-2.5"
      role="img"
      aria-label={`Studied ${count} of ${STUDY_TOTAL}`}
    >
      <span className="text-sm font-bold text-[#F2C94C]">
        Studied {count}/{STUDY_TOTAL}
      </span>
      <span className="flex gap-1" aria-hidden="true">
        {MODULES.map((m) => (
          <span
            key={m.id}
            className="flex gap-px border border-[#FBF1DE]/40 p-px"
          >
            {(["article", "flashcards", "video"] as const).map((s) => (
              <span
                key={s}
                className="h-3 w-2"
                style={{
                  background: learned[m.id]?.[s] ? cover(m.id) : "#2A1C15",
                }}
              />
            ))}
          </span>
        ))}
      </span>
    </div>
  );
}
