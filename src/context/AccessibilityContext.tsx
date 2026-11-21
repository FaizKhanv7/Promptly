import { isProPath } from '../lib/modeRoutes';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { translate, type Language, type TranslationKey } from '../lib/i18n';
import { accountStorageKey } from '../lib/accountStorage';

const STORAGE_KEY = 'neuron-accessibility-v2';

// Per-account display preferences. Standard and Pro each remember their own
// light/dark choice (Standard is designed light, Pro dark).
export const FONT_SCALES = [90, 100, 112, 125, 140] as const;

type Prefs = {
  lightMode: boolean;
  proLightMode: boolean;
  language: Language;
  /** Root font size as a percentage; every rem-based size follows it. */
  fontScale: number;
  highContrast: boolean;
  reduceMotion: boolean;
  /** Lexend instead of Plus Jakarta Sans, for easier reading. */
  dyslexiaFont: boolean;
};

const DEFAULT_PREFS: Prefs = {
  lightMode: true,
  proLightMode: false,
  language: 'en',
  fontScale: 100,
  highContrast: false,
  reduceMotion: false,
  dyslexiaFont: false,
};

function loadPrefs(): Prefs {
  try {
    const raw = window.localStorage.getItem(accountStorageKey(STORAGE_KEY));
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    const language: Language = ['en', 'es', 'zh', 'hi'].includes(parsed.language) ? parsed.language : 'en';
    const scale = Number(parsed.fontScale);
    return {
      lightMode: parsed.lightMode !== undefined ? Boolean(parsed.lightMode) : true,
      proLightMode: Boolean(parsed.proLightMode),
      language,
      fontScale: (FONT_SCALES as readonly number[]).includes(scale) ? scale : 100,
      highContrast: Boolean(parsed.highContrast),
      reduceMotion: Boolean(parsed.reduceMotion),
      dyslexiaFont: Boolean(parsed.dyslexiaFont),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

type AccessibilityContextValue = Prefs & {
  setLightMode: (value: boolean) => void;
  setFontScale: (value: number) => void;
  setHighContrast: (value: boolean) => void;
  setReduceMotion: (value: boolean) => void;
  setDyslexiaFont: (value: boolean) => void;
  setProLightMode: (value: boolean) => void;
  setLanguage: (value: Language) => void;
  t: (key: TranslationKey) => string;
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const { pathname } = useLocation();
  const proSection = isProPath(pathname) || pathname.startsWith('/teacher');
  // The Arena is a game with its own painted art, so it never recolours.
  const arena = pathname.startsWith('/arena');

  useEffect(() => {
    try {
      window.localStorage.setItem(accountStorageKey(STORAGE_KEY), JSON.stringify(prefs));
      // public/theme-init.js applies the theme before React loads, when the
      // account is not known yet, so it reads this browser-wide copy of the
      // last-used choice. Without it, dark mode flashed light on every load.
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Private browsing / storage disabled: preference just won't persist.
    }
    const root = document.documentElement;
    root.classList.toggle('high-contrast', prefs.highContrast);
    root.classList.toggle('reduce-motion', prefs.reduceMotion);
    root.classList.toggle('dyslexia-font', prefs.dyslexiaFont);
    root.style.fontSize = prefs.fontScale === 100 ? '' : `${prefs.fontScale}%`;
    root.lang = prefs.language;
  }, [prefs]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark-mode', !prefs.lightMode && !proSection && !arena);
    root.classList.toggle('pro-light', prefs.proLightMode && proSection);
  }, [prefs.lightMode, prefs.proLightMode, proSection, arena]);

  const value: AccessibilityContextValue = {
    ...prefs,
    setLightMode: (lightMode) => setPrefs((p) => ({ ...p, lightMode })),
    setFontScale: (fontScale) => setPrefs((p) => ({ ...p, fontScale })),
    setHighContrast: (highContrast) => setPrefs((p) => ({ ...p, highContrast })),
    setReduceMotion: (reduceMotion) => setPrefs((p) => ({ ...p, reduceMotion })),
    setDyslexiaFont: (dyslexiaFont) => setPrefs((p) => ({ ...p, dyslexiaFont })),
    setProLightMode: (proLightMode) => setPrefs((p) => ({ ...p, proLightMode })),
    setLanguage: (language) => setPrefs((p) => ({ ...p, language })),
    t: (key) => translate(key, prefs.language),
  };

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used within AccessibilityProvider');
  return ctx;
}
