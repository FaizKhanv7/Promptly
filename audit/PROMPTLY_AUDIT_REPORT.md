# Promptly — Quality, UX, Design & Functionality Audit

**Date:** 2026-11-04 · **Auditor:** Claude (audit-only; no application files were modified) · **Companion files:** `ISSUE_TRACKER.md`, `IMPROVEMENT_ROADMAP.md`, `TEST_COVERAGE.md`, screenshots in `audit/screenshots/`

## Read this first: how this audit was done and what it could not do

- I drove a **real Chrome browser** against the running dev server (`localhost:5173`, Supabase project from `.env.local`) and looked at the screenshots as they were captured (61 saved in `audit/screenshots/`). I also read code to explain what I saw.
- The browser was **already signed in as a real account ("ANi")**. To protect real data I did not create accounts, sign out, complete lessons/quizzes/games, join rooms, or press anything destructive. Arena battles are local-only; I snapshotted local storage first and confirmed afterwards that nothing differed. As a consequence, **registration, login, username setup, quiz scoring/saving, progress persistence across sessions, and teacher data were not tested in the UI** — see TEST_COVERAGE.md. Those journeys are marked *blocked*, not passed.
- `resize_window` did not change the real viewport (it stayed 1536×702 @1.25 DPR). Phone/tablet layouts were therefore checked by loading the site in **same-origin iframes at exact widths** (390, 768), so CSS media queries respond correctly, but touch events and mobile browser chrome are not emulated. 375, 1024 and 1920 were not run.
- Lighthouse was not run. Performance findings are asset sizes and one dev-server resource list, not user-perceived timings.
- Scores below are **expert judgement, not measurements**.

---

> **Addendum (motion audit):** a dedicated animation/interaction pass is in `MOTION_AUDIT_REPORT.md` (evidence in `audit/motion/`). It adds nine issues `MO-001…MO-009` to `ISSUE_TRACKER.md` (36 total), re-confirms LRN-001 with live Arena evidence, confirms the "Why this matters" illumination bug is fixed, and notes that real FPS could not be measured in the test tab. Roadmap and coverage files are updated accordingly.

## 1. Executive summary

Promptly is a more finished product than most student projects: a coherent mint/cream visual identity, a clear five-step lesson structure, genuinely sourced content (the `/reference` page cites primary sources for every claim), good dark mode, and a Glitch Arena whose art, tutorial and battle loop feel professionally made and are tied directly to course questions with explanations. On a desktop with a signed-in account, most pages look and behave well.

What holds it back from "production-ready" is not polish in the main pages but **trust and reliability gaps at the edges**:

1. Several things look real but are placeholders: the leaderboard (hardcoded), Blasts' like/save counts and Subscribe, the newsletter form, and social links (FN-002/3/4).
2. The Profile page — where users change their username — has no navigation and an invisible Save button because of a route-prefix bug (`/profile` matches `/pro`) (FN-001).
3. The quizzes can be passed by choosing the longest answer 93% of the time, which undermines XP, badges and teacher data (LRN-001).
4. Phones get a noticeably weaker experience: icon-only module map with hover-only names, hero text overlapped by the 3D object, a cramped Arena, and a clipped Blasts rail.
5. Asset weight (555 MB of videos, ~2 MB PNGs, ~5.7 MB of un-split JS) is a real risk on school networks.

**Strongest aspects:** content integrity and sourcing; Arena design and learning integration; module/lesson layout; consistent light/dark theming; honest disclaimers on `/tools`; solid server-side security design on paper (RLS, guarded username claim). **Most important weaknesses:** FN-001, FN-002, LRN-001, PERF-001, mobile polish.

## 2. Overall evaluations (expert assessment, 1–10)

