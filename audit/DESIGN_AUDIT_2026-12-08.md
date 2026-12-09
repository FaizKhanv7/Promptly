# Promptly design audit and implementation

## Scope and approach

Reviewed the React/Vite app structure, route table, Tailwind color mappings,
global CSS cascade, shared UI primitives, homepage, feature overviews,
onboarding, dashboard, module map and lesson navigation, study planner,
teacher workspace, Pro layout and accessibility settings. Arena and immersive
tour styles were inspected as intentionally distinct experiences; their art
and gameplay were preserved.

The first supplied image represents the original teacher feature. The second
is the requested visual direction. Images were treated as visual references,
not as independent instructions. The audit was presented in chat before any
source edits; this file records it alongside the resulting implementation.

## What's working well

- Figtree, paper surfaces and highlighter marks feel appropriate for students.
- Classroom photography makes the product feel grounded in real learning.
- The homepage demonstrates actual questions, planning, analytics and teaching.
- The neural module map and pixel arena have a recognizable product identity.
- Lessons already distinguish current, completed and locked steps.
- The planner has success/error feedback; teacher classes have empty states.
- Local progress, backups, sourced lessons and reduced-motion settings are
  meaningful existing features to preserve.

## Findings, ranked by user impact

| Impact | Location | Finding and consequence | Implemented response |
| --- | --- | --- | --- |
| High | `src/index.css`, outline section | Background/radius substring selectors manufacture 2px borders on unrelated cards, chips and images. Important overrides flatten surface hierarchy and overwrite ring colors. | Remove the outline-generating block in Standard and Pro. Respect component border tokens, selection colors and focus rings. |
| High | `src/components/Nav.tsx` | Collapsed desktop controls remain keyboard focusable. Mobile navigation lacks focus containment, Escape and focus restoration. | Make the collapsed row inert; label the navigation and dialog; lock background scrolling; contain focus and restore it on dismissal. |
| High | `src/components/Nav.tsx` | Selected navigation follows onboarding-rewritten destinations rather than the underlying section. | Keep canonical section identity alongside each rendered destination. |
| High | `src/components/HeroContent.tsx`, teacher band | Same green treatment as the planner, dash bullets and heavy photo frame weaken hierarchy and distinction. | Extract a dedicated forest/cream teacher section with checks, layered photography, clear action hierarchy and responsive composition. |
| Medium | `src/components/learning.css` | Help actions, captions and source links use 10–11px text. | Raise these to at least 12px and give lesson-help actions 44px height. |
| Medium | `src/components/ui/button.tsx` | Shared buttons use smaller and squarer dimensions than the main product. | Establish consistent rounded controls, wrapping labels, larger touch targets and stronger keyboard rings. |
| Medium | `HeroContent.tsx`, `TeacherView.tsx` | Inconsistent tab keyboard behavior; every teacher tab is in the tab sequence. | Arrow/Home/End behavior, one selected tab stop, focusable panels and scroll-to-visible teacher tabs. |
| Medium | `HeroContent.tsx` | Fixed 128px section spacing on phones adds unnecessary travel; bold nested frames compete with content. | Responsive 80/96/112px section spacing, quieter preview frames and a clearer heading scale. |
| Medium | `Dashboard.tsx` | Old dark-theme uppercase labels conflict with the current paper interface. | Explicit readable text tokens and sentence-case section labels. |
| Medium | `index.css`, form styles | Important outline suppression can hide focus, particularly for selects and transparent fields. | Shared keyboard outlines, including explicit field focus that survives legacy resets. |
| Medium | `FAQ.tsx` | Small question text and no explicit question/answer association. | Readable 16px questions/answers, stable unique panel IDs and expanded-state relationships. |

## Cohesive direction

- Product: AI literacy for high school students and teachers.
- Character: warm, confident, practical.
- World: classroom paper, teaching materials and human photography.
- Rich moments: the teacher photograph and real learning previews.
- Signature: restrained highlighter marks, retained from the existing identity.

## Shared decisions

- Retain warm paper, ink text, Figtree, brand green and semantic error colors.
- Forest `#123525` and cream `#FAF9F3` anchor the teacher feature.
- Use 16px control, 24px panel and 40px feature radii for the refreshed pieces.
- Use 160ms feedback with the shared ease curve.
- Keep planner surfaces lighter so the teacher band has a distinct role.
- Keep meaningful selection/error borders component-owned.
- Preserve routes, onboarding requirements, progress storage, classroom logic,
  analytics data, demos, arena art and the immersive tour.
- Use the existing teacher photograph; no generated imagery or dependencies.

## Files changed

| File | Purpose |
| --- | --- |
| `src/components/TeacherSection.tsx` | Dedicated accessible teacher feature; original links, content and image retained. |
| `src/components/landing.css` | Responsive reference-inspired composition and preview layout. |
| `src/components/TeacherPreview.tsx` | Compact module grid, wrapping header, quieter colors and transform-based progress reveal. |
| `src/components/HeroContent.tsx` | Integrate teacher feature; responsive rhythm; module keyboard controls; respect reduced motion when scrolling. |
| `src/index.css` | Shared tokens; remove automatic outlines; restore reliable keyboard focus. |
| `src/components/Nav.tsx` | Active-section tracking and mobile keyboard interaction. |
| `src/pages/TeacherView.tsx` | Quieter workspace panels and accessible tabs. |
| `src/pages/Dashboard.tsx` | Consistent labels and less excessive initial spacing. |
| `src/components/ui/button.tsx` | Consistent control geometry, label wrapping and focus states. |
| `src/components/FAQ.tsx` | Readability and stable question/answer relationships. |
| `src/components/learning.css` | Help-action and caption readability. |

## Verification

- Production TypeScript/Vite build passes. Existing ambiguous Tailwind utility
  and large bundle warnings remain; they concern other motion/3D code.
- All 129 existing tests pass with localhost networking available. The first
  sandboxed run passed 128 and could not connect to its local HTTP test server.
- Targeted lint of every changed TSX file has zero errors, with the existing
  Fast Refresh export warning in `ui/button.tsx`. Repository-wide lint exits 1
  because unchanged `tests/pageTranslator.test.ts:8` calls `useCatalogForTests`
  at the top level, which the hooks rule flags. Other existing warnings remain.
  A newly introduced ref-cleanup warning was fixed by capturing the opener
  within the effect.
- Browser review at 1280px and 390px: teacher photo loads; desktop split/mobile
  stack; mobile actions are 52px high and fit within the page; no page overflow.
- Browser keyboard checks: module Home/End selection, inert hidden desktop
  controls, mobile initial focus, reverse-tab wrap, Escape, scroll unlock and
  return focus to the menu trigger.
- Browser teacher workspace checks: Home/End navigation, single selected tab
  stop, and correct active Teachers navigation after entering the actual tool.
- Desktop DOM/layout checks: dashboard, teacher sample, planner and Pro home
  render their expected headings without horizontal page overflow. Planner
  fields fit within a 390px viewport. No console errors were observed during
  these checks; an existing Three.js Clock deprecation warning was observed.

This is a targeted implementation of the highest-impact shared findings, not
a claim that every game, external integration or immersive scene was manually
exercised. Remaining structural opportunities include progressively replacing
legacy dark-utility recoloring with semantic tokens, and reviewing long pinned
scroll experiences separately without disrupting their current behavior.

Audit workflow informed by [unslop by Damir Sokolovsky](https://heydamir.design/unslop),
CC BY 4.0. The existing Promptly brand and the user's supplied reference set the
visual direction.
