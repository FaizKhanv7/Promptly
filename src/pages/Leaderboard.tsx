import { motion, useReducedMotion } from 'framer-motion';
import { Award, Eye, Medal, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext';
import { useLearner } from '../lib/useLearner';
import { Avatar } from '../components/learner/LearnerFields';

type Learner = {
  name: string;
  xp: number;
  color: string;
  streak?: number;
  you?: boolean;
};

const SAMPLE_LEARNERS: Learner[] = [
  { name: 'Teresa', xp: 1433, color: '#F5B94B', streak: 12 },
  { name: 'Erin', xp: 448, color: '#F0A23E', streak: 9 },
  { name: 'Cata', xp: 361, color: '#30D670', streak: 5 },
  { name: 'Isabella', xp: 349, color: '#68E999', streak: 4 },
  { name: 'Liliana', xp: 345, color: '#E67870', streak: 3 },
  { name: 'Kevin Lopez', xp: 337, color: '#7BDFA1', streak: 6 },
  { name: 'Noah', xp: 292, color: '#A88BD4', streak: 2 },
  { name: 'Maya', xp: 267, color: '#F09A77', streak: 7 },
];

const PODIUM = [
  { Icon: Trophy, fill: '#3EEA80', label: 'Gold' },
  { Icon: Medal, fill: '#B9C5D2', label: 'Silver' },
  { Icon: Award, fill: '#1FB85A', label: 'Bronze' },
  { Icon: Sparkles, fill: '#84F1AE', label: 'Sapphire' },
];

function RankMark({ rank }: { rank: number }) {
  if (rank > 3) {
    return <span className="w-7 text-center text-sm font-bold text-[#1FB85A]">{rank}</span>;
  }

  const colors = ['#3EEA80', '#C4D0D8', '#1FB85A'];
  return (
    <span
      className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold text-[#0F5230] shadow-sm"
      style={{ backgroundColor: colors[rank - 1] }}
    >
      {rank}
    </span>
  );
}

export default function Leaderboard() {
  const reduceMotion = useReducedMotion();
  const { xp } = useProgress();
  const me = useLearner();
  // You're ranked against the sample class with your real XP.
  const rows = [...SAMPLE_LEARNERS, { name: me?.name ?? 'You', xp, color: me?.color ?? '#3EEA80', you: true }].sort((a, b) => b.xp - a.xp);

  return (
    <section className="min-h-screen px-4 pb-20 pt-28 sm:px-6 md:pt-28">
      <div className="mx-auto max-w-md overflow-hidden rounded-[2rem] border border-[#062C18] bg-[#112519] shadow-[0_22px_60px_rgba(6,44,24,0.25)]">
        <header className="border-b border-[#0F5230] px-5 pb-5 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-lg font-extrabold tracking-tight text-[#F0FBF4]">Sample league</p>
              <p className="mt-1 text-xs font-medium text-[#B6C5BA]">You, ranked against a sample class by XP.</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-[#062C18] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#3EEA80]">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview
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
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E1F9EA]/70 shadow-[0_4px_0_rgba(0,0,0,0.2)]" style={{ backgroundColor: fill }}>
                  <Icon className="h-6 w-6 text-[#FFFFFF]" strokeWidth={2.4} />
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wide text-[#90A697]">{label}</span>
              </motion.div>
            ))}
          </div>
        </header>

        <ol className="py-2" aria-label="Sample league rankings">
          {rows.map((learner, index) => (
            <motion.li
              key={learner.you ? 'you' : learner.name}
              initial={reduceMotion ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.18 + index * 0.05 }}
              aria-current={learner.you ? 'true' : undefined}
              className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#062C18] ${learner.you ? 'bg-[#0F5230] ring-1 ring-inset ring-[#3EEA80]/60' : index === 0 ? 'bg-[#062C18]' : ''}`}
            >
              <RankMark rank={index + 1} />
              {learner.you && me ? <Avatar learner={me} /> : (
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-[#FFFFFF] shadow-[0_3px_0_rgba(0,0,0,0.18)]"
                  style={{ backgroundColor: learner.color }}
                  aria-hidden="true"
                >
                  {learner.name.charAt(0)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#EAF9F0]">{learner.name}{learner.you && <span className="ml-1.5 rounded-full bg-[#3EEA80] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#04140A]">You</span>}</p>
                <p className="mt-0.5 text-[10px] font-semibold text-[#8FA496]">{learner.you ? 'Earn XP in any module to climb' : `${learner.streak} day streak`}</p>
              </div>
              <p className="shrink-0 text-sm font-extrabold text-[#E0F6E8]">{learner.xp.toLocaleString()} XP</p>
            </motion.li>
          ))}
        </ol>

        <footer className="border-t border-[#0F5230] bg-[#062C18] px-5 py-3 text-center text-[11px] font-medium text-[#A9BBAD]">
          {me ? 'Only you can see this. The other names are sample learners.' : <>Only you can see this. <Link to="/welcome" className="text-[#3EEA80] underline">Add your name</Link></>}
        </footer>
      </div>
    </section>
  );
}
