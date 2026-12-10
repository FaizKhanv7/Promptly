import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Camera, Lock, Mic, Scale, Target } from 'lucide-react';
import ImageTrainer from '../../components/labs/teach/ImageTrainer';
import SoundTrainer from '../../components/labs/teach/SoundTrainer';

type Tab = 'images' | 'sounds';

const TABS: { id: Tab; label: string; icon: typeof Camera }[] = [
  { id: 'images', label: 'Images', icon: Camera },
  { id: 'sounds', label: 'Sounds', icon: Mic },
];

export default function TeachMachine() {
  const [tab, setTab] = useState<Tab>('images');

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-28">
      <Link to="/modules#labs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#615448] hover:text-[#241C18]">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Lab library
      </Link>

      <header className="mt-4 max-w-3xl">
        <p className="text-sm font-semibold text-[#7A6D61]">Lab · Build · About 15 min</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight text-[#241C18] sm:text-5xl">Teach the Machine</h1>
        <p className="mt-3 text-lg text-[#615448]">
          Train your own AI in a few minutes. Show it examples with your camera or microphone, hit train, and watch it start
          recognising things it has never seen before. No code, and nothing leaves your computer.
        </p>
      </header>

      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          ['Collect', 'Give it examples of each thing you want it to tell apart.'],
          ['Train', 'It learns what makes each group different.'],
          ['Test', 'Try new examples and see how sure it is.'],
        ].map(([title, text], i) => (
          <li key={title} className="rounded-2xl bg-[#F0FDF5] px-4 py-3">
            <p className="text-sm font-bold text-[#136E37]">{i + 1}. {title}</p>
            <p className="text-sm text-[#241C18]">{text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="What to train on" className="inline-flex rounded-full border-2 border-[#241C18] bg-white p-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`teach-tab-${id}`}
                aria-selected={active}
                aria-controls={`teach-panel-${id}`}
                onClick={() => setTab(id)}
                className={`keep-white inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                  active ? 'bg-[#241C18] text-white' : 'text-[#241C18] hover:bg-[#F7F4F2]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" /> {label}
              </button>
            );
          })}
        </div>
        <p className="inline-flex items-center gap-1.5 text-sm text-[#615448]">
          <Lock className="h-4 w-4" aria-hidden="true" /> Runs entirely in your browser. Nothing is uploaded.
        </p>
      </div>

      {/* Only the open tab is mounted, so switching tabs turns the other device off. */}
      <div role="tabpanel" id={`teach-panel-${tab}`} aria-labelledby={`teach-tab-${tab}`} className="mt-6">
        {tab === 'images' ? <ImageTrainer /> : <SoundTrainer />}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-[32px] border-2 border-[#241C18] bg-white p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#EA580C]">
            <Target className="h-4 w-4" aria-hidden="true" /> Challenge
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#241C18]">Try to fool it</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[#615448]">
            <li>Do your pose with the other hand, or from further away. Does it still know?</li>
            <li>Turn off a light, or tilt your laptop. What happens to the bars?</li>
            <li>Make a sound it never heard, like a cough. Which class does it pick, and why can't it say "none of these"?</li>
            <li>Fix it: record a few examples of the tricky case, retrain, and test again.</li>
          </ul>
        </section>
        <section className="rounded-[32px] border-2 border-[#241C18] bg-white p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#136E37]">
            <Scale className="h-4 w-4" aria-hidden="true" /> Think about it
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#241C18]">It only knows what you showed it</h2>
          <p className="mt-3 text-[#615448]">
            If every example was in one room, with one lighting, or in one person's voice, the model quietly learns that too. Then it
            works great for you and badly for someone else. That's how real AI ends up biased: not on purpose, but because the
            training examples didn't cover everyone who would use it. Ask a friend to test yours.
          </p>
        </section>
      </div>
    </div>
  );
}
