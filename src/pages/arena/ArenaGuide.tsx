import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CircleHelp, X } from 'lucide-react';
import { accountStorageKey } from '../../lib/accountStorage';
import { useArena } from '../../arena/ArenaContext';
import { useLearned } from '../../arena/useLearned';

const PROGRESS_KEY = 'arena-playthrough-step-v1';
const STEPS = [
  { title: 'Meet Pip', action: 'Walk up to Pip on Waystation Deck and press E or Enter.', detail: 'Use WASD or the arrow keys to move. On a phone, use the on-screen controls. Pip will explain your first quest.' },
  { title: 'Enter the Library', action: 'Follow the path to the Library and go inside.', detail: 'Stand by its door and press E or Enter. You can also tap it when you are next to it.' },
  { title: 'Read your first book', action: 'Open and read AI Fundamentals in the Library.', detail: 'To unlock a region’s spells you finish its book: read it, then do its flashcards and watch its video at the computers.' },
  { title: 'Find a drifter', action: 'Leave the Library and approach a drifter for your first fight.', detail: 'Drifters patrol near their home. They stay in their region. Press E when you are beside one, or use the List tab.' },
  { title: 'Pick your pet’s attack', action: 'Bottom right: tap a pet move card (or press Q, W or E). It lifts up and says Order.', detail: 'Your pet attacks only when you answer a question right. Picking a move just chooses which one it uses. Skip it and the pet picks a ready move for you.' },
  { title: 'Cast a wizard spell', action: 'Bottom left: tap Pulse or press 1 to get a question.', detail: 'Arc (2) spends two charge, Nova (3) needs a three-answer streak, and Guard (4) softens the next hit. Right answers build charge.' },
  { title: 'Answer the question', action: 'Pick an answer with a tap or the 1–4 keys.', detail: 'Get it right and your wizard hits AND your pet uses the move you picked. If you have a hint, H crosses out two wrong answers.' },
  { title: 'Finish the fight', action: 'Keep choosing actions and answering until the battle ends.', detail: 'Watch the enemy’s next move and use Guard for a heavy hit. Pet moves may need to rest after use. Potions heal on the map.' },
  { title: 'Keep exploring', action: 'Nice work. Follow the quest arrow, rescue pets, and study the next region’s book.', detail: 'The Pets tab changes your active partner. The Trader sells supplies. M opens the world map; linked pads let you travel. Reopen Guide any time.' },
] as const;

function savedStep(): number {
  try {
    const n = Number(window.localStorage.getItem(accountStorageKey(PROGRESS_KEY)) ?? 0);
    return Number.isInteger(n) && n >= 0 && n < STEPS.length ? n : 0;
  } catch { return 0; }
}

export default function ArenaGuide({ onClose }: { onClose: () => void }) {
  const { save } = useArena();
  const learned = useLearned();
  const { pathname } = useLocation();
  const [step, setStep] = useState(savedStep);
  // After going back, the step waits for the player instead of jumping forward again because its goal is already done.
  const [holdAt, setHoldAt] = useState<number | null>(null);
  const advance = () => setStep((n) => Math.min(STEPS.length - 1, n + 1));
  const back = () => {
    setHoldAt(step - 1);
    setStep((n) => Math.max(0, n - 1));
  };
  const next = () => {
    setHoldAt(null);
    advance();
  };

  useEffect(() => {
    try { window.localStorage.setItem(accountStorageKey(PROGRESS_KEY), String(step)); } catch { /* the guide still works without storage */ }
  }, [step]);
  useEffect(() => {
    if (holdAt === step) return;
    if ((step === 0 && save.metGuide) || (step === 2 && learned.fundamentals?.article) || (step === 3 && pathname.startsWith('/arena/battle/')) || (step === 7 && !pathname.startsWith('/arena/battle/'))) advance();
  }, [step, holdAt, save.metGuide, learned.fundamentals?.article, pathname]);
  useEffect(() => {
    const onAction = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      if (holdAt === step) return;
      if (step === 1 && action === 'library') advance();
      if (step === 4 && action === 'pet-order') advance();
      if (step === 4 && action === 'cast') setStep(6); // the pet picks a move automatically
      if (step === 5 && action === 'cast') advance();
      if (step === 6 && action === 'answer') advance();
    };
    window.addEventListener('arena-guide-action', onAction);
    return () => window.removeEventListener('arena-guide-action', onAction);
  }, [step, holdAt]);

  const page = STEPS[step];
  return (
    <aside className={`pointer-events-auto fixed left-3 z-[120] w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-md border-[3px] border-[var(--g-leather)] bg-[var(--g-paper)] text-[var(--g-ink)] shadow-[0_4px_0_rgba(20,12,6,0.5),inset_0_0_0_1px_rgba(184,137,58,0.55)] ${pathname.startsWith('/arena/battle/') ? 'top-3' : 'top-[68px]'}`} aria-label="Guided playthrough" aria-live="polite">
      <div className="flex items-center justify-between gap-2 bg-[var(--g-leather)] px-3 py-2 text-[#F3E8CF]">
        <span className="inline-flex items-center gap-2 text-xs font-bold">
          <CircleHelp className="h-4 w-4 text-[var(--g-brass)]" aria-hidden="true" /> Guide
          <span className="flex items-center gap-1" role="img" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((_, i) => (
              <span key={i} className={`h-2 w-2 rounded-full border border-[var(--g-brass)] ${i < step ? 'bg-[var(--g-brass)]' : i === step ? 'bg-[#F3E8CF]' : ''}`} aria-hidden="true" />
            ))}
          </span>
        </span>
        <button type="button" onClick={onClose} aria-label="Hide guide" className="flex h-7 w-7 items-center justify-center rounded text-[#F3E8CF] hover:bg-[#4D3022] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--g-brass)]"><X className="h-4 w-4" /></button>
      </div>
      <div className="px-4 py-3">
        <p className="text-[11px] font-bold text-[var(--g-ink-3)]">Step {step + 1} of {STEPS.length}</p>
        <h2 className="mt-0.5 text-lg font-bold leading-tight">{page.title}</h2>
        <p className="mt-1.5 text-sm font-semibold leading-relaxed">{page.action}</p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--g-ink-2)]">{page.detail}</p>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-[var(--g-line)] bg-[var(--g-paper-deep)] px-3 py-2">
        <button type="button" onClick={back} disabled={step === 0} className="leather-btn inline-flex h-8 items-center gap-1 px-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Back
        </button>
        <span className="hidden text-[11px] font-semibold text-[var(--g-ink-3)] sm:inline">{step === STEPS.length - 1 ? 'You are ready to explore' : 'Moves on when you do it'}</span>
        {step === STEPS.length - 1 ? (
          <button type="button" onClick={onClose} className="leather-btn inline-flex h-8 items-center px-3 text-xs font-bold">Finish</button>
        ) : (
          <button type="button" onClick={next} className="leather-btn inline-flex h-8 items-center gap-1 px-2.5 text-xs font-bold">Next <ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
        )}
      </div>
    </aside>
  );
}
