import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { useFullscreen } from "../components/tour/useFullscreen";
import { useReducedMotion } from "framer-motion";
import { decode, encode } from "gpt-tokenizer";
import {
  CHAPTERS,
  CINEMA_DURATION,
  FLIGHTS,
  LAST_CHAPTER,
  TOKEN_LIMIT,
  buildCues,
  captionAt,
  cardOpacity,
  cinemaChapter,
  smooth,
  typedCount,
  gateFor,
  watchedWholeCinema,
  type CinemaClock,
} from "../components/tour/film/timeline";
import { wordLimit } from "../components/tour/film/layout";
import { createFilmAudio, type FilmAudio } from "../components/tour/film/audio/engine";
import { createBrainSound, type BrainSound } from "../components/tour/film/audio/brainSound";
import {
  REVIEWED_ANSWER,
  REVIEWED_PROMPT,
} from "../components/tour/reviewedExample";
import { useProgress } from "../context/ProgressContext";
import { learningTask, type LearningResult } from "../lib/learningAi";
import { accountStorageKey } from "../lib/accountStorage";
import { recordLearning } from "../lib/learningEvents";
import { prefersReducedMotion } from "../lib/motion";
import { useLookAround } from "../components/tour/useLookAround";
import { useInVr, useVrAvailable, vrStore } from "../components/tour/film/vr";
import { newExplore, type Explore } from "../components/tour/film/explore";
import "../components/tour/cinema.css";

const World = lazy(() => import("../components/tour/film/FilmWorld"));
const TOUR_XP_AWARD_ID = "ai-tour-complete";
// Before the tour starts, the world shows only particles: its words and
// tokens belong to the question the viewer is about to type.
const NO_TOKENS: { id: number; text: string }[] = [];
const NO_WORDS: string[] = [];
// How busy the network sounds at each stop: attention and the layers crackle most.
const ACTIVITY = [0.1, 0.2, 0.45, 0.4, 0.85, 0.95, 0.6, 0.7, 0.25];
/** How long the dive into the model takes, in milliseconds. */
const ENTRY_MS = 2200;
const SAVE = "promptly-cinema-v4";
const FINALE_AT = CHAPTERS[LAST_CHAPTER].at + 9;

function loadCinema() {
  try {
    const value = JSON.parse(
      localStorage.getItem(accountStorageKey(SAVE)) || "null",
    );
    if (
      value &&
      typeof value.prompt === "string" &&
      value.prompt.length <= 600 &&
      Number.isFinite(value.time) &&
      value.time >= 0 &&
      value.time < CINEMA_DURATION - 1 &&
      Array.isArray(value.seen)
    )
      return {
        prompt: value.prompt as string,
        time: value.time as number,
        reached: Math.min(
          CINEMA_DURATION,
          Math.max(value.time as number, Number.isFinite(value.reached) ? (value.reached as number) : 0),
        ),
        seen: value.seen.filter(
          (n: unknown) =>
            Number.isInteger(n) && Number(n) >= 0 && Number(n) <= LAST_CHAPTER,
        ) as number[],
      };
  } catch {
    /* The film also works without local storage. */
  }
  return { prompt: REVIEWED_PROMPT, time: 0, reached: 0, seen: [] as number[] };
}