| Area | Score | Why (evidence) |
|---|---|---|
| Visual design | **8** | Distinct, calm identity; strong home hero, lesson pages and Arena art (`desktop/home_1440_top_light.jpg`, `arena/arena_battle_choose-program.jpg`). Deductions: blank gap in "How it works", overlap of hero object and text at narrow widths. |
| Design consistency | **7** | Standard pages share typography/colour; Arena and Pro intentionally differ. Inconsistencies: `/profile` rendered in the wrong theme (FN-001); leaderboard is a dark card on a pale page unlike the rest of the standard theme. |
| Ease of use | **7** | Lessons and dashboard are easy to scan. Missing "Continue" action (UX-002), hover-only module names (UX-001). |
| First-time user experience | **6** | Hero explains the product in seconds and offers three clear CTAs; but five top-level destinations (Modules, Blasts, Arena, Leaderboard, Pro toggle) are not explained, the module map has no "start here", and the landing says "Account Required" only as a small badge. Sign-up itself not tested. |
| Navigation | **7** | Clear top bar, hamburger on small screens, working 404, deep links work. `/profile` has none (FN-001); `/teacher` fallback is silent (UX-003); `/report` has no nav entry I could find. |
| Mobile experience | **5** | Dashboard and lessons are good single-column layouts; the module map, hero, Arena and Blasts all have specific problems (UX-001/4, DS-001/2). Not tested with touch. |
| Learning experience | **7** | Five-step modules, listen-to-article, flashcards, sourced facts, Arena reinforcement. Quiz guessability (LRN-001) lowers the score; minigame/video/quiz internals not exercised. |
| Arena experience | **8** | Clear metaphor (programs/tokens), instant explanatory feedback, hints, retreat, mute, shop honest about cosmetics only. Needs first-quest guidance (UX-005) and a phone layout pass (UX-004). Touch controls untested. |
| Accessibility | **6** | Good: landmarks, one `h1`, named buttons/links, visible focus on all 14 elements checked, forced high-contrast + dyslexia font, reduced-motion handling in some components, aria-labelled module links. Bad: contrast misses and tiny text (A11Y-001/2), no skip link, unlabelled inputs, SR noise on Pro (likely). No screen-reader or axe run. |
| Functional reliability | **6** | Everything I could open loaded without console errors. Real defects: FN-001, FN-005; placeholder features (FN-002/3/4). Core saving/scoring not verified. |
| Performance | **4** *(provisional)* | Based on asset sizes (PERF-001), not measured load times. |
| Code maintainability | **6** | Sensible folder structure, typed data, thoughtful comments and migrations; but duplicated route-prefix logic (root cause of FN-001), huge single-file pages, no tests, repo bloat. |

## 3. Detailed findings

All 27 original findings (plus 9 motion findings added later), with severity, evidence, reproduction, root cause, fix, effort and confidence, are in **`ISSUE_TRACKER.md`** (IDs `FN-`, `LRN-`, `PERF-`, `UX-`, `DS-`, `A11Y-`, `DATA-`, `SEC-`, `CODE-`). I did not repeat them here to keep one source of truth.

## 4. Visual screenshot review

**Strong decisions worth preserving**
- Home hero: clear three-line headline, one primary and two secondary CTAs, trust chips — `desktop/home_1440_top_light.jpg`.
- "Why this matters" scroll reveal finishes correctly: all words fully dark by the end — `desktop/home_1440_why-matters-dim.jpg` → `home_1440_why-matters-lit.jpg`.
- Lesson page: left step rail, locked Quiz, readable measure — `dark-mode/lesson-fundamentals_1440_dark.jpg`, `mobile/lesson-fundamentals_390_top.png`.
- Dark mode works across pages tested — `dark-mode/dashboard_1440_dark.jpg`, `settings_1440_dark.jpg`.
- Arena world, picker and feedback — `arena/arena_world_1440_initial.jpg`, `arena_battle_choose-program.jpg`, `arena_battle_wrong-feedback.jpg`.
- `/reference` and `/tools` — honest, readable, well-structured — `desktop/reference_1440_top.jpg`, `tools_1440_top.jpg`.

**Inconsistent / unfinished-looking**
- `/profile` in Pro theme with no nav and invisible button — `desktop/profile_1440_top_no-nav.jpg`, `profile_1440_submit-button-zoom.png`.
- Leaderboard narrow card on a wide pale page, with 9–11px labels — `desktop/leaderboard_1440_top.jpg`.
- "How it works" blank gap/tiny thumbnails — `desktop/home_1440_scroll3_how-it-works-blank.jpg`, `home_1440_scroll4_how-it-works-diagram.jpg`.

**Responsive problems** — `mobile/home_390_top.png`, `tablet/home_768_brain-over-text.png`, `mobile/modules_390_icons-no-labels.png`, `mobile/arena-world_390.png`, `mobile/arena-battle_390_picker-covers-field.png`, `mobile/blasts_390_rail-clipped.png`.

**Accessibility** — contrast numbers in the tracker; zoomed evidence `desktop/profile_1440_submit-button-zoom.png`.

**Animation** — Pro intro mid-animation vs loaded: `desktop/pro_hub_1440_intro-midanim.jpg` → `pro_hub_1440_loaded.jpg`; Arena damage animation mid-frame: `arena/arena_battle_wrong-midanim.jpg`.

## 5. Page-by-page review

