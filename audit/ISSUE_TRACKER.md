# Promptly Audit — Issue Tracker

Audit date: 2026-11-04 · Branch: `feat/usernames-and-ui-fixes` @ `911a96b` · Environment: Vite dev server on `localhost:5173` against the project's remote Supabase, browsed in Chrome through a **real signed-in account** (read-only on that account — see TEST_COVERAGE.md).
Screenshot paths are relative to `audit/screenshots/`. "Confirmed" = reproduced in the browser and/or proven in code. "Likely" = strong evidence, one step not directly verified. "Needs verification" = not reproduced.

## Summary table

| ID | Sev | Cat | Title | Confidence | Effort |
|---|---|---|---|---|---|
| FN-001 | High | Functionality | `/profile` is treated as a Pro route: no nav, invisible Save button | Confirmed | S |
| FN-002 | High | Functionality | Leaderboard is 100% hardcoded sample data presented as a live league | Confirmed | S–M |
| LRN-001 | High | Learning | Module quiz answers are guessable (longest option is correct 93%; correct is never option 3) | Confirmed | M |
| PERF-001 | High | Performance | Very heavy assets: 41–128 MB videos, ~2 MB PNGs, ~5.7 MB un-split JS | Confirmed (sizes); load time not measured | M |
| FN-003 | Medium | Functionality/Trust | Footer newsletter fakes success; social links go to generic homepages; "thousands of students" claim | Confirmed | S |
| FN-004 | Medium | Functionality/Trust | Blasts like/save counts are synthesized; Subscribe/Like/Save don't persist | Confirmed | S |
| FN-005 | Medium | Functionality | Theme flash: `theme-init.js` reads the global pref, app reads the per-account pref | Confirmed (this browser) | S |
| UX-001 | Medium | UX | Modules map: module names appear only on hover (invisible on touch) | Confirmed (layout); touch not emulated | S |
| UX-002 | Medium | UX | Dashboard has no "Continue / next step" action | Confirmed | S |
| UX-003 | Medium | UX | `/teacher` for a non-teacher silently shows the student dashboard | Confirmed | S |
| UX-004 | Medium | UX | Arena on phones: HUD cards, hint toast and battle picker cover the play field | Confirmed | M |
| UX-005 | Medium | UX | Arena first quest ("Defeat any glitch") gives no pointer; decorative bug beside Pip looks like an enemy | Confirmed | S |
| DS-001 | Medium | Design | Hero 3D mesh sits behind the intro paragraph at ≤768px (and Pro hero particles cross the paragraph) | Confirmed | S |
| DS-002 | Medium | Design | Blasts at 390px: action rail clipped, video card flush to left edge | Confirmed | S |
| A11Y-001 | Medium | Accessibility | Measured contrast failures (dashboard chips 2.97:1, badge text 2.89:1, Arena "Battle" buttons 2.77:1, FN-001 button 1.04:1) | Confirmed (computed) | S |
| A11Y-002 | Medium | Accessibility | Widespread sub-12px text (dashboard 19 nodes, leaderboard 14, arena list 15) | Confirmed | S |
| A11Y-003 | Medium | Accessibility | Decorative "code rain" 1/0 characters are not `aria-hidden` on Pro pages | Likely (SR not run) | S |
| DATA-001 | Medium | Data | Arena progress is local-only; per-device, not on dashboard; several accounts' keys co-exist in one browser | Confirmed (code); shared-computer impact needs verification | M |
| CODE-001 | Medium | Maintainability | Repo hygiene: 555 MB of videos in `public/`, whole video-production project tracked, git garbage in a OneDrive folder | Confirmed | M |
| A11Y-004 | Low | Accessibility | No "skip to content" link (home, Pro) | Confirmed | S |
| A11Y-005 | Low | Accessibility | Unlabelled inputs (newsletter, join code); avatar swatches named by hex, two identical | Confirmed | S |
| A11Y-006 | Low | Accessibility | Many touch targets < 44px; lesson step pills scroll sideways with no cue | Confirmed (counts); 24px minimum not verified | S |
| UX-006 | Low | Design | Home "How it works": ~300px blank gap + unreadable thumbnails; footer watermark behind copyright; 3–4px horizontal overflow at 390/768 | Confirmed | S |
| UX-007 | Low | UX | Copy/label nits: XP line, "Attempted", decorative reward chests, "Save and continue" on an existing profile, "Pro" implies paid | Confirmed | S |
| UX-008 | Low | UX | Sign-up asks for a display name, then `/username` asks for a username | Likely (code + README) | S |
| SEC-001 | Low | Security | CSP is report-only; security suite used a stub schema and predates the usernames migration | Needs verification | M |
| CODE-002 | Low | Maintainability | Name drift (`de-helpers` / "Neuron"), no tests, lint warnings, mojibake in a Blasts comment, invalid Tailwind shadow value | Confirmed | S |
| **MO-001** | Medium *(provisional)* | Performance/Motion | Home page keeps the main thread ~85–99% busy in long tasks (≈1 s each) in this tab; cause not isolated | Needs verification | M |
| **MO-002** | Medium | Performance/Motion | `LetterGlitch` redraws ~13,200 glyphs/frame (18.8 ms JS) and keeps running when off-screen | Confirmed (measured) | S |
| **MO-003** | Medium | Functionality/Motion | Blasts: playing video is driven by a counter, not the visible slide — scroll that bypasses wheel/key handlers leaves the wrong video playing | Confirmed (JS jump); touch fling Likely | S |
| **MO-004** | Medium | Design/Motion | Blasts: landscape 1920×1080 clip is cropped in the portrait card (caption cut off); all five videos buffered on open | Confirmed | S |
| **MO-005** | Medium | Accessibility/Motion | No reduced-motion handling in LetterGlitch, OrbitImages, NewsFeedStrip, Blasts autoplay, `tour.css`, framer entrances | Confirmed in code; runtime not verified | S |
| **MO-006** | Low | UX/Motion | "How it works" orbit loops endlessly — contradicts "five steps, in order"; cards overlap; unreadable and clipped on phones | Confirmed | S |
| **MO-007** | Medium | Performance/Motion | `/arena` load layout shift CLS 0.111 (> 0.1) | Confirmed (measured, dev) | S |
| **MO-008** | Low | Design/Motion | Random grey glitch blocks flicker over the hero headline | Confirmed (frames) | S |
| **MO-009** | Medium | UX/Motion | Mobile curriculum accordion: only the open panel shows a title (6 of 7 unlabelled) | Confirmed (layout) | S |

