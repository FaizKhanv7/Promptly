import { PRO_TRACKS } from './proTracks';
import type { ProProgressMap } from '../lib/proProgress';

// Badges for the Professional track. They are earned from Pro progress only
// (lessons visited, checkpoints passed, lessons completed, tracks mastered),
// not from the Standard badge system. Each one carries its own hand-drawn
// 8x8 pixel icon, and reports how far along it is, so locked badges show a
// real "3 / 8" rather than just a padlock.

export type ProBadgeContext = {
  progress: ProProgressMap;
};

export type ProBadge = {
  id: string;
  title: string;
  description: string;
  color: string;
  // 8 rows of 8 characters; '#' is a lit pixel
  icon: string[];
  // how far along: value reaching target means earned
  measure: (ctx: ProBadgeContext) => { value: number; target: number };
};

const allLessons = PRO_TRACKS.flatMap((t) => t.lessons);

const count = (ctx: ProBadgeContext, pick: (p: ProProgressMap[string]) => boolean) =>
  allLessons.filter((l) => {
    const p = ctx.progress[l.id];
    return !!p && pick(p);
  }).length;

const mastered = (ctx: ProBadgeContext, lessonId: string) => {
  const p = ctx.progress[lessonId];
  return !!p && p.completed && p.checkpointPassed;
};

const trackMastered = (ctx: ProBadgeContext, trackId: string) => {
  const track = PRO_TRACKS.find((t) => t.id === trackId);
  if (!track) return { value: 0, target: 1 };
  return { value: track.lessons.filter((l) => mastered(ctx, l.id)).length, target: track.lessons.length };
};

const completedMinutes = (ctx: ProBadgeContext) =>
  allLessons.reduce((sum, l) => sum + (ctx.progress[l.id]?.completed ? l.estimatedMinutes : 0), 0);

const completedXp = (ctx: ProBadgeContext) =>
  allLessons.reduce((sum, l) => sum + (ctx.progress[l.id]?.completed ? l.xpReward : 0), 0);

export const PRO_BADGES: ProBadge[] = [
  {
    id: 'first-token',
    title: 'First Token',
    description: 'Open your first lesson.',
    color: '#3EEA80',
    icon: ['........', '..####..', '.#....#.', '.#.##.#.', '.#.##.#.', '.#....#.', '..####..', '........'],
    measure: (c) => ({ value: count(c, (p) => p.visited), target: 1 }),
  },
  {
    id: 'checkpoint-clear',
    title: 'Checkpoint Clear',
    description: 'Pass your first checkpoint.',
    color: '#3eea80',
    icon: ['........', '.......#', '......##', '#....##.', '##..##..', '.####...', '..##....', '........'],
    measure: (c) => ({ value: count(c, (p) => p.checkpointPassed), target: 1 }),
  },
  {
    id: 'warming-up',
    title: 'Warming Up',
    description: 'Complete 3 lessons.',
    color: '#3eea80',
    icon: ['...#....', '..##.#..', '..###...', '.#####..', '.######.', '.######.', '..####..', '........'],
    measure: (c) => ({ value: count(c, (p) => p.completed), target: 3 }),
  },
  {
    id: 'sharp-mind',
    title: 'Sharp Mind',
    description: 'Pass 10 checkpoints.',
    color: '#84F1AE',
    icon: ['..####..', '.######.', '##.##.##', '########', '#.####.#', '.######.', '..#..#..', '.##..##.'],
    measure: (c) => ({ value: count(c, (p) => p.checkpointPassed), target: 10 }),
  },
  {
    id: 'transformer-fluent',
    title: 'Transformer Fluent',
    description: 'Master every lesson in How LLMs Work.',
    color: '#84F1AE',
    icon: ['########', '........', '.######.', '........', '..####..', '........', '...##...', '........'],
    measure: (c) => trackMastered(c, 'how-llms-work'),
  },
  {
    id: 'data-steward',
    title: 'Data Steward',
    description: 'Master every lesson in Training and Data.',
    color: '#26d46b',
    icon: ['..####..', '.######.', '.#....#.', '.######.', '.#....#.', '.######.', '.#....#.', '..####..'],
    measure: (c) => trackMastered(c, 'training-and-data'),
  },
  {
    id: 'safe-to-ship',
    title: 'Safe to Ship',
    description: 'Master every lesson in Using AI Responsibly.',
    color: '#BBF7D2',
    icon: ['########', '#......#', '#.####.#', '#.####.#', '.#.##.#.', '..#..#..', '...##...', '........'],
    measure: (c) => trackMastered(c, 'using-ai-responsibly'),
  },
  {
    id: 'shipped-it',
    title: 'Shipped It',
    description: 'Master every lesson in Building with AI.',
    color: '#84F1AE',
    icon: ['...##...', '..####..', '..#..#..', '..####..', '.######.', '##.##.##', '#..##..#', '...##...'],
    measure: (c) => trackMastered(c, 'building-with-ai'),
  },
  {
    id: 'deep-focus',
    title: 'Deep Focus',
    description: 'Complete 3 hours of lessons.',
    color: '#1fb85a',
    icon: ['.######.', '#......#', '#..#...#', '#..#...#', '#..###.#', '#......#', '.######.', '........'],
    measure: (c) => ({ value: completedMinutes(c), target: 180 }),
  },
  {
    id: 'pro-xp',
    title: 'Five Hundred',
    description: 'Earn 500 XP from Pro lessons.',
    color: '#84f1ae',
    icon: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '##....##', '#......#'],
    measure: (c) => ({ value: completedXp(c), target: 500 }),
  },
  {
    id: 'cover-to-cover',
    title: 'Cover to Cover',
    description: 'Complete every Pro lesson.',
    color: '#84F1AE',
    icon: ['.#######', '##.....#', '#.####.#', '#.#..#.#', '#.#..#.#', '#.####.#', '##.....#', '.#######'],
    measure: (c) => ({ value: count(c, (p) => p.completed), target: allLessons.length }),
  },
  {
    id: 'full-stack',
    title: 'Full Stack',
    description: 'Master every track.',
    color: '#84F1AE',
    icon: ['...##...', '..####..', '.######.', '........', '..####..', '.######.', '........', '########'],
    measure: (c) => ({
      value: PRO_TRACKS.filter((t) => t.lessons.every((l) => mastered(c, l.id))).length,
      target: PRO_TRACKS.length,
    }),
  },
  {
    id: 'completionist',
    title: 'Completionist',
    description: 'Master every lesson, every checkpoint.',
    color: '#3EEA80',
    icon: ['#.#.#.#.', '.#.#.#.#', '########', '########', '########', '.######.', '..####..', '...##...'],
    measure: (c) => ({ value: allLessons.filter((l) => mastered(c, l.id)).length, target: allLessons.length }),
  },
];

export function evaluateProBadges(progress: ProProgressMap) {
  return PRO_BADGES.map((badge) => {
    const { value, target } = badge.measure({ progress });
    return { badge, value: Math.min(value, target), target, earned: value >= target };
  });
}