function Glyph({
  kind,
}: {
  kind: "play" | "pause" | "back" | "next" | "sound" | "muted" | "vr" | "expand" | "shrink";
}) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {kind === "expand" || kind === "shrink" ? (
        <path
          d={kind === "expand" ? "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" : "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : kind === "vr" ? (
        <path
          d="M3 8.5A2.5 2.5 0 0 1 5.5 6h13A2.5 2.5 0 0 1 21 8.5v6a2.5 2.5 0 0 1-2.5 2.5h-3l-2-2.5h-3l-2 2.5h-3A2.5 2.5 0 0 1 3 14.5v-6Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ) : kind === "play" ? (
        <path d="m8 5 10 7-10 7V5Z" fill="currentColor" />
      ) : kind === "pause" ? (
        <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.5" />
      ) : kind === "sound" || kind === "muted" ? (
        <>
          <path d="m4 9 4 0 5-4v14l-5-4H4V9Z" stroke="currentColor" strokeWidth="1.4" />
          <path
            d={kind === "sound" ? "M17 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" : "m17 9 5 6m0-6-5 6"}
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      ) : (
        <path
          d={kind === "back" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function StillFallback() {
  return (
    <div className="cinema-fallback" aria-hidden="true">
      {Array.from({ length: 160 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${20 + ((i * 73) % 60)}%`,
            top: `${12 + ((i * 29) % 64)}%`,
            opacity: 0.12 + (i % 6) * 0.09,
            transform: `scale(${0.4 + (i % 5) * 0.3})`,
          }}
        />
      ))}
    </div>
  );
}

class FilmBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <StillFallback /> : this.props.children;
  }
}

const formatTime = (time: number) =>
  `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
const TOTAL = formatTime(CINEMA_DURATION);
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(target.closest("input, textarea, select, button, a, summary, [contenteditable]"));

export default function AiTour() {
  const [saved] = useState(loadCinema);
  const clock = useRef<CinemaClock>({
    time: saved.time,
    chapter: cinemaChapter(saved.time),
    playing: false,
    jump: true,
  });
  const watched = useRef(new Set(saved.seen));
  // The furthest point the viewer has watched to. They can go back over what
  // they've seen, but never jump ahead of it: the tour has to be watched.
  const reached = useRef(saved.reached);
  const [reachedChapter, setReachedChapter] = useState(cinemaChapter(saved.reached));
  const markReached = (time: number) => {
    if (time <= reached.current) return;
    reached.current = time;
    const index = time >= CINEMA_DURATION ? CHAPTERS.length : cinemaChapter(time);
    setReachedChapter((current) => (current === index ? current : index));
  };
  const resetReached = () => {
    reached.current = 0;
    setReachedChapter(0);
  };
  // Flying between places: the world moves the camera, this page runs the clock.
  const explore = useRef<Explore>(newExplore());
  const guide = useRef<HTMLDivElement>(null);
  const [travelTo, setTravelTo] = useState<number | null>(null);
  const [chapter, setChapter] = useState(clock.current.chapter);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [prompt, setPrompt] = useState(saved.prompt);
  // Empty until the viewer types: the tour only follows a question they asked.
  const [draft, setDraft] = useState("");
  const [again, setAgain] = useState("");
  const [result, setResult] = useState<LearningResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Starts from the device and site motion settings; the tour's own button
  // then has the final say for this page.
  const [motionChoice, setMotionChoice] = useState<"full" | "gentle" | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [caption, setCaption] = useState("");
  const [finale, setFinale] = useState(false);
  const [idle, setIdle] = useState(false);
  const [seekTick, setSeekTick] = useState(0);
  const [compact, setCompact] = useState(() => window.innerWidth < 768);
  const prefersCalm = Boolean(useReducedMotion()) || prefersReducedMotion();
  const quietMotion = motionChoice ? motionChoice === "gentle" : prefersCalm;
  const reduced = quietMotion;

  const controller = useRef<AbortController | null>(null);
  const audio = useRef<FilmAudio | null>(null);
  const brain = useRef<BrainSound | null>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const timeLabel = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const coldOpen = useRef<HTMLDivElement>(null);
  const typedText = useRef<HTMLSpanElement>(null);
  const { awardXp } = useProgress();
  const award = useRef(awardXp);
  award.current = awardXp;
  const currentPrompt = useRef(prompt);
  currentPrompt.current = prompt;

  const reviewed = prompt === REVIEWED_PROMPT;
  const answer =
    result?.text ||
    (reviewed
      ? REVIEWED_ANSWER
      : "A response is built by adding a token, using the expanded context, and predicting again.");
  const tokenIds = useMemo(() => encode(prompt), [prompt]);
  const tokens = useMemo(
    () => tokenIds.slice(0, TOKEN_LIMIT).map((id) => ({ id, text: decode([id]) })),
    [tokenIds],
  );
  const words = useMemo(
    () => answer.split(/\s+/).filter(Boolean).slice(0, wordLimit(compact)),
    [answer, compact],
  );
  const typed = useMemo(() => {
    const text = prompt.replace(/\s+/g, " ").trim();
    return text.length > 84 ? `${text.slice(0, 83)}…` : text;
  }, [prompt]);
  const cues = useMemo(
    () =>
      buildCues({
        tokenIds: tokens.map((t) => t.id),
        wordCount: words.length,
        typedChars: typed.length,
      }),
    [tokens, words.length, typed.length],
  );
  const copy = CHAPTERS[chapter];

  const [webgl] = useState(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      return Boolean(gl);
    } catch {
      return false;
    }
  });

  /** Everything on the page that follows the film clock, written straight to the DOM. */
  const view = useRef({ started, reduced, typed });
  view.current = { started, reduced, typed };
  const paint = useCallback((time: number) => {
    const { started: live, reduced: still, typed: line } = view.current;
    if (progress.current)
      progress.current.style.transform = `scaleX(${time / CINEMA_DURATION})`;
    if (timeLabel.current) {
      const label = `${formatTime(time)} / ${TOTAL}`;
      if (timeLabel.current.textContent !== label) timeLabel.current.textContent = label;
    }
    if (card.current) {
      const shown = live ? cardOpacity(time) : 0;
      card.current.style.opacity = String(shown);
      card.current.style.visibility = shown > 0.01 ? "visible" : "hidden";
      card.current.style.transform = still ? "none" : `translateY(${(1 - shown) * 14}px)`;
      card.current.style.filter = still || shown > 0.98 ? "none" : `blur(${(1 - shown) * 7}px)`;
    }
    if (coldOpen.current && typedText.current) {
      const title = CHAPTERS[1].at;
      const zoom = smooth(time, title, title + 0.7);
      const shown = live && time < title + 0.7 ? smooth(time, 0.2, 0.9) * (1 - zoom) : 0;
      coldOpen.current.style.opacity = String(shown);
      coldOpen.current.style.visibility = shown > 0.01 ? "visible" : "hidden";
      coldOpen.current.style.transform = still ? "none" : `scale(${1 + zoom * 1.5})`;
      const text = still ? line : line.slice(0, typedCount(time, line.length));
      if (typedText.current.textContent !== text) typedText.current.textContent = text;
    }
    const nextCaption = live ? captionAt(time) : "";
    setCaption((current) => (current === nextCaption ? current : nextCaption));
    const showFinale = live && time >= FINALE_AT;
    setFinale((current) => (current === showFinale ? current : showFinale));
  }, []);

  const persist = () => {
    try {
      const finished = clock.current.time >= CINEMA_DURATION - 1;
      localStorage.setItem(
        accountStorageKey(SAVE),
        JSON.stringify({
          prompt: currentPrompt.current,
          time: finished ? 0 : clock.current.time,
          reached: finished ? 0 : reached.current,
          seen: finished ? [] : [...watched.current],
        }),
      );
    } catch {
      /* Optional resume. */
    }
  };
  const persistRef = useRef(persist);
  persistRef.current = persist;

  useEffect(() => {
    const engine = createFilmAudio();
    audio.current = engine;
    const brainSound = createBrainSound();
    brain.current = brainSound;
    const save = () => persistRef.current();
    const resize = () => setCompact(window.innerWidth < 768);
    window.addEventListener("pagehide", save);
    window.addEventListener("resize", resize);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
      window.removeEventListener("resize", resize);
      controller.current?.abort();
      engine.dispose();
      brainSound.dispose();
      brain.current = null;
      audio.current = null;
    };
  }, []);

  useEffect(() => audio.current?.setCues(cues), [cues]);
  useEffect(() => paint(clock.current.time), [paint, started, reduced, typed, chapter]);

  // One step of the film. The page's frame loop drives it normally; in a
  // headset the headset's own frames do, since the page's loop can pause.
  const advance = useRef<(delta: number) => void>(() => undefined);
  const inVr = useInVr();
  const vrActive = useRef(inVr);
  vrActive.current = inVr;
  useEffect(() => {
    clock.current.playing = playing;
    audio.current?.setPlaying(playing, clock.current.time);
    if (!playing) {
      brain.current?.setActivity(0);
      advance.current = () => undefined;
      persistRef.current();
      return;
    }
    let done = false;
    /** Through the gate: the next chapter starts where the viewer arrived. */
    const arrive = () => {
      const ex = explore.current;
      const next = ex.next;
      Object.assign(ex, { mode: "dock", gate: null, arrived: false, autopilot: false });
      brain.current?.fire();
      clock.current.time = CHAPTERS[next].at;
      clock.current.chapter = next;
      markReached(CHAPTERS[next].at);
      setChapter(next);
      setTravelTo(null);
      persistRef.current();
    };
    advance.current = (delta: number) => {
      if (done) return;
      const ex = explore.current;
      if (ex.mode === "travel") {
        brain.current?.setActivity(0.35);
        if (ex.arrived) arrive();
        return;
      }
      // Before a flight, the film holds and the gate opens. With gentler
      // motion the film just cuts to the next place instead.
      const from = cinemaChapter(clock.current.time);
      const flight = from + 1;
      const holdAt = flight <= LAST_CHAPTER && FLIGHTS[flight] !== undefined ? CHAPTERS[flight].at - 0.05 : Infinity;
      if (!view.current.reduced && clock.current.time + delta >= holdAt) {
        clock.current.time = holdAt;
        paint(holdAt);
        Object.assign(ex, { mode: "travel", next: flight, gate: gateFor(flight), arrived: false, autopilot: vrActive.current });
        setTravelTo(flight);
        return;
      }
      clock.current.time = Math.min(CINEMA_DURATION, clock.current.time + delta);
      const time = clock.current.time;
      markReached(time);
      const current = cinemaChapter(time);
      const scene = CHAPTERS[current];
      if (time - scene.at >= scene.duration - 0.2) watched.current.add(current);
      if (current !== clock.current.chapter) {
        clock.current.chapter = current;
        setChapter(current);
        persistRef.current();
      }
      paint(time);
      audio.current?.frame(time);
      brain.current?.setDepth(time / CINEMA_DURATION);
      brain.current?.setActivity(ACTIVITY[current] ?? 0.3);
      if (time >= CINEMA_DURATION) {
        done = true;
        clock.current.playing = false;
        setPlaying(false);
        setEnded(true);
        if (watchedWholeCinema([...watched.current])) {
          award.current(TOUR_XP_AWARD_ID, 50, "AI tour complete");
          recordLearning({
            source: "tour",
            concept: "fundamentals",
            activity: "cinematic-tour-complete",
            correct: null,
          });
        }
      }
    };
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.08, (now - previous) / 1000);
      previous = now;
      if (!vrActive.current && document.visibilityState === "visible") advance.current(delta);
      if (!done) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, paint]);
  const onVrFrame = useCallback((delta: number) => advance.current(delta), []);

  const prepare = async (question: string) => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    setError("");
    try {
      const value = await learningTask({ task: "tour", prompt: question }, abort.signal);
      if (!abort.signal.aborted) setResult(value);
    } catch (e) {
      if (!abort.signal.aborted)
        setError(e instanceof Error ? e.message : "The live response is unavailable.");
    } finally {
      if (!abort.signal.aborted) setBusy(false);
    }
  };

  const applySound = (on: boolean, level = volume) => {
    setSoundOn(on);
    if (on) {
      audio.current?.unlock();
      brain.current?.unlock();
    }
    audio.current?.setVolume(on ? level : 0);
    brain.current?.setEnabled(on, level);
  };
  /** Makes `next` the question the tour follows, from the beginning. */
  const adopt = (next: string) => {
    controller.current?.abort();
    setPrompt(next);
    currentPrompt.current = next;
    setDraft(next);
    setResult(null);
    setError("");
    watched.current.clear();
    resetReached();
    seek(0);
  };
  /** Starts the tour for the question in the box. A new question starts from the top. */
  const start = (withSound: boolean) => {
    const next = draft.trim();
    if (!next) return;
    applySound(withSound);
    const changed = next !== prompt;
    if (changed) adopt(next);
    setStarted(true);
    setPlaying(true);
    if (changed || !result) void prepare(next);
  };
  // The way in: the start screen falls away and the camera dives into the
  // swarm before the film begins. `warp` runs 0 to 1 and the world reads it.
  const warp = useRef(0);
  const [entering, setEntering] = useState(false);
  const enter = (withSound: boolean) => {
    if (entering) return;
    if (!draft.trim()) {
      document.getElementById("cinema-prompt")?.focus();
      return;
    }
    // Sound and full screen both have to start inside the click, before the dive.
    applySound(withSound);
    void fullscreen.enter();
    if (reduced) {
      start(withSound);
      return;
    }
    setEntering(true);
    brain.current?.dive(ENTRY_MS);
    const began = performance.now();
    const dive = (now: number) => {
      warp.current = Math.min(1, (now - began) / ENTRY_MS);
      if (warp.current < 1) requestAnimationFrame(dive);
      else {
        start(withSound);
        clock.current.jump = true;
        warp.current = 0;
        // The dark stays a moment longer and fades into the film.
        window.setTimeout(() => setEntering(false), 600);
      }
    };
    requestAnimationFrame(dive);
  };
  const seekTo = (time: number) => {
    if (time > reached.current + 0.01) return;
    Object.assign(explore.current, newExplore());
    setTravelTo(null);
    const index = cinemaChapter(time);
    clock.current.time = time;
    clock.current.chapter = index;
    clock.current.jump = true;
    setChapter(index);
    setEnded(false);
    setSeekTick((n) => n + 1);
    audio.current?.seek(time);
    paint(time);
    persistRef.current();
  };
  const seek = (index: number) =>
    seekTo(CHAPTERS[Math.min(LAST_CHAPTER, Math.max(0, index))].at);
  /** Whether stop `index` has been watched up to, so the viewer may go back to it. */
  const canVisit = (index: number) => index < reachedChapter || (index === reachedChapter && index <= LAST_CHAPTER);
  /** Back to the end card, once the viewer has watched that far. */
  const finish = () => {
    if (reached.current < CINEMA_DURATION) return;
    seekTo(CINEMA_DURATION);
    setPlaying(false);
    setEnded(true);
  };
  /** Flies to the waiting gate by itself. */
  const autopilot = () => {
    if (explore.current.mode === "travel") explore.current.autopilot = true;
  };
  /** Autopilot while a gate is open; otherwise forward again over stops already watched. */
  const next = () => {
    if (explore.current.mode === "travel") autopilot();
    else if (clock.current.chapter >= LAST_CHAPTER) finish();
    else if (CHAPTERS[clock.current.chapter + 1].at <= reached.current) seek(clock.current.chapter + 1);
  };
  const canNext = travelTo !== null || (chapter >= LAST_CHAPTER ? reachedChapter > LAST_CHAPTER : chapter + 1 <= reachedChapter);
  /** From the end card: follow a new question through the whole tour again. */
  const askAgain = () => {
    const next = again.trim();
    if (!next) return;
    setAgain("");
    if (next === prompt) {
      watched.current.clear();
      resetReached();
    } else {
      adopt(next);
      void prepare(next);
    }
    seek(0);
    setStarted(true);
    setPlaying(true);
  };
  const replay = () => {
    watched.current.clear();
    resetReached();
    seek(0);
    setStarted(true);
    setPlaying(true);
  };
  const togglePlay = () => {
    if (!started) {
      void fullscreen.enter();
      start(soundOn);
    } else if (ended) replay();
    else setPlaying((v) => !v);
  };

  // Looking around: drag, the mouse, or the phone's tilt turn the view.
  const root = useRef<HTMLDivElement>(null);
  const { look, moved, tilting, toggleTilt } = useLookAround(root, !reduced);
  const [touch] = useState(() => window.matchMedia?.("(pointer: coarse)").matches && "DeviceOrientationEvent" in window);
  const vrAvailable = useVrAvailable();
  const fullscreen = useFullscreen(root);
  /** Puts the tour in the headset and starts it, with sound (the click allows audio). */
  const enterVr = async () => {
    if (!started) start(true);
    else if (ended) replay();
    else setPlaying(true);
    try {
      await vrStore.enterVR();
    } catch {
      /* The headset refused or was busy: the film keeps playing on screen. */
    }
  };

  // Keyboard: space plays and pauses, arrows move between stops, M mutes.
  const keys = useRef({ togglePlay, seek, next, applySound, autopilot, soundOn, chapter, started });
  keys.current = { togglePlay, seek, next, applySound, autopilot, soundOn, chapter, started };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const k = keys.current;
      if (event.key === " " || event.key === "k") {
        event.preventDefault();
        k.togglePlay();
      } else if (event.key === "ArrowRight" && k.started) k.next();
      else if (event.key === "ArrowLeft" && k.started) k.seek(k.chapter - 1);
      else if (event.key.toLowerCase() === "m") k.applySound(!k.soundOn);
      else if (event.key.toLowerCase() === "f" && k.started) k.autopilot();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Like a video player, the controls step back while the film plays untouched.
  useEffect(() => {
    if (!playing) {
      setIdle(false);
      return;
    }
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 3200);
    };
    wake();
    const events = ["pointermove", "pointerdown", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, wake));
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, [playing]);

  const liveMissing = !result && !reviewed && !busy;
  const provenance = result
    ? `Live answer${result.model ? ` · ${result.model}` : ""}`
    : reviewed
      ? "Reviewed example · NASA Space Place"
      : busy
        ? "Writing a live answer"
        : "Live answer unavailable";
  const resuming = saved.time > 0 && draft.trim() === saved.prompt;

  return (
    <div
      ref={root}
      className={`cinema ${started ? "has-started" : ""} ${entering ? "is-entering" : ""} ${reduced ? "is-reduced" : ""} ${idle ? "is-idle" : ""}`}
    >
      <h1 className="cinema-sr">A guided flight through an AI model, following your question to its answer</h1>
      <div className="cinema-universe">
        <FilmBoundary>
          <Suspense fallback={<StillFallback />}>
            {webgl ? (
              <World
                clock={clock}
                tokens={started ? tokens : NO_TOKENS}
                words={started ? words : NO_WORDS}
                prompt={started ? prompt : ""}
                reduced={reduced}
                playing={playing}
                poster={!started}
                compact={compact}
                chapter={chapter}
                seekTick={seekTick}
                look={look}
                onVrFrame={onVrFrame}
                explore={explore}
                guide={guide}
                warp={warp}
                gateLabel={travelTo === null ? "" : `NEXT · ${String(travelTo + 1).padStart(2, "0")} ${CHAPTERS[travelTo].label.toUpperCase()}`}
              />
            ) : (
              <StillFallback />
            )}
          </Suspense>
        </FilmBoundary>
      </div>
      <div className="cinema-grade" aria-hidden="true" />
      <div className="cinema-bar cinema-bar-top" aria-hidden="true" />
      <div className="cinema-bar cinema-bar-bottom" aria-hidden="true" />

      {started && !reduced && !inVr && travelTo === null && (
        <p className={`cinema-look-hint ${moved ? "is-done" : ""}`} aria-hidden="true">
          {touch ? "Drag to look around" : "W A S D move · drag to look"}
        </p>
      )}

      <header className="cinema-header">
        <Link to="/" className="cinema-brand">
          <img src="/edupip.png" alt="" />
          <span>
            PROMPTLY
          </span>
        </Link>
        <div className="cinema-header-right">
          <span className="cinema-film-label">A guided tour</span>
          {vrAvailable && (
            <button type="button" className="cinema-vr" onClick={() => void enterVr()}>
              <Glyph kind="vr" /> Enter VR
            </button>
          )}
          {touch && !reduced && (
            <button type="button" aria-pressed={tilting} onClick={() => void toggleTilt()}>
              {tilting ? "Stop tilt" : "Tilt to look"}
            </button>
          )}
          <button
            type="button"
            aria-pressed={quietMotion}
            onClick={() => setMotionChoice(quietMotion ? "full" : "gentle")}
          >
            {quietMotion ? "Full motion" : "Gentler motion"}
          </button>
          <Link to="/modules" className="cinema-exit">
            Exit <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      {started && (
        <nav className="cinema-chapters" aria-label="Tour stops">
          {CHAPTERS.map((scene, i) => (
            <button
              type="button"
              key={scene.label}
              aria-label={`Stop ${i + 1}: ${scene.label}${canVisit(i) ? "" : ", not reached yet"}`}
              aria-current={chapter === i ? "step" : undefined}
              disabled={!canVisit(i)}
              title={canVisit(i) ? undefined : "Watch up to this stop first"}
              onClick={() => seek(i)}
            >
              <em>
                {String(i + 1).padStart(2, "0")} / {scene.label}
              </em>
              <span />
            </button>
          ))}
        </nav>
      )}

      <div ref={coldOpen} className="cinema-coldopen" aria-hidden="true">
        <span ref={typedText} />
        <i />
      </div>

      <div
        ref={card}
        className="cinema-card"
        aria-hidden={!started}
      >
        {copy.title.length > 0 && (
          <>
            <p className="cinema-kicker">
              <span />
              {`Stop ${String(chapter + 1).padStart(2, "0")} / ${copy.label}`}
            </p>
            <h2>
              {copy.title.map((line, i) => (
                <span key={line} className={i ? "cinema-title-soft" : ""}>
                  {line}
                </span>
              ))}
            </h2>
          </>
        )}
      </div>

      {!started && (
        <section className={`cinema-entry ${entering ? "is-leaving" : ""}`} aria-label="Ask the model a question">
          <form
            className="cinema-console"
            onSubmit={(e) => {
              e.preventDefault();
              enter(true);
            }}
          >
            <label htmlFor="cinema-prompt" className="cinema-sr">
              Type a question for the model
            </label>
            <input
              id="cinema-prompt"
              type="text"
              maxLength={600}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type a question…"
              autoComplete="off"
              autoFocus
              disabled={entering}
            />
            <p className="cinema-entry-hint" aria-live="polite">
              {draft.trim() ? (
                <>
                  <button type="submit" className="cinema-enter" disabled={entering}>
                    {resuming ? "Resume" : "Go inside"} <kbd aria-hidden="true">↵</kbd>
                  </button>
                  <button type="button" className="cinema-quiet" disabled={entering} onClick={() => enter(false)}>
                    without sound
                  </button>
                </>
              ) : (
                "Ask anything, then follow it through a language model."
              )}
            </p>
            <p className="cinema-console-note">Your question goes to a hosted AI model. Leave personal details out.</p>
          </form>
        </section>
      )}
      {entering && (
        <div className="cinema-warp" aria-hidden="true">
          <span />
          <span />
          <i />
        </div>
      )}

      {started && finale && (
        <section className="cinema-finale" aria-label="Your question and the model's answer">
          <div className="cinema-recap">
            <span>You asked</span>
            <p className="cinema-recap-question">{prompt}</p>
            <span>{liveMissing ? "No live answer this time" : "The model answered"}</span>
            <p>
              {liveMissing
                ? `${error || "The live AI couldn’t be reached."} The tour still showed, step by step, how a model would build the answer. Try asking again in a minute.`
                : answer}
            </p>
            {!liveMissing && (
              <small>{provenance}. Check important claims against a reliable source.</small>
            )}
          </div>
          <form
            className="cinema-again"
            onSubmit={(e) => {
              e.preventDefault();
              askAgain();
            }}
          >
            <label htmlFor="cinema-again" className="cinema-sr">
              Ask another question
            </label>
            <input
              id="cinema-again"
              type="text"
              maxLength={600}
              value={again}
              onChange={(e) => setAgain(e.target.value)}
              placeholder="Ask another question"
              autoComplete="off"
            />
            <button type="submit" disabled={!again.trim()}>
              Ask <span aria-hidden="true">↗</span>
            </button>
          </form>
          <div className="cinema-finale-actions">
            <Link to="/modules/fundamentals">
              Open AI Fundamentals <span aria-hidden="true">↗</span>
            </Link>
            <button type="button" onClick={replay}>
              Watch again
            </button>
            {ended && <span role="status">Tour complete</span>}
          </div>
        </section>
      )}

      {travelTo !== null && (
        <div className="cinema-travel" role="status">
          <p className="cinema-travel-next">
            <span className="cinema-label">Fly to</span>
            {String(travelTo + 1).padStart(2, "0")} {CHAPTERS[travelTo].label}
          </p>
          {touch ? (
            <p className="cinema-travel-keys">Drag to look · hold Fly to move</p>
          ) : (
            <p className="cinema-travel-keys">
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd> fly <kbd>Shift</kbd> faster <kbd>E</kbd>
              <kbd>Q</kbd> up, down · click to steer with the mouse
            </p>
          )}
          <div className="cinema-travel-actions">
            {touch && (
              <button
                type="button"
                className="cinema-hold"
                onPointerDown={() => look.current.hold("w", true)}
                onPointerUp={() => look.current.hold("w", false)}
                onPointerCancel={() => look.current.hold("w", false)}
                onPointerLeave={() => look.current.hold("w", false)}
              >
                Fly
              </button>
            )}
            <button type="button" onClick={autopilot}>
              <kbd aria-hidden="true">F</kbd> Autopilot
            </button>
          </div>
        </div>
      )}
      <div ref={guide} className="cinema-guide" hidden aria-hidden="true">
        <i />
        <span data-distance />
      </div>

      <p className="cinema-caption" aria-live="polite">
        {caption && travelTo === null && <span key={caption}>{caption}</span>}
      </p>

      <footer className="cinema-footer">
        <div className="cinema-playback">
          <button
            type="button"
            className="cinema-play"
            aria-label={playing ? "Pause the tour" : ended ? "Watch again" : "Play the tour"}
            onClick={togglePlay}
          >
            <Glyph kind={playing ? "pause" : "play"} />
          </button>
          <span ref={timeLabel} className="cinema-time">
            {formatTime(clock.current.time)} / {TOTAL}
          </span>
          <div className="cinema-timeline" aria-hidden="true">
            <span
              ref={progress}
              style={{ transform: `scaleX(${clock.current.time / CINEMA_DURATION})` }}
            />
            {CHAPTERS.slice(1).map((s) => (
              <i key={s.at} style={{ left: `${(s.at / CINEMA_DURATION) * 100}%` }} />
            ))}
          </div>
          <button
            type="button"
            className="cinema-skip"
            aria-label="Previous stop"
            disabled={!started || chapter === 0}
            onClick={() => seek(chapter - 1)}
          >
            <Glyph kind="back" />
          </button>
          <button
            type="button"
            className="cinema-skip"
            aria-label="Next stop"
            disabled={!started || ended || !canNext}
            onClick={next}
          >
            <Glyph kind="next" />
          </button>
        </div>
        <div className="cinema-footer-options">
          {fullscreen.supported && (
            <button type="button" aria-pressed={fullscreen.full} onClick={fullscreen.toggle}>
              <Glyph kind={fullscreen.full ? "shrink" : "expand"} />
              <span>{fullscreen.full ? "Exit full screen" : "Full screen"}</span>
            </button>
          )}
          <button type="button" aria-pressed={soundOn} onClick={() => applySound(!soundOn)}>
            <Glyph kind={soundOn ? "sound" : "muted"} />
            <span>{soundOn ? "Sound on" : "Sound off"}</span>
          </button>
          {soundOn && (
            <input
              className="cinema-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              aria-label="Volume"
              onChange={(e) => {
                const level = Number(e.target.value);
                setVolume(level);
                audio.current?.setVolume(level);
                brain.current?.setEnabled(true, level);
              }}
            />
          )}
          <details
            className="cinema-about"
            onToggle={(e) => {
              if (e.currentTarget.open) setPlaying(false);
            }}
          >
            <summary>About the tour</summary>
            <div>
              <strong>An illustration of a language model.</strong>
              <p>
                The brain and its neurons are a picture, not a diagram: a language model is an
                artificial neural network, loosely inspired by brains, and works very differently
                from one.
              </p>
              <p>
                The scenes illustrate tokens, meaning, attention, layers and generation. The beams,
                neighboring words and probability bars are examples. They do not show a hosted
                model’s hidden activity or measured attention.
              </p>
              <p>
                Tokenization uses GPT o200k; other models can use different token IDs. The live
                answer is written by a hosted model (Google Gemini, with Groq as a backup) and
                replayed for the scene. It still needs fact-checking.
              </p>
              <p>Music and sound effects are generated in your browser. Space plays and pauses, the arrow keys move between stops, and M mutes.</p>
              <p>Between places you fly yourself: W A S D move, E and Q rise and sink, Shift goes faster, click to steer with the mouse (Esc lets go), and F flies there for you.</p>
              {error && <p>{error}</p>}
              <Link to="/reference">Sources & credits ↗</Link>
            </div>
          </details>
        </div>
      </footer>
    </div>
  );
}
