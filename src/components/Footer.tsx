import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isJudgeMode } from '../lib/judgeMode';
import JudgeAccess from './JudgeAccess';

// `open` links work for everyone; the rest need an account, so they only
// appear once signed in (a guest clicking one would just land on sign-in).
// `guest` is where a signed-out visitor goes instead: the public overview.
const COLUMNS: { title: string; links: { to: string; label: string; open?: boolean; guest?: string }[] }[] = [
  {
    title: 'Learn',
    links: [
      { to: '/modules', label: 'Modules', guest: '/explore/modules' },
      { to: '/tour', label: 'AI Tour', guest: '/explore/tour' },
      { to: '/challenges', label: 'Challenges', guest: '/explore/challenges' },
      { to: '/blasts', label: 'Blasts', guest: '/explore/blasts' },
      { to: '/playground', label: 'Neural network lab' },
      { to: '/arena', label: 'Arena', guest: '/explore/arena' },
    ],
  },
  {
    title: 'Track',
    links: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/calendar', label: 'Study planner', guest: '/explore/calendar' },
      { to: '/leaderboard', label: 'Leaderboard' },
      { to: '/classroom', label: 'Teachers', guest: '/explore/teachers' },
    ],
  },
  {
    title: 'About',
    links: [
      { to: '/', label: 'Home', open: true },
      { to: '/reference', label: 'Sources & credits', open: true },
      { to: '/settings', label: 'Accessibility', open: true },
      { to: '/accessibility-guide', label: 'Screen reader guide', open: true },
      { to: '/glossary', label: 'Glossary' },
      { to: '/tools', label: 'AI tools' },
    ],
  },
];

export default function Footer() {
  const { user } = useAuth();
  const judge = !user && isJudgeMode();
  const columns = COLUMNS.map((c) => ({
    ...c,
    links: c.links.filter((l) => l.open || l.guest || user || judge).map((l) => ({ ...l, to: user || l.open || (judge && l.to !== '/classroom') ? l.to : l.guest ?? l.to })),
  })).filter((c) => c.links.length > 0);

  return (
    <footer className="relative z-10 border-t border-[#EEF1EF] bg-[#FFFFFF] px-6 pb-12 pt-16 sm:px-10 md:px-14 lg:px-20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link to="/" className="inline-flex items-center gap-2">
            <img src="/edupip.png" alt="" className="h-8 w-8 object-contain" />
            <span className="text-lg font-semibold tracking-tight text-[#241C18]">Promptly</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#5B4F45]">
            A free, interactive AI literacy course for high school students. Learn the fundamentals, practical tools, and ethical use of AI with gamified lessons and 3D badges.
          </p>
          <a href="mailto:info@promptly-ai.org" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#241C18] hover:text-[#136E37]">
            <Mail className="h-4 w-4 text-[#136E37]" strokeWidth={1.75} aria-hidden="true" />
            info@promptly-ai.org
          </a>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#136E37]">{col.title}</p>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-sm text-[#4A4038] hover:text-[#241C18]">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mx-auto mt-12 flex max-w-7xl flex-wrap justify-between gap-3 border-t border-[#EEF1EF] pt-6 text-xs text-[#6F635B]">
        <p>© 2026 Promptly AI Learning. Free AI education for everyone.</p>
        <p>Every fact is sourced. See the Reference page.</p>
      </div>
      {!user && (
        <div className="mx-auto mt-6 max-w-7xl">
          <JudgeAccess />
        </div>
      )}
    </footer>
  );
}
