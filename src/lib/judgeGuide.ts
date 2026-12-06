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
    body: 'Promptly teaches AI literacy to high schoolers: how AI works, how to use it well, and how to use it fairly. It is free, and there is nothing to sign up for.',
  },
  {
    path: '/',
    target: 'section:has([data-tour-target="modules"])',
    title: 'The course at a glance',
    criterion: 'Educational content',
    body: 'Seven modules, each with a sourced reading, flashcards, a video, a mini-game and a quiz. Try a tab to see a real practice question from that module.',
  },
  {
    path: '/welcome',
    target: '[data-tour="welcome"]',
    title: 'Personalized without a login',
    criterion: 'User experience',
    body: 'Six quick questions build a learning path, a weekly goal and a Pip avatar. Pip and the lesson helpers then use your interests and preferred style. It all stays on this device.',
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
    body: 'Read, flip the flashcards, watch, play, then pass the quiz with 80% to master the module. Students who already know it can test out.',
  },
  {
    path: '/modules/ethics',
    target: '[data-tour="module-content"]',
    title: 'Ethical AI use, with sources',
    criterion: 'Educational content',
    body: 'Academic integrity, bias, privacy and deepfakes. Every claim in the reading cites a source, and quick checks along the way catch misunderstandings early.',
  },
  {
    path: '/modules/fundamentals',
    target: 'button[aria-keyshortcuts]',
    title: 'Pip, the AI study buddy',
    criterion: 'Use of AI',
    body: 'Open Pip here, or press Ctrl+K, and ask anything about AI. Pip gives hints, never quiz answers. Under each reply, “How Pip made this” shows the model, tokens and context it used.',
  },
  {
    path: '/dashboard',
    target: '[data-tour="analytics"]',
    title: 'Analytics on what you practiced',
    criterion: 'Progress tracking',
    body: 'Every lesson, quiz and game records what you got right and wrong, so the dashboard can show strengths, weak spots and what to practice next. Load sample progress to see it filled in.',
    sample: true,
  },
  {
    path: '/dashboard',
    target: '[data-tour="badges"]',
    title: 'XP, levels and 3D badges',
    criterion: 'Gamification',
    body: 'Steps earn XP and levels. Mastering a module earns its 3D badge, and a printable certificate unlocks with the first one.',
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
    body: 'An adventure game where right answers charge your partner creature’s attacks. Quests, rescues and a shop all reward practice. Press Next when you’re done looking around.',
  },
  {
    path: '/pro/lab/neural-network',
    target: 'canvas',
    title: 'Train a real neural network, in 3D',
    criterion: 'Technical depth',
    body: 'Backpropagation written by hand and running in the browser. The surface bends toward the data as it learns. Point at it to see which neurons fire, or open it in a VR headset.',
  },
  {
    path: '/teacher',
    query: '?class=sample',
    target: '[data-tour="teacher-class"]',
    title: 'A working teacher workspace',
    criterion: 'Classroom use',
    body: 'Teachers create a class and send one invite link. Students join, then send back a progress code from their dashboard. No accounts, and nothing goes to a server. This is the sample class.',
  },
  {
    path: '/teacher',
    query: '?class=sample',
    target: '[data-tour="teach-next"]',
    title: 'What to teach next',
    criterion: 'Classroom use',
    body: 'The workspace finds the class’s weakest topic from real answers, suggests an activity to run, and lists who to check in with.',
  },
  {
    path: '/settings',
    target: '[data-tour="settings"]',
    title: 'Accessible to every student',
    criterion: 'Accessibility',
    body: 'A dyslexia-friendly font, high contrast, reduced motion, text size and dark mode, in English, Spanish, Chinese and Hindi.',
  },
  {
    path: '/reference',
    target: '[data-tour="forms"]',
    title: 'Sources, credits and required forms',
    criterion: 'Documentation',
    body: 'Every source and library with its license, the copyright checklist, and the AI reflection.',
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
