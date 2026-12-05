import { useSyncExternalStore } from 'react';

// A guided route through the site for TSA judges: each stop is a page, what
// to look for there, and the part of the event's brief it answers.

type JudgeStop = {
  path: string;
  title: string;
  criterion: string;
  look: string[];
  /** A stop can offer to fill the site with sample progress. */
  sample?: boolean;
};

export const JUDGE_STOPS: JudgeStop[] = [
  {
    path: '/',
    title: 'An AI learning portal for grades 9–12',
    criterion: 'Theme',
    look: ['What Promptly teaches and who it’s for', 'Everything is free and open, no account needed'],
  },
  {
    path: '/welcome',
    title: 'Personalized without a login',
    criterion: 'User experience',
    look: ['Six quick questions build a path, a weekly goal and an avatar', 'Pip and the lesson helpers use your interests and preferred style', 'Saved only on this device; nothing to sign up for'],
  },
  {
    path: '/modules',
    title: 'Seven modules, three required topics first',
    criterion: 'Educational content',
    look: ['Fundamentals, practical tools and ethical use lead the path', 'Four more modules go further: real world, creativity, the future, sustainability'],
  },
  {
    path: '/modules/fundamentals',
    title: 'Module 1: AI fundamentals',
    criterion: 'Educational content',
    look: ['Five steps: sourced article, flashcards, video, mini-game, quiz', '“Go deeper” links into the technical Pro lessons'],
  },
  {
    path: '/modules/tools',
    title: 'Module 2: practical tools and techniques',
    criterion: 'Educational content',
    look: ['Choosing tools, prompt engineering, studying with AI', 'Checking AI output before trusting it'],
  },
  {
    path: '/modules/ethics',
    title: 'Module 3: ethical AI use',
    criterion: 'Educational content',
    look: ['Academic integrity, bias, privacy and deepfakes', 'Each section cites its sources'],
  },
  {
    path: '/dashboard',
    title: 'XP, levels, badges and analytics',
    criterion: 'Gamification & progress tracking',
    look: ['Level, XP, 3D badges, a weekly goal and a printable certificate', 'Analytics on what you’ve practiced and missed', 'Use the button below to see it filled in'],
    sample: true,
  },
  {
    path: '/challenges',
    title: 'Challenges and mini-games',
    criterion: 'Gamification',
    look: ['Eight challenge types, from fact-checking to ethics cases', 'Solo, adaptive, or live against a classmate'],
  },
  {
    path: '/pro/lab/neural-network',
    title: 'Train a real neural network, in 3D',
    criterion: 'Technical depth',
    look: ['Backpropagation written by hand, running in the browser', 'The terrain bends toward the data as it learns; point at it to see which neurons fire', 'Opens in a VR headset with Enter VR'],
  },
  {
    path: '/modules/fundamentals',
    title: 'Pip, the AI study buddy',
    criterion: 'Use of AI',
    look: ['Open Pip at the bottom right and ask anything about AI', 'Under each reply, “How Pip made this” shows the model, tokens and context'],
  },
  {
    path: '/arena',
    title: 'The Arena',
    criterion: 'Gamification',
    look: ['Right answers charge your partner’s attacks', 'Quests, creatures and a shop that reward practice'],
  },
  {
    path: '/settings',
    title: 'Accessible to every student',
    criterion: 'Accessibility',
    look: ['Dyslexia-friendly font, high contrast, reduced motion, text size', 'English, Spanish, Chinese and Hindi'],
  },
  {
    path: '/reference',
    title: 'Sources, credits and required forms',
    criterion: 'Documentation',
    look: ['Every source and library, with licenses', 'Copyright checklist and AI reflection'],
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

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
};

export const useJudgeGuide = () => useSyncExternalStore(subscribe, read, () => OFF);
