import { useEffect, useState } from 'react';
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, Coins, KeyRound, Maximize2, Minimize2, Music, Volume2, VolumeX } from 'lucide-react';
import { ArenaProvider, useArena } from '../../arena/ArenaContext';
import { isFullscreen, toggleFullscreen } from '../../arena/lib/fullscreen';
import { setMusicMood, startMusic, stopMusic } from '../../arena/lib/music';

const TABS = [
  { to: '/arena', label: 'World', end: true },
  { to: '/arena/list', label: 'List', end: false },
  { to: '/arena/pets', label: 'Pets', end: false },
  { to: '/arena/shop', label: 'Shop', end: false },
  { to: '/arena/stats', label: 'Stats', end: false },
];

const iconBtn =
  'flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#F2C94C]/60 bg-[#3B2C20] text-[#F7E7B6] transition-colors hover:bg-[#51402F] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#90F3B6]';

function Frame() {
  const { save, trainer, toggleSound, toggleMusic } = useArena();
  const { pathname } = useLocation();
  const inBattle = pathname.startsWith('/arena/battle');
  const isMap = pathname === '/arena' || pathname === '/arena/';
  const [fs, setFs] = useState(isFullscreen());

  // Soundtrack: follows the Music toggle, calmer on the map and livelier in battle.
  useEffect(() => {
    if (save.music) {
      startMusic(inBattle ? 'battle' : 'explore');
      setMusicMood(inBattle ? 'battle' : 'explore');
    } else stopMusic();
  }, [save.music, inBattle]);
  useEffect(() => () => stopMusic(), []);

  // A full-screen game shouldn't scroll the page behind it.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onFs = () => setFs(isFullscreen());
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#1F1812] text-[#241C18]">
      {!inBattle && (
        <header className="relative z-[70] flex shrink-0 items-center gap-3 border-b-4 border-[#C9972E] bg-gradient-to-b from-[#4A382A] to-[#2E2218] px-3 py-2 shadow-[0_4px_0_rgba(0,0,0,0.25)] sm:px-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#F2C94C]/60 bg-[#3B2C20] px-3 py-1.5 text-sm font-bold text-[#F7E7B6] hover:bg-[#51402F] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#90F3B6]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Exit</span>
          </Link>
          <div className="hidden leading-none md:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#65E897]">Promptly</p>
            <p className="text-lg font-extrabold tracking-wide text-[#FFE9A8]">Glitch Arena</p>
          </div>

          {/* Every tab shows the same partner picker until one is chosen, so
              the tabs only appear once there's something different behind them. */}
          {save.pets.length === 0 ? (
            <p className="mx-auto text-sm font-bold text-[#F7E7B6]">Pick a partner to begin</p>
          ) : (
          <nav aria-label="Arena sections" className="mx-auto flex min-w-0 gap-1.5 overflow-x-auto">
            {TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-xl border-2 px-3.5 py-1.5 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#90F3B6] ${
                    isActive
                      ? 'border-[#F2C94C] bg-[#F2C94C] text-[#3B2C20] shadow-[0_3px_0_#A97A1E]'
                      : 'border-[#F2C94C]/30 bg-[#3B2C20] text-[#F7E7B6] hover:bg-[#51402F]'
                  }`
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>
          )}

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="hidden rounded-xl border-2 border-[#65E897]/60 bg-[#17482A] px-2.5 py-1 text-sm font-bold text-[#B2F6CC] sm:inline" aria-label={`Engineer level ${trainer.level}`}>
              Lv {trainer.level}
            </span>
            <span className="hidden items-center gap-1 rounded-xl border-2 border-[#F2C94C]/60 bg-[#3B2C20] px-2.5 py-1 text-sm font-bold text-[#F2C94C] md:inline-flex" aria-label={`${save.keys.length} alignment keys`}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {save.keys.length}/4
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border-2 border-[#F2C94C]/60 bg-[#3B2C20] px-2.5 py-1 text-sm font-extrabold text-[#FFE9A8]" aria-label={`${save.credits} credits`}>
              <Coins className="h-4 w-4 text-[#F2C94C]" aria-hidden="true" />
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
        {isMap || inBattle ? (
          <Outlet />
        ) : (
          <div className="h-full overflow-y-auto bg-[#FFFFFF] px-4 pb-16 pt-6 sm:px-8">
            <div className="mx-auto max-w-5xl">
              <Outlet />
            </div>
          </div>
        )}
      </div>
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
