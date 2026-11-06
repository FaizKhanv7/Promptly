# Promptly — Animation, Motion & Interaction Audit

**Date:** 2026-11-04 · audit-only (no application code, database or user data changed) · companion to `PROMPTLY_AUDIT_REPORT.md`, `ISSUE_TRACKER.md` (new issues `MO-001…MO-009`), `IMPROVEMENT_ROADMAP.md`, `TEST_COVERAGE.md`
Evidence: `audit/motion/` — `frames/` (53 time-ordered screenshots), `recordings/` (1 GIF), `measurements/measurements.md` (all raw numbers), `scripts/README.md`.

## 0. Read this first — what "recorded and reviewed" means here

| Requested | What I could actually do | Consequence |
|---|---|---|
| Playwright / continuous video | Not available (I did not install browsers or dependencies into your project; the browser tool has no video capture). The extension's **GIF recorder captures one frame per tool action**, not continuous video. | One GIF was exported: `recordings/arena_walk-battle-attack_session.gif` (18 action-driven frames, 1536×702, **4.8 MB**). I judged motion from **individual frames I looked at** (screenshots taken at known intervals after each trigger), **not by watching the GIF play**. |
| Frame rate / dropped frames | **Impossible in this setup.** `requestAnimationFrame` is clamped to ~1 Hz in the automation tab, even on a static control page. | **No FPS or "smoothness" figure below is measured.** Smoothness scores are judgement from code, per-frame JS cost and frames, and are provisional. |
| Mid-transition capture | Screenshot latency is ~0.4–1 s, longer than most UI transitions (0.15–0.6 s). | I can confirm start state, end state, timing envelope and completion; I usually **cannot** see in-between easing. |
| Real touch / mobile emulation | Iframes at exact widths (390, 768): layout and media queries only; no touch events, no mobile browser chrome. | Touch behaviour (swipes, flings, tap-hover) is **untested**. |
| OS reduced-motion | Cannot flip the OS setting; my override harness failed to boot the app. | Reduced-motion = **code assessment only**. |

What *is* measured (valid despite the clamp): JS milliseconds per animation callback, long tasks, layout shift, heap/DOM counts, event-loop drift, per-call counters (e.g. 13,200 glyph draws/frame), and real DOM/animation state at chosen scroll positions. The browser is **Brave** on a Vite **dev** server, so absolute numbers will differ from production (see `measurements.md`). The account was a real signed-in one; Arena changes were local-only and restored (only the Supabase auth token rotated by itself — local state otherwise identical to my pre-test snapshot).

## 1. Component-by-component findings

Verdict scale: **polished · acceptable · distracting · unfinished · broken**.

### 1.1 Home hero — particle "AI" morph, wireframe brain, glitch blocks (`Home.tsx`, `ParticleText`, `BrainScene`, `CodeBackdrop`)
- **Purpose / trigger:** brand moment; runs on load, continuously.
- **Expected:** a clear headline with an eye-catching 3D mark that doesn't compete with text.
- **Observed (frames `home-entrance/home_entrance_t1…t5`):** no staged entrance — headline, copy and CTAs are fully present on the first rendered frame (good: nothing blocks reading). The dotted brain forms the letters "AI" inside the mesh within the first ~1–2 s of frames (exact time unknown given screenshot latency), holds, and the mesh slowly turns. Grey square "glitch" blocks pop in and out at random positions on every frame and **at times sit on the headline** (t3: block over the "T" of "Think").
- **Visual quality:** *polished* concept; the random grey blocks read as *distracting* when they overlap type.
- **Performance (measured):** see 1.2 and §2. JS per frame for this stack ≈ 22 ms (LetterGlitch 18.8 + particles 2.3 + WebGL loop 1.0 + other 0.3), above a 16.7 ms budget on this machine. Home also shows 6–7 one-second long tasks per 6–7 s idle window (cause unresolved, `measurements.md §3`).
- **Mobile (390/768, layout only):** the mesh sits behind the paragraph and crosses the words (already DS-001).
- **Accessibility:** backdrop canvases/blocks not `aria-hidden` verified only for Pro (A11Y-003); `ParticleText` and `CodeBackdrop` honour reduced motion in code; `LetterGlitch` does not.
- **Severity:** Medium (MO-001 main-thread blocking — *needs verification*; MO-008 blocks over headline — Low).
- **Fix:** keep the hero; stop random blocks crossing the text column; investigate the main-thread stall in a foreground DevTools profile.

