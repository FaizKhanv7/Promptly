# Impeccable audit, 2026-12-05

Run by following impeccable's `audit` instructions (v4.13.1). Its downloaded engine was not run; checks came from axe-core 4 scans of 27 routes at 1440px and 375px, touch-target measurement, 200% root text size, a 4x CPU-throttled load, dark-mode screenshots and code counts.

## Re-audit after fixes (same day)

Same checks, rerun on the fixed build: axe-core on 27 routes at 1440px and 375px, overflow on 38 routes at 375px, 200% text, 4x CPU load and scroll traces, and screenshot diffs of 26 routes against the pre-fix set.

| # | Dimension | Before | After | What changed |
|---|---|---|---|---|
| 1 | Accessibility | 3 | 4 | 0 axe violations on all 27 routes, both widths (was 60 contrast failures on 12). Selects labelled, arena exit named, leaderboard h1, small targets enlarged |
| 2 | Performance | 2 | 2 | Scroll jank fixed, but the module images are unchanged by request, so home still transfers 8 MB |
| 3 | Theming | 2 | 3 | Semantic tokens (`ink`, `brand`, `surface`, `edge`) carry 945 uses; raw hex literals down from 2,551 to 1,635; grey paper overrides replaced by CSS variables; dark-mode highlighter fixed |
| 4 | Responsive Design | 3 | 4 | No overflow at 375px or 200% text; mobile steps fit one row with short labels; Pip button tucks on scroll |
| 5 | Implementation Integrity | 2 | 3 | One shape scale, one page-label style, one tag size, nothing under 12px outside the arena's pixel font |
| **Total** | | **12/20** | **16/20** | **Good** |

### Fixed

- Contrast: avatar initials, home fact card, badge names, planner days, Pro meta text, leaderboard caption, and 20 more muted text colours moved to `text-ink-muted` (4.5:1 on paper).
- Text floor: no 8-11px text outside `src/arena`.
- Shapes: cards and panels `rounded-3xl` with `p-5 sm:p-6`; link tiles `rounded-2xl`; text buttons 16px; inputs and choice rows `rounded-xl`; tags `rounded-full px-2.5 py-1 text-xs`.
- Tokens: `tailwind.config.js` defines `ink`, `ink-soft`, `ink-body`, `ink-muted`, `brand`, `brand-deep`, `surface`, `surface-inset`, `surface-track`, `edge`. Surfaces read CSS variables in `src/index.css` ("Surface tokens"), so the footer, the AI tour and keep-white pieces reset them instead of being excluded from overrides. Screenshot diff after the swap: identical.
- Reduce motion (`src/index.css`, "Reduce motion"): animations still jump to their end, but colour, fill, outline, shadow and opacity transitions stay, so hover, focus, selection and fades still show. Spinners and skeleton pulses keep turning, slower.
- Home scroll: the news strip scrolled itself on a 30 ms timer forever, on or off screen, and each tick blocked the main thread waiting on a scroll commit (about 400 ms of long tasks in one pass through the photo section). It now runs on animation frames only while visible, pauses on hover, focus and touch, and stops under reduced motion. Photo cards off the stage are hidden and drop their GPU layer. Scroll through the photo section at 4x CPU, warm runs: 0 long tasks (was 0-4, up to 248 ms), p95 frame 33 ms (was 33-100 ms). Whole home load plus scroll: 9 long tasks, max 136 ms (was 15, max 178 ms).
- Dark mode: the highlighter yellow inverted to #1F1B00; dark mode now sets a marker that renders deep green (#1F5A37), about 6:1 with the text.

### Not changed

- Module images (`public/*ai.png`, ~2 MB each) and image lazy-loading: left alone by request. Converting them to ~800px WebP is the largest remaining win (about 7 MB off the home page).
- `src/arena` and `src/pages/arena`: their pixel font sizes and colours are part of the game's look.
- Remaining raw hex: arena art, game feedback colours, Pro's palette and inline styles. 72 `!important` rules remain, mostly the light-theme rewrite of translucent white utilities.
- The neural lab's VR mode is untested on a real headset.

## Baseline audit (before fixes)

