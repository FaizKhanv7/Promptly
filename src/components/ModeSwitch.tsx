import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { toProPath, toStandardPath } from '../lib/modeRoutes';

// The Standard | Pro switch. One component, used in both modes' headers, so
// it looks and behaves identically everywhere: a light pill track with the
// active mode as the raised segment. Switching lands on the equivalent page
// in the other mode (see lib/modeRoutes.ts).
export default function ModeSwitch({
  className = '',
  size = 'sm',
  onSwitch,
}: {
  className?: string;
  size?: 'sm' | 'lg';
  onSwitch?: () => void;
}) {
  const { setMode, isPro } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const track = size === 'lg' ? 'p-1 text-xs' : 'p-0.5 text-xs';
  const seg = size === 'lg' ? 'px-4 py-1.5' : 'px-2.5 py-1';

  return (
    <div
      role="group"
      aria-label="Mode selection"
      translate="no"
      className={`inline-flex items-center rounded-full bg-[#E5E7EB] border border-[#D1D5DB]/60 ${track} ${className}`}
    >
      <button
        type="button"
        onClick={() => {
          setMode('standard');
          onSwitch?.();
          if (pathname.startsWith('/pro')) navigate(toStandardPath(pathname));
        }}
        className={`${seg} rounded-full font-medium transition-all ${
          !isPro ? 'bg-[#FFFFFF] text-[#241C18] shadow-xs' : 'text-[#615448] hover:text-[#241C18]'
        }`}
        aria-pressed={!isPro}
      >
        Standard
      </button>
      <button
        type="button"
        onClick={() => {
          setMode('professional');
          onSwitch?.();
          if (!pathname.startsWith('/pro')) navigate(toProPath(pathname));
        }}
        className={`${seg} rounded-full font-medium transition-all ${
          isPro ? 'bg-[#241814] text-[#FFFFFF] shadow-xs' : 'text-[#615448] hover:text-[#241C18]'
        }`}
        aria-pressed={isPro}
      >
        Pro
      </button>
    </div>
  );
}
