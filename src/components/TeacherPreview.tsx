import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion';

// Example class: how far each module has got, and the misconceptions teachers see.
const CLASS = [
  { module: 'AI Fundamentals', done: 92 },
  { module: 'Practical AI Tools', done: 74 },
  { module: 'Ethical AI Use', done: 58 },
  { module: 'AI in the Real World', done: 31 },
];
const MISCONCEPTIONS = [
  'An AI that sounds confident is probably correct.',
  'Training data has no effect on fairness.',
  'Chatbots look facts up in a database.',
];

/**
 * A watch-only example of the teacher workspace: class progress by module and
 * a rotating "common misconception" insight. Example data, labeled as such.
 */
export default function TeacherPreview() {
  const [shown, setShown] = useState(prefersReducedMotion());
  const [tip, setTip] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const start = window.setTimeout(() => setShown(true), 300);
    const t = window.setInterval(() => setTip((n) => (n + 1) % MISCONCEPTIONS.length), 3200);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(t);
    };
  }, []);

  return (
    <div aria-hidden="true" className="rounded-[28px] border border-[#E3E8E4] bg-white p-5 shadow-[0_24px_60px_-40px_rgba(36,28,24,0.4)] sm:p-6">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-[#241C18]">Period 3 · AI Literacy</p>
        <span className="text-xs font-semibold text-[#4E4338]">28 students</span>
      </div>
      <p className="mt-1 text-xs text-[#6F635B]">Join code <span className="font-mono font-semibold text-[#241C18]">PRM-4K7</span></p>

      <ul className="mt-5 space-y-3.5">
        {CLASS.map((c, i) => (
          <li key={c.module}>
            <div className="flex justify-between text-sm"><span className="text-[#241C18]">{c.module}</span><span className="font-semibold text-[#241C18]">{c.done}%</span></div>
            <div className="mt-1.5 h-2 rounded-full bg-[#EEF1EF]">
              <div className="h-2 rounded-full bg-[#1FB85A] transition-[width] duration-1000 ease-out" style={{ width: shown ? `${c.done}%` : '0%', transitionDelay: `${i * 120}ms` }} />
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 rounded-2xl bg-[#D4EDCF] p-4">
        <p className="text-xs font-bold text-[#241C18]">Common misconception</p>
        <p key={tip} className="ex-slide mt-1.5 text-sm text-[#241C18]">“{MISCONCEPTIONS[tip]}”</p>
      </div>
      <p className="mt-3 text-center text-xs text-[#6F635B]">Example class data</p>
    </div>
  );
}