### 1.2 LetterGlitch full-screen backdrop (`LetterGlitch.tsx`, used on Home and Pro)
- **Purpose:** ambient "code" texture. **Trigger:** continuous (`glitchSpeed 70`, `smooth`).
- **Observed/measured:** one canvas 1909×877 redrawn **every frame** (≈13,200 `fillText` calls per frame; 18.8 ms avg, 23.2 ms max JS) and **keeps running when scrolled off-screen** (17.5 ms avg at y=5000). No `prefers-reduced-motion` check (0 references).
- **Quality:** the effect is subtle (pale glyphs) — the cost is out of proportion to what users see. *Acceptable visually; unfinished technically.*
- **Severity:** **Medium (MO-002, Confirmed).**
- **Fix:** draw only changed cells (or cache glyph atlas), cap to ~10–15 fps, pause via IntersectionObserver/`visibilitychange`, honour reduced motion.

### 1.3 "AI in the news" marquee (`NewsFeedStrip.tsx`)
- **Observed:** cards drift left continuously (positions differ between frames); readable; 10px source/time text (A11Y-002). Reduced-motion: 0 references in the file (MO-005). Pause-on-hover not tested.
- **Verdict:** acceptable. **Severity:** Low (covered by MO-005).

### 1.4 "The future is here" TechText scramble (`TechText.tsx`)
- **Observed:** in the earlier audit's frame the first letter was caught mid-effect showing a selection-box with "T 50×61" label; settles to plain headline. Honours reduced motion in code. Verdict: acceptable; mid-effect state looks like a design-tool artefact if caught (not reproduced at rest).

### 1.5 "How it works" orbit (`HowItWorksShowcase` → `OrbitImages`)
- **Purpose:** show the five-step module structure. **Trigger:** continuous 30 s loop (JS-driven; no CSS animation found).
- **Observed (`home-orbit-accordion/orbit-5s-apart_f1…f3`):** five thumbnails revolve around an ellipse; frames 5 s apart show consistent travel. Cards occasionally overlap each other and a label (f1: "Short Videos" card over "Minigame"). Thumbnails are too small to read at any position; at 390 px they shrink further and the leftmost card clips (`mobile-390/…f1`).
- **Assessment:** *acceptable as decoration, but it contradicts its own heading* "five steps, in order" — a looping carousel has no start/end/numbering. No reduced-motion handling. 
- **Severity:** Low (MO-006); **Fix:** number the steps / show them as a static sequence (or pause on hover/focus and add reduced-motion static layout).

### 1.6 Curriculum accordion (GSAP, `AccordionGallery`)
- **Trigger:** hover (default). **Expected:** hovered panel expands, others compress.
- **Observed (`accordion-hover_f1…f4`):** hover on a far panel expanded it within the screenshot interval; one frame caught the transition mid-flight (panel edge 314 → 309 px settling), final layout stable by +1.5 s; all panels keep their shape; titles fade in. 0.6 s `power3.out` — good pacing. Respects reduced motion (`prefersReduced → duration 0`).
- **Mobile (`mobile-390/…f2`):** becomes a vertical stack with one panel open (default "Ethical AI Usage"); **the other six panels show no module name**, so users must tap blindly (MO-009; same family as UX-001).
- **Verdict:** desktop **polished**; mobile **unfinished**. **Severity:** Medium for MO-009.

