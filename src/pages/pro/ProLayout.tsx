import { useState, useEffect, useMemo, useRef, type RefObject } from 'react';
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  Search,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import ProBackdrop from '../../components/pro/ProBackdrop';
import ThemeToggle from '../../components/ThemeToggle';
import { AccessibilityPanel } from '../../components/AccessibilityControls';
import LearnerChip from '../../components/learner/LearnerChip';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress, PRO_PROGRESS_UPDATED_EVENT, type ProProgressMap } from '../../lib/proProgress';
import { useFeatureLink } from '../../lib/infoPages';

type OutlineHeading = {
  id: string;
  text: string;
};

type BreadcrumbItem = {
  label: string;
  to?: string;
};

type ProOutletContextType = {
  setOutlineHeadings: (headings: OutlineHeading[]) => void;
  setBreadcrumbs: (crumbs: BreadcrumbItem[]) => void;
};

export function useProOutlet() {
  return useOutletContext<ProOutletContextType>();
}

export default function ProLayout() {
  const { setMode } = useTheme();
  const { t } = useAccessibility();
  const location = useLocation();
  const isDocs = location.pathname.startsWith('/pro/track/');
  const showBackdrop = ['/pro', '/pro/dashboard'].includes(location.pathname);
  // New visitors get each feature's info page first.
  const featureLink = useFeatureLink();
  const sectionLinks = [
    { to: '/pro', label: t('nav.home'), end: true },
    { to: featureLink('/pro/modules'), label: t('nav.modules'), end: true },
    { to: featureLink('/pro/lab'), label: t('nav.lab'), end: false },
    { to: featureLink('/tour'), label: t('nav.tour'), end: true },
    { to: featureLink('/teacher'), label: t('nav.teachers'), end: true },
  ];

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

  // Ctrl/Cmd+K jumps to the sidebar search, as in most docs sites.
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!isDocs) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDocs]);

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
            <Link to="/pro" aria-label="Promptly Professional" className="group flex shrink-0 items-center gap-2.5 text-lg">
              <img src="/edupip.png" alt="" className="h-8 w-8 rounded-lg object-contain" />
              <span translate="no" className="font-semibold tracking-wider">PROMPTLY</span>
              <span className="rounded-full border border-[var(--pro-border)] bg-[var(--pro-accent-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--pro-accent)]">Pro</span>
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
              <LearnerChip tone="pro" />
            </div>
            <NavLink to="/pro/dashboard" className="ml-2 rounded-full bg-[#3EEA80] px-5 py-2 text-sm font-medium text-[#04140A] shadow-sm transition-all hover:bg-[#84F1AE]">
              {t('nav.dashboard')}
            </NavLink>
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
      </header>

      {/* Full-screen menu below xl, as in Standard */}
      {navOpen && (
        <div className="fixed inset-0 z-[55] overflow-y-auto bg-[var(--pro-bg)] xl:hidden">
          <button type="button" className="absolute right-6 top-5 flex h-10 w-10 items-center justify-center text-[var(--pro-text)]" onClick={() => setNavOpen(false)} aria-label="Close menu"><X size={24} /></button>
          <nav aria-label="Professional sections" className="flex min-h-full flex-col items-center justify-center gap-4 px-6 pb-8 pt-20">
            {sectionLinks.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} onClick={() => setNavOpen(false)} className={({ isActive }) => `text-2xl font-light transition-colors ${isActive ? 'text-[var(--pro-accent)]' : 'text-[var(--pro-text)] hover:text-[var(--pro-accent)]'}`}>{label}</NavLink>
            ))}
            <NavLink to="/pro/dashboard" onClick={() => setNavOpen(false)} className="mt-4 inline-block rounded-full bg-[#3EEA80] px-8 py-3 text-lg font-medium text-[#04140A] shadow-md">
              {t('nav.dashboard')}
            </NavLink>
            <div className="mt-4 flex items-center gap-3">
              <ThemeToggle className="shrink-0 border border-[var(--pro-border)] text-[var(--pro-text)]" />
            </div>
            <div className="mt-2"><LearnerChip variant="mobile" tone="pro" onNavigate={() => setNavOpen(false)} /></div>
          </nav>
        </div>
      )}

      {!isDocs ? (
        <div className="min-w-0 flex-1">
          <Outlet context={outletContext} />
        </div>
      ) : (
      <div className="mx-auto flex w-full max-w-[1480px] flex-1">
        {/* Left sidebar (desktop) */}
        <aside className="sticky top-[var(--pro-nav-height)] hidden h-[calc(100dvh-var(--pro-nav-height))] w-[300px] shrink-0 flex-col border-r border-[var(--pro-border-subtle)] lg:flex">
          <DocsSidebar progress={proProgress} expanded={expandedTracks} onToggle={toggleTrack} searchRef={searchRef} />
        </aside>

        {/* Mobile slide-in drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative z-10 flex w-80 max-w-[88vw] flex-col border-r border-[var(--pro-border)] bg-[var(--pro-bg)]">
              <div className="flex items-center justify-between px-5 pt-4">
                <span className="text-sm font-medium text-[var(--pro-text)]">Modules</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close course outline"
                  className="rounded-lg p-1 text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <DocsSidebar progress={proProgress} expanded={expandedTracks} onToggle={toggleTrack} onNavigate={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        )}

        {/* Center column */}
        <div className="flex min-w-0 flex-1 justify-center px-5 pb-16 pt-10 sm:px-10">
          <div className="w-full min-w-0 max-w-[760px]">
            {breadcrumbs.length > 1 && (
              <nav aria-label="Breadcrumb" className="mb-5">
                <ol className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-[var(--pro-text-muted)]">
                  {breadcrumbs.slice(1).map((crumb, index, rest) => (
                    <li key={crumb.label} className="inline-flex items-center gap-2.5">
                      {index > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />}
                      {crumb.to && index < rest.length - 1 ? (
                        <Link className="transition-colors hover:text-[var(--pro-text)]" to={crumb.to}>{crumb.label}</Link>
                      ) : (
                        <span aria-current="page" className="text-[var(--pro-text)]">{crumb.label}</span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <Outlet context={outletContext} />
          </div>
        </div>

        {/* Right "On this page" outline */}
        <aside className="sticky top-[var(--pro-nav-height)] hidden max-h-[calc(100dvh-var(--pro-nav-height))] w-[260px] shrink-0 overflow-y-auto px-6 pt-10 xl:block">
          {outlineHeadings.length > 0 && <DocsOutline headings={outlineHeadings} />}
        </aside>
      </div>

      )}

      {/* Footer */}
      <footer
        className="pro-footer relative z-10 border-t border-white/10 text-[var(--pro-text-subtle)] py-5 px-6 text-center text-xs"
      >
        Promptly Professional Track © {new Date().getFullYear()} · How LLMs work, and how to build with them
      </footer>
    </div>
  );
}

/** The docs sidebar: a lesson search, then every track as a section. */
function DocsSidebar({
  progress,
  expanded,
  onToggle,
  onNavigate,
  searchRef,
}: {
  progress: ProProgressMap;
  expanded: Record<string, boolean>;
  onToggle: (trackId: string) => void;
  onNavigate?: () => void;
  searchRef?: RefObject<HTMLInputElement | null>;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const tracks = useMemo(
    () =>
      PRO_TRACKS.map((track) => ({
        track,
        lessons: track.lessons.filter(
          (lesson) => !q || lesson.title.toLowerCase().includes(q) || track.title.toLowerCase().includes(q),
        ),
      })).filter(({ lessons }) => lessons.length > 0),
    [q],
  );
  const total = PRO_TRACKS.reduce((n, t) => n + t.lessons.length, 0);
  const done = PRO_TRACKS.reduce((n, t) => n + t.lessons.filter((l) => progress[l.id]?.completed).length, 0);

  const row = (active: boolean) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-[15px] leading-snug transition-colors ${
      active
        ? 'bg-[var(--pro-selected)] font-medium text-[var(--pro-text)]'
        : 'text-[var(--pro-text-muted)] hover:bg-[var(--pro-hover)] hover:text-[var(--pro-text)]'
    }`;

  return (
    <>
      <div className="border-b border-[var(--pro-border-subtle)] px-4 pb-4 pt-5">
        <label className="flex items-center gap-2.5 rounded-xl border border-[var(--pro-border)] bg-[var(--pro-hover)] px-3 py-2 text-[var(--pro-text-muted)] focus-within:border-[var(--pro-text-subtle)]">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Search lessons</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[var(--pro-text)] outline-none placeholder:text-[var(--pro-text-subtle)]"
          />
          {searchRef && (
            <kbd className="hidden shrink-0 rounded border border-[var(--pro-border)] px-1.5 text-[11px] text-[var(--pro-text-subtle)] sm:inline">Ctrl K</kbd>
          )}
        </label>
        <p className="mt-3 px-1 text-xs text-[var(--pro-text-subtle)]">{done} of {total} lessons complete</p>
      </div>

      <nav aria-label="Modules" className="min-h-0 flex-1 overflow-y-auto px-3 pb-8 pt-4">
        {tracks.length === 0 && <p className="px-3 py-2 text-sm text-[var(--pro-text-subtle)]">No lessons match “{query}”.</p>}
        {tracks.map(({ track, lessons }) => {
          const open = q ? true : !!expanded[track.id];
          const trackDone = track.lessons.filter((l) => progress[l.id]?.completed).length;
          return (
            <div key={track.id} className="mb-5">
              <button
                type="button"
                onClick={() => onToggle(track.id)}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[15px] font-medium text-[var(--pro-text)] hover:bg-[var(--pro-hover)]"
              >
                <span className="min-w-0 flex-1">{track.title}</span>
                <span className="shrink-0 text-xs font-normal text-[var(--pro-text-subtle)]">{trackDone}/{track.lessons.length}</span>
                {open ? <ChevronDown className="h-4 w-4 shrink-0 text-[var(--pro-text-subtle)]" /> : <ChevronRight className="h-4 w-4 shrink-0 text-[var(--pro-text-subtle)]" />}
              </button>
              {open && (
                <ul className="mt-1 space-y-0.5">
                  {!q && (
                    <li>
                      <NavLink to={`/pro/track/${track.id}`} end onClick={onNavigate} className={({ isActive }) => row(isActive)}>
                        Overview
                      </NavLink>
                    </li>
                  )}
                  {lessons.map((lesson) => {
                    const isDone = progress[lesson.id]?.completed;
                    return (
                      <li key={lesson.id}>
                        <NavLink to={`/pro/track/${track.id}/${lesson.id}`} onClick={onNavigate} className={({ isActive }) => row(isActive)}>
                          <span className="min-w-0 flex-1">{lesson.title}</span>
                          {isDone && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--pro-success)]" aria-label="Done" />}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}

/** "On this page", with the section being read marked. */
function DocsOutline({ headings }: { headings: OutlineHeading[] }) {
  const [activeId, setActiveId] = useState(headings[0]?.id);

  useEffect(() => {
    const onScroll = () => {
      // The last heading whose top has passed a line just under the nav.
      const line = 120;
      let current = headings[0]?.id;
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= line) current = h.id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = headings[headings.length - 1]?.id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [headings]);

  return (
    <nav aria-label="On this page">
      <ul className="border-l border-[var(--pro-border)]">
        {headings.map((h) => {
          const active = h.id === activeId;
          return (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                aria-current={active ? 'location' : undefined}
                className={`-ml-px block border-l-2 py-2 pl-4 text-[15px] leading-snug transition-colors ${
                  active
                    ? 'border-[var(--pro-text)] text-[var(--pro-text)]'
                    : 'border-transparent text-[var(--pro-text-muted)] hover:text-[var(--pro-text)]'
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
