import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Volume2, VolumeX } from 'lucide-react';
import Bookshelf, { type BookshelfBook } from './Bookshelf';

type Lab = BookshelfBook & {
  to: string;
  kind: string;
  minutes: number;
  description: string;
};

// Every hands-on activity on the Standard side, shelved like books.
const LABS: Lab[] = [
  { id: 'cnn', title: 'CNN Explainer', author: 'New · See inside', kind: 'See inside', minutes: 10, to: '/labs/cnn', color: '#1f4e79', thickness: 50, description: 'Draw a shape and watch a small image network, trained right in your browser, light up layer by layer. Click any square to see the math.' },
  { id: 'teach', title: 'Teach the Machine', author: 'New · Train', kind: 'Train', minutes: 10, to: '/labs/teach', color: '#d9a93f', thickness: 46, description: 'Train an AI on your own webcam poses or sounds, watch it learn in seconds, then try to fool it.' },
  { id: 'agent-factory', title: 'Agent Factory', author: 'New · 3D', kind: '3D', minutes: 8, to: '/labs/agent-factory', color: '#ff7a1a', thickness: 54, description: 'Run an AI agent as a 3D factory line: plan, use tools, write, check. See what happens when the checker catches a made-up fact, and when it is switched off.' },
  { id: 'hallucination-hunt', title: 'Hallucination Hunt', author: 'Fact check', kind: 'Fact check', minutes: 6, to: '/challenges/hallucination-hunt', color: '#241C18', thickness: 44, description: 'An AI wrote a confident answer with a few made-up claims mixed in. Find the fakes without flagging the true ones.' },
  { id: 'playground', title: 'Neural Playground', author: 'Build', kind: 'Build', minutes: 10, to: '/playground', color: '#1FB85A', thickness: 52, description: 'Wire up a tiny neural network, train it, and watch what each neuron learns as the loss goes down.' },
  { id: 'ethics-courtroom', title: 'Ethics Courtroom', author: 'Judge', kind: 'Judge', minutes: 8, to: '/challenges/ethics-courtroom', color: '#7a3b2e', thickness: 40, description: 'Read a real-feeling AI case, pick a verdict, and compare your reasoning against the rubric.' },
  { id: 'bias-detective', title: 'Bias Detective', author: 'Investigate', kind: 'Investigate', minutes: 7, to: '/challenges/bias-detective', color: '#e3d7b8', thickness: 46, description: 'A polite-sounding AI output hides a skewed result. Trace it back to where the bias came from.' },
  { id: 'red-team', title: 'Red Team Sandbox', author: 'Break it', kind: 'Break it', minutes: 10, to: '/companion/sandbox', color: '#b5452f', thickness: 38, description: 'Try to talk an AI past its rules, then see which defenses held and why.' },
  { id: 'debug-the-ai', title: 'Debug the AI', author: 'Investigate', kind: 'Investigate', minutes: 6, to: '/challenges/debug-the-ai', color: '#2f3a4a', thickness: 36, description: 'Something in the pipeline broke: the prompt, the data, the generation, or how it was read. Find the step.' },
  { id: 'concept-map', title: 'Concept Map Builder', author: 'Connect', kind: 'Connect', minutes: 8, to: '/challenges/concept-map', color: '#136E37', thickness: 48, description: 'Link AI terms into the relationships that really hold between them, then check your map.' },
  { id: 'tools', title: 'Tool Compare', author: 'Compare', kind: 'Compare', minutes: 5, to: '/tools', color: '#c9b27c', thickness: 34, description: 'Put AI tools side by side on what they are good at, what they cost, and where they fall over.' },
  { id: 'ethics-story', title: 'The Deadline', author: 'Story', kind: 'Story', minutes: 9, to: '/challenges/ethics-story', color: '#5b6248', thickness: 42, description: 'A choose-your-own-adventure about using AI under pressure. Some endings go a lot worse than others.' },
  { id: 'adaptive', title: 'Adaptive Challenge', author: 'Quiz', kind: 'Quiz', minutes: 6, to: '/challenges/adaptive', color: '#8a8174', thickness: 32, description: 'Questions get harder when you get them right and easier when you miss, so it finds your level fast.' },
  { id: 'duel', title: 'Duel Mode', author: 'Multiplayer', kind: 'Multiplayer', minutes: 8, to: '/challenges/duel', color: '#3b3b3b', thickness: 40, description: 'Race a classmate live through the same courtroom cases. Faster and fairer wins.' },
];

const SOUND_KEY = 'promptly.labShelfSound';

export default function LabLibrary() {
  const [openId, setOpenId] = useState<string | null>('cnn');
  const [sound, setSound] = useState(() => {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
  });
  useEffect(() => {
    try { localStorage.setItem(SOUND_KEY, sound ? 'on' : 'off'); } catch { /* storage unavailable */ }
  }, [sound]);
  const lab = LABS.find((l) => l.id === openId) ?? null;

  return (
    <section id="labs" aria-labelledby="labs-title" className="mt-16">
      <div className="flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <p className="text-sm font-semibold text-[#7A6D61]">{LABS.length} labs</p>
          <h2 id="labs-title" className="mt-1 text-3xl font-bold tracking-tight text-[#241C18]">Lab library</h2>
          <p className="mt-2 max-w-xl text-[#615448]">
            Hands-on activities to try what the modules teach. Pull a book off the shelf to see what's inside.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSound(!sound)}
          aria-pressed={sound}
          className="inline-flex items-center gap-2 rounded-full border-2 border-[#241C18] bg-white px-4 py-2 text-sm font-semibold text-[#241C18] transition-colors hover:bg-[#F0FDF5]"
        >
          {sound ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          Shelf sound {sound ? 'on' : 'off'}
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-[32px] border-2 border-[#241C18] bg-white">
        <div className="relative px-4 pt-6 sm:px-8">
          <Bookshelf
            books={LABS}
            value={openId}
            onValueChange={setOpenId}
            height={300}
            sound={sound}
            label="Lab library"
          />
          {/* The plank the books stand on */}
          <div aria-hidden="true" className="relative -mt-7 h-4 rounded-sm bg-[#241C18]" />
          <div aria-hidden="true" className="mx-3 h-3 rounded-b-md bg-[#4F443D]" />
        </div>

        <div aria-live="polite" className="min-h-[148px] border-t-2 border-[#241C18] p-6 sm:px-8">
          {lab ? (
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-[#7A6D61]">
                  <span className="rounded-full bg-[#DDFBE8] px-3 py-0.5 text-[#136E37]">{lab.kind}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    About {lab.minutes} min
                  </span>
                </div>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#241C18]">{lab.title}</h3>
                <p className="mt-1 text-[#615448]">{lab.description}</p>
              </div>
              <Link
                to={lab.to}
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#241C18] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#3A302A] md:self-center"
              >
                <span className="keep-white">Open lab</span>
                <ArrowRight className="keep-white h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <p className="py-8 text-center text-[#7A6D61]">
              Pick a book to see what's inside. Arrow keys browse the shelf.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
