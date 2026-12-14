import { useSyncExternalStore } from 'react';

// The judge tour: a walkthrough of the site for TSA judges. Each stop opens a
// page, points at one part of it, says what it is, and names the part of the
// event's brief it answers.

type JudgeStop = {
  path: string;
  /** Added to the path when the tour opens the page, such as ?class=sample. */
  query?: string;
  /** What to point at, as a CSS selector. Without one the stop is about the whole page. */
  target?: string;
  title: string;
  criterion: string;
  body: string;
  /** A stop can offer to fill the site with sample progress. */
  sample?: boolean;
};

export const JUDGE_STOPS: JudgeStop[] = [
  {
    path: '/',
    target: '[data-tour-target="hero"]',
    title: 'An AI learning portal for grades 9–12',
    criterion: 'Theme',
    body: 'Promptly teaches AI literacy to high schoolers: how AI works, how to use it well, and how to use it fairly. The course is free. Students set up a local learner profile without creating an account.',
  },
  {
    path: '/',
    target: 'section:has([data-tour-target="modules"])',
    title: 'The course at a glance',
    criterion: 'Educational content',
    body: 'Seven modules, each with a reading, flashcards, a video, a mini-game and a quiz. Try a tab to see a real practice question from that module.',
  },
  {
    path: '/welcome',
    target: '[data-tour="welcome"]',
    title: 'Personalized without a login',
    criterion: 'User experience',
    body: 'The setup collects a nickname and preferences for a learning path and weekly goal. Core progress stays in this browser. Optional Pip and lesson-help requests can send your prompt and selected learner context to the site’s server.',
  },
  {
    path: '/modules',
    target: '.nm-board',
    title: 'Three required topics come first',
    criterion: 'Educational content',
    body: 'AI fundamentals, practical tools and ethical use lead the map. Four more modules go further: the real world, creativity, the future and sustainability.',
  },
  {
    path: '/modules/fundamentals',
    target: '[data-tour="module-steps"]',
    title: 'Five steps in every module',
    criterion: 'Educational content',
    body: 'The Standard path includes reading, flashcards, video, a mini-game and an 80% mastery quiz. Learners who select the most experienced option during setup can try the quiz first and earn exemptions by passing.',
  },
  {
    path: '/modules/ethics',
    target: '[data-tour="module-content"]',
    title: 'Ethical AI use, with sources',
    criterion: 'Educational content',
    body: 'The reading covers academic integrity, bias, privacy and deepfakes. Look for source links alongside the reading and explanations after the quick checks.',
  },
  {
    path: '/modules/fundamentals',
    target: 'button[aria-keyshortcuts="Control+K Meta+K"]',
    title: 'Pip, the AI study buddy',
    criterion: 'Use of AI',
    body: 'Open Pip with Ctrl+K or Command+K to ask about the course. Pip is designed to give hints during quizzes. Some replies have a “How Pip made this” panel with details about the response.',
  },
  {
    path: '/dashboard',
    target: '[data-tour="analytics"]',
    title: 'Analytics on what you practiced',
    criterion: 'Progress tracking',
    body: 'The dashboard uses recorded practice answers to show topic accuracy and suggest what to review. Load sample progress to see an example.',
    sample: true,
  },
  {
    path: '/dashboard',
    target: '[data-tour="badges"]',
    title: 'XP, levels and 3D badges',
    criterion: 'Gamification',
    body: 'Course steps earn Standard XP. Mastered modules determine your rank and unlock module badges. The first mastered module unlocks a printable progress certificate.',
    sample: true,
  },
  {
    path: '/challenges',
    target: '[data-tour="challenges"]',
    title: 'Challenges that test judgment',
    criterion: 'Gamification',
    body: 'Eight short challenge types, from spotting made-up facts to ruling on ethics cases. Play solo, adaptive, or live against a classmate.',
  },
  {
    path: '/arena',
    title: 'Driftfall, the adventure game',
    criterion: 'Gamification',
    body: 'In Driftfall, you choose a wizard and a partner. Answer course questions to cast spells, complete quests and rescue creatures.',
  },
  {
    path: '/pro/lab/neural-network',
    target: 'canvas',
    title: 'Train a real neural network, in 3D',
    criterion: 'Technical depth',
    body: 'Train a small neural network on labeled examples in your browser. Watch the decision boundary change as the model learns.',
  },
  {
    path: '/teacher',
    query: '?class=sample',
    target: '[data-tour="teacher-class"]',
    title: 'A working teacher workspace',
    criterion: 'Classroom use',
    body: 'This sample class uses demonstration data. In a real class, teachers send an invite link and students share progress codes from their dashboards. Teachers paste each code into their own browser to update the roster.',
  },
  {
    path: '/teacher',
    query: '?class=sample',
    target: '[data-tour="teach-next"]',
    title: 'What to teach next',
    criterion: 'Classroom use',
    body: 'The sample illustrates class insights. In a real class these use the latest student codes the teacher has imported. With enough data, they can suggest a topic to revisit, an activity and students to check in with.',
  },
  {
    path: '/settings',
    target: '[data-tour="settings"]',
    title: 'Accessibility settings',
    criterion: 'Accessibility',
    body: 'A dyslexia-friendly font, high contrast, reduced motion, text size and dark mode, in English, Spanish, Chinese and Hindi.',
  },
  {
    path: '/reference',
    target: '[data-tour="bibliography"]',
    title: 'Sources and project credits',
    criterion: 'Documentation',
    body: 'Browse the bibliography by module and source type. Find media and technology credits and read or download the team’s TSA documents on the same page.',
  },
];

type GuideState = { active: boolean; step: number; collapsed: boolean; seen: number[] };

const KEY = 'promptly-judge-guide';
const EVENT = 'promptly:judge-guide';
const OFF: GuideState = { active: false, step: 0, collapsed: false, seen: [] };

let cachedRaw: string | null | undefined;
let cached: GuideState = OFF;

function read(): GuideState {
  let raw: string | null = null;
  try { raw = sessionStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const v = raw ? JSON.parse(raw) : null;
      cached = v && typeof v === 'object'
        ? {
            active: v.active === true,
            step: Number.isInteger(v.step) ? Math.min(Math.max(v.step, 0), JUDGE_STOPS.length - 1) : 0,
            collapsed: v.collapsed === true,
            seen: Array.isArray(v.seen) ? v.seen.filter(Number.isInteger) : [],
          }
        : OFF;
    } catch { cached = OFF; }
  }
  return cached;
}

function write(next: GuideState) {
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* the guide still works for this page */ }
  cachedRaw = undefined;
  window.dispatchEvent(new Event(EVENT));
}

export function updateGuide(patch: Partial<GuideState>) {
  const next = { ...read(), ...patch };
  if (patch.step !== undefined) next.seen = [...new Set([...next.seen, patch.step])];
  write(next);
}

export const startGuide = () => write({ active: true, step: 0, collapsed: false, seen: [0] });
export const stopGuide = () => write(OFF);

/** Where a stop opens. */
export const stopHref = (i: number) => JUDGE_STOPS[i].path + (JUDGE_STOPS[i].query ?? '');

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
};

export const useJudgeGuide = () => useSyncExternalStore(subscribe, read, () => OFF);
