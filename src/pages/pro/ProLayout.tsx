import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  FlaskConical,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import ProBackdrop from '../../components/pro/ProBackdrop';
import ModeSwitch from '../../components/ModeSwitch';
import ThemeToggle from '../../components/ThemeToggle';
import { useProgress } from '../../context/ProgressContext';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress, getMastery, PRO_PROGRESS_UPDATED_EVENT, type ProProgressMap } from '../../lib/proProgress';

export type OutlineHeading = {
  id: string;
  text: string;
};

export type BreadcrumbItem = {
  label: string;
  to?: string;
};

export type ProOutletContextType = {
  setOutlineHeadings: (headings: OutlineHeading[]) => void;
  setBreadcrumbs: (crumbs: BreadcrumbItem[]) => void;
};

export function useProOutlet() {
  return useOutletContext<ProOutletContextType>();
}

export default function ProLayout() {
  const { setMode } = useTheme();
  const { xp } = useProgress();
  const { t } = useAccessibility();
  const location = useLocation();
  // The hub and the modules page are full-bleed landings; every other pro page is the 3-column docs layout.
  const isHub = ['/pro', '/pro/modules', '/pro/dashboard'].includes(location.pathname);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [outlineHeadings, setOutlineHeadings] = useState<OutlineHeading[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { label: 'Promptly Pro', to: '/pro' },
  ]);
  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);

  // Auto-expand track that matches the current pathname
  const [expandedTracks, setExpandedTracks] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    PRO_TRACKS.forEach((track) => {
      initial[track.id] = true;
    });
    return initial;
  });

  const toggleTrack = (trackId: string) => {
    setExpandedTracks((prev) => ({
      ...prev,
      [trackId]: !prev[trackId],
    }));
  };

  // Direct links (including the legacy Companion redirects) should always
  // activate the Professional palette, not depend on a prior mode toggle.
  useEffect(() => {
    setMode('professional');
  }, [setMode]);

  useEffect(() => {
    const handleProgressUpdate = () => {
      setProProgress(loadProProgress());
    };
    window.addEventListener(PRO_PROGRESS_UPDATED_EVENT, handleProgressUpdate);
    window.addEventListener('storage', handleProgressUpdate);
    return () => {
      window.removeEventListener(PRO_PROGRESS_UPDATED_EVENT, handleProgressUpdate);
      window.removeEventListener('storage', handleProgressUpdate);
    };
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const outletContext: ProOutletContextType = {
    setOutlineHeadings,
    setBreadcrumbs,
  };

  return (
    // `isolate` gives this root its own stacking context so the backdrop's
    // -z-10 sits behind the content but in front of this background.
    <div className="keep-white relative isolate min-h-screen bg-[var(--pro-bg)] text-[var(--pro-text)] flex flex-col antialiased">
      <ProBackdrop dim={!isHub} />

      {/* Top Header: neuron's nav treatment (transparent glass bar, wide-tracked wordmark, pill controls) */}
      <header className="sticky top-0 z-40 h-[69px] border-b border-white/10 bg-black/55 backdrop-blur-md px-6 sm:px-8 md:px-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`lg:hidden p-1.5 rounded-md text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] hover:bg-white/5 ${isHub ? 'hidden' : ''}`}
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/pro" className="flex items-center gap-2 text-white font-light text-lg tracking-wide mr-2 sm:mr-4">
            <img src="/edupip.png" alt="Promptly Logo" className="w-8 h-8 rounded-lg object-contain" />
            <span className="font-normal tracking-widest">PROMPTLY</span>
            <span className="inline-flex items-center leading-none text-[10px] px-2 py-1 rounded-full tracking-widest font-medium bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] border border-[var(--pro-accent-muted)]/40">
              PRO
            </span>
          </Link>

          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-[var(--pro-text-muted)]">
            <span className="text-[var(--pro-text-subtle)]">/</span>
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <div key={idx} className="flex items-center gap-1.5">
                  {crumb.to && !isLast ? (
                    <Link
                      to={crumb.to}
                      className="hover:text-[var(--pro-text)] hover:underline truncate max-w-[140px]"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={`truncate max-w-[180px] ${isLast ? 'text-[var(--pro-text)] font-medium' : ''}`}>
                      {crumb.label}
                    </span>
                  )}
                  {!isLast && <span className="text-[var(--pro-text-subtle)]">/</span>}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <nav aria-label="Professional sections" className="hidden xl:flex items-center gap-1 mr-2">
          {[
            { to: '/pro', label: t('nav.home'), end: true },
            { to: '/pro/modules', label: t('nav.modules'), end: false },
            { to: '/pro/experiment', label: t('nav.lab'), end: false },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-sm px-4 py-1.5 rounded-full transition-all duration-300 ${
                  isActive || (item.to === '/pro/modules' && location.pathname.startsWith('/pro/track'))
                    ? 'border border-white/60 text-white'
                    : 'text-white/70 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

          {/* XP Progress Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-white/15 text-[var(--pro-accent)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--pro-accent)]" />
            <span>XP: {xp.toLocaleString()}</span>
          </div>

          {/* same spot as Standard's "My Dashboard" pill: just left of the mode switch */}
          <NavLink
            to="/pro/dashboard"
            className={({ isActive }) =>
              `bg-white text-black text-sm font-medium px-5 py-2 rounded-full hover:bg-white/90 transition-all shadow-sm ${
                isActive ? 'ring-2 ring-sky-400/70' : ''
              }`
            }
          >
            {t('nav.dashboard')}
          </NavLink>

          <ThemeToggle className="border border-white/15 text-white/70 hover:text-white hover:border-white/30" />
          <ModeSwitch />
        </div>
      </header>

      {/* The hub is neuron's landing: full-bleed, no docs sidebars. Every other pro page is the 3-column docs layout. */}
      {isHub ? (
        <div className="flex-1 w-full">
          <Outlet context={outletContext} />
        </div>
      ) : (
      <div className="flex-1 flex w-full max-w-[1440px] mx-auto">
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden lg:flex h-[calc(100vh-69px)] w-[240px] shrink-0 flex-col border-r border-white/10 bg-black/30 backdrop-blur-sm p-4 sticky top-[69px] text-sm">
          <div className="pb-3 mb-3 border-b border-[var(--pro-border)]">
            <NavLink
              to="/pro"
              end
              className={({ isActive }) =>
                `flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] font-semibold'
                    : 'text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] hover:bg-[var(--pro-bg-secondary)]'
                }`
              }
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>All Tracks Overview</span>
            </NavLink>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
            {PRO_TRACKS.map((track) => {
              const isExpanded = !!expandedTracks[track.id];
              return (
                <div key={track.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] group">
                    <NavLink
                      to={`/pro/track/${track.id}`}
                      className={({ isActive }) =>
                        `flex-1 truncate py-1 hover:underline ${
                          isActive ? 'text-[var(--pro-accent)] font-bold' : ''
                        }`
                      }
                    >
                      {track.title}
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => toggleTrack(track.id)}
                      className="p-1 text-[var(--pro-text-subtle)] group-hover:text-[var(--pro-text)]"
                      aria-label={isExpanded ? 'Collapse track' : 'Expand track'}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <ul className="pl-2 border-l border-[var(--pro-border)] space-y-0.5 mt-1">
                      {track.lessons.map((lesson, idx) => {
                        const mastery = getMastery(lesson.id, proProgress);
                        const isDone = proProgress[lesson.id]?.completed;

                        return (
                          <li key={lesson.id}>
                            <NavLink
                              to={`/pro/track/${track.id}/${lesson.id}`}
                              className={({ isActive }) =>
                                `group flex items-center justify-between px-2 py-1.5 rounded text-xs transition-colors ${
                                  isActive
                                    ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] font-medium'
                                    : 'text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] hover:bg-[var(--pro-bg-secondary)]'
                                }`
                              }
                            >
                              <span className="truncate flex-1">
                                <span className="opacity-60 mr-1.5">{idx + 1}.</span>
                                {lesson.title}
                              </span>
                              {isDone ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--pro-success)] shrink-0 ml-1" />
                              ) : mastery ? (
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--pro-accent)] shrink-0 ml-1" />
                              ) : null}
                            </NavLink>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[var(--pro-border)] pt-4">
            <NavLink
              to="/pro/experiment"
              className={({ isActive }) =>
                `group flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] shadow-[0_0_18px_rgba(62, 234, 128,0.12)]'
                    : 'border-[var(--pro-accent-muted)]/50 bg-[var(--pro-bg-secondary)] text-[var(--pro-text)] hover:border-[var(--pro-accent)] hover:bg-[var(--pro-accent-bg)]'
                }`
              }
            >
              <FlaskConical className="h-4 w-4 shrink-0 text-[var(--pro-accent)]" />
              <span className="min-w-0">
                <span className="block">Experiment</span>
                <span className="mt-0.5 block text-[9px] font-normal tracking-wider text-[var(--pro-text-subtle)] group-hover:text-[var(--pro-text-muted)]">COMPANION LAB</span>
              </span>
            </NavLink>
          </div>
        </aside>

        {/* Mobile Slide-in Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] bg-[var(--pro-bg-secondary)] border-r border-[var(--pro-border)] p-4 flex flex-col z-10 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--pro-border)]">
                <span className="text-xs font-bold tracking-wider text-[var(--pro-text)]">
                  NAVIGATION
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <NavLink
                to="/pro"
                end
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-2.5 py-2 mb-3 rounded-md text-xs font-medium text-[var(--pro-text)] bg-[var(--pro-bg-tertiary)]"
              >
                <BookOpen className="w-4 h-4 text-[var(--pro-accent)]" />
                <span>All Tracks Overview</span>
              </NavLink>

              <div className="space-y-4">
                {PRO_TRACKS.map((track) => (
                  <div key={track.id} className="space-y-1">
                    <div className="text-xs font-semibold text-[var(--pro-text)] pb-1">
                      <Link
                        to={`/pro/track/${track.id}`}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {track.title}
                      </Link>
                    </div>
                    <ul className="pl-2 border-l border-[var(--pro-border)] space-y-1">
                      {track.lessons.map((lesson, idx) => {
                        const isDone = proProgress[lesson.id]?.completed;
                        return (
                          <li key={lesson.id}>
                            <NavLink
                              to={`/pro/track/${track.id}/${lesson.id}`}
                              onClick={() => setMobileMenuOpen(false)}
                              className={({ isActive }) =>
                                `flex items-center justify-between px-2 py-1.5 rounded text-xs ${
                                  isActive
                                    ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)] font-medium'
                                    : 'text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]'
                                }`
                              }
                            >
                              <span className="truncate">
                                <span className="opacity-60 mr-1.5">{idx + 1}.</span>
                                {lesson.title}
                              </span>
                              {isDone && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--pro-success)] shrink-0 ml-1" />
                              )}
                            </NavLink>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="mt-auto border-t border-[var(--pro-border)] pt-4">
                <NavLink
                  to="/pro/experiment"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                      isActive
                        ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]'
                        : 'border-[var(--pro-accent-muted)]/50 bg-[var(--pro-bg)] text-[var(--pro-text)]'
                    }`
                  }
                >
                  <FlaskConical className="h-4 w-4 text-[var(--pro-accent)]" />
                  <span>Experiment</span>
                </NavLink>
              </div>
            </div>
          </div>
        )}

        {/* Center Content Column */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 py-8 flex justify-center">
          <div className={`w-full ${location.pathname.startsWith('/pro/experiment') ? 'max-w-7xl' : 'max-w-3xl'}`}>
            <Outlet context={outletContext} />
          </div>
        </main>

        {/* Right "On This Page" Outline (Desktop only, hidden on smaller screens) */}
        <aside className="hidden xl:block w-[200px] shrink-0 p-4 sticky top-[69px] max-h-[calc(100vh-69px)] overflow-y-auto text-xs">
          {!location.pathname.startsWith('/pro/experiment') && outlineHeadings.length > 0 && (
            <div className="space-y-2">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--pro-text-subtle)]">
                On this page
              </span>
              <ul className="space-y-1 border-l border-[var(--pro-border)] pl-2.5">
                {outlineHeadings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="block py-1 text-[var(--pro-text-muted)] hover:text-[var(--pro-accent)] transition-colors leading-relaxed truncate"
                      onClick={(e) => {
                        e.preventDefault();
                        const el = document.getElementById(h.id);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      )}

      {/* Footer */}
      <footer
        className="pro-footer relative z-10 border-t border-white/10 text-[var(--pro-text-subtle)] py-5 px-6 text-center text-xs"
      >
        Promptly Professional Track © {new Date().getFullYear()} — Advanced LLM Engineering Curriculum
      </footer>
    </div>
  );
}