---

## Detailed findings

### FN-001 — `/profile` is treated as a Pro route
- **Category / Severity:** Functionality / **High** · **Effort:** Small · **Confidence:** Confirmed
- **Affected:** `/profile` (reached from Dashboard → "Edit my profile"); anywhere a user changes username/avatar or requests teacher access.
- **User impact:** The page has **no navigation bar**, so the user is stranded. The "Save and continue" button is dark text on a dark pill and effectively invisible (computed `rgb(11,26,18)` on `rgb(36,24,20)` = **1.04:1**). The page also loads in the Pro colour scheme.
- **Evidence:** `desktop/profile_1440_top_no-nav.jpg`, `desktop/profile_1440_submit-button-invisible.jpg`, `desktop/profile_1440_submit-button-zoom.png`. DOM: `<html class="pro-mode dyslexia-font pro-light">` on `/profile`, `document.querySelector('nav,header')` → none.
- **Reproduction:** Signed in, open `http://localhost:5173/profile`; scroll to the button; run `getComputedStyle` on it.
- **Root cause (verified in code):** every "is this the Pro section?" check uses `startsWith('/pro')`, which also matches `/profile`: `src/App.tsx:60` (`isProRoute` → hides Nav, applies `--pro-bg`), `src/context/ThemeContext.tsx:14,41`, `src/context/AccessibilityContext.tsx:57`, `public/theme-init.js:8` (`indexOf('/pro') === 0`). The `pro-light` theme remaps `text-white` to a dark colour, hence the invisible button. `ThemeContext.loadMode()` also returns `professional` for any `/pro…` path and persists it (the stored mode for this account was already `professional`).
- **Recommended fix:** One shared helper, e.g. `isProPath(p) = p === '/pro' || p.startsWith('/pro/')`, used in all four places. Re-test `/profile`, `/progress`-style future routes.

