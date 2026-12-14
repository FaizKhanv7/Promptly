import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Volume2, VolumeX } from 'lucide-react';
import Bookshelf, { type BookshelfBook } from './Bookshelf';

export type Lab = BookshelfBook & {
  to: string;
  kind: string;
  minutes: number;
  description: string;
};

const SOUND_KEY = 'promptly.labShelfSound';

// The shelf lives in Pro's lab, so it uses Pro's dark (or light) palette.
const c = {
  muted: 'text-[var(--pro-text-muted)]',
  title: 'text-[var(--pro-text)]',
  body: 'text-[var(--pro-text-muted)]',
  toggle: 'border border-[var(--pro-border)] bg-transparent text-[var(--pro-text)] hover:bg-[var(--pro-accent-bg)]',
  frame: 'rounded-3xl border border-[var(--pro-border)] bg-[var(--pro-surface)]',
  plank: 'bg-[#3EEA80]/70',
  plankShadow: 'bg-[#0f5230]',
  divider: 'border-[var(--pro-border)]',
  chip: 'bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]',
  open: 'bg-[#3EEA80] text-[#04140A] hover:bg-[#84F1AE]',
} as const;

export default function LabLibrary({
  labs,
  heading = 'Lab library',
  intro,
  className = '',
}: {
  labs: Lab[];
  heading?: string;
  intro: string;
  className?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(labs[0]?.id ?? null);
  const [sound, setSound] = useState(() => {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
  });
  useEffect(() => {
    try { localStorage.setItem(SOUND_KEY, sound ? 'on' : 'off'); } catch { /* storage unavailable */ }
  }, [sound]);
  const lab = labs.find((l) => l.id === openId) ?? null;

  return (
    <section id="labs" aria-labelledby="labs-title" className={className}>
      <div className="flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <p className={`text-sm font-semibold ${c.muted}`}>{labs.length} labs</p>
          <h2 id="labs-title" className={`mt-1 text-3xl font-bold tracking-tight ${c.title}`}>{heading}</h2>
          <p className={`mt-2 max-w-xl ${c.body}`}>{intro}</p>
        </div>
        <button
          type="button"
          onClick={() => setSound(!sound)}
          aria-pressed={sound}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${c.toggle}`}
        >
          {sound ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          Shelf sound {sound ? 'on' : 'off'}
        </button>
      </div>

      <div className={`mt-6 overflow-hidden ${c.frame}`}>
        <div className="relative px-4 pt-6 sm:px-8">
          <Bookshelf
            books={labs}
            value={openId}
            onValueChange={setOpenId}
            height={300}
            sound={sound}
            label="Lab library"
          />
          {/* The plank the books stand on */}
          <div aria-hidden="true" className={`relative -mt-7 h-4 rounded-sm ${c.plank}`} />
          <div aria-hidden="true" className={`mx-3 h-3 rounded-b-md ${c.plankShadow}`} />
        </div>

        <div aria-live="polite" className={`min-h-[148px] border-t-2 p-6 sm:px-8 ${c.divider}`}>
          {lab ? (
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <div className={`flex flex-wrap items-center gap-3 text-sm font-semibold ${c.muted}`}>
                  <span className={`rounded-full px-3 py-0.5 ${c.chip}`}>{lab.kind}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    About {lab.minutes} min
                  </span>
                </div>
                <h3 className={`mt-2 text-2xl font-bold tracking-tight ${c.title}`}>{lab.title}</h3>
                <p className={`mt-1 ${c.body}`}>{lab.description}</p>
              </div>
              <Link
                to={lab.to}
                className={`inline-flex shrink-0 items-center gap-2 self-start rounded-full px-6 py-3 font-semibold transition-colors md:self-center ${c.open}`}
              >
                Open lab
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <p className={`py-8 text-center ${c.muted}`}>
              Pick a book to see what's inside. Arrow keys browse the shelf.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
