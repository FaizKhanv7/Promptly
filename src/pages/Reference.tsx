import { conceptMatches } from '../lib/conceptSearch';
import { useState } from 'react';
import { FileText, AlertTriangle } from 'lucide-react';
import { SOURCE_GROUPS } from '../data/sources';

const LIBRARIES = [
  { label: 'React', detail: 'UI library used to build the site.', url: 'https://react.dev' },
  { label: 'React Router', detail: 'Client-side routing between pages.', url: 'https://reactrouter.com' },
  { label: 'Tailwind CSS', detail: 'Utility-first CSS framework used for styling.', url: 'https://tailwindcss.com' },
  { label: 'Framer Motion', detail: 'Animation library used for transitions and interactive UI.', url: 'https://www.framer.com/motion/' },
  { label: 'lucide-react', detail: 'Open-source icon set used throughout the site.', url: 'https://lucide.dev' },
  {
    label: 'three.js / react-three-fiber / drei / postprocessing',
    detail: 'Used to build the procedurally generated 3D brain visualization and 3D badge models.',
    url: 'https://threejs.org',
  },
  {
    label: 'ParticleText (React Bits)',
    detail: 'Open-source canvas particle-text component, adapted to TypeScript, used in the hero.',
    url: 'https://reactbits.dev',
  },
  { label: 'Supabase', detail: 'Backend used for authentication, progress sync, profiles, and the leaderboard.', url: 'https://supabase.com' },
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
];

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
          <h2 className="text-white text-base font-normal mb-5">Open-source libraries & assets used</h2>
          <ul className="flex flex-col gap-4">
            {LIBRARIES.map((source) => (
              <li key={source.label} className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-300 text-sm hover:text-sky-200 transition-colors shrink-0"
                >
                  {source.label}
                </a>
                <span className="text-white/50 text-sm font-light">: {source.detail}</span>
              </li>
            ))}
          </ul>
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
              steps a student has completed, stored locally and synced to Supabase when signed in. Every number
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
          <h2 className="text-white text-base font-normal mb-3">Framework & template statement</h2>
          <p className="text-white/60 text-sm font-light leading-relaxed">
            This website uses React, TypeScript, and Tailwind CSS, with AI assistance for development, review, and explanation features.
            No pre-built website template or theme was used. The team reviews and maintains the implementation and educational material. The Resources and AI Reflection documents the assistance used and the team’s decisions.
          </p>
        </div>

        <div className="mt-10 pt-8 border-t border-amber-400/20">
          <div className="flex items-start gap-3 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <h2 className="text-white text-base font-normal">Required forms</h2>
          </div>
          <p className="text-white/50 text-xs font-light leading-relaxed mb-5">
            Per competition rules, this page must link to a completed Student Copyright Checklist and
            Resources and AI Reflection, submitted as PDFs. These are team- and event-specific documents that need to be
            completed by the team before submission. The Copyright Checklist is limited to one page; the Resources and AI Reflection is limited to four pages. Completed files have not yet been supplied.
          </p>
          <div className="flex flex-col gap-3">
            <div
              role="note"
              className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-white/40 text-sm hover:border-white/30 hover:text-white/60 transition-colors"
            >
              <FileText className="w-4 h-4 shrink-0" />
              Student Copyright Checklist · awaiting completed team PDF
            </div>
            <div
              role="note"
              className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-white/40 text-sm hover:border-white/30 hover:text-white/60 transition-colors"
            >
              <FileText className="w-4 h-4 shrink-0" />
              Resources and AI Reflection · awaiting completed team PDF
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