### 1.7 "Why this matters" scroll text illumination (`WhyItMattersScroll.tsx`) — the priority item
- **Purpose:** word-by-word emphasis tied to scroll; two cards, each with its own 1×viewport scroll segment.
- **Test method:** controlled scrolling through the whole range **forward and backward** with real word-state reads at 4 viewport sizes (§4 of `measurements.md`), plus frames (`why-matters-reveal/why-matters_frame1…7`). Fast flicks are covered by the fact that state is a pure function of scroll position (verified: monotonic forward at every size).
- **Observed:** card 1 begins lighting ~0.07 vh in, is fully lit by ~0.88 vh, holds fully lit until the flip; card 2 does the same and **all 40/40 words — including the final "it." — are lit and stay lit through the unpin**, at 1536×702, 390×844, 1280×420 and 1920×1080. Backward scrolling re-enters card 1 fully lit (no dim/half state), flip thresholds are identical both ways (no jitter). Frames show a clean dim-grey → dark progression, legible at every step; the final frame shows the whole paragraph dark. Pacing scales with viewport height (≈ 330 px of scroll per card at 420 px tall; ≈ 850 px at 1080 px).
- **Limits:** the 0.6 s rotateX card entrance was only seen at its start/end states; mid-flip easing not captured. Smooth-scroll behaviour (page uses `scroll-behavior` smoothing) was exercised via instant jumps, not by real trackpad inertia. Each scroll event triggers 3 React state updates (code); no long tasks were seen in this section's scripted pass, but frame cost wasn't measurable.
- **Verdict:** **polished.** The earlier "last word never lights" bug is **confirmed fixed**. No new issue. Preserve.
- **Accessibility:** dim state (`text-white/20` → pale grey) is intentionally low-contrast until lit; screen readers read the whole sentence regardless. Reduced motion: card flip uses framer `initial/animate` with no reduced-motion switch (MO-005, minor).

### 1.8 Module map & dashboard micro-interactions (`/modules`, `/dashboard`)
- **Observed:** hover transitions are 0.15 s on cards/buttons (snappy, consistent); module-node name tooltip appears on hover (earlier audit). `ProgressBar` animates width 0→x% over 0.6 s ease-out (framer), though the dashboard's module bars themselves have `transition-duration: 0s` (they appear instantly). Page loads show tiny layout shifts only (CLS ≤ 0.0005).
- **Verdict:** polished and fast. Minor: animating `width` triggers layout each frame (cheap here). No issue filed.

### 1.9 Page/route transitions
- No route-level transition (`App.tsx` has no `AnimatePresence`); pages swap instantly and reset scroll with `behavior:'instant'`. Arena world → battle is a hard route change: the first frame after pressing **1** already shows the battle scene fully formed (`arena-battle/entry-dialog-then-battle_f4`). 
- **Verdict:** acceptable and consistent; a short crossfade would add polish but is optional (roadmap P3). Not an issue.

### 1.10 Arena world — movement and ambient animation (`/arena`)
- **Test:** real clicks and keyboard (`A`×12, `S`×12) with frames (`arena-walk/walk-click-then-WASD_f1…6`), plus the exported GIF.
- **Observed:** click-to-walk reaches the target within about a second (player ends at the clicked spot; camera follows with the player centred); WASD moves immediately and the camera scrolls the world; world props (lamps, shop robot, glitch with "?!" bubble, Pip bobbing) are alive but subtle; Pip shows a "Talk to Pip · 4" prompt. Clicking an enemy walks you next to it and opens a **confirmation dialog** ("Hides plain ideas behind fancy words. 1. Battle! 2. Not yet") rather than throwing you into a fight — a good pacing decision.
- **Performance (measured):** JS per frame **0.1 ms avg / 0.7 ms max** while idle and while walking; **0 long tasks** in 8 s idle; heap steady (123→124 MB). Arena DOM is large (2,634 nodes) but cheap on JS.
- **Load:** **CLS 0.111** on `/arena` load (single shift) — above the 0.1 "good" threshold (MO-007).
- **Mobile (390):** HUD cards cover ~40% of the screen; hint toast overlaps bottom buttons (UX-004, existing).
- **Reduced motion:** all ~20 Arena CSS keyframes are disabled under reduced motion in `index.css`; `Overworld.tsx` references reduced motion. **Strongest accessibility handling in the product.**
- **Verdict:** **polished.** Severity of problems: Medium (MO-007 CLS), plus existing UX-004/UX-005.

