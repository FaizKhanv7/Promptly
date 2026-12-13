import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Accessibility, Moon, Sun } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { startGuide, stopHref, updateGuide, useJudgeGuide } from '../lib/judgeGuide';
import LearnerChip from './learner/LearnerChip';
import { useAccessibility } from '../context/AccessibilityContext';
import { AccessibilityPanel } from './AccessibilityControls';
import type { TranslationKey } from '../lib/i18n';
import { useFeatureLink } from '../lib/infoPages';

const NAV_LINKS: { key: TranslationKey; to: string }[] = [
  { key: 'nav.modules', to: '/modules' },
  { key: 'nav.arena', to: '/arena' },
  { key: 'nav.tour', to: '/tour' },
  { key: 'nav.calendar', to: '/calendar' },
  { key: 'nav.teachers', to: '/teacher' },
];

export default function Nav() {
  const [isOpen, setIsOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Docked: at the very top of the page the bar has no background, so it reads as part of the hero.
  const [atTop, setAtTop] = useState(true);
  const lastScrollY = useRef(0);
  const location = useLocation();
  const { t, lightMode, setLightMode } = useAccessibility();
  const judge = useJudgeGuide();
  const navigate = useNavigate();
  const openJudgeTour = () => {
    if (judge.active) updateGuide({ collapsed: false });
    else startGuide();
    navigate(stopHref(judge.active ? judge.step : 0));
  };
  // The full row of links shows whenever it fits beside the logo, at any
  // window width or text size; otherwise the menu button takes over. The row
  // stays laid out (invisible) while collapsed, so it can always be measured.
  const navRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [fits, setFits] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1280);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const logo = logoRef.current;
    const row = rowRef.current;
    if (!nav || !logo || !row) return;
    const check = () => {
      const style = getComputedStyle(nav);
      const room = nav.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - logo.offsetWidth - 24;
      setFits(row.scrollWidth <= room);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(nav);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (fits) setIsOpen(false);
  }, [fits]);
  // New visitors get each feature's info page first.
  const featureLink = useFeatureLink();
  const links = NAV_LINKS.map((l) => ({ ...l, section: l.to, to: featureLink(l.to) }));

  useEffect(() => setIsOpen(false), [location.pathname, location.hash]);

  useEffect(() => {
    if (!isOpen || fits) return;
    const menu = menuRef.current;
    if (!menu) return;
    const opener = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () => Array.from(menu.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]',
    )).filter((element) => element.getClientRects().length > 0);
    controls()[0]?.focus();
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
      }
      if (event.key !== 'Tab') return;
      const elements = controls();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !menu.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !menu.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      opener?.focus();
    };
  }, [isOpen, fits]);

  // Auto-hide navbar on tour page
  const isTourPage = location.pathname === '/tour';
  useEffect(() => {
    if (isTourPage) {
      setHidden(true);
    }
  }, [isTourPage]);

  const isActive = (to: string, section: string) => {
    const destination = to.split('#')[0];
    return location.pathname === section || location.pathname.startsWith(`${section}/`) ||
      (destination !== '/' && location.pathname === destination) ||
      (section === '/modules' && location.pathname === '/' && location.hash === '#modules');
  };

  // Hide on scroll-down, reveal on scroll-up. Stays put near the top of the
  // page (and whenever the mobile menu is open) so it doesn't flicker.
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      setAtTop(currentY < 8);
      if (isOpen) {
        setHidden(false);
      } else if (currentY > lastScrollY.current && currentY > 96) {
        setHidden(true);
      } else {
        setHidden(false);
      }
      lastScrollY.current = currentY;
    };
    // Pointing at the top edge also brings it back, so you don't have to
    // scroll up just to reach the links.
    const handlePointer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.clientY < 72) setHidden(false);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointer, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointer);
    };
  }, [isOpen]);

  return (
    <>
      <motion.nav
        ref={navRef}
        aria-label="Main navigation"
        animate={{ y: hidden ? '-100%' : '0%' }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        onFocusCapture={() => setHidden(false)}
        className={`fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 sm:px-8 md:px-12 transition-[background-color,padding,box-shadow] duration-300 ${
          atTop && !isOpen ? 'py-6 bg-transparent' : 'py-4 bg-[#F4F2EC]/90 backdrop-blur-md shadow-[0_1px_0_rgba(36,28,24,0.08)]'
        }`}
      >
        <Link ref={logoRef} to="/" className="flex shrink-0 items-center gap-2.5 text-ink text-xl group">
          <img src="/edupip.png" alt="" className="w-9 h-9 rounded-lg object-contain" />
          <span translate="no" className="font-extrabold tracking-tight text-ink">Promptly</span>
        </Link>

        <div
          ref={rowRef}
          inert={!fits}
          aria-hidden={fits ? undefined : true}
          className={`flex w-max shrink-0 items-center gap-1 ${fits ? '' : 'invisible pointer-events-none absolute right-0 top-0 -z-10'}`}
        >
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              aria-current={isActive(link.to, link.section) ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[0.9375rem] font-medium transition-colors duration-200 2xl:px-3.5 ${
                isActive(link.to, link.section)
                  ? 'bg-[rgba(36,28,24,0.07)] text-ink'
                  : 'text-ink/80 hover:text-ink hover:bg-[rgba(36,28,24,0.05)]'
              }`}
            >
              {t(link.key)}
            </Link>
          ))}
          <AccessibilityPanel />
          <button
            type="button"
            onClick={openJudgeTour}
            className="ml-1 inline-flex h-10 items-center whitespace-nowrap rounded-xl border-[1.5px] border-ink px-4 text-[0.9375rem] font-semibold text-ink transition-colors hover:bg-[rgba(36,28,24,0.05)]"
          >
            Judge tour
          </button>
          <div className="ml-1">
            <LearnerChip />
          </div>
          <Link
            to="/dashboard"
            className="bg-[#241814] text-white text-[0.9375rem] font-semibold px-5 py-2 rounded-xl hover:bg-[#3D2C24] transition-colors ml-2"
          >
            {t('nav.dashboard')}
          </Link>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className={`relative z-[60] h-10 w-10 items-center justify-center text-ink ${fits ? 'hidden' : 'flex'}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
        >
          <AnimatePresence mode="wait" initial={false}>
            {isOpen ? (
              <motion.span
                key="close"
                initial={{ opacity: 0, rotate: -90 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, rotate: 90 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <X size={24} />
              </motion.span>
            ) : (
              <motion.span
                key="menu"
                initial={{ opacity: 0, rotate: 90 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, rotate: -90 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <Menu size={24} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </motion.nav>

      <AnimatePresence>
        {isOpen && !fits && (
          <div ref={menuRef} id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Navigation menu" className="fixed inset-0 z-[55] overflow-y-auto bg-white">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#FFFFFF]/98 backdrop-blur-2xl"
            />

            <button
              className="absolute top-5 right-6 z-[60] w-10 h-10 flex items-center justify-center text-ink"
              onClick={() => setIsOpen(false)}
              aria-label="Close menu"
            >
              <X size={24} />
            </button>

            <div className="relative z-[56] flex min-h-full flex-col items-center justify-center gap-4 px-6 pb-8 pt-20">
              {links.map((link, i) => (
                <motion.div
                  key={link.to}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                >
                  <Link
                    to={link.to}
                    aria-current={isActive(link.to, link.section) ? 'page' : undefined}
                    className="text-ink text-2xl font-light hover:text-brand-deep transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    {t(link.key)}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.4 }}
              >
                <Link
                  to="/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="inline-block bg-[#241814] text-[#FFFFFF] text-lg font-semibold px-8 py-3 rounded-2xl mt-4"
                >
                  {t('nav.dashboard')}
                </Link>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.45 }}
              >
                <LearnerChip variant="mobile" onNavigate={() => setIsOpen(false)} />
              </motion.div>
              <motion.button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  openJudgeTour();
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.5 }}
                className="inline-flex min-h-12 items-center rounded-2xl border-[1.5px] border-ink px-6 text-lg font-semibold text-ink hover:bg-[rgba(36,28,24,0.05)]"
              >
                Judge tour
              </motion.button>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.55 }}
              >
                <Link
                  to="/settings"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-2 text-ink-muted hover:text-ink text-sm"
                >
                  <Accessibility className="w-4 h-4" />
                  Accessibility settings
                </Link>
              </motion.div>
              <motion.button
                type="button"
                role="switch"
                aria-checked={!lightMode}
                onClick={() => setLightMode(!lightMode)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.6 }}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-edge px-4 text-sm font-medium text-ink hover:bg-surface-inset"
              >
                {lightMode ? <Moon className="w-4 h-4" aria-hidden="true" /> : <Sun className="w-4 h-4" aria-hidden="true" />}
                Dark mode: {lightMode ? 'off' : 'on'}
              </motion.button>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
