import { useEffect, useState } from 'react';
import { NavLink, Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, CircleHelp, Coins, KeyRound, Maximize2, Minimize2, Music, Volume2, VolumeX } from 'lucide-react';
import { ArenaProvider, useArena } from '../../arena/ArenaContext';
import { enterFullscreen, exitFullscreen, isFullscreen, setWantsFullscreen, toggleFullscreen, wantsFullscreen } from '../../arena/lib/fullscreen';
import { setMusicMood, startMusic, stopMusic, type MusicMood } from '../../arena/lib/music';
import { ENEMY_BY_ID } from '../../arena/data/enemies';
import { accountStorageKey } from '../../lib/accountStorage';
import ArenaGuide from './ArenaGuide';

const GUIDE_KEY = 'arena-field-guide-seen-v1';

const TABS = [
  { to: '/arena', label: 'World', end: true },
  { to: '/arena/list', label: 'List', end: false },
  { to: '/arena/pets', label: 'Pets', end: false },
  { to: '/arena/wizard', label: 'Wizard', end: false },
  { to: '/arena/stats', label: 'Stats', end: false },
];

const iconBtn = 'px-btn flex h-9 w-9 items-center justify-center text-ink';

function Frame() {
  const { save, trainer, toggleSound, toggleMusic } = useArena();
  const { pathname, search } = useLocation();
  const inBattle = pathname.startsWith('/arena/battle');

  // Looking at another tab: freeze every CSS animation (lanterns, sway, glints) and let them go again a moment after you're back, so they pick up
  // where they stopped instead of the browser catching up on everything at once and flickering.
  useEffect(() => {
    const root = document.documentElement;
    let t = 0;
    const sync = () => {
      window.clearTimeout(t);
      if (document.hidden) root.classList.add('tab-away');
      else t = window.setTimeout(() => root.classList.remove('tab-away'), 250);
    };
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      window.clearTimeout(t);
      root.classList.remove('tab-away');
    };
  }, []);
  const isMap = pathname === '/arena' || pathname === '/arena/';
  const [guideOpen, setGuideOpen] = useState(false);
  const closeGuide = () => {
    try { window.localStorage.setItem(accountStorageKey(GUIDE_KEY), '1'); } catch { /* guide still closes */ }
    setGuideOpen(false);
  };
  useEffect(() => {
    if (!isMap || !save.wizard || save.pets.length === 0) return;
    try { if (!window.localStorage.getItem(accountStorageKey(GUIDE_KEY))) setGuideOpen(true); } catch { /* guide can still be opened manually */ }
  }, [isMap, save.wizard, save.pets.length]);
  const [fs, setFs] = useState(isFullscreen());
  const needsWizard = !save.wizard && isMap;   // first visit: design your wizard before entering the world

  // Soundtrack: follows the Music toggle, calmer on the map, livelier in battle,
  // and with drums against a boss, a mini-boss or an Elite.
  const foe = inBattle ? ENEMY_BY_ID[pathname.split('/')[3] ?? ''] : undefined;
  const elite = new URLSearchParams(search).get('elite') === '1';
  const mood: MusicMood = !inBattle ? 'explore' : foe && (foe.kind !== 'regular' || elite) ? 'boss' : 'battle';
  useEffect(() => {
    if (save.music) {
      startMusic(mood);
      setMusicMood(mood);
    } else stopMusic();
  }, [save.music, mood]);
  useEffect(() => () => stopMusic(), []);

  // A full-screen game shouldn't scroll the page behind it.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Driftfall plays full screen. Browsers only allow that from a click, tap or
  // key press, so the player's first one in the game takes it. Leaving full
  // screen (Esc or the button) is remembered for the rest of the visit, and
  // leaving Driftfall gives the screen back.
  useEffect(() => {
    const take = (e: Event) => {
      if (isFullscreen() || !wantsFullscreen()) return;
      if (e instanceof KeyboardEvent && (e.key === 'Escape' || e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey)) return;
      // The Exit button leaves the game; it shouldn't flash full screen on the way out.
      if ((e.target as Element | null)?.closest?.('[data-no-fullscreen]')) return;
      void enterFullscreen();
    };
    const onFs = () => {
      const now = isFullscreen();
      setFs(now);
      // The player left full screen themselves: don't pull them back in.
      if (!now) setWantsFullscreen(false);
    };
    window.addEventListener('pointerup', take, true);
    window.addEventListener('keydown', take, true);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.removeEventListener('pointerup', take, true);
      window.removeEventListener('keydown', take, true);
      document.removeEventListener('fullscreenchange', onFs);
      exitFullscreen();
    };
  }, []);

  if (needsWizard) return <Navigate to="/arena/wizard" replace />;

  return (
    <div data-arena-shell className="arena-pixel fixed inset-0 z-40 flex flex-col bg-surface text-ink">
      {!inBattle && (
        <header className="px-header relative z-[70] flex shrink-0 items-center gap-3 px-3 py-2 sm:px-6">
          <Link
            to="/"
            data-no-fullscreen
            aria-label="Exit the arena"
            className="px-btn inline-flex h-9 items-center gap-1.5 px-3 text-sm text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Exit</span>
          </Link>
          <div className="hidden items-center gap-2.5 md:flex">
            <img src="/pixelpip-sprite.png" alt="" className="h-9 w-9 object-contain [image-rendering:pixelated]" />
            <span className="px-title text-lg text-ink">DRIFTFALL</span>
          </div>

          {/* Every tab shows the same partner picker until one is chosen, so
              the tabs only appear once there's something different behind them. */}
          {save.pets.length === 0 ? (
            <p className="mx-auto text-sm text-[#615448]">Pick a partner to begin</p>
          ) : (
          <nav aria-label="Arena sections" className="mx-auto flex min-w-0 gap-1.5 overflow-x-auto">
            {TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `px-tab whitespace-nowrap px-3 py-1.5 text-sm ${isActive ? 'is-active' : ''}`
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>
          )}

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button type="button" onClick={() => (guideOpen ? closeGuide() : setGuideOpen(true))} aria-expanded={guideOpen} className={`px-btn inline-flex h-9 items-center gap-1.5 px-3 text-sm text-ink ${guideOpen ? 'bg-[#F2EE9C]' : ''}`}>
              <CircleHelp className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Guide</span>
            </button>
            <span className="px-chip hidden bg-[#DDFBE8] px-2.5 py-1 text-sm text-brand-deep sm:inline" aria-label={`Explorer level ${trainer.level}`}>
              Lv {trainer.level}
            </span>
            <span className="px-chip hidden items-center gap-1 bg-surface px-2.5 py-1 text-sm text-ink md:inline-flex" aria-label={`${save.keys.length} Power Cores`}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {save.keys.length}/4
            </span>
            <span className="px-chip inline-flex items-center gap-1 bg-[#F2EE9C] px-2.5 py-1 text-sm text-ink" aria-label={`${save.credits} credits`}>
              <Coins className="h-4 w-4 text-brand-deep" aria-hidden="true" />
              {save.credits}
            </span>
            <button type="button" onClick={toggleSound} aria-pressed={save.sound} aria-label={save.sound ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'} className={iconBtn}>
              {save.sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button type="button" onClick={toggleMusic} aria-pressed={save.music} aria-label={save.music ? 'Music on. Turn music off' : 'Music off. Turn music on'} className={`${iconBtn} ${save.music ? '' : 'opacity-60'}`}>
              <Music className="h-4 w-4" />
            </button>
            <button type="button" onClick={toggleFullscreen} aria-label={fs ? 'Exit full screen' : 'Enter full screen'} className={iconBtn}>
              {fs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </header>
      )}

      <div className="relative min-h-0 flex-1">
        {isMap || inBattle || pathname === '/arena/wizard' ? (
          <Outlet />
        ) : (
          <div className="h-full overflow-y-auto bg-surface px-4 pb-16 pt-6 sm:px-8">
            <div className="mx-auto max-w-5xl">
              <Outlet />
            </div>
          </div>
        )}
      </div>
      {inBattle && (
        <button type="button" onClick={() => (guideOpen ? closeGuide() : setGuideOpen(true))} aria-expanded={guideOpen} className="leather-btn fixed right-3 top-[60px] z-[90] inline-flex h-9 items-center gap-1.5 px-3 text-sm font-bold">
          <CircleHelp className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Guide</span>
        </button>
      )}
      {guideOpen && <ArenaGuide onClose={closeGuide} />}
    </div>
  );
}

export default function ArenaShell() {
  return (
    <ArenaProvider>
      <Frame />
    </ArenaProvider>
  );
}