### FN-002 — Leaderboard is hardcoded sample data
- **Category / Severity:** Functionality (misleading) / **High** · **Effort:** Small (honest labelling) to Medium (real data) · **Confidence:** Confirmed
- **Affected:** `/leaderboard`; nav item "Leaderboard"; Dashboard "View leaderboard"; FAQ "Is the leaderboard public? Does it show my real name or email?"
- **User impact:** Students see "Ruby League", "Teresa 1,433 XP", "3 DAYS" left and "Reach the top 3 for a reward!" — none of it is real, the signed-in user never appears, and no reward exists. The only disclosure is an 11px footer line, "Sample standings for the current preview."
- **Evidence:** `desktop/leaderboard_1440_top.jpg`; `src/pages/Leaderboard.tsx:11-20` (`SAMPLE_LEARNERS`), `:59` (hardcoded "3 days"), `:55`, `:107-109`.
- **Root cause:** Placeholder page was shipped as a nav destination. The username feature (migration `202611040001`) makes a real leaderboard possible but nothing reads it.
- **Recommended fix:** Either (a) hide the nav item until real data exists, or (b) show an obvious "Preview — not real data" banner at the top and remove the countdown/reward claims, or (c) back it with real data (classroom leaderboard RPC already exists; a public one needs a privacy decision since FAQ promises no real names/emails).

### LRN-001 — Quiz questions can be passed without the content
- **Category / Severity:** Learning / **High** · **Effort:** Medium (content edit + shuffle) · **Confidence:** Confirmed
- **Evidence:** Static analysis of the question bank (`src/data/modules.ts` + `src/arena/data/questionsExtra.ts`, 71 questions parsed, all three-choice): the correct answer is the **unique longest option in 66/71 (93%)** (chance ≈ 33%); `correctIndex` distribution is **0:22, 1:49, 2:0** — it is never the third option. `QuizStep`/`InlineCheck` do not shuffle (the only shuffle is `src/arena/lib/pick.ts:44`). In the live Arena battle the correct answer was visibly the longest (`arena/arena_battle_question.jpg`).
- **User impact:** A student who simply picks the longest option scores ~93%; XP, badges, class assignments and teacher telemetry then overstate learning.
- **Reproduction:** Run the analysis script described above (kept in the session scratchpad, not in the repo); or read any module quiz.
- **Recommended fix:** Rewrite distractors to equal length/specificity, add a fourth option, and shuffle choices per attempt in `QuizStep` and `InlineCheck`. The Arena already shuffles, so it is partly mitigated there.
- **Note:** Not verified that the 2 un-parsed `correctIndex` hits are type definitions rather than questions (they appear in type declarations).

### PERF-001 — Heavy assets
- **Category / Severity:** Performance / **High** (provisional) · **Effort:** Medium · **Confidence:** Confirmed sizes; real-world load time not measured (no Lighthouse run)
- **Evidence:** `public/videos`: 12 files, **555 MB**; lesson videos 41–80 MB each, `short3.mp4` **128 MB**. `public/*.png` module artwork ≈ **1.9–2.2 MB each** (7 files; used by the home curriculum carousel). Existing `dist/` build (not rebuilt by me): `index-*.js` 2.6 MB, `main-*.js` 2.0 MB, `dist-*.js` 1.06 MB (minified, uncompressed) — only `AiTour` is lazy-loaded, so three.js/drei/postprocessing/TensorFlow-related code ships to every page (dev-server resource list also shows `@react-three/drei` and `three` as the largest modules). Home in dev: 217 requests.
- **User impact:** On school Wi-Fi/Chromebooks, video steps and the home page will be slow and expensive; hosting bandwidth scales with every view.
- **Recommended fix:** Re-encode videos (H.264 720p/CRF ~26 should land at a fraction of the size) and host on a video CDN or object storage with range requests; convert PNG artwork to WebP/AVIF at display size; route-split the 3D/Pro/Arena/Blasts code; then measure with Lighthouse on the production build.

