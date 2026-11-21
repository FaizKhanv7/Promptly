import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  LogIn,
  LogOut,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import ProBackdrop from '../../components/pro/ProBackdrop';
import ModeSwitch from '../../components/ModeSwitch';
import ThemeToggle from '../../components/ThemeToggle';
import { AccessibilityPanel } from '../../components/AccessibilityControls';
import { useProfile } from '../../context/ProfileContext';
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
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { t } = useAccessibility();
  const location = useLocation();
  const navigate = useNavigate();
  const isDocs = location.pathname.startsWith('/pro/track/');
  const showBackdrop = isDocs || ['/pro', '/pro/modules', '/pro/dashboard'].includes(location.pathname);
  const loginDestination = location.pathname === '/pro/explore/lab' ? '/pro/lab' : '/pro/modules';
  const sectionLinks = user
    ? [
        { to: '/pro/modules', label: t('nav.modules'), end: true },
        { to: '/pro/lab', label: t('nav.lab'), end: false },
        { to: '/classroom', label: t('nav.teachers'), end: true },
      ]
    : [
        { to: '/pro', label: t('nav.home'), end: true },
        { to: '/pro/explore/modules', label: t('nav.modules'), end: true },
        { to: '/pro/explore/lab', label: t('nav.lab'), end: true },
      ];
  const [sessionError, setSessionError] = useState(false);

  async function leavePro() {
    try {
      await signOut();
      navigate('/pro', { replace: true });
    } catch {
      setSessionError(true);
    }
  }

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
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
    setNavOpen(false);
  }, [location.pathname]);

  const outletContext: ProOutletContextType = {
    setOutlineHeadings,
    setBreadcrumbs,
  };

  return (
    <div className="keep-white relative isolate flex min-h-screen flex-col bg-[var(--pro-bg)] text-[var(--pro-text)] [--pro-nav-height:4.5rem]">
      {showBackdrop && <ProBackdrop dim={location.pathname !== '/pro'} />}
      {/* Laid out like the Standard nav (components/Nav.tsx): logo on the left,
          links and controls together on the right, a menu button below xl. */}
      <header className="sticky top-0 z-40 border-b border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] backdrop-blur-md">
        <div className="flex min-h-[var(--pro-nav-height)] items-center justify-between gap-3 px-6 py-4 sm:px-8 md:px-12">
          <div className="flex min-w-0 items-center gap-2">
            {isDocs && <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open course outline" className="rounded-lg p-1 text-[var(--pro-text-muted)] hover:text-[var(--pro-text)] lg:hidden"><BookOpen className="h-5 w-5" aria-hidden="true" /></button>}
            <Link to={user ? '/pro/modules' : '/pro'} aria-label="Promptly Professional" className="group flex shrink-0 items-center gap-2.5 text-lg">
              <img src="/edupip.png" alt="" className="h-8 w-8 rounded-lg object-contain" />
              <span className="font-semibold tracking-wider">PROMPTLY</span>
              <span className="rounded-full border border-[var(--pro-border)] bg-[var(--pro-accent-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--pro-accent)]">Pro</span>
            </Link>
          </div>

          <div className="hidden items-center gap-1 xl:flex">
            <nav aria-label="Professional sections" className="flex items-center gap-1">
              {sectionLinks.map(({ to, label, end }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => {
                  const active = isActive || (isDocs && to === '/pro/modules');
                  return `whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors duration-200 2xl:px-3.5 ${active ? 'bg-[var(--pro-accent-bg)] font-medium text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)] hover:bg-[var(--pro-accent-bg)] hover:text-[var(--pro-text)]'}`;
                }}>{label}</NavLink>
              ))}
            </nav>
            {/* Same order as Standard: accessibility, the second icon slot
                (help there, light/dark here), account, Dashboard, mode switch */}
            <AccessibilityPanel tone="pro" />
            <ThemeToggle className="shrink-0 text-[var(--pro-text-muted)] hover:bg-[var(--pro-accent-bg)] hover:text-[var(--pro-text)]" />
            <div className="ml-1">
              {user ? (
                <div className="flex items-center gap-2 pl-1">
                  <span className="max-w-[130px] truncate text-xs font-medium text-[var(--pro-text-muted)]" title={profile?.username ?? 'Account'}>{profile?.username ?? 'Account'}</span>
                  <button type="button" onClick={() => void leavePro()} title="Sign out" className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[var(--pro-text-muted)] transition-colors hover:bg-[var(--pro-accent-bg)] hover:text-[var(--pro-text)]"><LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out</button>
                </div>
              ) : (
                <Link to="/login" state={{ from: loginDestination }} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#3EEA80] px-4 py-2 text-sm font-medium text-[#04140A] shadow-sm hover:bg-[#84F1AE]"><LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Sign in</Link>
              )}
            </div>
            {user && (
              <NavLink to="/pro/dashboard" className="ml-2 rounded-full bg-[#3EEA80] px-5 py-2 text-sm font-medium text-[#04140A] shadow-sm transition-all hover:bg-[#84F1AE]">
                {t('nav.dashboard')}
              </NavLink>
            )}
            <ModeSwitch className="ml-2" />
          </div>

          <button
            type="button"
            className="relative flex h-10 w-10 items-center justify-center text-[var(--pro-text)] xl:hidden"
            onClick={() => setNavOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={navOpen}
          >
            {navOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
        {sessionError && <p role="alert" className="px-6 pb-2 text-xs text-red-300 sm:px-8 md:px-12">Couldn’t sign out. Try again.</p>}
      </header>

      {/* Full-screen menu below xl, as in Standard */}
      {navOpen && (
        <div className="fixed inset-0 z-[55] overflow-y-auto bg-[var(--pro-bg)] xl:hidden">
          <button type="button" className="absolute right-6 top-5 flex h-10 w-10 items-center justify-center text-[var(--pro-text)]" onClick={() => setNavOpen(false)} aria-label="Close menu"><X size={24} /></button>
          <nav aria-label="Professional sections" className="flex min-h-full flex-col items-center justify-center gap-4 px-6 pb-8 pt-20">
            {sectionLinks.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} onClick={() => setNavOpen(false)} className={({ isActive }) => `text-2xl font-light transition-colors ${isActive ? 'text-[var(--pro-accent)]' : 'text-[var(--pro-text)] hover:text-[var(--pro-accent)]'}`}>{label}</NavLink>
            ))}
            {user && (
              <NavLink to="/pro/dashboard" onClick={() => setNavOpen(false)} className="mt-4 inline-block rounded-full bg-[#3EEA80] px-8 py-3 text-lg font-medium text-[#04140A] shadow-md">
                {t('nav.dashboard')}
              </NavLink>
            )}
            <div className="mt-4 flex items-center gap-3">
              <ModeSwitch size="lg" onSwitch={() => setNavOpen(false)} />
              <ThemeToggle className="shrink-0 border border-[var(--pro-border)] text-[var(--pro-text)]" />
            </div>
            {user ? (
              <button type="button" onClick={() => { setNavOpen(false); void leavePro(); }} className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--pro-border)] px-6 py-3 text-base font-medium"><LogOut className="h-4 w-4" aria-hidden="true" /> Sign out</button>
            ) : (
              <Link to="/login" state={{ from: loginDestination }} onClick={() => setNavOpen(false)} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#3EEA80] px-6 py-3 text-base font-semibold text-[#04140A]"><LogIn className="h-4 w-4" aria-hidden="true" /> Sign in</Link>
            )}
          </nav>
        </div>
      )}

      {!isDocs ? (
        <div className="min-w-0 flex-1">
          <Outlet context={outletContext} />
        </div>
      ) : (
      <div className="flex-1 flex w-full max-w-[1440px] mx-auto">
        {/* Left Sidebar (Desktop) */}
        <aside className="sticky top-[var(--pro-nav-height)] hidden h-[calc(100dvh-var(--pro-nav-height))] w-[240px] shrink-0 flex-col border-r border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] p-4 text-sm lg:flex">
          <div className="pb-3 mb-3 border-b border-[var(--pro-border)]">
            <NavLink
              to="/pro/modules"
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
                to="/pro/modules"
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

            </div>
          </div>
        )}

        {/* Center Content Column */}
        <div className="flex flex-1 justify-center px-4 py-8 sm:px-8 min-w-0">
          <div className="w-full max-w-3xl min-w-0">
            {breadcrumbs.length > 1 && (
              <nav aria-label="Breadcrumb" className="mb-4">
                <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--pro-text-muted)]">
                  {breadcrumbs.map((crumb, index) => (
                    <li key={crumb.label} className="inline-flex items-center gap-2">
                      {index > 0 && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
                      {crumb.to && index < breadcrumbs.length - 1 ? <Link className="hover:underline" to={crumb.to === '/pro' ? '/pro/modules' : crumb.to}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <Outlet context={outletContext} />
          </div>
        </div>

        {/* Right "On This Page" Outline (Desktop only, hidden on smaller screens) */}
        <aside className="sticky top-[var(--pro-nav-height)] hidden max-h-[calc(100dvh-var(--pro-nav-height))] w-[200px] shrink-0 overflow-y-auto p-4 text-xs xl:block">
          {outlineHeadings.length > 0 && (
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
