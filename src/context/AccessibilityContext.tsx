import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { translate, type Language, type TranslationKey } from '../lib/i18n';

// v1 saved a Light Mode switch that did nothing, so plenty of browsers have
// it stored as off. Only the language carries over; everyone starts light.
const STORAGE_KEY = 'neuron-accessibility-v2';
const LEGACY_STORAGE_KEY = 'neuron-accessibility-v1';

// High Contrast and the dyslexia-friendly font used to be opt-in toggles
// here. They're now permanent site defaults instead — forced on for every
// visitor with no setting to turn them back off — because dim low-opacity
// text and a harder-to-read body font are legibility problems for everyone,
// not preferences some visitors should have to know to enable. Only
// Light Mode and Language stay as real per-visitor preferences. Standard and
// Pro each remember their own: Standard is designed light, Pro dark.
type Prefs = {
  lightMode: boolean;
  proLightMode: boolean;
  language: Language;
};

const DEFAULT_PREFS: Prefs = {
  lightMode: true,
  proLightMode: false,
  language: 'en',
};

function loadPrefs(): Prefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const legacy = raw ? null : window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw && !legacy) return DEFAULT_PREFS;
    const parsed = JSON.parse((raw ?? legacy) as string);
    const language: Language = ['en', 'es', 'zh', 'hi'].includes(parsed.language) ? parsed.language : 'en';
    return {
      lightMode: raw && parsed.lightMode !== undefined ? Boolean(parsed.lightMode) : true,
      proLightMode: Boolean(raw && parsed.proLightMode),
      language,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

type AccessibilityContextValue = Prefs & {
  readonly highContrast: true;
  readonly dyslexiaFont: true;
  setLightMode: (value: boolean) => void;
  setProLightMode: (value: boolean) => void;
  setLanguage: (value: Language) => void;
  t: (key: TranslationKey) => string;
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const { pathname } = useLocation();
  const proSection = pathname.startsWith('/pro') || pathname.startsWith('/teacher');
  // The Arena is a game with its own painted art, so it never recolours.
  // The AI Tour is a dark cinematic scene in both modes, so it never inverts.
  const arena = pathname.startsWith('/arena') || pathname.startsWith('/tour');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Private browsing / storage disabled: preference just won't persist.
    }
    const root = document.documentElement;
    root.classList.add('dyslexia-font');
    root.lang = prefs.language;
  }, [prefs]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark-mode', !prefs.lightMode && !proSection && !arena);
    root.classList.toggle('pro-light', prefs.proLightMode && proSection);
  }, [prefs.lightMode, prefs.proLightMode, proSection, arena]);

  const value: AccessibilityContextValue = {
    ...prefs,
    highContrast: true,
    dyslexiaFont: true,
    setLightMode: (lightMode) => setPrefs((p) => ({ ...p, lightMode })),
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
