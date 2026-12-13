import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { toStandardPath } from '../lib/modeRoutes';

// Moves between the standard course and Expert (Pro) mode. It lives at the top
// of each mode's dashboard. Opening Expert mode lands on the Pro home and plays
// its intro; going back lands on the equivalent Standard page (lib/modeRoutes.ts).
export default function ModeSwitch({ className = '' }: { className?: string }) {
  const { setMode, isPro } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (isPro) {
    return (
      <button
        type="button"
        onClick={() => {
          setMode('standard');
          navigate(toStandardPath(pathname));
        }}
        className={`inline-flex items-center gap-2 rounded-2xl border border-[var(--pro-border)] px-5 py-3 text-sm font-semibold text-[var(--pro-text)] transition-colors hover:bg-[var(--pro-accent-bg)] ${className}`}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Standard
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setMode('professional');
        // Entering Expert mode always starts on its home, with the intro.
        navigate('/pro', { state: { playIntro: true } });
      }}
      className={`group inline-flex items-center gap-2 rounded-2xl bg-[#241814] px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#3D2C24] ${className}`}
    >
      Open Expert mode <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </button>
  );
}
