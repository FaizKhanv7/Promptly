import { conceptMatches } from '../lib/conceptSearch';
import { useState } from 'react';
import { FileText, AlertTriangle } from 'lucide-react';
import { SOURCE_GROUPS } from '../data/sources';

type Credit = { label: string; detail: string; url: string };

const TECHNOLOGIES: { group: string; items: Credit[] }[] = [
  {
    group: 'Frameworks',
    items: [
      { label: 'React 19', detail: 'UI library the whole site is built with.', url: 'https://react.dev' },
      { label: 'Vite', detail: 'Build tool and local dev server.', url: 'https://vite.dev' },
      { label: 'React Router', detail: 'Client-side routing between pages.', url: 'https://reactrouter.com' },
      {
        label: 'three.js / react-three-fiber / drei / postprocessing',
        detail: 'The 3D brain visualization and 3D badge models.',
        url: 'https://threejs.org',
      },
    ],
  },
  {
    group: 'Languages',
    items: [
      { label: 'TypeScript', detail: 'Every page, component, and server function.', url: 'https://www.typescriptlang.org' },
      { label: 'HTML & CSS', detail: 'Page markup and custom stylesheets.', url: 'https://developer.mozilla.org' },
    ],
  },
  {
    group: 'Styling & animation',
    items: [
      { label: 'Tailwind CSS', detail: 'Utility-first CSS framework used for styling.', url: 'https://tailwindcss.com' },
      { label: 'Framer Motion', detail: 'Page transitions and interactive UI animation.', url: 'https://motion.dev' },
      { label: 'GSAP', detail: 'Hover animation in the curriculum gallery.', url: 'https://gsap.com' },
      { label: 'lucide-react', detail: 'Open-source icon set used throughout the site.', url: 'https://lucide.dev' },
      {
        label: 'Plus Jakarta Sans',
        detail: 'Promptly’s typeface, provided through Google Fonts.',
        url: 'https://fonts.google.com/specimen/Plus+Jakarta+Sans',
      },
      {
        label: 'Lexend',
        detail: 'The optional dyslexia-friendly typeface, provided through Google Fonts.',
        url: 'https://fonts.google.com/specimen/Lexend',
      },
    ],
  },
  {
    group: 'Backend & services',
    items: [
      { label: 'Supabase', detail: 'Accounts, progress sync, profiles, the leaderboard, and edge functions.', url: 'https://supabase.com' },
      { label: 'Groq API', detail: 'Hosted language model behind Pip’s chat, hints, and lesson explanations.', url: 'https://groq.com' },
      { label: 'Google Gemini API', detail: 'Backup model provider for the same features.', url: 'https://ai.google.dev' },
      { label: 'gpt-tokenizer', detail: 'Real GPT-family tokenization in the AI tour and tokenizer lab.', url: 'https://github.com/niieani/gpt-tokenizer' },
      { label: 'Vercel', detail: 'Hosting for the production site.', url: 'https://vercel.com' },
    ],
  },
];

const MEDIA_AND_CODE: Credit[] = [
  {
    label: 'React Bits',
    detail: 'ParticleText and LetterGlitch components, adapted to TypeScript and restyled for the hero sections.',
    url: 'https://reactbits.dev',
  },
  {
    label: 'Orbit Images by Dominik Koch',
    detail: 'Orbiting image component used in the “How it works” showcase.',
    url: 'https://x.com/dominikkoch',
  },
  {
    label: 'Remotion',
    detail: 'React video framework used to render the seven module lesson videos.',
    url: 'https://www.remotion.dev',
  },
  {
    label: 'ElevenLabs',
    detail: 'AI text-to-speech used for the lesson video narration.',
    url: 'https://elevenlabs.io',
  },
  {
    label: 'Resurrect 64 palette by Kerrie Lake',
    detail: 'The fixed color palette every Arena sprite is drawn in.',
    url: 'https://lospec.com/palette-list/resurrect-64',
  },
  {
    label: 'Hacker News Search API (Algolia)',
    detail: 'Live AI headlines in the news strip. Headlines link to the original articles.',
    url: 'https://hn.algolia.com/api',
  },
  {
    label: 'TechCrunch',
    detail: 'Three saved headlines shown when the live news feed is unreachable, each linking to the article.',
    url: 'https://techcrunch.com',
  },
];

// Drop the finished PDFs in public/docs/ and fill in the href.
const DOCUMENTS: { label: string; limit: string; href: string | null }[] = [
  { label: 'Student Copyright Checklist', limit: '1 page', href: null },
  { label: 'Resources and AI Reflection', limit: 'up to 4 pages', href: null },
];

