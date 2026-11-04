# Promptly Audit — Test Coverage

Legend: ✅ completed in a real browser · 🟡 partially / read-only / code-only · ⛔ blocked (reason given) · ⬜ not done

## Environment and constraints
- Vite dev server `localhost:5173` (already running; not started by me), Chrome, effective viewport 1536×702 @ 1.25 DPR. Backend: the Supabase project in `.env.local` (key never printed; host abbreviated).
- Browser was **already signed in as a real user**. Rules applied: no account creation, no sign-out, no completing lessons/quizzes/games, no room creation, no destructive buttons.
- Local storage was snapshotted before the Arena test; after Arena and again after the `/profile` visits, a diff showed **no changed or new keys** (my own `sessionStorage` snapshot entries excepted).
- `resize_window` did not change the viewport; 390 and 768 widths were emulated with same-origin iframes (layout only, no touch). Dark mode was tested by adding the `dark-mode` class (non-persistent) except where noted.
- No application source, CSS, configuration, dependencies or database were modified. Files created: `audit/**` only (plus a scratch script outside the repo).

## Pages
| Route | Opened | Screenshot | Notes |
|---|---|---|---|
| `/` | ✅ | ✅ desktop (7 scroll states), 390, 768 | |
| `/modules` | ✅ | ✅ desktop, hover, 390 | |
| `/modules/fundamentals` | ✅ | ✅ desktop dark, 390 | other 6 modules ⬜ |
| `/dashboard` (`/student`) | ✅ | ✅ desktop light/dark, 390 | |
| `/leaderboard` | ✅ | ✅ desktop | 390 capture failed (renderer timeout) ⬜ |
| `/blasts` | ✅ | ✅ desktop, 390 | |
| `/arena` world, `/arena/list`, `/stats`, `/shop`, `/battle/buzzword-blob` | ✅ | ✅ desktop; world + battle at 390 | `/arena/pets` ⬜, other enemies ⬜ |
| `/settings` | ✅ | ✅ light + dark | |
| `/profile` | ✅ | ✅ | |
| `/glossary`, `/tools`, `/reference`, `/report` | ✅ | ✅ desktop | |
| `/teacher` (as non-teacher) | ✅ | ✅ | real teacher view ⛔ |
| `/pro` | ✅ | ✅ intro + loaded | `/pro/modules`, `/pro/dashboard`, `/pro/experiment*`, `/pro/track/*` ⬜ |
| `/tour` | ✅ | ✅ intro only | steps ⬜ |
| `/challenges/hallucination-hunt`, `/challenges/duel` | ✅ landing | ✅ | other challenges ⬜; not played |
| 404 | ✅ | ✅ | |
| `/login` | ✅ (redirected to `/student`) | ✅ | form itself ⛔ (signed in) |
| `/username`, `/reset-password`, `/arena/login`, `/portal`, `/companion/*`, `/accessibility-guide` | ⬜ | ⬜ | not opened; code skimmed for login/username validation only |

**Pages inspected:** 19 distinct routes · **Pages screenshotted:** 19 · **Screenshots saved:** 61 (`desktop` 35, `arena` 11, `mobile` 7, `dark-mode` 3, `light-mode` 2, `errors` 2, `tablet` 1; `animations/` and `interactions/` left empty — those frames live in `desktop/` and `arena/`).

## Viewports
✅ 1536×702 (desktop, labelled "1440" in file names — requested 1440 but the window reported 1536) · ✅ 768 (home only, iframe) · ✅ 390 (home, modules, dashboard, lesson, Arena world/battle, Blasts; iframe) · ⬜ 375 · ⬜ 1024 · ⬜ 1920 · ⬜ 200% browser zoom.

