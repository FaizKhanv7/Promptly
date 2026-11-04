# Motion measurements (raw)

Environment: Brave (Chromium) on Windows 11, 11 logical cores, `deviceMemory` 4, Vite **dev** server (unminified, React dev checks), viewport 1536×702 @ 1.25 DPR, signed-in real account (read-only). GPU string is masked ("Brave"), so hardware vs software rendering is **unknown**.

## ⚠ Critical limitation — frame rate could not be measured
In this automation tab `requestAnimationFrame` is clamped to ~1 Hz (frame gaps of exactly ~1000 ms), **even on a static control page** (`/glossary`: 3 frames in 4.0 s, 0 long tasks; page `visible` + focused; timer drift p95 1.2 ms). Clicking, resizing the window and waiting did not change it. Therefore **no FPS, dropped-frame or jank figure in this audit is a measurement**. What *is* valid here: JavaScript time per animation callback, long tasks, layout shift, heap/DOM size, event-loop drift, animation/DOM state at a given time, and per-call counters. Frame screenshots are time-correct (the CSS/Web-Animations timeline advanced 2000 ms during 1515 ms wall-clock; i.e. it follows real time) but show low cadence, so they show *timing and completion*, **not smoothness**.

## 1. JS cost per animation frame (rAF callback wrapper; ms, per callback)
| Page / state | Callback (identified by name + source length) | calls | avg ms | max ms |
|---|---|---|---|---|
| `/` hero visible, 6 s | `animate#262` (LetterGlitch backdrop) | 7 | **18.8** | 23.2 |
| | `render#1959` (particle canvas) | 7 | 2.3 | 3.2 |
| | `loop#653` (WebGL scene loop) | 7 | 1.0 | 1.5 |
| | `animate#217` | 7 | 0.3 | 1.0 |
| `/` scrolled to y=5000 (hero off-screen), 6 s | `animate#262` | 7 | **17.5** | 19.1 |
| | `render#1959` | 7 | 1.4 | 2.0 |
| `/arena` world idle 8 s | FX canvas callback | 6 | 0.1 | 0.1 |
| `/arena` click-walk + WASD (≈12 s) | FX canvas callback | 111 | 0.1 | 0.7 |
| `/arena` answer + attack animation | FX canvas callback | 35 | 1.2 | 8.5 |
| `/arena` victory/confetti | FX canvas callback | 92 | 1.0 | 13.2 |

Attribution of `animate#262` to LetterGlitch: its function contains `updateLetters/drawLetters/handleSmoothTransitions`-style calls, its canvas is 1909×877 (= 1527×1.25 DPR) in `Home.tsx:18`, and a `fillText` counter showed **66,096 `fillText` calls in 5 s (≈13,200 per frame)**, only 18 `clearRect` calls. A 16.7 ms frame budget is 60 fps; the LetterGlitch callback alone is 17.5–23 ms on this machine in a dev build.

## 2. Load-time metrics (buffered PerformanceObservers, dev server, ~4–5 s after navigation)
| Route | FCP ms | LCP ms | CLS | layout shifts | long tasks (n / total ms / max ms) | heap MB | DOM nodes |
|---|---|---|---|---|---|---|---|
| `/` | — (not reported) | — | 0.0008 | 1 | **7 / 3513 / 974** | 124 | 473 |
| `/modules` | 528 | 528 | 0.0002 | 2 | 1 / 65 / 65 | 98 | 191 |
| `/dashboard` | 428 | 596 | 0.0005 | 3 | 4 / 443 / 179 | 102 | 319 |
| `/modules/fundamentals` | 408 | 572 | 0.0002 | 2 | 1 / 64 / 64 | 116 | 301 |
| `/pro` | 416 | 416 | 0 | 0 | 3 / 215 / 105 | 109 | 219 |
| `/tour` | 400 | 400 | 0.0003 | 4 | 5 / 724 / 393 | 161 | 257 |
| `/blasts` | 456 | 624 | 0.0010 | 2 | 1 / 68 / 68 | 176 | 345 |
| `/arena` | 412 | 412 | **0.1114** | 1 | 4 / 298 / 96 | 160 | 2634 |
Tour, after "Begin the tour" + 11 s: 1 long task (57 ms), CLS 0.0208.

## 3. Home page main-thread blocking (unresolved)
- Idle, 6–7 s windows: **6–7 long tasks per window totalling 5.8–6.9 s** (max 987–1011 ms), i.e. the main thread is busy ≈ 85–99% of the time on the home page; `/glossary` (static control) 0 long tasks; `/arena` idle 0 long tasks over 8 s.
- A/B in the same session: dropping the LetterGlitch loop → long tasks unchanged (6.98 s vs 5.83 s per 6 s). Hiding each of the five canvases individually (`display:none`) or all together → unchanged (≈5.0 s per 4–5.5 s). Hiding the whole hero `<section>` → **0**. Hiding either of the hero's two child blocks (text/3D grid; news strip + chips) → **0** each. Cause **not isolated**; may interact with the 1 Hz frame clamp (each rendered frame could carry accumulated work). **Needs verification** with DevTools Performance in a foreground browser.

## 4. Scroll-driven logic (Why this matters; position-driven, read from real DOM word states)
Section scroll range = 3 × viewport height (pinned 2 × vh). Positions are px from the wrapper top.
| Viewport (w×h) | Card 1 starts lighting | Card 1 fully lit | Flip to card 2 | Card 2 starts | Card 2 fully lit | Last word lit at unpin? | Flip back (reverse) shows card 1 |
|---|---|---|---|---|---|---|---|
| 1536×702 | 48 | 618 | 702–708 | 738 | 1308 | yes (40/40) | fully lit (32/32) at 695 |
| 390×844 | 56 | 776 | 844–896 | 896 | 1616 | yes (40/40) | fully lit at 792 |
| 1280×420 | 30 | 360 | 420 | 450 | 780 | yes (40/40) | fully lit at 390 |
| 1920×1080 | 75 | 922 | 1080–1153 | 1153 | 2000 | yes (40/40) | fully lit at 1007 |
Words light monotonically forward (0 regressions) at all sizes; completion = ≈ 0.85 × viewport height after onset (code constant `REVEAL_END = 0.85`). State is a pure function of scroll position, so fast flicks cannot leave it half-lit; the hold after full reveal is ~0.13 × vh before the flip/unpin. Scrolled with `behavior:'instant'` + a dispatched `scroll` event (smooth scrolling needs frames, which are clamped); real wheel input was used for Blasts and the Arena instead.

## 5. Memory over time (≈32–40 s only; not a soak test)
`/` heap 113.9 → 114.8 → 113.7 → 114.1 → 114.9 MB, DOM 474 constant. `/arena` heap 132.4 → 122.4 → 122.9 → 122.9 → 112.8 MB (GC sawtooth), DOM 2626–2634. No growth trend observed in 40 s.

## 6. Reduced motion
Runtime test **inconclusive**: the iframe harness that overrides `matchMedia` before boot did not render the app (no `<h1>`, no error captured); normal-mode control worked (6 rAF loops registered, LetterGlitch running). Assessment is from code only (see report).

## 7. Interaction timings
CSS transition duration on dashboard buttons/cards 0.15 s; framer `ProgressBar` 0.6 s ease-out on width (dashboard module bars themselves have `transition-duration: 0s`); GSAP accordion 0.6 s `power3.out`; Why-this-matters card entrance 0.6 s `[0.16,1,0.3,1]`; XP celebration auto-dismiss 2.3 s; LetterGlitch `glitchSpeed` 70 ms.
