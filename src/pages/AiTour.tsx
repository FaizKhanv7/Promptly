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
import { useReducedMotion } from "framer-motion";
import { decode, encode } from "gpt-tokenizer";
import {
  CHAPTERS,
  CINEMA_DURATION,
  LAST_CHAPTER,
  TOKEN_LIMIT,
  buildCues,
  captionAt,
  cardOpacity,
  cinemaChapter,
  smooth,
  typedCount,
  watchedWholeCinema,
  type CinemaClock,
} from "../components/tour/film/timeline";
import { wordLimit } from "../components/tour/film/layout";
import { createFilmAudio, type FilmAudio } from "../components/tour/film/audio/engine";
import {
  REVIEWED_ANSWER,
  REVIEWED_PROMPT,
} from "../components/tour/reviewedExample";
import { useProgress } from "../context/ProgressContext";
import { learningTask, type LearningResult } from "../lib/learningAi";
import { accountStorageKey } from "../lib/accountStorage";
import { recordLearning } from "../lib/learningEvents";
import { prefersReducedMotion } from "../lib/motion";
import "../components/tour/cinema.css";

const World = lazy(() => import("../components/tour/film/FilmWorld"));
const TOUR_XP_AWARD_ID = "ai-tour-complete";
const SAVE = "promptly-cinema-v4";
const FINALE_AT = CHAPTERS[LAST_CHAPTER].at + 9;
const IDEAS = [
  "Why is the Earth round?",
  "Why is the sky blue?",
  "How do vaccines work?",
];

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
        seen: value.seen.filter(
          (n: unknown) =>
            Number.isInteger(n) && Number(n) >= 0 && Number(n) <= LAST_CHAPTER,
        ) as number[],
      };
  } catch {
    /* The film also works without local storage. */
  }
  return { prompt: REVIEWED_PROMPT, time: 0, seen: [] as number[] };
}

