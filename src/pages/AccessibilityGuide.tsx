import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const SECTIONS = [
  {
    title: '1. Getting around the site',
    body: [
      'The Standard navigation links to Modules, Driftfall, AI Tour, Study planner, and Teachers. In Professional mode, use Modules and Lab.',
      'Press Tab to move forward through links and controls, and Shift + Tab to move backward. Press Enter or Space to activate whatever is focused.',
      'Most screen readers have a headings shortcut (for example, "H" in NVDA and JAWS, or the rotor in VoiceOver) to jump between the major sections of a page instead of reading everything in order.',
    ],
  },
  {
    title: '2. Using the accessibility settings',
    body: [
      'Open accessibility controls from the accessibility button in the navigation, in Standard or Pro. Use Text size, Dyslexia-friendly font, High contrast, Reduce motion, and Dark mode to adjust how the site looks.',
      'Promptly uses Figtree. Turn on Dyslexia-friendly font to switch to Lexend, a typeface designed to make reading easier.',
      'Every setting applies immediately, with no page reload.',
    ],
  },
  {
    title: '3. Searching',
    body: [
      'The Glossary page has a search box and a category filter for looking up a specific AI term instead of scrolling the full list.',
      'The AI Tools page has filters for tool category and cost, for narrowing down which tool you’re looking at.',
      'Type into a search box and results filter as you type; no need to press Enter.',
    ],
  },
  {
    title: '4. Language options',
    body: [
      'English, Spanish, Chinese, and Hindi are available in the Settings page.',
      'Choosing a language switches the whole site: menus, lessons, quizzes, challenges, Driftfall and the teacher workspace. It works in every browser and needs no download beyond one file per language.',
      'The menus and headings were translated by hand. Lessons and the rest were machine-translated on our own computer, before the site was published, so nothing you read is sent anywhere to be translated. Switch back to English any time to check a sentence.',
    ],
  },
  {
    title: '5. Still stuck?',
    body: [
      'If something on this site doesn’t work with a screen reader or keyboard-only navigation, start with the Settings page: turning off Dark mode or turning on High contrast fixes most low-visibility issues, and every interactive element on this site is a real, focusable button or link rather than a div pretending to be one.',
    ],
  },
];

export default function AccessibilityGuide() {
  return (
    <section className="px-6 sm:px-8 md:px-12 pt-28 md:pt-36 pb-24 min-h-screen">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 text-white/50 hover:text-white text-xs mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Accessibility settings
        </Link>

        <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">Guide</p>
        <h1 className="text-white text-3xl sm:text-4xl font-light leading-tight tracking-tight">
          Screen reader & keyboard navigation guide
        </h1>
        <p className="text-white/50 text-sm mt-4 max-w-xl font-light">
          How to use Promptly with a screen reader and keyboard-only navigation. Written for JAWS, NVDA, VoiceOver, and
          TalkBack users, but most of this applies to any modern screen reader.
        </p>

        <div className="mt-10 flex flex-col gap-10">
          {SECTIONS.map((section) => (
            <div key={section.title} className="pt-8 border-t border-white/10 first:pt-0 first:border-t-0">
              <h2 className="text-white text-lg font-normal mb-3">{section.title}</h2>
              <ul className="flex flex-col gap-2.5 text-white/60 text-sm font-light leading-relaxed">
                {section.body.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