### 1.11 Arena battle — entry, picker, question, attack, feedback, victory
- **Test:** played a full fight on a real input path for entry (`1`), program pick (`1`), answer (`2`), then a scripted click loop to finish; frames in `arena-battle/` and the GIF; local save restored afterwards (and verified).
- **Observed:**
  - *Entry:* instant cut to the battle scene; combatants idle (enemy bobs slightly), HP bars and token pips present, "Choose a program" modal with three coloured cards (Ping 12 dmg / Query 22 / Deploy 36) and key hints.
  - *Question:* programme choice → question card with topic/difficulty chips, 3 answers, clear and immediate.
  - *Attack/damage:* correct answer → enemy gets a **yellow impact burst + dizzy face**, enemy HP bar drops (48/60) and an explanation card appears ("Direct hit! 12 damage", correct answer, rationale, source link). A "3 in a row · BONUS" streak pill appears; later hits show "Streak ×1.5" and "Pet strike! +15 damage".
  - *Wrong answer (from the previous audit's frames):* player takes damage with a red ring burst and the correct answer + reason are shown — constructive and readable.
  - *Result:* at 0 HP a **"Claim victory"** gate, then a confetti burst, gold "VICTORY!", reward chips (+18 credits, chest +16, +14 XP, pet +11 XP), per-topic tally and *Back to the map / Fight again*.
- **Visual quality:** cohesive and **polished**; the feedback hierarchy teaches *why* an answer was right.
- **Observations / minor:** the player sprite doesn't visibly act when attacking (no projectile or lunge seen in the captured frames — could be sub-0.4 s); the feedback card covers the arena so impact is seen only at the edges; I did not see an enemy defeat animation before "Claim victory" (enemy sits at 0 HP until the claim). The longest answer was the correct one in **both** questions I answered live (supports LRN-001).
- **Performance (measured):** FX canvas 1.2 ms avg / 8.5 ms max during the attack, 1.0 / 13.2 ms during confetti — comfortably inside budget; no long tasks.
- **Mobile (390):** the picker modal fills the screen and hides both combatants (UX-004).
- **Reduced motion:** `ArenaBattle` uses `useReducedMotion`.
- **Severity:** none new beyond existing UX-004; recommendation: add a visible hit/defeat beat before the victory gate.

### 1.12 Blasts — vertical video scroller (`/blasts`)
- **Test:** real wheel input (3 ticks), keyboard, JS jump, frames (`blasts/…`).
- **Observed (good):** **scroll-snap mandatory**; 3 wheel ticks advanced exactly one Blast (scrollTop 701.6 = one viewport); the previous video paused and the next one began playing (short1 paused @18.6 s → short2 playing); mute/pause overlay, progress bar and action rail respond; videos autoplay muted.
- **Observed (problems):**
  1. **Active-video desync (MO-003, Confirmed by repro):** which video plays is driven by a React `current` counter changed only by wheel/touch/keyboard handlers (`Blasts.tsx:690-749`), not by what is actually visible. After a programmatic jump to the 5th slide, the 1st-then-2nd video **kept playing** while the 5th stayed paused. Any scroll that bypasses those handlers — hidden-scrollbar drag, touch fling over several slides, find-in-page, assistive tech — can produce the same state. (Touch case is **Likely**, not tested.)
  2. **Landscape video in a portrait card (MO-004, Confirmed):** the 5th clip (`ai-fundamentals.mp4`, 1920×1080) is cropped to fill the vertical card; its burned-in caption is cut off behind the bottom overlay (`blasts/fifth-blast-…_f1`). All five videos report `readyState 4` on page open despite `preload="metadata"` (so they are being buffered up-front).
  3. Like count changed 325→326 and the heart turned red on click (local state only; FN-004).
- **Mobile (390):** action rail clipped, card flush to the left edge (DS-002, existing). Swipe handling exists in code (`onTouchEnd` delta > 50) but touch was not tested; it combines with native scroll-snap, so double-advance on fling is plausible.
- **Accessibility:** autoplaying video with no reduced-motion check; there is a pause control and mute by default.
- **Verdict:** desktop **acceptable** (nice snap feel); robustness **unfinished**. **Severity:** Medium ×2.

### 1.13 Pro hub intro (`/pro`, `HeroDiveScene`, particle swarm → headline)
- **Observed (frames from the first audit: `pro_hub_1440_intro-midanim.jpg` → `pro_hub_1440_loaded.jpg`):** a dispersed particle swarm resolves into the headline; at ~3 s the text is washed out and illegible and at ~11 s it is crisp (I only have those two sample times, so the intro takes somewhere between 3 and 11 s); a **"Skip intro"** control is present and **"Replay intro"** appears afterwards. Particle field still crosses the paragraph at rest.
- **Performance (measured):** 3 long tasks / 215 ms at load; CLS 0.
- **Reduced motion:** `ProHub`/`ProBackdrop` honour it in code. **Verdict:** acceptable — long but skippable; **distracting** if a user can't find Skip. No new issue (DS-001 already covers overlap).

### 1.14 AI Tour (`/tour`)
- **Observed:** intro screen and first step render cleanly; "Begin the tour" reveals a prompt box that **types "Why is the sky blue?"** with chips (Sky question / Ocean question / Explain like I'm 10 / Finish the sentence); the green neuron field idles; breadcrumbs for 9 stages across the top. **`ArrowRight` did not advance while the input was focused.** I did not walk the remaining eight 3D stages.
- **Performance (measured):** 5 long tasks / 724 ms (max 393 ms) at load; after Begin + 11 s only 1 long task (57 ms); CLS 0.0208; heap 123→129 MB.
- **Verdict:** first step **polished**; rest **untested**. `AiTour` uses `useReducedMotion`; `tour.css` keyframes have no reduced-motion block.

### 1.15 Not tested (explicitly)
Lesson interactive components (flashcard flips, quiz option feedback, mini-games, BlastGame/Royale/Race) and the XP celebration (2.3 s toast) — triggering them records progress on the real account; Arena Pets/Daily/Map overlay/sound; hover micro-interactions on every control; touch gestures; loading/disabled-state animations beyond what is noted.

## 2. Performance summary (measured vs. judged)

| | Result | Type |
|---|---|---|
| FPS / dropped frames | **not measurable** (rAF clamped to ~1 Hz, also on a static page) | limitation |
| JS per frame, Home hero stack | ≈ 22 ms avg (LetterGlitch 18.8) — over a 16.7 ms budget; LetterGlitch still 17.5 ms when off-screen | **measured** |
| JS per frame, Arena world / battle FX | 0.1 / 1.0–1.2 ms avg (peaks 8.5–13.2) | **measured** |
| Long tasks at load | Home 7 / 3.5 s (max 974 ms); Tour 5 / 724 ms; Dashboard 4 / 443 ms; Arena 4 / 298 ms; Pro 3 / 215 ms; others ≤ 1 / 68 ms | **measured** (dev, throttled tab) |
| Home idle blocking | 85–99% of main-thread time in long tasks over 6–7 s; cause not isolated; hiding the hero removes it | **measured**, cause open |
| Layout shift | Arena load 0.111 (> 0.1); Tour step 0.021; all others < 0.002 | **measured** |
| Memory over ~40 s | flat on `/` and `/arena` (GC sawtooth) | **measured**, short |
| Input responsiveness | Event Timing observer (≥ 16 ms) logged 0 slow events in the 8 s Arena idle window; **not measured during input**. Arena/Blasts inputs had produced their result by the next screenshot (sub-second) | partly measured, partly visual |
| Smoothness / easing quality | not assessable from frames | judgement only |

## 3. Reduced-motion assessment (code-based)
- **Handled well:** all Arena CSS keyframes (`index.css:389, 478, 491`), code-rain backdrops (`:110`), theme switch, Accordion (GSAP), `ParticleText`, `TechText`, `NeuronBackdrop`, `CodeBackdrop`/`ProBackdrop`, `Badge3D`, `XpCelebration`, `Tutorial`, `AiTour`, `ArenaBattle`, `Overworld`, `Leaderboard`.
- **Not handled (0 `reduce` references):** `LetterGlitch` (keeps redrawing), `OrbitImages` (keeps orbiting), `NewsFeedStrip` (marquee), Blasts autoplay, `tour.css` keyframes (`tour-packet-rise`, `tour-plate-flare`, `tour-neuron-fire`, `tour-caret`), and framer-motion entrances that use `initial/animate` without a `MotionConfig reducedMotion` (e.g. the Why-this-matters card flip).
- Runtime confirmation **not done** (harness failed) → MO-005 is *Confirmed in code, Needs verification at runtime*.

## 4. Scores (expert judgement, 1–10; smoothness-related scores are provisional because FPS could not be measured)

| Dimension | Score | Basis |
|---|---|---|
| Animation smoothness | **6** *(provisional)* | Arena and scroll sections are cheap on JS and look consistent; Home hero stack exceeds a frame budget by JS cost alone and shows heavy main-thread blocking (unresolved); no FPS data. |
| Visual polish | **8** | Cohesive effects (accordion, scroll reveal, battle feedback, victory); marred by random grey blocks over the headline, mobile orbit/accordion. |
| Responsiveness | **7** | 0.15 s hover feedback, immediate Arena input, confirm-before-battle; Blasts state desync and dev-tab blocking on Home. |
| Timing and pacing | **8** | 0.6 s eases, ~0.85 vh reveal, 2.3 s XP toast, skippable intros; the Pro intro is long (3–11 s); no staged home entrance (fast to content). |
| Scroll animation quality | **8** | Why-this-matters verified complete at 4 viewport sizes forward/back with no stuck words; orbit isn't scroll-linked; each scroll event does React state updates. |
| Arena animation quality | **8** | Clear feedback, streak/pet effects, victory confetti; missing visible defeat beat; CLS 0.111 on load; mobile layout cramped. |
| Motion consistency | **7** | Consistent easing language and 0.15–0.6 s timings; Arena vs site styles differ by design; hover-triggered patterns (accordion, module labels) not touch-friendly. |
| Accessibility (motion) | **6** | Excellent in Arena and backdrops; gaps in LetterGlitch/Orbit/marquee/Blasts/tour CSS; reduced-motion not runtime-verified. |

## 5. Summary
**Most important motion-related issues:** (1) Home hero stack is expensive — LetterGlitch alone ≈ 13k glyph draws and 17–19 ms JS per frame, even when off-screen, and the home page shows near-continuous main-thread blocking in this tab (MO-002, MO-001). (2) Blasts' playing video can desynchronise from the visible slide, and a landscape clip is cropped in the portrait card (MO-003, MO-004). (3) Reduced-motion gaps in several continuous animations (MO-005). (4) Arena load CLS 0.111 (MO-007). (5) Mobile: the curriculum accordion hides six of seven titles and the orbit is illegible/clipped (MO-009, MO-006).

**Animations worth preserving:** the Why-this-matters word illumination (complete and robust), the GSAP curriculum accordion on desktop, the Arena battle loop (program picker → question → impact burst → explanatory feedback → victory/confetti), the pre-battle confirmation dialog, the Blasts snap-scroll feel, and the consistently fast 0.15 s hover feedback.

**Improvements that would make it feel more polished:** pause/limit LetterGlitch (visibility + dirty-cell drawing + fps cap); keep random glitch blocks out of the headline column; derive Blasts' active slide from IntersectionObserver and `object-fit: contain` (or blurred-fill) for landscape clips; add reduced-motion handling to LetterGlitch/Orbit/marquee/Blasts/tour CSS; reserve space for the Arena world to remove the load shift; show titles on every curriculum panel on touch; give the battle a visible attack/defeat beat before "Claim victory"; confirm the home-page main-thread stall in a foreground DevTools profile before and after the LetterGlitch fix.