| Page | Viewed in browser | Verdict |
|---|---|---|
| `/` Home | Desktop (full scroll), 390, 768 | Strong on desktop; hero overlap on narrow widths; fake newsletter/social/claim (FN-003); blank gap (UX-006). No console errors. |
| `/modules` | Desktop, 390 | Attractive, accessible names present; names hover-only (UX-001); chests decorative. |
| `/modules/fundamentals` | Desktop light/dark, 390 | Good. Listen-to-article, step rail, locked quiz. Lesson steps beyond the article not opened (would record progress). |
| `/dashboard` (`/student`) | Desktop light/dark, 390 | Clear; no Continue (UX-002); contrast/tiny text (A11Y-001/2); wording nits. |
| `/leaderboard` | Desktop | Placeholder data (FN-002). |
| `/blasts` | Desktop, 390 | Nice vertical-video UX; fake counts (FN-004); rail clipped on phone (DS-002). |
| `/arena` (world, list, stats, shop, battle) | Desktop, 390 (world, battle) | Best area of the product; see §7. Pets page not opened. |
| `/settings` | Desktop light/dark | Clear; language note is honest. Light Mode toggle visible in dark. |
| `/profile` | Desktop | Broken layout/theme (FN-001). |
| `/glossary`, `/tools`, `/reference`, `/report` | Desktop | Clean and consistent; `/report` uses Pro jargon ("trained companions"). |
| `/teacher` | Desktop (as non-teacher) | Silent fallback (UX-003). Real teacher data not viewable. |
| `/pro` | Desktop | Striking intro, skip button; text overlap and SR noise (A11Y-003). Pro modules/lab/lessons not opened. |
| `/tour` | Desktop | Loads, clear Begin/Autoplay/Exit; tour steps not walked. |
| `/challenges/hallucination-hunt`, `/challenges/duel` | Desktop (landing state) | Render cleanly; not played (duel creates rooms in Supabase). |
| 404 | Desktop | Clear, nav intact. |
| `/login`, `/username`, `/reset-password` | **Not viewable** while signed in (`/login` redirects to the dashboard) | Code read only: sensible validation (password ≥ 8, confirm field, clear "already exists" copy; username 3–20 `[A-Za-z0-9_]`, case-insensitive uniqueness enforced in SQL with clear error mapping). |

## 6. User-journey findings

- **A — First-time student:** *Partially assessed.* Homepage comprehension and CTAs: good. Registration, username, first lesson completion, quiz, sign-out/in persistence: **blocked** (real signed-in account; would require creating data). Observed friction: no "start here" on the module map (UX-001), account requirement only a small badge, possible double name entry (UX-008, code-only).
- **B — Returning student:** *Assessed read-only.* Dashboard shows progress accurately and clearly but offers no resume action (UX-002); leaderboard is not real (FN-002); accessibility settings are easy to find (icon in nav) and clear.
- **C — Mobile user:** *Partially assessed* (iframe emulation): browsing dashboard and a lesson works well; discovering modules, playing the Arena and watching Blasts are weaker (UX-001/4, DS-002).
- **D — Errors:** 404 and login-while-signed-in redirect verified. Invalid forms, duplicate username, offline/expired session were **not tested**.
- **E — Arena beginner:** *Completed up to the first question and feedback.* Tutorial dialogue is friendly; the first objective is not signposted (UX-005); the first question was clear with immediate explanation (a deliberate wrong answer showed the correct answer and reason). Rewards/next objective after a win not observed (I did not win, to avoid changing progress).

## 7. Arena assessment

- **Visual quality:** consistent painted/flat style, cohesive HUD, readable dialogue (`arena/arena_world_pip-dialogue1.jpg`). Battle screen is clear (`arena/arena_battle_choose-program.jpg`).
- **Usability:** hints for controls ("Click… WASD… M for the map"), key shortcuts in battle, retreat and recharge. Movement/click-to-walk worked on desktop; phone layout cramped (UX-004).
- **Learning integration:** strongest point — questions come from the course's quiz/checkpoint bank with source and explanation (`src/arena/data/questions.ts` header), difficulty tied to the "program" chosen, per-topic accuracy in Stats that biases future questions toward weak topics. Weakness: because it reuses module questions, LRN-001 applies (though choices are shuffled here).
- **Integration vs "separate project":** feels integrated visually (Pip, same topics) but its progress lives only in local storage (DATA-001), so it is invisible to the dashboard.
- **Not assessed:** victory/reward flow, bosses, pets, Daily, map overlay, sound/music, frame rate, touch controls.

## 8. Animations

Scroll reveal finishes (verified at the end of the section); Pro intro progresses to a readable state and has "Skip intro"; Arena hit feedback plays and settles. Not verified: reduced-motion emulation (media query reported `false` in this browser; code uses `useReducedMotion` in the leaderboard), backward scrolling, layout shift, frame drops.

## 9. Accessibility summary

