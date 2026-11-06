# Promptly — Improvement Roadmap (proposal, nothing implemented)

Effort: S ≈ under a day, M ≈ 1–3 days, L ≈ a week+. IDs refer to `ISSUE_TRACKER.md`. Preserve the existing identity (palette, Lexend-style type, Pip, Arena art); every item below fixes an identified problem.

## Priority 0 — Broken essentials and trust-breaking placeholders

| Order | ID | Change | Effort |
|---|---|---|---|
| 1 | FN-001 | Replace the four `startsWith('/pro')` checks (`App.tsx`, `ThemeContext.tsx`, `AccessibilityContext.tsx`, `public/theme-init.js`) with one `isProPath()` that matches `/pro` and `/pro/…` only. Re-test `/profile`, `/pro`, `/pro/modules`, `/teacher`. | S |
| 2 | FN-002 | Leaderboard: remove it from the nav until real, or add a prominent "Preview – sample data" banner and drop the countdown/reward text; then back it with real usernames (privacy decision needed because the FAQ promises no real names/emails). | S → M |
| 3 | FN-003 | Newsletter: connect to a real list or remove; point social/GitHub links to real URLs or remove; replace "Join thousands of students" with a true statement. | S |
| 4 | FN-004 | Blasts: remove synthetic counts and "Subscribe", or persist likes/saves per user; verify each clip matches its title. | S |
| 5 | LRN-001 | Quiz integrity: rewrite distractors to equal length/specificity, add a 4th option, shuffle in `QuizStep` and `InlineCheck`; add a unit test that fails if the correct option is the longest in >50% of questions. | M |
| 6 | PERF-001 | Video/image diet (re-encode, CDN, WebP/AVIF), then route-split 3D/Pro/Arena/Blasts bundles; run Lighthouse on a production build before and after. | M |

## Priority 1 — Major UX and design problems

| ID | Change | Effort |
|---|---|---|
| UX-002 | "Continue: <module> – <next step>" card on the dashboard. | S |
| UX-001 | Permanent module labels under map nodes + "Start here" marker. | S |
| UX-003 | Clear "Teacher access required" state (with link to request) instead of silently showing the student dashboard. | S |
| DS-001 | At ≤768px put the hero 3D object below/behind with lower opacity so the paragraph is clean; same for Pro hero. | S |
| DS-002 | Blasts: keep action rail inside the viewport on phones. | S |
| UX-004 | Arena phone layout: compact HUD/quest, hide keyboard hints on touch, bottom-sheet program picker. | M |
| UX-005 | Arena first-quest guidance (pulse nearest glitch / quest arrow; make decorative sprites distinct). | S |
| FN-005 | Make `theme-init.js` use the account-scoped preference to remove the wrong-theme flash. | S |
| DATA-001 | Decide Arena sync policy; label "saved on this device"; clear/scope all keys on sign-out. | M |

## Priority 2 — Quality and polish

| ID | Change | Effort |
|---|---|---|
| A11Y-001/002 | Raise secondary text/chip/Arena-button contrast to ≥ 4.5:1; minimum 12px text. | S |
| A11Y-003/004/005 | `aria-hidden` on decorative code-rain; add a skip link; label newsletter/join-code inputs; name avatar swatches ("Mint", "Violet"…), remove the duplicate colour. | S |
| A11Y-006 | Raise touch targets toward 44px; add a fade/arrow cue to scrolling step pills. | S |
| UX-006 | Close the "How it works" gap, make thumbnails legible or enlarge on hover; remove 3–4px horizontal overflow; move footer watermark away from copyright. | S |
| UX-007/008 | Clarify XP wording and mastery labels; reword "Save and continue" on existing profiles; reconsider the "Pro" label; merge display-name/username steps at sign-up. | S |
| CODE-001 | Move video production sources out of the web repo; Git LFS/CDN for delivery assets; keep the repo outside OneDrive; `git gc`/`fsck`. | M |
| CODE-002 | Rename `de-helpers`/"Neuron" to Promptly; add a test script (route guard, quiz data, `validateUsername`); clear lint warnings. | S–M |
| SEC-001 | Run the security suite against the real schema + usernames migration; move CSP from report-only to enforcing after reviewing reports. | M |

## Priority 3 — Optional enhancements (only if wanted)

- Real, privacy-safe leaderboard variants (class-only default, opt-in public handle).
- Arena touch controls (virtual joystick/tap-to-move prompts) and a post-win "next objective" banner.
- Optional toggles for high-contrast/dyslexia font (currently forced on, by design) for users who prefer the default.
- A short "What are Modules / Blasts / Arena?" line under each nav item's first visit, only if the labels/wording changes above don't make it self-explanatory.

## Suggested sequencing
Sprint 1: FN-001, FN-003, FN-004, FN-002 (honest version), UX-002, UX-003, FN-005 — mostly small, large trust gain.
Sprint 2: LRN-001, UX-001, mobile pass (DS-001/002, UX-004/005), A11Y-001–006.
Sprint 3: PERF-001 + CODE-001, DATA-001, SEC-001, tests/housekeeping, then re-audit with the blocked journeys (sign-up → username → lesson → quiz → sign-out/in) on a **disposable test account** and Lighthouse numbers.

---

## Motion audit additions (2026-11-04) — see `MOTION_AUDIT_REPORT.md`

**Priority 0 → investigate first (no code change until confirmed)**
- **MO-001** Profile the Home page in a foreground browser (DevTools Performance, production build, 4× CPU throttle). If the ~1 s long tasks reproduce, this becomes the top performance item (it is the first page every visitor sees).

**Priority 1 — Major UX / polish problems**
| ID | Change | Effort |
|---|---|---|
| MO-002 | LetterGlitch: dirty-cell drawing or glyph atlas, 10–15 fps cap, pause off-screen/hidden, reduced-motion guard. Ship together with PERF-001 so the Home page gets one measured before/after. | S |
| MO-003 | Blasts: derive the active slide from an IntersectionObserver (single source of truth); keep wheel/keys as helpers; re-test with touch flings on a real phone. | S |
| MO-004 | Blasts: vertical re-export (or `object-fit: contain` + blurred fill) for landscape clips; preload only active/next. | S |
| MO-009 | Mobile curriculum accordion: always show each panel's title (with UX-001). | S |
| MO-005 | Reduced-motion guards for LetterGlitch, OrbitImages, NewsFeedStrip, Blasts autoplay, `tour.css`; consider `<MotionConfig reducedMotion="user">` at the app root; then verify at runtime with the real OS setting. | S |

**Priority 2 — Quality and polish**
| ID | Change | Effort |
|---|---|---|
| MO-007 | Remove the Arena load layout shift (reserve world size / apply camera before first paint). | S |
| MO-008 | Keep random glitch blocks out of the hero text column. | S |
| MO-006 | Make "How it works" a numbered sequence (or pause-on-hover + static under reduced motion); fix card/label overlap and 390 px clipping (with UX-006). | S |

**Priority 3 — Optional**
- Short crossfade between Arena world and battle, and between routes.
- Visible attack beat and enemy-defeat animation before "Claim victory"; keep the feedback card from covering the impact.
- A "Skip intro" affordance that is visible from the first frame of the Pro intro.
- Re-run the motion audit in a foreground browser with real FPS tooling (rAF was clamped to ~1 Hz here) and on a physical phone for touch/scroll behaviour.

**Preserve (verified):** Why-this-matters illumination, desktop curriculum accordion, Arena battle feedback/victory loop, pre-battle confirmation dialog, Blasts snap-scroll feel, 0.15 s hover feedback.