## Themes
✅ Light (default) · 🟡 Dark (dashboard, settings, lesson via class injection; real toggle not flipped to avoid changing the user's saved preference) · ⬜ Pro light/dark variants.

## User journeys
| Journey | Status |
|---|---|
| A First-time student | ⛔ blocked after the homepage (registration, username, first lesson, quiz, sign-out/sign-in persistence need a disposable test account) |
| B Returning student | 🟡 dashboard progress, leaderboard, settings viewed; resuming a lesson not exercised |
| C Mobile user | 🟡 emulated layout only |
| D Error scenarios | 🟡 404 and signed-in `/login` redirect only; invalid forms, duplicate username, offline, expired session ⬜ |
| E Arena beginner | 🟡 entered, dialogue, battle start, one wrong answer + feedback; no win, no boss, no rewards |

## Checks performed
- ✅ Console errors: none found on home and on pages visited after load (tracking started on the first page).
- ✅ Horizontal overflow: 390 → home 393px (3px over), dashboard/lesson fine; 768 → home 772px (4px over).
- ✅ Contrast/tiny-text scan (script) on lesson, dashboard, leaderboard, arena list, home (home unreliable — images/gradients).
- ✅ Landmarks/names/alt/labels on home; focus-indicator presence on 14 focusable elements.
- ✅ Theme classes across `/dashboard`, `/settings`, `/profile` (found FN-001, FN-005).
- ✅ Quiz-bank static analysis (71 questions).
- ✅ Existing production `dist/` asset sizes (not rebuilt), `public/` asset sizes, `oxlint` (warnings only).
- ✅ SQL migrations read for RLS/username design; `security/REPORT.md` read.

## Passed / failed / blocked (counts of discrete checks above)
- **Passed (≈ 22):** pages load without console errors; 404; signed-in `/login` redirect; scroll-reveal completes; dark mode renders; landmarks/names on home; focus indicators; Arena tutorial, picker, feedback and shop render; module links named; `/reference` sourcing; no stray billing UI.
- **Failed / defects (27 issues; 4 High):** see `ISSUE_TRACKER.md`.
- **Blocked:** registration, login form, username setup, quiz scoring/saving, progress persistence, teacher data, multiplayer duel, password recovery.

## Not tested (explicitly)
Lighthouse/profiling, screen readers, axe, keyboard-only walkthroughs of lessons/Arena, reduced-motion emulation, flashcard/mini-game/quiz interaction, Blast quiz scoring, Arena win/boss/pets/daily/map/sound, touch input, real network failure/mocks, memory/frame-rate, production deployment and its headers, real RLS against the live database.

---

## Motion audit coverage (2026-11-04) — see `MOTION_AUDIT_REPORT.md`

**Tooling reality:** Brave on a Vite dev server; GIF recorder (one frame per action), screenshots, real wheel/click/key input, in-page PerformanceObservers and `requestAnimationFrame` wrappers. **No Playwright, no continuous video, no DevTools Performance panel.** `requestAnimationFrame` was clamped to ~1 Hz in the test tab (also on a static page) → **FPS not measured**. Motion was judged from frames I viewed (not by playing the GIF) plus the measurements in `motion/measurements/measurements.md`.

| Area | Status |
|---|---|
| Home entrance, hero morph, glitch blocks | ✅ 5 frames + JS cost + long tasks |
| LetterGlitch cost/lifecycle (on-screen and off-screen) | ✅ measured |
| News marquee, TechText, orbit | 🟡 frames (orbit 3 frames 5 s apart; marquee/TechText observed only) |
| Curriculum accordion (hover, desktop) | ✅ 4 frames; ✅ 390 px layout |
| Why-this-matters scroll illumination: slow forward, backward, flick-equivalent, 4 viewport sizes, completion | ✅ DOM word-state probe + 7 frames + 390 px frame; ⬜ real trackpad inertia; ⬜ mid-flip easing |
| Modules/Dashboard hover + progress bars | 🟡 computed transition durations; no recording |
| Route transitions | ✅ none exist (code + frames) |
| Arena world movement (click + WASD), enemy approach dialog | ✅ 6+ frames + JS cost + GIF |
| Arena battle: entry, picker, question, attack, wrong answer (earlier frames), streak, victory/confetti | ✅ full fight played (local save restored and verified) |
| Arena Pets / Daily / Map overlay / sound / music | ⬜ |
| Blasts: wheel snap, keyboard attempt, programmatic jump, like toggle | ✅ frames + repro; ⬜ touch swipe/fling; 🟡 ArrowUp test aborted by a screenshot timeout |
| Pro hub intro | 🟡 two sample frames (3 s / 11 s) from the first audit + load metrics |
| AI Tour | 🟡 intro + first step + load metrics; 8 later stages ⬜ |
| Lesson interactives (flashcards, quizzes, games), XP celebration | ⬜ (would write progress to the real account) |
| Performance: JS/frame, long tasks, CLS, heap, DOM | ✅ (dev server, throttled frame clock) |
| FPS / dropped frames / animation jank | ⛔ not measurable here |
| Prolonged-use memory | 🟡 ~40 s only (flat) |
| Reduced motion | 🟡 code review only; ⛔ runtime override test failed to boot the app (inconclusive) |
| Mobile/tablet motion | 🟡 iframe at 390/768 (layout, media queries); ⬜ real touch, scroll inertia, canvas DPR behaviour |

**Evidence size:** `audit/motion/` ≈ 6.5 MB — `recordings/` 4.8 MB (one GIF), `frames/` 1.6 MB (53 images). A leftover copy of the exported GIF sits in the browser's Downloads folder as `d17efe1d-…tmp` (5.0 MB); safe to delete.
**Data protection:** Arena save and settings restored; diff vs a pre-test snapshot showed only the Supabase auth token refreshing on its own. A Blast "like" was toggled in React state only (not persisted).