Verified: single `h1` + landmarks on home; every button/link on home has an accessible name; 14/14 sampled focusable elements show a focus indicator; Arena header controls have aria-labels; module links announce progress. Failed/at risk: A11Y-001…006. Not done: screen-reader pass, axe/Lighthouse, 200% zoom, keyboard-only walkthrough of lessons/Arena, error-announcement checks.

## 10. Performance & reliability summary

No console errors on any page visited (home checked explicitly). Dev home: DOMContentLoaded 359 ms, 217 requests (dev server, cached; **not representative**). Production-relevant risks are PERF-001. Twice a screenshot timed out on `/profile` scroll and the Arena/Leaderboard iframe batch (renderer busy with canvas + video) — possibly a dev-machine artefact; not reproduced as a freeze.

## 11. Code quality & 12. Security (summary)

- Positives: typed content, per-account storage helper, careful migrations with comments; `claim_username` is `SECURITY DEFINER`, takes the user from `auth.uid()`, and a trigger blocks direct writes to `username`; profile email is never copied from `auth.users`; existing security suite reports 113 passes on a stub schema.
- Concerns: SEC-001, CODE-001/2, large page components, the repeated route-prefix check (FN-001).
- **Needs manual verification:** run the security suite against the real schema including the usernames migration; confirm production RLS on `profiles` (public vs private fields), what `classroom_leaderboard` exposes, and enable (not just report) the CSP once violations are cleared. No secrets are reproduced in this report; `.env.local` was only inspected with the key redacted.

---

## Final deliverable

### 1. Overall assessment
A visually strong, content-credible AI-literacy platform with an excellent Arena, held back by a few trust-breaking placeholders, one genuine routing/theming bug on the profile page, guessable quizzes, uneven mobile polish and heavy assets. Closer to "late beta" than "production".

### 2. Strengths to preserve
Sourced content and `/reference`; mint/cream identity and dark mode; lesson layout and listen-to-article; Arena art, metaphor and explanatory feedback; honest copy on `/tools`, Arena shop and language settings; permanent dyslexia-friendly font/contrast defaults as a deliberate choice (consider an opt-out).

### 3. Ten most important issues (ranked)
1. **FN-001** `/profile` has no nav + invisible Save button (route-prefix bug).
2. **FN-002** Leaderboard is fake but presented as real.
3. **LRN-001** Quizzes guessable (longest answer, never option 3).
4. **PERF-001** 555 MB videos, 2 MB PNGs, 5.7 MB JS.
5. **FN-003** Fake newsletter success / dead social links / unverifiable claim.
6. **FN-004** Synthetic Blasts counts and non-functional Subscribe.
7. **UX-001** Hover-only module names (mobile first-time users).
8. **UX-002** No "Continue" on the dashboard.
9. **UX-004 / DS-001 / DS-002** Phone layouts of Arena, hero and Blasts.
10. **A11Y-001/002** Contrast and sub-12px text; plus FN-005 theme flash as the next in line.

### 4. Five most impactful visual/usability improvements
1. Add a "Continue where you left off" card to the dashboard.
2. Always show module names (and a "Start here") on the module map.
3. Fix `/profile` (shared `isProPath` helper) so it shows the nav and a legible Save button.
4. Make the leaderboard honest (hide or clearly label), then make it real.
5. Phone pass: hero object below text, Arena HUD collapsed + bottom-sheet picker, Blasts rail inside the viewport.

### 5. Screenshot evidence
`audit/screenshots/` — `desktop/` (35), `mobile/` (7), `tablet/` (1), `light-mode/` (2), `dark-mode/` (3), `arena/` (11), `errors/` (2), `animations/` and `interactions/` (empty: animation/interaction frames were captured into `desktop/` and `arena/` rather than separately).

### 6–9. Documents
`audit/PROMPTLY_AUDIT_REPORT.md` (this file) · `audit/ISSUE_TRACKER.md` · `audit/IMPROVEMENT_ROADMAP.md` · `audit/TEST_COVERAGE.md`

### 10. Recommended implementation order
1. FN-001 (small, high impact, root-cause fix also removes future `/pro*` collisions).
2. FN-002, FN-003, FN-004 (trust: hide/label/fix — mostly small).
3. LRN-001 (content + shuffle) — before any classroom pilot.
4. UX-002, UX-001, UX-003 (navigation/clarity).
5. Mobile pass: DS-001, DS-002, UX-004, A11Y-006.
6. A11Y-001…005 and FN-005.
7. PERF-001 with a Lighthouse baseline before/after; CODE-001 repo cleanup alongside.
8. DATA-001, SEC-001 verification, CODE-002 housekeeping, then add tests for route guards and quiz data.

**No fixes have been implemented. Awaiting your approval of the improvement plan.**
