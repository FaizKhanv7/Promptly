import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import JudgeLauncher from './JudgeLauncher';
import MonsterArt from '../arena/art/MonsterArt';
import { useFeatureLink } from '../lib/infoPages';

const COLUMNS: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: 'Learn',
    links: [
      { to: '/arena', label: 'Driftfall' },
      { to: '/modules', label: 'Modules' },
      { to: '/challenges', label: 'Challenges' },
      { to: '/pro/lab/neural-network', label: 'Neural network lab' },
    ],
  },
  {
    title: 'Track',
    links: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/profile', label: 'Your profile' },
      { to: '/calendar', label: 'Study planner' },
      { to: '/leaderboard', label: 'Leaderboard' },
      { to: '/teacher', label: 'Teachers' },
    ],
  },
  {
    title: 'About',
    links: [
      { to: '/', label: 'Home' },
      { to: '/reference', label: 'Sources & credits' },
      { to: '/settings', label: 'Accessibility' },
      { to: '/accessibility-guide', label: 'Screen reader guide' },
      { to: '/glossary', label: 'Glossary' },
      { to: '/tools', label: 'AI tools' },
    ],
  },
];

/** Drifters loitering on the grass at the very bottom of every page. */
const PARADE = ['data-gremlin', 'static-sprite', 'bit-blob', 'gloom-moth', 'facet-beetle', 'crate-mimic', 'mossbound-sloth'];

export default function Footer() {
  const featureLink = useFeatureLink();
  return (
    <footer className="gfoot keep-white">
      <div className="gfoot__body">
        <div className="gfoot__grid">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img src="/edupip.png" alt="" className="h-10 w-10 object-contain" />
              <span className="gfoot__brand">Promptly</span>
            </Link>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-[rgba(255,244,220,0.82)]">
              Free, hands-on AI literacy for high schoolers. Learn it in the modules, prove it in the Arena.
            </p>
            <a href="mailto:info@promptly-ai.org" className="gfoot__mail">
              <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              info@promptly-ai.org
            </a>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="gfoot__title">{col.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link to={featureLink(link.to)} className="gfoot__link">{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="gfoot__judge">
          <JudgeLauncher />
        </div>
      </div>

      <div className="gfoot__ground" aria-hidden="true">
        <div className="gfoot__parade">
          {PARADE.map((id, i) => (
            <span key={id} className="gfoot__drifter px" style={{ animationDelay: `${i * -0.7}s` }}>
              <MonsterArt enemyId={id} variant="world" size={48} pixelScale={2} />
            </span>
          ))}
        </div>
      </div>
      <div className="gfoot__legal">
        <p>© 2026 Promptly AI Learning</p>
        <p>Every fact is sourced. See the <Link to="/reference" className="underline hover:text-[var(--lp-gold-l)]">Reference page</Link>.</p>
      </div>
    </footer>
  );
}