function Glyph({
  kind,
}: {
  kind: "play" | "pause" | "back" | "next" | "sound" | "muted";
}) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {kind === "play" ? (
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
  const [chapter, setChapter] = useState(clock.current.chapter);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [prompt, setPrompt] = useState(saved.prompt);
  const [draft, setDraft] = useState(saved.prompt);
  const [again, setAgain] = useState("");
  const [result, setResult] = useState<LearningResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [quietMotion, setQuietMotion] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [caption, setCaption] = useState("");
  const [finale, setFinale] = useState(false);
  const [idle, setIdle] = useState(false);
  const [seekTick, setSeekTick] = useState(0);
  const [compact, setCompact] = useState(() => window.innerWidth < 768);
  const reduced = Boolean(useReducedMotion()) || quietMotion || prefersReducedMotion();

  const controller = useRef<AbortController | null>(null);
  const audio = useRef<FilmAudio | null>(null);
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
      audio.current = null;
    };
  }, []);

  useEffect(() => audio.current?.setCues(cues), [cues]);
  useEffect(() => paint(clock.current.time), [paint, started, reduced, typed, chapter]);

  useEffect(() => {
    clock.current.playing = playing;
    audio.current?.setPlaying(playing, clock.current.time);
    if (!playing) {
      persistRef.current();
      return;
    }
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.08, (now - previous) / 1000);
      previous = now;
      if (document.visibilityState === "visible")
        clock.current.time = Math.min(CINEMA_DURATION, clock.current.time + delta);
      const time = clock.current.time;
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
      if (time >= CINEMA_DURATION) {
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
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, paint]);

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
    if (on) audio.current?.unlock();
    audio.current?.setVolume(on ? level : 0);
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
    seek(0);
  };
  /** Starts the tour for the question in the box. A new question starts from the top. */
  const start = (withSound: boolean) => {
    applySound(withSound);
    const next = draft.trim() || prompt;
    const changed = next !== prompt;
    if (changed) adopt(next);
    setStarted(true);
    setPlaying(true);
    if (changed || !result) void prepare(next);
  };
  const seekTo = (time: number) => {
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
  /** Skips to the end card, the way a video player's "next" does on its last chapter. */
  const finish = () => {
    seekTo(CINEMA_DURATION);
    setPlaying(false);
    setEnded(true);
  };
  /** Next stop, or the end card from the last one. */
  const next = () => (clock.current.chapter >= LAST_CHAPTER ? finish() : seek(clock.current.chapter + 1));
  /** From the end card: follow a new question through the whole tour again. */
  const askAgain = () => {
    const next = again.trim();
    if (!next) return;
    setAgain("");
    if (next === prompt) watched.current.clear();
    else {
      adopt(next);
      void prepare(next);
    }
    seek(0);
    setStarted(true);
    setPlaying(true);
  };
  const replay = () => {
    watched.current.clear();
    seek(0);
    setStarted(true);
    setPlaying(true);
  };
  const togglePlay = () => {
    if (!started) start(soundOn);
    else if (ended) replay();
    else setPlaying((v) => !v);
  };

  // Keyboard: space plays and pauses, arrows move between stops, M mutes.
  const keys = useRef({ togglePlay, seek, next, applySound, soundOn, chapter, started });
  keys.current = { togglePlay, seek, next, applySound, soundOn, chapter, started };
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
  const resuming = saved.time > 0 && (draft.trim() || prompt) === saved.prompt;

  return (
    <div
      className={`cinema ${started ? "has-started" : ""} ${reduced ? "is-reduced" : ""} ${idle ? "is-idle" : ""}`}
    >
      <h1 className="cinema-sr">Inside the model: a guided tour of how a language model answers</h1>
      <div className="cinema-universe">
        <FilmBoundary>
          <Suspense fallback={<StillFallback />}>
            {webgl ? (
              <World
                clock={clock}
                tokens={tokens}
                words={words}
                prompt={prompt}
                reduced={reduced}
                playing={playing}
                poster={!started}
                compact={compact}
                chapter={chapter}
                seekTick={seekTick}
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

      <header className="cinema-header">
        <Link to="/" className="cinema-brand">
          <img src="/edupip.png" alt="" />
          <span>
            PROMPTLY<span>Inside the model</span>
          </span>
        </Link>
        <div className="cinema-header-right">
          <span className="cinema-film-label">A guided tour</span>
          <button
            type="button"
            aria-pressed={quietMotion}
            onClick={() => setQuietMotion((v) => !v)}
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
              aria-label={`Stop ${i + 1}: ${scene.label}`}
              aria-current={chapter === i ? "step" : undefined}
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
        className={`cinema-card ${chapter === 1 ? "is-title" : ""}`}
        aria-hidden={!started}
      >
        {copy.title.length > 0 && (
          <>
            <p className="cinema-kicker">
              <span />
              {chapter === 1
                ? "Promptly presents"
                : `Stop ${String(chapter + 1).padStart(2, "0")} / ${copy.label}`}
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
        <section className="cinema-entry" aria-labelledby="cinema-entry-title">
          <p className="cinema-kicker">
            <span />A guided tour in 3D · {TOTAL}
          </p>
          <h2 id="cinema-entry-title">
            <span>Inside</span>
            <span className="cinema-title-soft">the model.</span>
          </h2>
          <p className="cinema-lede">
            Ask anything, then follow your question through a language model: from words to
            tokens, through meaning, attention and layers, to its answer.
          </p>
          <form
            className="cinema-ask"
            onSubmit={(e) => {
              e.preventDefault();
              start(true);
            }}
          >
            <label htmlFor="cinema-prompt">Ask the model anything</label>
            <input
              id="cinema-prompt"
              type="text"
              maxLength={600}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Why is the Earth round?"
              autoComplete="off"
            />
            <div className="cinema-ask-ideas">
              {IDEAS.map((idea) => (
                <button
                  type="button"
                  key={idea}
                  aria-pressed={draft.trim() === idea}
                  onClick={() => setDraft(idea)}
                >
                  {idea}
                </button>
              ))}
            </div>
            <div className="cinema-entry-actions">
              <button type="submit" className="cinema-enter">
                <Glyph kind="play" />
                {resuming ? "Resume with sound" : "Begin with sound"}
                <span>{TOTAL}</span>
              </button>
              <button type="button" className="cinema-quiet" onClick={() => start(false)}>
                Watch silently
              </button>
            </div>
            <small>
              Your question is sent to a hosted AI model to write the answer. Leave personal
              details out.
            </small>
          </form>
        </section>
      )}

      {started && chapter >= 2 && chapter <= 7 && (
        <aside className="cinema-following" aria-label="The question we are following">
          <span>Following</span>
          <p>{prompt}</p>
          {chapter === 2 && (
            <small>
              {tokenIds.length} tokens · GPT-family tokenization
              {tokenIds.length > tokens.length ? ` · first ${tokens.length} shown` : ""}
            </small>
          )}
          {(chapter === 6 || chapter === 7) && <small>{provenance}</small>}
        </aside>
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

      <p className="cinema-caption" aria-live="polite">
        {caption && <span key={caption}>{caption}</span>}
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
            disabled={!started || ended}
            onClick={next}
          >
            <Glyph kind="next" />
          </button>
        </div>
        <div className="cinema-footer-options">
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
              {error && <p>{error}</p>}
              <Link to="/reference">Sources & credits ↗</Link>
            </div>
          </details>
        </div>
      </footer>
    </div>
  );
}
