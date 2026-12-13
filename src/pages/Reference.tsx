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
      { label: 'lucide-react', detail: 'Open-source icon set used throughout the site.', url: 'https://lucide.dev' },
      {
        label: 'Figtree',
        detail: 'Promptly’s typeface, provided through Google Fonts.',
        url: 'https://fonts.google.com/specimen/Figtree',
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
      { label: 'Groq API', detail: 'Hosted language model behind Pip’s chat, hints, and lesson explanations.', url: 'https://groq.com' },
      { label: 'Google Gemini API', detail: 'Backup model provider for the same features.', url: 'https://ai.google.dev' },
      { label: 'gpt-tokenizer', detail: 'Real GPT-family tokenization in the AI tour and tokenizer lab.', url: 'https://github.com/niieani/gpt-tokenizer' },
      { label: 'Vercel', detail: 'Hosting for the site and the serverless function behind the AI features.', url: 'https://vercel.com' },
      { label: 'Trystero', detail: 'Peer-to-peer multiplayer rooms between browsers, connected through public Nostr relays.', url: 'https://github.com/dmotz/trystero' },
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
    detail: 'Used by the procedural sprite tools. Other exports use artwork processed through separate pipelines, including per-image palette reduction for monster sprites.',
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

// Add links here once the completed team PDFs are present in public/.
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
  const matchingGroups = SOURCE_GROUPS.map(group => ({ ...group, sources: group.sources.filter(source => conceptMatches(`${group.module} ${source.title} ${source.publisher} ${source.category} ${source.note || ''}`, query)) })).filter(group => group.sources.length);
  return (
    <section className="px-6 sm:px-8 md:px-12 pt-28 md:pt-36 pb-24 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <p className="text-sky-400 text-xs tracking-widest uppercase mb-3">Reference page</p>
        <h1 className="text-white text-3xl sm:text-4xl font-light leading-tight tracking-tight">
          Sources & required forms
        </h1>
        <p className="text-white/50 text-sm mt-4 max-w-xl font-light">
          The bibliography lists research and teaching materials used across the course. Some activities link
          to individual sources, and alternate question banks also draw on excerpts from the lesson videos.
          Check live AI explanations against the reviewed lesson and its references.
        </p>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h2 className="text-white text-base font-normal mb-1" data-tour="bibliography">Course content bibliography</h2>
          <p className="text-white/40 text-xs font-light mb-6">
            Grouped by module and labeled by source type. The list includes original research, official publications,
            teaching resources and secondary reporting.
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
                        {source.publisher} · {source.year} · {source.category}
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
              This project includes custom course materials, illustrations and game assets, alongside
              third-party code, fonts, tools and media. The credits on this page identify known contributors
              and tools. For third-party material, consult the linked project or publisher for applicable terms.
            </p>
            <p>
              Creator, origin and reuse terms are unverified for the six homepage images in
              <code> public/images/</code>. The files are <code>classroom.jpg</code>, <code>laptop-lap.jpg</code>,
              <code> student-laptop.jpg</code>, <code>students-reading.jpg</code>, <code>study-floor.jpg</code>
              and <code>teacher-whiteboard.jpg</code>.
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
              steps a student has completed and the quizzes they have passed. Standard course progress is stored in
              the browser and can be moved with a backup. Optional activities and Driftfall have separate XP totals.
            </p>
            <p>
              <span className="text-white/80">Train Your Companion</span> is a real classifier that runs in the
              browser: labeling an example runs one step of a bag-of-words perceptron (
              <code className="text-white/70">src/lib/companion.ts</code>), and its "mastery" tier is scored against
              a held-out test set the student never labels. So accuracy, and therefore mastery, can go down if
              fed deliberately bad labels. The capstone's "reference model" is the same algorithm trained on the
              same examples with correct labels, computed on the fly rather than hand-authored.
            </p>
            <p>
              <span className="text-white/80">Badges</span> are 3D shapes generated procedurally from Three.js primitives.
            </p>
            <p>
              <span className="text-white/80">Optional AI assistance</span> sends requests to the site’s
              <code> /api/learning</code> endpoint. Depending on the feature, a request can include a question,
              recent chat turns or selected profile details. The endpoint uses configured model providers to
              generate replies. The AI tour uses GPT-family tokenization and illustrates how models process text.
              Its optional ambient score is synthesized in the browser.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h2 className="text-white text-base font-normal mb-3">Technologies & frameworks</h2>
          <p className="text-white/60 text-sm font-light leading-relaxed mb-6">
            This website is built with React and TypeScript on Vite, styled with Tailwind CSS. No pre-built website
            template or theme was used. AI assistance was used during development, review and in the live
            explanation features.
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

        <div data-tour="forms" className="mt-10 pt-8 border-t border-amber-400/20">
          <div className="flex items-start gap-3 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <h2 className="text-white text-base font-normal">Required forms</h2>
          </div>
          <p className="text-white/50 text-xs font-light leading-relaxed mb-5">
            Status of the team’s competition documents. A download appears when its completed PDF is published.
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
                  className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-white/50 text-sm"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  {doc.label} · {doc.limit} · Pending publication
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