### FN-003 — Footer: fake newsletter, generic social links, unverifiable claim
- **Category / Severity:** Functionality/Trust / **Medium** · **Effort:** Small · **Confidence:** Confirmed
- **Evidence:** `desktop/home_1440_footer.jpg`, `desktop/home_1440_cta.jpg`. `src/components/Footer.tsx:9-15` — submit only sets `subscribed=true` and shows "Thank you for subscribing!"; nothing is sent or stored. Social/"GitHub Repository" links go to `https://github.com`, `https://twitter.com`, `https://linkedin.com` (`Footer.tsx:147,178,189,200`). `HeroContent.tsx:232`: "Join thousands of students learning AI" (no evidence in the product).
- **User impact:** Visitors who give an email believe they are subscribed; teachers evaluating the site see broken social proof.
- **Fix:** Wire the form to a real list (or remove it); point links at real profiles/repo or remove them; replace the claim with a verifiable one.

### FN-004 — Blasts engagement is synthetic
- **Category / Severity:** Functionality/Trust / **Medium** · **Effort:** Small · **Confidence:** Confirmed
- **Evidence:** `desktop/blasts_1440_top.jpg`; `src/pages/Blasts.tsx:391-392` (`likeCount = 140 + blast.id*37`, `saveCount = 24 + blast.id*8`), `:382-385` (liked/saved/subscribed are local `useState`), creators such as `@ariachen_ai` are fictional. The "Quiz" action uses a speech-bubble icon.
- **User impact:** Fake social proof; "Subscribe" does nothing; state is lost on refresh. (Whether the Blast quiz itself awards XP was not exercised.)
- **Fix:** Remove counts and Subscribe until real, or persist per-user likes/saves; use a quiz-appropriate icon. Verify each video's content matches its title (the first clip is background gameplay footage with the caption "It's one habit" under "What is a neural network?" — audio not checked).

### FN-005 — Wrong-theme flash on load
- **Category / Severity:** Functionality / **Medium** · **Effort:** Small · **Confidence:** Confirmed in this browser
- **Evidence:** On `/dashboard`, `<html class>` was `dark-mode` immediately after load and `dyslexia-font` (light) three seconds later. `public/theme-init.js` reads the **global** `neuron-accessibility-v2` key (here `lightMode:false`), while the app reads the **per-account** key (`…:user:<id>` → `lightMode:true`).
- **User impact:** A dark flash before the light page for any user with a stale global key (e.g. shared school computers, or accounts migrated from the old key).
- **Fix:** Have `theme-init.js` read the same account-scoped key (store the active user id in a tiny cookie/localStorage item the script can read), or stop writing the global key.

### UX-001 — Module names are hover-only
- **Category / Severity:** UX / **Medium** · **Effort:** Small · **Confidence:** Confirmed at 1440 and 390 layout; real touch not emulated
- **Evidence:** `desktop/modules_1440_top.jpg`, `desktop/modules_1440_hover-label.jpg`, `mobile/modules_390_icons-no-labels.png`. Seven icon-only circles; a label tooltip appears only on hover. The links do have accessible names ("AI Fundamentals, 0% complete").
- **User impact:** First-time and mobile users cannot tell what the circles are or which to start; there is no "Start here" marker.
- **Fix:** Show the module name under each node permanently (it already exists in the DOM) and mark the recommended next node.

### UX-002 — Dashboard has no next action
- **Category / Severity:** UX / **Medium** · **Effort:** Small · **Confidence:** Confirmed
- **Evidence:** `desktop/dashboard_1440_top.jpg`; the only links are View leaderboard, Edit my profile and the module rows. A returning student (Journey B) must pick a module and re-find their place.
- **Fix:** Add a "Continue: <module> – <next step>" card at the top, driven by the existing progress data (the Tools module is 60% done in this account).

### UX-003 — `/teacher` silently falls back to the student dashboard
- **Evidence:** `desktop/teacher_nonteacher_1440_shows-student-dashboard.jpg`. Footer "For Teachers" → `/teacher` → student "Your progress" page with no message.
- **Fix:** Show "Teacher access required — request it in Profile" with a link, or hide the footer link for non-teachers.

### UX-004 — Arena on phones
- **Evidence:** `mobile/arena-world_390.png` (profile + quest cards cover ~40% of the screen; the hint toast "…WASD to move · M for the map" overlaps the bottom action buttons; the top tabs are clipped at "List"), `mobile/arena-battle_390_picker-covers-field.png` (the program picker fills the screen, hiding both combatants and part of the HP bars; keyboard hints shown on touch).
- **Fix:** Collapse HUD/quest into a single compact bar on small screens, hide keyboard hints on touch, and make the picker a bottom sheet so the field stays visible. (Actual touch controls/virtual joystick not tested.)

