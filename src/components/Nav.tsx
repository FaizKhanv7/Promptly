import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, HelpCircle, Accessibility } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthWidget from './AuthWidget';
import { useAccessibility } from '../context/AccessibilityContext';
import { useTheme } from '../context/ThemeContext';
import type { TranslationKey } from '../lib/i18n';

const NAV_LINKS: { key: TranslationKey; to: string }[] = [
  { key: 'nav.home', to: '/' },
  { key: 'nav.modules', to: '/modules' },
  { key: 'nav.blasts', to: '/blasts' },
  { key: 'nav.arena', to: '/arena' },
  { key: 'nav.leaderboard', to: '/leaderboard' },
];

export default function Nav({ onOpenTutorial }: { onOpenTutorial: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const location = useLocation();
  const { t } = useAccessibility();
  const { setMode, isPro } = useTheme();
  const navigate = useNavigate();

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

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
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isOpen]);

  return (
    <>
      <motion.nav
        animate={{ y: hidden ? '-100%' : '0%' }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 sm:px-8 md:px-12 py-4 bg-[#FFFFFF]/85 backdrop-blur-md border-b border-[#E5E7EB]/80 transition-all duration-300"
      >
        <Link to="/" className="flex items-center gap-2.5 text-[#241C18] font-light text-lg tracking-wide group">
          <img src="/edupip.png" alt="Promptly Logo" className="w-8 h-8 rounded-lg object-contain" />
          <span className="font-semibold tracking-wider text-[#241C18]">PROMPTLY</span>
        </Link>

        <div className="hidden lg:flex items-center gap-1.5">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                isActive(link.to)
                  ? 'bg-[#E5E7EB] text-[#241C18] font-medium shadow-xs'
                  : 'text-[#615448] hover:text-[#241C18] hover:bg-[#F3F4F6]'
              }`}
            >
              {t(link.key)}
            </Link>
          ))}
          <Link
            to="/settings"
            aria-label="Accessibility settings"
            title="Accessibility settings"
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ml-1 ${
              isActive('/settings') ? 'text-[#317F4F] bg-[#E5E7EB]' : 'text-[#615448] hover:text-[#241C18] hover:bg-[#F3F4F6]'
            }`}
          >
            <Accessibility className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Replay site tutorial"
            title="Site tutorial"
            className="w-8 h-8 flex items-center justify-center rounded-full text-[#615448] hover:text-[#241C18] hover:bg-[#F3F4F6] transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <div
            role="group"
            aria-label="Mode selection"
            className="inline-flex items-center p-0.5 rounded-full bg-[#E5E7EB] border border-[#D1D5DB]/60 ml-1 text-xs"
          >
            <button
              type="button"
              onClick={() => {
                setMode('standard');
                if (location.pathname.startsWith('/pro')) {
                  navigate('/');
                }
              }}
              className={`px-2.5 py-1 rounded-full font-medium transition-all ${
                !isPro
                  ? 'bg-[#FFFFFF] text-[#241C18] shadow-xs'
                  : 'text-[#615448] hover:text-[#241C18]'
              }`}
              aria-pressed={!isPro}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('professional');
                if (!location.pathname.startsWith('/pro')) {
                  navigate('/pro');
                }
              }}
              className={`px-2.5 py-1 rounded-full font-medium transition-all ${
                isPro
                  ? 'bg-[#241814] text-[#FFFFFF] shadow-xs'
                  : 'text-[#615448] hover:text-[#241C18]'
              }`}
              aria-pressed={isPro}
            >
              Pro
            </button>
          </div>
          <div className="ml-1">
            <AuthWidget variant="desktop" />
          </div>
          <Link
            to="/dashboard"
            className="bg-[#241814] text-[#FFFFFF] text-sm font-medium px-5 py-2 rounded-full hover:bg-[#3D2C24] transition-all ml-2 shadow-sm"
          >
            My Dashboard
          </Link>
        </div>

        <button
          className="lg:hidden relative z-[60] w-10 h-10 flex items-center justify-center text-[#241C18]"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Toggle menu"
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
          <div className="fixed inset-0 z-[55] lg:hidden">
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

            <div className="relative z-[56] h-full flex flex-col items-center justify-center gap-6">
              {NAV_LINKS.map((link, i) => (
                <motion.div
                  key={link.to}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                >
                  <Link
                    to={link.to}
                    className="text-[#241C18] text-2xl font-light hover:text-[#317F4F] transition-colors"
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
                  className="inline-block bg-[#241814] text-[#FFFFFF] text-lg font-medium px-8 py-3 rounded-full mt-4 shadow-md"
                >
                  My Dashboard
                </Link>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: 0.42 }}
                className="inline-flex items-center p-1 rounded-full bg-[#E5E7EB] border border-[#D1D5DB] text-xs"
                role="group"
                aria-label="Mobile mode switcher"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMode('standard');
                    setIsOpen(false);
                    if (location.pathname.startsWith('/pro')) {
                      navigate('/');
                    }
                  }}
                  className={`px-4 py-1.5 rounded-full font-medium transition-all ${
                    !isPro
                      ? 'bg-[#FFFFFF] text-[#241C18] shadow-xs font-semibold'
                      : 'text-[#615448]'
                  }`}
                  aria-pressed={!isPro}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('professional');
                    setIsOpen(false);
                    if (!location.pathname.startsWith('/pro')) {
                      navigate('/pro');
                    }
                  }}
                  className={`px-4 py-1.5 rounded-full font-medium transition-all ${
                    isPro
                      ? 'bg-[#241814] text-[#FFFFFF] shadow-xs font-semibold'
                      : 'text-[#615448]'
                  }`}
                  aria-pressed={isPro}
                >
                  Pro
                </button>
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
