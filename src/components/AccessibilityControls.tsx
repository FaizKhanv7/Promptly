import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isProPath } from '../lib/modeRoutes';
import { Accessibility, Contrast, Ear, Languages, Moon, Move, Type, X } from 'lucide-react';
import { FONT_SCALES, useAccessibility } from '../context/AccessibilityContext';
import { LANGUAGES } from '../lib/i18n';
import { setPageLanguage, useTranslationStatus, type TranslationStatus } from '../lib/pageTranslator';

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`theme-switch relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-sky-400' : ''}`}
    >
      <span aria-hidden="true" className={`theme-switch-thumb absolute left-0.5 top-0.5 h-5 w-5 rounded-full transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function Row({ icon: Icon, title, hint, children }: { icon: typeof Type; title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="flex min-w-0 items-start gap-3">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">{title}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/** What the on-device translator is doing, under the language buttons. */
function TranslationNote({ status, onRetry }: { status: TranslationStatus; onRetry: () => void }) {
  const text: Record<TranslationStatus['state'], string> = {
    off: 'Lessons, quizzes and the rest of the page are translated on your device, in Chrome.',
    unsupported: 'This browser can’t translate whole pages, so only the menus change. Chrome 138 or later translates everything, on your device.',
    'needs-click': 'Your browser needs a click to download the translation model.',
    downloading: 'Downloading the translation model. This happens once per language.',
    translating: 'Translating this page on your device…',
    done: 'Translated on your device by your browser. Machine translation can be imperfect; switch to English to check.',
    error: 'The page couldn’t be translated just now, so only the menus changed.',
  };
  return (
    <p className="mt-2 text-xs leading-relaxed text-ink-muted" aria-live="polite">
      {text[status.state]}
      {(status.state === 'needs-click' || status.state === 'error') && (
        <button type="button" onClick={onRetry} className="ml-1 font-semibold text-brand-deep underline underline-offset-2">Translate this page</button>
      )}
    </p>
  );
}

/** Every accessibility setting, shared by the nav panel and the Settings page. */
export function AccessibilityControls() {
  const a = useAccessibility();
  const translation = useTranslationStatus();
  // Standard and Pro keep separate light/dark choices; this row changes the one you're in.
  const { pathname } = useLocation();
  const pro = isProPath(pathname);
  const dark = pro ? !a.proLightMode : !a.lightMode;
  const setDark = (d: boolean) => (pro ? a.setProLightMode(!d) : a.setLightMode(!d));
  const sliderId = useId();
  const scaleIndex = Math.max(0, FONT_SCALES.indexOf(a.fontScale as (typeof FONT_SCALES)[number]));

  return (
    <div>
      <div className="py-3.5">
        <div className="flex items-start gap-3">
          <Type className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label htmlFor={sliderId} className="flex items-center justify-between text-sm font-medium text-ink">
              Text size <span className="text-xs font-semibold text-brand-deep">{a.fontScale}%</span>
            </label>
            <p className="mt-0.5 text-xs text-ink-muted">Changes the size of text across the whole site.</p>
            <input
              id={sliderId}
              type="range"
              min={0}
              max={FONT_SCALES.length - 1}
              step={1}
              value={scaleIndex}
              aria-valuetext={`${a.fontScale} percent`}
              onChange={(e) => a.setFontScale(FONT_SCALES[Number(e.target.value)])}
              className="mt-3 h-6 w-full accent-[#1FB85A]"
            />
            <div className="mt-1 flex justify-between text-xs text-ink-muted" aria-hidden="true">
              <span>A</span>
              <span className="text-base">A</span>
            </div>
          </div>
        </div>
      </div>
      <div className="divide-y divide-[#EEF1EF] border-t border-edge">
        <Row icon={Type} title="Dyslexia-friendly font" hint="Switches to Lexend, a font made for easier reading, with a little more spacing.">
          <Switch checked={a.dyslexiaFont} onChange={a.setDyslexiaFont} label="Dyslexia-friendly font" />
        </Row>
        <Row icon={Contrast} title="High contrast" hint="Stronger contrast between text and background.">
          <Switch checked={a.highContrast} onChange={a.setHighContrast} label="High contrast" />
        </Row>
        <Row icon={Move} title="Reduce motion" hint="Stops animations and moving effects.">
          <Switch checked={a.reduceMotion} onChange={a.setReduceMotion} label="Reduce motion" />
        </Row>
        <Row icon={Moon} title="Dark mode" hint={pathname.startsWith('/arena') ? 'The Arena keeps its own colours. This applies everywhere else.' : 'A dark version of the site.'}>
          <Switch checked={dark} onChange={setDark} label="Dark mode" />
        </Row>
      </div>
      <div className="border-t border-edge py-3.5">
        <div className="flex items-start gap-3">
          <Languages className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink">{a.t('settings.language')}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5" translate="no">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  lang={lang.code}
                  onClick={() => {
                    a.setLanguage(lang.code);
                    // Started here, inside the click, so the browser lets it download a language model.
                    void setPageLanguage(lang.code);
                  }}
                  aria-pressed={a.language === lang.code}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                    a.language === lang.code ? 'border-[#1FB85A] bg-[#F0FDF5] text-brand-deep' : 'border-edge text-ink-soft hover:border-[#BBF7D2]'
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              ))}
            </div>
            <TranslationNote status={translation} onRetry={() => void setPageLanguage(a.language)} />
          </div>
        </div>
      </div>
      <Link to="/accessibility-guide" className="flex items-center gap-3 border-t border-edge py-3.5 text-sm font-medium text-brand-deep hover:underline">
        <Ear className="h-4 w-4 shrink-0" aria-hidden="true" />
        Screen reader & keyboard guide
      </Link>
    </div>
  );
}

/** The nav's accessibility button: opens a settings panel in place, like a menu. */
export function AccessibilityPanel({ tone = 'light' }: { tone?: 'light' | 'pro' }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    wrap.current?.querySelector<HTMLElement>('[role="dialog"] input, [role="dialog"] button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative ml-1">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Accessibility settings"
        title="Accessibility settings"
        onClick={() => setOpen((v) => !v)}
        className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
          tone === 'pro'
            ? open ? 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]' : 'text-[var(--pro-text-muted)] hover:bg-[var(--pro-accent-bg)] hover:text-[var(--pro-text)]'
            : open ? 'bg-surface-track text-brand-deep' : 'text-[#615448] hover:bg-surface-inset hover:text-ink'
        }`}
      >
        <Accessibility className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Accessibility settings"
          className="absolute right-0 top-11 z-[60] w-[min(360px,calc(100vw-32px))] rounded-3xl border border-edge bg-white px-5 pb-2 pt-4 text-left shadow-[0_24px_60px_-24px_rgba(36,28,24,0.4)]"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Accessibility</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close accessibility settings" className="rounded-full p-1 text-ink-muted hover:bg-surface-inset">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <AccessibilityControls />
        </div>
      )}
    </div>
  );
}
