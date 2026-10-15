import { motion, useReducedMotion } from 'framer-motion';
import { Award, Medal, Sparkles, Trophy } from 'lucide-react';

type Learner = {
  name: string;
  xp: number;
  color: string;
  streak: number;
};

const SAMPLE_LEARNERS: Learner[] = [
  { name: 'Teresa', xp: 1433, color: '#F5B94B', streak: 12 },
  { name: 'Erin', xp: 448, color: '#F0A23E', streak: 9 },
  { name: 'Cata', xp: 361, color: '#84B94D', streak: 5 },
  { name: 'Isabella', xp: 349, color: '#6CB4E5', streak: 4 },
  { name: 'Liliana', xp: 345, color: '#E67870', streak: 3 },
  { name: 'Kevin Lopez', xp: 337, color: '#7FB7DB', streak: 6 },
  { name: 'Noah', xp: 292, color: '#A88BD4', streak: 2 },
  { name: 'Maya', xp: 267, color: '#F09A77', streak: 7 },
];

const PODIUM = [
  { Icon: Trophy, fill: '#E6B34E', label: 'Gold' },
  { Icon: Medal, fill: '#B9C5D2', label: 'Silver' },
  { Icon: Award, fill: '#E39A52', label: 'Bronze' },
  { Icon: Sparkles, fill: '#7CB5E9', label: 'Sapphire' },
];

function RankMark({ rank }: { rank: number }) {
  if (rank > 3) {
    return <span className="w-7 text-center text-sm font-bold text-[#88A176]">{rank}</span>;
  }

  const colors = ['#F4C44A', '#C4D0D8', '#E5A35C'];
  return (
    <span
      className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold text-[#3F4C32] shadow-sm"
      style={{ backgroundColor: colors[rank - 1] }}
    >
      {rank}
    </span>
  );
}

export default function Leaderboard() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="min-h-screen bg-[#F5F8EF] px-4 pb-20 pt-24 sm:px-6 md:pt-28">
      <div className="mx-auto max-w-md overflow-hidden rounded-[2rem] border border-[#22332C] bg-[#15211E] shadow-[0_22px_60px_rgba(29,54,38,0.25)]">
        <header className="border-b border-[#344840] px-5 pb-5 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-lg font-extrabold tracking-tight text-[#F7F9F2]">Ruby League</p>
              <p className="mt-1 text-xs font-medium text-[#B6C5BA]">Reach the top 3 for a reward!</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-[#22352E] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#F1C54C]">
              <Sparkles className="h-3.5 w-3.5" />
              3 days
            </div>
          </div>

          <div className="mt-6 grid grid-cols-4 gap-3">
            {PODIUM.map(({ Icon, fill, label }, index) => (
              <motion.div
                key={label}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.07 }}
                className="flex flex-col items-center gap-1"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#EDF5E5]/70 shadow-[0_4px_0_rgba(0,0,0,0.2)]" style={{ backgroundColor: fill }}>
                  <Icon className="h-6 w-6 text-[#F9FCF4]" strokeWidth={2.4} />
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wide text-[#90A697]">{label}</span>
              </motion.div>
            ))}
          </div>
        </header>

        <ol className="py-2" aria-label="Sample league rankings">
          {SAMPLE_LEARNERS.map((learner, index) => (
            <motion.li
              key={learner.name}
              initial={reduceMotion ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.18 + index * 0.05 }}
              className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#1E302A] ${index === 0 ? 'bg-[#1C2D27]' : ''}`}
            >
              <RankMark rank={index + 1} />
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-[#FFFDF4] shadow-[0_3px_0_rgba(0,0,0,0.18)]"
                style={{ backgroundColor: learner.color }}
                aria-hidden="true"
              >
                {learner.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#F1F6ED]">{learner.name}</p>
                <p className="mt-0.5 text-[10px] font-semibold text-[#8FA496]">{learner.streak} day streak</p>
              </div>
              <p className="shrink-0 text-sm font-extrabold text-[#E9F2E4]">{learner.xp.toLocaleString()} XP</p>
            </motion.li>
          ))}
        </ol>

        <footer className="border-t border-[#344840] bg-[#1B2C26] px-5 py-3 text-center text-[11px] font-medium text-[#A9BBAD]">
          Sample standings for the current preview.
        </footer>
      </div>
    </section>
  );
}