### UX-005 — First Arena quest is not discoverable
- **Evidence:** `arena/arena_world_click-to-talk.jpg`. Quest: "Defeat any glitch in the data field." The prominent bug sprite beside Pip is decorative (clicking only walks the player); the real glitch is a purple blob below the fold of the first screen. Also the enemy's "Weak to: AI Fundamentals" label did not match the first question served (Future of AI) — mechanic unclear (needs verification).
- **Fix:** Pulse the nearest glitch or add a quest arrow; make decorative sprites visually distinct from enemies.

### DS-001 — Hero mesh behind copy
- **Evidence:** `mobile/home_390_top.png`, `tablet/home_768_brain-over-text.png` (mesh lines and dots cross the words in the paragraph); desktop is fine (`desktop/home_1440_top_light.jpg`). Pro hero: `desktop/pro_hub_1440_loaded.jpg` particles cross the paragraph.
- **Fix:** On narrow widths place the 3D object below the copy or lower its opacity behind text.

### DS-002 — Blasts on phones
- **Evidence:** `mobile/blasts_390_rail-clipped.png`: the like/quiz/save/share rail is cut off at the right edge ("Share" label clipped) and the card touches the left edge.

### A11Y-001 — Measured contrast failures
- **Method:** in-page script computing foreground/background contrast from computed styles (ignores images/gradients, so the home page figures are unreliable and omitted).
- **Evidence:** Dashboard: "Not started" chips 10px @ **2.97:1**; badge descriptions 11px @ **2.89:1**; "No active streak" 2.97:1. Arena list: nine "Battle" buttons 14px bold @ **2.77:1**. Lesson page is mostly fine (4 of 68 text nodes below AA, one is the intentionally disabled Quiz tab at 2.39:1). FN-001 button 1.04:1.
- **Fix:** Darken the secondary text colour used for chips/descriptions to ≥ 4.5:1; darken Arena button green or use dark text.

### A11Y-002 — Tiny text
- **Evidence:** text under 12px: dashboard 19 nodes, leaderboard 14 (e.g. 9px podium labels), arena list 15, home news strip 15 (10px).
- **Fix:** Raise the floor to 12px (ideally 13–14px for body-level information).

### A11Y-003 — Code-rain digits exposed to assistive tech
- **Evidence:** `/pro`: hundreds of `<span class="code-rain-particle">` with "1"/"0" and no `aria-hidden`; they are the first text in `main.innerText`. Screen reader output was **not** tested.
- **Fix:** `aria-hidden="true"` on the backdrop container (same check for the home `CodeBackdrop`).

### DATA-001 — Arena progress is local only
- **Evidence:** No Supabase/fetch calls under `src/arena` or `src/pages/arena`; state in `localStorage` key `promptly-arena-v1:user:<uid>`. Dashboard "Synced" refers to learning progress only. The test browser holds keys for at least four user ids plus guest, and some global (unscoped) keys (`neuron-progress-v2`, `neuron-bonus-xp-v1`).
- **User impact:** Arena progress disappears on another device or after clearing site data; on a shared school computer another student may see unscoped leftovers (needs verification).
- **Fix:** Decide whether the Arena should sync; at minimum say "saved on this device" in the Arena stats and clear/scope all keys on sign-out.

### CODE-001 — Repository and asset hygiene
- **Evidence:** 555 MB `public/videos` tracked in git (pack ≈ 166 MB); `promptlyvids/` (a separate Remotion-style video production project with mp3/wav/mp4 binaries and its own `package.json`) is tracked in the web repo and is linted with it; `git count-objects` reports ~100 `tmp_obj_*` garbage files (the repo lives in a OneDrive-synced folder, which can interrupt git writes).
- **Fix:** Move video source to its own repo or storage, use Git LFS/CDN for delivery assets, keep the working repo outside OneDrive, run `git gc`/`git fsck`.

