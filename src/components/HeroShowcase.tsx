import { useEffect, useState } from 'react';
import { BookOpen, Check, Flame, Gamepad2, Layers, PlayCircle, Sparkles, Trophy } from 'lucide-react';
import { MODULES } from '../data/modules';
import { prefersReducedMotion } from '../lib/motion';

const module = MODULES[0];
const question = module.steps.article.sections.find((s) => s.checkpoint)!.checkpoint!;
const STEPS = [
  { label: 'Article', icon: BookOpen, done: true },
  { label: 'Cards', icon: Layers, done: true },
  { label: 'Video', icon: PlayCircle, done: true },
  { label: 'Game', icon: Gamepad2, done: false },
  { label: 'Quiz', icon: Trophy, done: false },
];

/**
 * The hero's picture of the course: a real checkpoint question from Module 1,
 * with Pip's hint, XP and a streak floating around it. Decorative; the page
 * text says the same things.
 */
export default function HeroShowcase() {
  // Picks the right answer a moment after load, then holds it.
  const [picked, setPicked] = useState<number | null>(prefersReducedMotion() ? question.correctIndex : null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timer = window.setTimeout(() => setPicked(question.correctIndex), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[520px] select-none pb-12 pt-20">
      {/* Glow behind the cards */}
      <div className="absolute inset-x-6 top-10 bottom-4 rounded-[48px] bg-[radial-gradient(circle_at_50%_40%,rgba(62,234,128,0.35),transparent_65%)] blur-2xl" />

      {/* Lesson card */}
      <div className="relative rounded-[28px] border border-[#E3E8E4] bg-white p-6 shadow-[0_40px_90px_-40px_rgba(6,44,24,0.55)]">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-[#F0FDF5] px-2.5 py-1 text-[11px] font-semibold text-[#136E37]">Module 1 · {module.title}</span>
          <span className="text-[11px] font-medium text-[#6F635B]">3 of 5 steps</span>
        </div>
        <ol className="mt-4 grid grid-cols-5 gap-1.5">
          {STEPS.map(({ label, icon: Icon, done }) => (
            <li key={label} className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold ${done ? 'keep-white bg-[#1FB85A] text-white' : 'bg-[#F4F5F4] text-[#6F635B]'}`}>
              {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
              {label}
            </li>
          ))}
        </ol>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F635B]">Quick check</p>
        <p className="mt-1.5 text-[15px] font-semibold leading-snug text-[#241C18]">{question.prompt}</p>
        <ul className="mt-3 space-y-2">
          {question.choices.map((choice, i) => {
            const right = picked !== null && i === question.correctIndex;
            return (
              <li key={choice} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] transition-colors duration-500 ${right ? 'border-[#1FB85A] bg-[#F0FDF5] text-[#0B3B22]' : 'border-[#EEF1EF] text-[#4E4338]'}`}>
                <span className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border text-[10px] font-bold transition-colors duration-500 ${right ? 'keep-white border-[#1FB85A] bg-[#1FB85A] text-white' : 'border-[#D9DED9] text-[#6F635B]'}`}>
                  {right ? <Check className="h-3 w-3" /> : String.fromCharCode(65 + i)}
                </span>
                <span className="leading-snug">{choice}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Pip's hint */}
      <div className="hero-float-a absolute -left-4 top-0 flex max-w-[250px] items-start gap-2.5 rounded-2xl border border-[#E3E8E4] bg-white p-3 shadow-[0_24px_50px_-30px_rgba(6,44,24,0.6)] sm:-left-10">
        <img src="/edupip.png" alt="" className="h-9 w-9 flex-none object-contain" />
        <div>
          <p className="text-[11px] font-semibold text-[#136E37]">Pip’s hint</p>
          <p className="mt-0.5 text-xs leading-snug text-[#3A302A]">Narrow AI does one job well. Which answer does just one thing?</p>
        </div>
      </div>

      {/* XP */}
      <div className="hero-float-b keep-white absolute -right-3 bottom-0 w-52 rounded-2xl bg-[#0B3B22] p-4 text-white shadow-[0_30px_60px_-30px_rgba(6,44,24,0.9)] sm:-right-8">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white"><Sparkles className="h-4 w-4 text-[#86EFAC]" /> +15 XP</span>
          <span className="text-[11px] text-white/70">Learner</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-[#3EEA80] to-[#1FB85A]" />
        </div>
        <p className="mt-2 text-[11px] text-white/70">85 XP to Practitioner</p>
      </div>

      {/* Streak */}
      <div className="hero-float-c absolute -left-2 bottom-0 inline-flex items-center gap-2 rounded-full border border-[#FDE7C7] bg-white px-3.5 py-2 text-xs font-semibold text-[#241C18] shadow-[0_20px_40px_-26px_rgba(180,83,9,0.7)] sm:-left-6">
        <Flame className="h-4 w-4 text-[#F97316]" /> 5-day streak
      </div>
    </div>
  );
}
