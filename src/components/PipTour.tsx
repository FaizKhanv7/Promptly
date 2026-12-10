import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import PipChat from './PipChat';
import { PIP_SHORTCUT } from '../lib/pipShortcut';
import { JudgePanel, JudgeWalkthrough } from './JudgeGuide';
import { startGuide, stopHref, updateGuide, useJudgeGuide } from '../lib/judgeGuide';

/**
 * Pip's corner: the Ask Pip button and search, and the judge tour. On pages
 * without the site's chrome (Pro, the Arena) only the judge tour shows here,
 * so a judge can follow it everywhere.
 */
export default function PipTour({ chrome = true }: { chrome?: boolean }) {
  const [panel, setPanel] = useState<'closed' | 'chat'>('closed');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const judge = useJudgeGuide();
  const launcher = useRef<HTMLButtonElement>(null);

  // On phones the button would sit on top of whatever is being read, so it
  // slides out of the way while scrolling down and comes back on the way up.
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    const phone = window.matchMedia('(max-width: 767px)');
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const nearEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 80;
      if (!phone.matches || y < 120 || nearEnd) setTucked(false);
      else if (Math.abs(y - last) > 8) setTucked(y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { setTucked(false); }, [pathname]);
  const hidden = tucked && panel === 'closed';

  useEffect(() => { setPanel('closed'); }, [pathname]);

  const startJudge = () => {
    setPanel('closed');
    if (judge.active) updateGuide({ collapsed: false });
    else startGuide();
    navigate(stopHref(judge.active ? judge.step : 0));
  };

  const close = () => {
    setPanel('closed');
    launcher.current?.focus({ preventScroll: true });
  };

  // Ctrl+K / ⌘K opens (or closes) the Ask Pip bar from anywhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setPanel((current) => (current === 'chat' ? 'closed' : 'chat'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      {chrome && <PipChat open={panel === 'chat'} onClose={close} onJudge={startJudge} judgeActive={judge.active} />}
      <JudgeWalkthrough />
      <div
        onKeyDown={(event) => {
          if (event.key === 'Escape' && panel !== 'closed') {
            event.stopPropagation();
            close();
          }
        }}
        className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-[49] flex w-[min(22rem,calc(100vw-2rem))] flex-col items-end [&>*]:pointer-events-auto"
      >
        <JudgePanel className="mb-3" />
        {chrome && <button
          ref={launcher}
          type="button"
          onClick={panel === 'closed' ? () => setPanel('chat') : close}
          aria-label={panel === 'closed' ? `Ask Pip (${PIP_SHORTCUT})` : 'Close Pip panel'}
          aria-keyshortcuts="Control+K Meta+K"
          title={`Ask Pip · ${PIP_SHORTCUT}`}
          aria-expanded={panel !== 'closed'}
          aria-controls="pip-chat"
          onFocus={() => setTucked(false)}
          className={`keep-white grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#241814] text-white shadow-[0_4px_20px_rgba(36,28,24,0.28)] transition-[background-color,transform,opacity] duration-300 hover:bg-[#3D2C24] motion-reduce:transition-none md:h-14 md:w-14 ${hidden ? 'translate-y-[calc(100%+1.5rem)] opacity-0' : ''}`}
        >
          {panel === 'closed' ? <img src="/computerpip.png" alt="" className="h-8 w-8 object-contain md:h-10 md:w-10" /> : <X className="h-5 w-5" aria-hidden="true" />}
        </button>}
      </div>
    </>
  );
}