### Low-severity items
- **A11Y-004** No skip link on home or Pro (landmarks exist: 1 `main`, 2 `nav`, 1 `footer`, 1 `h1`).
- **A11Y-005** Newsletter email input has only a placeholder; dashboard join-code input has placeholder only (and that placeholder is barely visible); profile avatar swatch accessible names are hex codes (`Use #87F2B0`) and two swatches are the same colour.
- **A11Y-006** Dashboard 12 of 37 and lesson page 25 of 44 interactive elements are < 44px at 390px; lesson step pills overflow sideways with "Mini-game"/"Quiz" cut off and no scroll cue. (WCAG 2.2 AA 2.5.8 requires 24px — not separately measured.)
- **UX-006** `desktop/home_1440_scroll3_how-it-works-blank.jpg`: ~300px blank space under "Every module is one unit…" before the diagram; thumbnails in the diagram are too small to read; footer watermark sits behind the copyright text; page scroll width is 393 (390 viewport) and 772 (768 viewport) — a few pixels of horizontal scroll from the news strip.
- **UX-007** Dashboard "120/175 XP" vs "120 / 1275 total XP earned" is ambiguous; "Attempted" for a module at 20%; decorative chests (`role=img`) captioned "A chest of rewards is waiting!"; `/profile` button says "Save and continue" for an existing profile; the "Pro" label implies a paid tier though no billing exists.
- **UX-008** `AccountLogin` sign-up collects a name and `/username` later collects a username (`AccountLogin.tsx`, README) — likely redundant; rendered sign-up not tested.
- **SEC-001** `vercel.json` ships a `Content-Security-Policy-Report-Only` header (not enforcing). `security/REPORT.md` (113 PASS) ran against a **stub** schema for profiles/step_completions/quiz_attempts and is dated 2026-10-28, before the `202611040001_usernames` migration; the migration's design (client cannot write `username`, `claim_username` security-definer using `auth.uid()`) reads sound but was not run. `username_available` is granted to `authenticated` (username enumeration is inherent to availability checks).
- **CODE-002** `package.json` name is `de-helpers` and README title is "Neuron" (product is Promptly); no `test` script or test files; `oxlint` reports warnings only (fast-refresh exports, unused imports in `promptlyvids`); mojibake in a comment at `Blasts.tsx:498`; Tailwind class `shadow-[0_22px_60px_rgba(21, 62, 37,0.25)]` in `Leaderboard.tsx:50` contains spaces and probably does not apply (not verified visually). Duplicated `startsWith('/pro')` logic is the root cause of FN-001.

---

## Motion audit additions (2026-11-04) — details in `MOTION_AUDIT_REPORT.md`, raw data in `motion/measurements/measurements.md`

> Measurement caveat for all MO items: `requestAnimationFrame` was clamped to ~1 Hz in the test tab (also on a static control page), so **no FPS/jank figure exists**; costs below are JS ms per callback, long tasks, CLS and counters. Browser = Brave, Vite dev server.

### MO-001 — Home main-thread blocking (provisional)
- **Severity:** Medium (raise to High if reproduced in a foreground browser) · **Effort:** M · **Confidence:** Needs verification
- **Affected:** `/` (landing page). **Evidence:** 6–7 long tasks per 6–7 s idle window, total 5.8–6.9 s, max ~1 s; at load 7 long tasks / 3.5 s. Controls: `/glossary` 0, `/arena` idle 0, `/modules` 1×65 ms. Hiding the hero `<section>` → 0; hiding any one of its two child blocks → 0; hiding all canvases or dropping the LetterGlitch loop → unchanged (`measurements.md §3`).
- **User impact (if it reproduces in real use):** laggy scroll/clicks on the first page every visitor sees, worst on school Chromebooks.
- **Repro:** open `/`, observe `PerformanceObserver({type:'longtask'})` for 6 s.
- **Root cause:** not established; possibly an interaction with the throttled frame clock.
- **Fix:** profile in DevTools Performance (foreground, production build, 4× CPU throttle) and fix what dominates; fix MO-002 regardless.

### MO-002 — LetterGlitch cost and lifecycle
- **Severity:** Medium · **Effort:** S · **Confidence:** Confirmed
- **Evidence:** `animate#262` avg 18.8 ms / max 23.2 ms per frame with the hero visible, 17.5 / 19.1 ms with it scrolled off-screen; 66,096 `fillText` calls in 5 s (≈13,200/frame); no reduced-motion references in `LetterGlitch.tsx`; used at `Home.tsx:18` and `ProHub.tsx:162`.
- **Fix:** draw only cells that changed, cap to ~10–15 fps, pause when off-screen/hidden, honour reduced motion.

