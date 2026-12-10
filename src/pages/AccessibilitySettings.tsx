import { Link } from 'react-router-dom';
import { Ear } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { AccessibilityControls } from '../components/AccessibilityControls';

export default function AccessibilitySettings() {
  const { t } = useAccessibility();

  return (
    <section className="px-6 sm:px-8 md:px-12 pt-28 md:pt-36 pb-24 min-h-screen">
      <div className="max-w-3xl mx-auto">
        <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">{t('settings.accessibility')}</p>
        <h1 className="text-white text-3xl sm:text-4xl font-light leading-tight tracking-tight">{t('settings.title')}</h1>
        <p className="text-white/50 text-sm mt-4 max-w-xl font-light">
          {t('settings.subtitle')}
        </p>

        <div data-tour="settings" className="mt-8 max-w-xl rounded-3xl border border-edge bg-white px-5">
          <AccessibilityControls />
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <div className="flex items-start gap-3">
            <Ear className="w-4 h-4 text-sky-300 mt-0.5 shrink-0" strokeWidth={1.5} />
            <p className="text-white text-sm font-normal">{t('settings.screenReader')}</p>
          </div>
          <ul className="mt-4 flex flex-col gap-3 text-white/50 text-sm font-light leading-relaxed pl-7">
            <li>
              The page is split into landmark regions (navigation, main content, footer). Most screen readers can jump
              directly between them: VoiceOver's rotor, NVDA/JAWS's "D" key, or your reader's equivalent landmark
              navigation.
            </li>
            <li>Icon-only buttons (play/pause, mute, close, and similar controls) carry a text label for your reader even
              though no text is shown on screen.
            </li>
            <li>Every quiz, flashcard, and challenge is operable from the keyboard alone: Tab to move between controls,
              Enter or Space to activate one.
            </li>
            <li>Decorative motion (the particle backgrounds, the 3D brain) is generated visuals with no information in
              it. Turn on Reduce motion above, or your system's "reduce motion" setting, to stop it.
            </li>
          </ul>
          <Link
            to="/accessibility-guide"
            className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 text-sm mt-5 pl-7 transition-colors"
          >
            {t('settings.screenReaderGuideLink')}
          </Link>
        </div>
      </div>
    </section>
  );
}