function CreditList({ items }: { items: Credit[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.label} className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="text-sky-300 text-sm hover:text-sky-200 transition-colors shrink-0"
          >
            {item.label}
          </a>
          <span className="text-white/50 text-sm font-light">: {item.detail}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Reference() {
  const [query, setQuery] = useState('');
  const matchingGroups = SOURCE_GROUPS.map(group => ({ ...group, sources: group.sources.filter(source => conceptMatches(`${group.module} ${source.title} ${source.publisher} ${source.note || ''}`, query)) })).filter(group => group.sources.length);
  return (
    <section className="px-6 sm:px-8 md:px-12 pt-28 md:pt-36 pb-24 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">Reference Page</p>
        <h1 className="text-white text-3xl sm:text-4xl font-light leading-tight tracking-tight">
          Sources & required forms
        </h1>
        <p className="text-white/50 text-sm mt-4 max-w-xl font-light">
          Every factual claim in this course's articles, flashcards, mini-games, and quizzes is grounded in a
          specific, cited source below, not generated without verification. The site includes team-created materials, open-source tools, and AI-assisted development. Live AI explanations are labeled and should be checked against the reviewed lesson and its sources.
        </p>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h2 className="text-white text-base font-normal mb-1">Course content bibliography</h2>
          <p className="text-white/40 text-xs font-light mb-6">
            Grouped by module. Each entry links to the primary source: a government agency, standards body,
            peer-reviewed paper, or established educational nonprofit.
          </p>
          <div className="resource-search"><label htmlFor="source-search">Find a source by topic, title, or publisher</label><input id="source-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try attention, copyright, or data centers" /></div>
          {!matchingGroups.length && <p className="text-sm text-[#64705b]">No sources match that search. Try a topic or publisher.</p>}
          <div className="flex flex-col gap-8">
            {matchingGroups.map((group) => (
              <div key={group.module}>
                <h3 className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">{group.module}</h3>
                <ul className="flex flex-col gap-3">
                  {group.sources.map((source) => (
                    <li key={source.id}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-white text-sm hover:text-sky-300 transition-colors"
                      >
                        {source.title}
                      </a>
                      <p className="text-white/40 text-xs mt-0.5">
                        {source.publisher} · {source.year}
                      </p>
                      {source.note && <p className="text-white/35 text-xs mt-1 font-light leading-relaxed">{source.note}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h2 className="text-white text-base font-normal mb-1">Media, code & data sources</h2>
          <p className="text-white/40 text-xs font-light mb-6">
            Third-party components, media tools, and data feeds the site uses beyond the libraries listed under
            Technologies.
          </p>
          <CreditList items={MEDIA_AND_CODE} />
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h2 className="text-white text-base font-normal mb-3">Copyright & permissions</h2>
          <div className="flex flex-col gap-4 text-white/60 text-sm font-light leading-relaxed">
            <p>
              The lesson articles, quizzes, flashcards, mini-games, Arena sprites, and the tour’s
              soundscape were made for this project. Facts in the lessons come from the sources above and are
              written in our own words; articles and headlines are linked, not copied.
            </p>
            <p>
              Every third-party library, component, font, and tool on this page is used under its published
              license (MIT, ISC, and the SIL Open Font License, among others). Those licenses already grant
              permission to use the material, so no separate written permission was required. Authors are credited
              here and in the source code where their work was adapted.
            </p>
            <p>
              The completed Student Copyright Checklist is linked under Required forms below.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h2 className="text-white text-base font-normal mb-3">How we built this</h2>
          <div className="flex flex-col gap-4 text-white/60 text-sm font-light leading-relaxed">
            <p>
              The course content (articles, flashcards, mini-game cards, and quizzes) was researched and written
              first, against the sources listed above. The site was built around that content, not the other way
              around.
            </p>
            <p>
              <span className="text-white/80">Progress, XP, and levels</span> are computed live from which lesson
              steps a student has completed, stored in the browser with no account (a backup file moves it between devices). Every number
              shown (XP, module percent, quiz history) is derived from that one source of truth rather than tracked
              separately in multiple places.
            </p>
            <p>
              <span className="text-white/80">Train Your Companion</span> is a real client-side classifier, not a
              scripted animation: labeling an example runs one step of a bag-of-words perceptron (
              <code className="text-white/70">src/lib/companion.ts</code>), and its "mastery" tier is scored against
              a held-out test set the student never labels. So accuracy, and therefore mastery, can go down if
              fed deliberately bad labels. The capstone's "reference model" is the same algorithm trained on the
              same examples with correct labels, computed on the fly rather than hand-authored.
            </p>
            <p>
              <span className="text-white/80">Badges</span> are earned procedurally generated 3D shapes built from Three.js primitives.
            </p>
            <p>
              <span className="text-white/80">AI learning experiments</span> use server-side Groq calls for a learner’s question, response comparisons, inline explanations, and feedback. Prompts are bounded and outputs are checked before display. Lesson examples use the reviewed section text and can cite only source IDs from that section. The cinematic tour’s tokenization is real GPT-family tokenization; its pixel worlds illustrate context, layers, and generation rather than measuring a hosted model’s internals. Reviewed examples are labeled separately from live outputs. Its optional ambient score is generated in the browser from original oscillator arrangements; no third-party music is used.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h2 className="text-white text-base font-normal mb-3">Technologies & frameworks</h2>
          <p className="text-white/60 text-sm font-light leading-relaxed mb-6">
            This website is built with React and TypeScript on Vite, styled with Tailwind CSS. No pre-built website
            template or theme was used. AI assistance was used during development, review, and in the live
            explanation features; the Resources and AI Reflection describes how.
          </p>
          <div className="flex flex-col gap-8">
            {TECHNOLOGIES.map(({ group, items }) => (
              <div key={group}>
                <h3 className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">{group}</h3>
                <CreditList items={items} />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-amber-400/20">
          <div className="flex items-start gap-3 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <h2 className="text-white text-base font-normal">Required forms</h2>
          </div>
          <p className="text-white/50 text-xs font-light leading-relaxed mb-5">
            Per competition rules, this page links to the team’s completed Student Copyright Checklist (one page)
            and Resources and AI Reflection (up to four pages) as PDFs.
          </p>
          <div className="flex flex-col gap-3">
            {DOCUMENTS.map((doc) =>
              doc.href ? (
                <a
                  key={doc.label}
                  href={doc.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-white/20 px-4 py-3 text-white/70 text-sm hover:border-sky-300/50 hover:text-sky-200 transition-colors"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  {doc.label} · PDF, {doc.limit}
                </a>
              ) : (
                <div
                  key={doc.label}
                  role="note"
                  className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-white/40 text-sm hover:border-white/30 hover:text-white/60 transition-colors"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  {doc.label} · awaiting completed team PDF
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
