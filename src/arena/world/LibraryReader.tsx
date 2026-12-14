// What opens when you use a computer in the Library: a module's video and flashcards.
// They are the same lesson components the module pages use, and finishing one completes
// the same course step, so progress counts in both places. (Books open in LibraryBook.)

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Layers, Play, X } from "lucide-react";
import { useProgress } from "../../context/ProgressContext";
import { MODULES } from "../../data/modules";
import GameFlashcards from "../../components/lesson/GameFlashcards";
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
  coach = false,
}: {
  view: ReaderView;
  onChange: (v: ReaderView) => void;
  onClose: () => void;
  /** The Library walkthrough is on: pulse the apps that still need doing and say what to open. */
  coach?: boolean;
}) {
  const { isStepComplete, completeStep } = useProgress();
  const reduce = !!useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const mod = MODULES.find((m) => m.id === view.id) ?? MODULES[0];
  const index = MODULES.indexOf(mod);
  const done = (step: StudyStep) => isStepComplete(mod.id, step);
  // The computer boots to a desktop with two apps; opening one puts it in a window.
  const [app, setApp] = useState<"cards" | "video" | null>(null);
  const [booting, setBooting] = useState(!reduce);

  useEffect(() => {
    if (!booting) return;
    const t = window.setTimeout(() => setBooting(false), 950);
    return () => window.clearTimeout(t);
  }, [booting]);

  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    boxRef.current?.querySelector("[data-scroll]")?.scrollTo({ top: 0 });
  }, [app, booting]);

  const label = `Computer ${index + 1}: ${mod.title}`;
  const open = (tab: "cards" | "video") => {
    setApp(tab);
    onChange({ kind: "computer", id: mod.id, tab });
  };
  const apps = [
    { tab: "cards" as const, step: "flashcards" as StudyStep, name: "Flashcards", Icon: Layers, blurb: "Learn the terms. Drifters can ask them once you finish" },
    { tab: "video" as const, step: "video" as StudyStep, name: "Video", Icon: Play, blurb: "Watch it and drifters ask harder questions" },
  ];
  const next = apps.find((a) => !done(a.step));

  return (
    <div className="absolute inset-0 z-[90] flex items-center justify-center bg-[#140C08]/75 p-2 sm:p-5">
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={{ scale: 0.94, y: 14, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="pc-wrap"
      >
        <div className="pc-monitor">
          <div className="pc-screen">
            {booting && (
              <div className="pc-boot" aria-hidden="true">
                <p>{label}</p>
                <i />
                <p className="text-xs opacity-70">Starting up</p>
              </div>
            )}

            {app === null ? (
              <div className="pc-desktop" style={{ backgroundImage: `linear-gradient(155deg, ${cover(mod.id)} 0%, #151a26 78%)` }}>
                <p className="mb-1 text-xs font-semibold text-white/70">{label}</p>
                <p className="mb-5 text-lg font-bold text-white">Pick an app</p>
                <div className="pc-icons">
                  {apps.map(({ tab, step, name, Icon, blurb }) => (
                    <button
                      key={tab}
                      type="button"
                      className="pc-icon"
                      onClick={() => open(tab)}
                      data-autofocus={next?.tab === tab ? "" : undefined}
                    >
                      <span className={`pc-icon-art ${coach && next?.tab === tab ? "tut-pulse" : ""}`} style={{ background: step === "video" ? "#E26A5B" : "#F2C94C" }}>
                        <Icon className="h-8 w-8" aria-hidden="true" />
                      </span>
                      <b>
                        {name}
                        {done(step) ? " ✓" : ""}
                      </b>
                      <small>{blurb}</small>
                    </button>
                  ))}
                </div>
                {coach && (
                  <p className="mt-6 max-w-md border-2 border-[#241C18] bg-[#FBF1DE] px-3 py-2 text-sm text-[#241C18]">
                    {next ? `Open ${next.name} to study it. Do both and drifters get tougher questions.` : "Both done. Head outside and put it to the test."}
                  </p>
                )}
              </div>
            ) : (
              <div className="pc-window" role="tabpanel">
                <div className="pc-titlebar">
                  <span className="h-4 w-2" style={{ background: cover(mod.id) }} aria-hidden="true" />
                  {app === "cards" ? "Flashcards" : "Video"} · {mod.title}
                </div>
                <div data-scroll="" key={`${view.id}-${app}`} className="lib-crt lib-read lib-screen min-h-0 flex-1 overflow-y-auto bg-[#EEF5F0] px-4 py-5 sm:px-7 sm:py-6 [&>*]:mx-auto [&>*]:max-w-3xl">
                  <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#1F8549]">
                    {app === "cards" ? "Flashcards: finish the deck and drifters can ask you these terms" : "Video: watch it and drifters can ask harder questions"}
                  </p>
                  {app === "cards" ? (
                    <GameFlashcards key={mod.id} moduleId={mod.id} cards={mod.steps.flashcards.cards} complete={done("flashcards")} onComplete={() => completeStep(mod.id, "flashcards")} />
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
            )}

            <div className="pc-taskbar">
              <button type="button" onClick={() => setApp(null)} aria-pressed={app === null}>
                Desktop
              </button>
              {apps.map(({ tab, step, name }) => (
                <button key={tab} type="button" role="tab" aria-selected={app === tab} onClick={() => open(tab)} className={app === tab ? "!bg-[#3b4760]" : ""}>
                  {name}
                  {done(step) ? " ✓" : ""}
                </button>
              ))}
              <span className="flex-1" />
              <button type="button" data-autofocus={app !== null ? "" : undefined} onClick={onClose} aria-label="Turn it off and return to the room" className="flex items-center gap-1.5">
                <X className="h-3.5 w-3.5" aria-hidden="true" /> Close
              </button>
            </div>
          </div>
          <i className="pc-led" aria-hidden="true" />
        </div>
        <div className="pc-stand" aria-hidden="true" />
        <div className="pc-base" aria-hidden="true" />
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
