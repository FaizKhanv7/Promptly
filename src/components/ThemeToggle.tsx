import { Moon, Sun } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAccessibility } from '../context/AccessibilityContext';

// The header's light/dark switch. Standard and Pro keep separate settings,
// so this flips whichever section you're in.
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { lightMode, proLightMode, setLightMode, setProLightMode } = useAccessibility();
  const { pathname } = useLocation();
  const pro = pathname.startsWith('/pro') || pathname.startsWith('/teacher');
  const isLight = pro ? proLightMode : lightMode;
  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode';

  return (
    <button
      type="button"
      onClick={() => (pro ? setProLightMode(!isLight) : setLightMode(!isLight))}
      aria-label={label}
      title={label}
      className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${className}`}
    >
      {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
    </button>
  );
}
