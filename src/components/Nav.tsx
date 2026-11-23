import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, HelpCircle, Accessibility } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import AuthWidget from './AuthWidget';
import { useAuth } from '../context/AuthContext';
import { loadArenaSession, type ArenaSession } from '../lib/arenaSession';
import { useAccessibility } from '../context/AccessibilityContext';
import { isJudgeMode } from '../lib/judgeMode';
import { AccessibilityPanel } from './AccessibilityControls';
import type { TranslationKey } from '../lib/i18n';
import ModeSwitch from './ModeSwitch';

const NAV_LINKS: { key: TranslationKey; to: string }[] = [
  { key: 'nav.modules', to: '/modules' },
  { key: 'nav.blasts', to: '/blasts' },
  { key: 'nav.arena', to: '/arena' },
  { key: 'nav.tour', to: '/tour' },
  { key: 'nav.calendar', to: '/calendar' },
  { key: 'nav.teachers', to: '/classroom' },
];

const GUEST_LINK: Record<string, string> = {
  '/modules': '/explore/modules',
  '/blasts': '/explore/blasts',
  '/arena': '/explore/arena',
  '/tour': '/explore/tour',
  '/calendar': '/explore/calendar',
  '/classroom': '/explore/teachers',
};

export default function Nav({ onOpenTutorial }: { onOpenTutorial: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const location = useLocation();
  const { t, fontScale } = useAccessibility();
  const compactNavigation = fontScale > 100;
  const { user } = useAuth();
  const [arenaSession, setArenaSession] = useState<ArenaSession | null>(loadArenaSession);
  // Signed-out visitors only see links they can open; everything else needs
  // an account (the Sign in button), so no link bounces them to the login page.
  // Signed-out visitors see the same links, pointed at public overviews of
  // each feature (Modules opens the module tabs on the home page), so no link
  // ever bounces them to the login page. Signing in is the Sign in button.
  const judge = !user && isJudgeMode();
  const fullAccess = Boolean(user) || judge;
  // Judges get every real page except the classroom, which needs an account.
  const opensForGuest = (to: string) => (judge && to !== '/classroom') || (arenaSession && to === '/arena');
  const links = user
    ? NAV_LINKS
    : NAV_LINKS.map((l) => ({ ...l, to: opensForGuest(l.to) ? l.to : GUEST_LINK[l.to] ?? l.to }));

  useEffect(() => {
    setArenaSession(loadArenaSession());
  }, [location.pathname]);

  // Auto-hide navbar on tour page
  const isTourPage = location.pathname === '/tour';
  useEffect(() => {
    if (isTourPage) {
      setHidden(true);
    }
  }, [isTourPage]);

  const isActive = (to: string) => {
    if (to === '/classroom' && location.pathname === '/teacher') return true;
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  // Hide on scroll-down, reveal on scroll-up. Stays put near the top of the
  // page (and whenever the mobile menu is open) so it doesn't flicker.
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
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
        animate={{ y: hidden ? '-100%' : '0%' }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        onFocusCapture={() => setHidden(false)}
        className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 sm:px-8 md:px-12 py-4 bg-[#FFFFFF]/85 backdrop-blur-md border-b border-[#E5E7EB]/80 transition-all duration-300"
      >
        <Link to="/" className="flex items-center gap-2.5 text-[#241C18] font-light text-lg tracking-wide group">
          <img src="/edupip.png" alt="Promptly Logo" className="w-8 h-8 rounded-lg object-contain" />
          <span className="font-semibold tracking-wider text-[#241C18]">PROMPTLY</span>
        </Link>

        <div className={`hidden items-center gap-1 ${compactNavigation ? '' : 'xl:flex'}`}>
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              aria-current={isActive(link.to) ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors duration-200 2xl:px-3.5 ${
                isActive(link.to)
                  ? 'bg-[#E5E7EB] text-[#241C18] font-medium shadow-xs'
                  : 'text-[#615448] hover:text-[#241C18] hover:bg-[#F3F4F6]'
              }`}
            >
              {t(link.key)}
            </Link>
          ))}
          <AccessibilityPanel />
          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Replay site tutorial"
            title="Site tutorial"
            className="w-8 h-8 flex items-center justify-center rounded-full text-[#615448] hover:text-[#241C18] hover:bg-[#F3F4F6] transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <div className="ml-1">
            <AuthWidget variant="desktop" />
          </div>
          {fullAccess && (
            <Link
              to="/dashboard"
              className="bg-[#241814] text-[#FFFFFF] text-sm font-medium px-5 py-2 rounded-full hover:bg-[#3D2C24] transition-all ml-2 shadow-sm"
            >
              {t('nav.dashboard')}
            </Link>
          )}
          <ModeSwitch className="ml-2" />
        </div>

        <button
          className={`relative z-[60] flex h-10 w-10 items-center justify-center text-[#241C18] ${compactNavigation ? '' : 'xl:hidden'}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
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
        {isOpen && (
          <div className={`fixed inset-0 z-[55] overflow-y-auto bg-white ${compactNavigation ? '' : 'xl:hidden'}`}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#FFFFFF]/98 backdrop-blur-2xl"
            />

            <button
              className="absolute top-5 right-6 z-[60] w-10 h-10 flex items-center justify-center text-[#241C18]"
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
                    aria-current={isActive(link.to) ? 'page' : undefined}
                    className="text-[#241C18] text-2xl font-light hover:text-[#136E37] transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    {t(link.key)}
                  </Link>
                </motion.div>
              ))}
              {fullAccess && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ delay: 0.4 }}
                >
                  <Link
                    to="/dashboard"
                    onClick={() => setIsOpen(false)}
                    className="inline-block bg-[#241814] text-[#FFFFFF] text-lg font-medium px-8 py-3 rounded-full mt-4 shadow-md"
                  >
                    {t('nav.dashboard')}
                  </Link>
                </motion.div>
              )}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.42 }}
              >
                <ModeSwitch size="lg" onSwitch={() => setIsOpen(false)} />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.45 }}
              >
                <AuthWidget variant="mobile" onNavigate={() => setIsOpen(false)} />
              </motion.div>
              <motion.button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenTutorial();
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.5 }}
                className="inline-flex items-center gap-2 text-[#75685B] hover:text-[#241C18] text-sm"
              >
                <HelpCircle className="w-4 h-4" />
                Site tutorial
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
                  className="inline-flex items-center gap-2 text-[#75685B] hover:text-[#241C18] text-sm"
                >
                  <Accessibility className="w-4 h-4" />
                  Accessibility settings
                </Link>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