### MO-003 — Blasts active slide desync
- **Severity:** Medium · **Effort:** S · **Confidence:** Confirmed (programmatic jump); real touch fling Likely
- **Evidence:** `Blasts.tsx:690-749` — `isActive={i === current}` where `current` changes only in `goNext/goPrev` (wheel, touch end, keys). After jumping to slide 5 the 2nd video stayed `playing @12.5 s` and slide 5 stayed paused (`motion/frames/blasts/fifth-blast-…_f1.jpg`).
- **User impact:** wrong audio/video playing, visible clip frozen, after any scroll not routed through those handlers (scrollbar drag, fling across slides, find-in-page, assistive tech).
- **Fix:** derive the active slide from an IntersectionObserver on the slides (single source of truth), keep wheel/keys as helpers.

### MO-004 — Blasts landscape clip cropped; eager buffering
- **Severity:** Medium · **Effort:** S · **Confidence:** Confirmed
- **Evidence:** slide 5 `ai-fundamentals.mp4` is 1920×1080 in a portrait card; the burned-in caption is cut off behind the overlay; all 5 videos at `readyState 4` on open with `preload="metadata"` (files are 41–128 MB, see PERF-001).
- **Fix:** re-export vertical, or use `object-fit: contain` with blurred fill; preload only the active/next video.

### MO-005 — Reduced-motion gaps
- **Severity:** Medium · **Effort:** S · **Confidence:** Confirmed in code (0 `reduce` references); runtime not verified (test harness failed to boot the app)
- **Affected:** LetterGlitch, OrbitImages, NewsFeedStrip marquee, Blasts autoplay, `components/tour/tour.css` keyframes, framer entrances without `MotionConfig reducedMotion`. Strong coverage elsewhere (Arena CSS, backdrops, GSAP accordion, ParticleText, TechText, Tour, ArenaBattle).
- **Fix:** add the same `matchMedia`/`useReducedMotion` guard; consider `<MotionConfig reducedMotion="user">` at the app root.

### MO-006 — Orbit contradicts "five steps, in order"
- **Severity:** Low · **Effort:** S · **Confidence:** Confirmed (`motion/frames/home-orbit-accordion/orbit-5s-apart_f1-3`, `mobile-390/…_f1`). Extends UX-006 (which noted tiny thumbnails). Fix: numbered static sequence, or pause on hover/focus + static layout under reduced motion.

### MO-007 — Arena load layout shift
- **Severity:** Medium · **Effort:** S · **Confidence:** Confirmed (CLS 0.1114, 1 shift, dev server). Fix: reserve the world container size / avoid applying the camera offset after first paint.

### MO-008 — Glitch blocks over the headline
- **Severity:** Low · **Effort:** S · **Confidence:** Confirmed (`motion/frames/home-entrance/home_entrance_t3_0.45x.jpg`: block over "T" of "Think critically"). Fix: exclude the text column from the random-block area.

### MO-009 — Mobile curriculum accordion unlabeled
- **Severity:** Medium · **Effort:** S · **Confidence:** Confirmed (`motion/frames/mobile-390/…_f2`; touch not emulated). Same family as UX-001. Fix: always show the title on each panel in the vertical layout.

### Updates to existing issues
- **LRN-001** — new live evidence: in the Arena battle the longest option was the correct one on every question I answered (3 of 3, over two sessions), even with shuffled order.
- **DS-001** — add: random grey blocks (MO-008) also cross the desktop headline; Pro hero particles cross the paragraph at rest.
- **FN-004 / MO-003 / MO-004** — Blasts now has four related defects (fake counts, state-only controls, desync, cropped landscape clip).
- **PERF-001** — Blasts buffers all five videos on open (`readyState 4`), compounding the file sizes.
- **A11Y-003** — Home/Pro decorative backdrops remain a candidate for `aria-hidden`; Arena CSS motion is correctly reduced.
- **Confirmed fixed / no issue:** "Why this matters" scroll illumination completes (all 40/40 words lit, forward and backward, at 390×844, 1280×420, 1536×702, 1920×1080).
