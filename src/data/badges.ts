import { MODULES } from './modules.ts';
import { CORE_MODULE_IDS } from '../lib/level.ts';

export type ModuleProgress = Record<
  string,
  { completed: number; total: number; percent: number; isComplete: boolean }
>;

type BadgeCheckContext = {
  completedSteps: Set<string>;
  moduleProgress: ModuleProgress;
  /** How many Train Your Companion categories have reached "Mastered" (held-out accuracy, not click count). */
  companionMasteredCount: number;
  /** Enemy ids defeated in the arena (read from the Arena's own save). */
  arenaCleared: string[];
};

// Drives the procedural 3D geometry in Badge3D.tsx. No two badges share a
// shape, so every badge is visually distinct without any asset files.
export type BadgeShape =
  | 'spiked-core'
  | 'brain-mini'
  | 'torus-knot'
  | 'gyroscope'
  | 'wire-globe'
  | 'crystal'
  | 'tetra-lattice'
  | 'nested-rings'
  | 'node-cluster'
  | 'neural-web';

export type Badge = {
  id: string;
  title: string;
  description: string;
  shape: BadgeShape;
  color: string;
  check: (ctx: BadgeCheckContext) => boolean;
};

export const BADGES: Badge[] = [
  {
    id: 'first-spark',
    title: 'First Spark',
    description: 'Complete your first step in any module.',
    shape: 'spiked-core',
    color: '#FF9F1C',
    check: ({ completedSteps }) => completedSteps.size >= 1,
  },
  {
    id: 'fundamentals-master',
    title: 'Fundamentals Master',
    description: 'Demonstrate mastery in AI Fundamentals.',
    shape: 'brain-mini',
    color: '#7C5CFC',
    check: ({ moduleProgress }) => moduleProgress.fundamentals?.isComplete ?? false,
  },
  {
    id: 'toolsmith',
    title: 'Toolsmith',
    description: 'Demonstrate mastery in Practical AI Tools & Techniques.',
    shape: 'torus-knot',
    color: '#2F7BEA',
    check: ({ moduleProgress }) => moduleProgress.tools?.isComplete ?? false,
  },
  {
    id: 'ethics-advocate',
    title: 'Ethics Advocate',
    description: 'Demonstrate mastery in Ethical AI Usage.',
    shape: 'gyroscope',
    color: '#E5487A',
    check: ({ moduleProgress }) => moduleProgress.ethics?.isComplete ?? false,
  },
  {
    id: 'world-explorer',
    title: 'World Explorer',
    description: 'Demonstrate mastery in AI in the Real World.',
    shape: 'wire-globe',
    color: '#0E9F9A',
    check: ({ moduleProgress }) => moduleProgress['real-world']?.isComplete ?? false,
  },
  {
    id: 'creative-collaborator',
    title: 'Creative Collaborator',
    description: 'Demonstrate mastery in AI & Creativity.',
    shape: 'crystal',
    color: '#F2762E',
    check: ({ moduleProgress }) => moduleProgress.creativity?.isComplete ?? false,
  },
  {
    id: 'future-ready',
    title: 'Future Ready',
    description: 'Demonstrate mastery in The Future of AI.',
    shape: 'tetra-lattice',
    color: '#4F55E3',
    check: ({ moduleProgress }) => moduleProgress.future?.isComplete ?? false,
  },
  {
    id: 'full-circuit',
    title: 'Full Circuit',
    description: 'Master every learning module.',
    shape: 'nested-rings',
    color: '#FACC15',
    check: ({ moduleProgress }) => MODULES.every((m) => moduleProgress[m.id]?.isComplete),
  },
  {
    id: 'neuron-activated',
    title: 'Promptly Activated',
    description: 'Master AI Fundamentals, Practical AI Tools and Ethical AI Usage.',
    shape: 'node-cluster',
    color: '#F472B6',
    check: ({ moduleProgress }) => CORE_MODULE_IDS.every((id) => moduleProgress[id]?.isComplete),
  },
  {
    id: 'model-trainer',
    title: 'Model Trainer',
    description: 'Train your companion to Mastered. Measured by its accuracy on unseen examples, not clicks.',
    shape: 'neural-web',
    color: '#06B6D4',
    check: ({ companionMasteredCount }) => companionMasteredCount >= 1,
  },
  {
    id: 'glitch-buster',
    title: 'Breach Breaker',
    description: 'Defeat the Breach Warden, the boss of the Shattered Reach, in Driftfall.',
    shape: 'spiked-core',
    color: '#EF4444',
    check: ({ arenaCleared }) => arenaCleared.includes('jargon-jester'),
  },
  {
    id: 'green-computing',
    title: 'Green Computing',
    description: 'Demonstrate mastery in Sustainable & Efficient AI.',
    shape: 'gyroscope',
    color: '#22A35A',
    check: ({ moduleProgress }) => moduleProgress.sustainability?.isComplete ?? false,
  },
];
