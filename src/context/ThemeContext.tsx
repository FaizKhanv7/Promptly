import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

export type AppMode = 'standard' | 'professional';

const STORAGE_KEY = 'neuron-mode-v1';
const DEFAULT_MODE: AppMode = 'standard';

function loadMode(): AppMode {
  try {
    // A direct link into /pro (or /teacher) should start professional, not
    // render one standard-mode frame before ProLayout flips it.
    if (window.location.pathname.startsWith('/pro')) {
      return 'professional';
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'professional' || raw === 'standard') {
      return raw;
    }
    return DEFAULT_MODE;
  } catch {
    return DEFAULT_MODE;
  }
}

type ThemeContextValue = {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  isPro: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<AppMode>(loadMode);
  const { pathname } = useLocation();
  // The professional look only belongs to the pro section and the teacher
  // workspace; a stored "professional" choice must not recolour a standard
  // page reached some other way.
  const onProRoute = pathname.startsWith('/pro') || pathname.startsWith('/teacher');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Storage unavailable / private browsing: preference won't persist locally.
    }

    // Note: Supabase sync would go here when user is signed in:
    // e.g., supabase.from('user_preferences').upsert({ user_id: user.id, mode })
    // For now we persist via localStorage only.

    const root = document.documentElement;
    if (mode === 'professional' && onProRoute) {
      root.classList.add('pro-mode');
    } else {
      root.classList.remove('pro-mode');
    }
  }, [mode, onProRoute]);

  const setMode = (newMode: AppMode) => {
    setModeState(newMode);
  };

  const isPro = mode === 'professional' && onProRoute;

  return (
    <ThemeContext.Provider value={{ mode, setMode, isPro }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