### Audit Health Score

| # | Dimension | Score | Key Finding |
|---|---|---|---|
| 1 | Accessibility | 3 | 60 contrast failures across 12 routes; two unlabeled selects on /tools |
| 2 | Performance | 2 | Seven 1254x1254 module PNGs at ~2 MB each; home transfers 7.9 MB |
| 3 | Theming | 2 | 2,429 hard-coded hex values (387 distinct) recoloured by 70 `!important` overrides |
| 4 | Responsive Design | 3 | No horizontal overflow at 375px on 38 routes after fixes; step labels truncate |
| 5 | Implementation Integrity | 2 | Five card radii, two button shapes, seven pill sizes, three page-label styles |
| **Total** | | **12/20** | **Acceptable** |

## Implementation Integrity verdict: not yet coherent

Product-specific ideas (module map as a neural network, Pip, paper theme), but the implementation drifts: card radii 16/24/28/32/40px, outline buttons as pills beside 16px primary buttons (fixed in CSS on 2026-12-05), seven pill paddings, three label styles, 10 ad hoc pixel text sizes (105 uses of 11px, 50 of 10px), and colour applied by override rules in `src/index.css`.

## Findings

- **[P1] Contrast below AA** (WCAG 1.4.3). White initials on #1FB85A / #0EA5E9 / #F59E0B avatars (2.1-2.8:1) on /explore/teachers and /teacher/preview; home "7 modules" white on #5C9C63 (3.28:1); locked badge names #8A8076 (3.64:1); calendar outside-month days (2.79:1); Pro track meta `white/40` (3.65:1); leaderboard caption (3.48:1). `/impeccable harden`
- **[P1] Unlabeled selects** (WCAG 4.1.2). `src/pages/ToolCompare.tsx:31`, `:43`. `/impeccable harden`
- **[P1] Oversized module images.** `public/*ai.png`, 1254x1254 PNG, ~2 MB each, shown at 400px or less. Home 7.9 MB, /modules 2.5 MB. `/impeccable optimize`
- **[P2] Mobile step labels truncate** ("Flashca...", "Mini-ga..."). `src/components/lesson/StepSidebar.tsx`. `/impeccable adapt`
- **[P2] Arena exit link has no accessible name below sm.** `src/pages/arena/ArenaShell.tsx:55-61`. `/impeccable harden`
- **[P2] Leaderboard has no h1.** `src/pages/Leaderboard.tsx`. `/impeccable harden`
- **[P2] Shape drift** (radius, padding, pills, label styles). `/impeccable polish`
- **[P2] No type scale; 8-11px text common.** `/impeccable typeset`
- **[P2] Theme by override instead of tokens.** `src/index.css` paper-theme sections. `/impeccable extract`
- **[P2] Reduce motion is a global 0.001ms kill.** `src/index.css:1260-1266`. `/impeccable animate`
- **[P2] Home scroll long tasks:** 15 tasks, max 178 ms, 1.6 s total at 4x CPU. `/impeccable optimize`
- **[P3] 4 of 33 `<img>` tags lazy-load.** `/impeccable optimize`
- **[P3] Dark-mode hero highlighter turns murky olive.** `/impeccable colorize`

## Positive findings

No horizontal overflow at 375px on 38 routes; no overflow at 200% text; LCP 0.66-1.2 s locally at 4x CPU; CLS about 0; ~180 KB gzip initial JS; no missing alt text; reduced-motion handling in 17 CSS rules and 25 components; dark mode works; footer email domain has mail forwarding.

## Recommended actions

1. [P1] `/impeccable harden`: contrast, select labels, arena exit name, leaderboard h1
2. [P1] `/impeccable optimize`: module images to WebP at ~800px, lazy images, lighter home scroll section
3. [P2] `/impeccable adapt`: short mobile step labels
4. [P2] `/impeccable polish`: finish radius, pill and label standards
5. [P2] `/impeccable typeset`: one type scale, nothing under 12px
6. [P2] `/impeccable extract`: colour tokens instead of overrides
7. [P2] `/impeccable animate`: calmer reduce-motion mode
8. [P2] `/impeccable polish`: final pass
