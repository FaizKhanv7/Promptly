import { useEffect, useRef, useState, type ReactNode } from 'react';
import MonsterArt from '../art/MonsterArt';
import { SPRITES_ON } from '../sprites/flag';
import { SpriteFit } from '../sprites/Sprite';
import { CacheSvg, GateSvg, NpcSvg, PadSvg, TerminalSvg } from '../art/WorldArt';
import { btnPrimary, btnSecondary } from '../ui';
import type { DialogNode, Portrait } from './dialogs';

// Portraits are small objects, so a sprite at a whole scale fills the frame.
const portraitSprite = (id: string, fallback: ReactNode, frame?: number) => (SPRITES_ON ? <SpriteFit id={id} width={84} height={84} frame={frame} fallback={fallback} /> : fallback);

function PortraitArt({ node }: { node: DialogNode }) {
  const p: Portrait = node.portrait;
  // Pip is the real mascot art, never a sprite.
  if (p === 'pip') return <NpcSvg id="pip" />;
  if (p === 'vendor') return <img src="/assets/arena/trader-head.png" alt="" draggable={false} className="h-[84px] w-[84px] object-contain [image-rendering:pixelated]" />;
  if (p === 'tipbot') return portraitSprite(`npc-${p}`, <NpcSvg id={p} />, 0);
  if (p === 'pad') return portraitSprite('pad', <PadSvg active />, 1);
  if (p === 'sign') return portraitSprite('terminal', <TerminalSvg />);
  if (p === 'chest') return portraitSprite('chest', <CacheSvg open />, 1);
  if (p === 'gate') return portraitSprite('gate', <GateSvg open={false} locked />, 0);
  return <MonsterArt enemyId={node.enemyId ?? 'data-gremlin'} size={84} />;
}

type Props = {
  node: DialogNode;
  instant: boolean;
  onNext: () => void;
  onChoose: (index: number) => void;
  onClose: () => void;
};

/**
 * RPG-style dialogue box. The visible text types out; screen readers get the
 * whole line at once through a live region, so nobody waits on the animation.
 */
export default function Dialogue({ node, instant, onNext, onChoose, onClose }: Props) {
  const [shown, setShown] = useState(instant ? node.text.length : 0);
  const boxRef = useRef<HTMLDivElement>(null);
  const done = shown >= node.text.length;
  const hasChoices = !!node.choices && node.choices.length > 0;

  useEffect(() => {
    if (instant) {
      setShown(node.text.length);
      return;
    }
    setShown(0);
    const id = window.setInterval(() => {
      setShown((n) => {
        if (n + 1 >= node.text.length) window.clearInterval(id);
        return Math.min(node.text.length, n + 1);
      });
    }, 18);
    return () => window.clearInterval(id);
  }, [node, instant]);

  // Put keyboard focus on the main button as soon as it exists.
  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('[data-dialog-primary]')?.focus({ preventScroll: true });
  }, [node, done]);

  const primary = () => {
    if (!done) setShown(node.text.length);
    else if (!hasChoices) onNext();
  };

  // When the choices appeared: an E press that was meant to skip the typing shouldn't also pick one.
  const choicesAt = useRef(0);
  useEffect(() => {
    if (done && hasChoices) choicesAt.current = performance.now();
  }, [done, hasChoices]);

  useEffect(() => {
    const choiceButtons = () => Array.from(boxRef.current?.querySelectorAll<HTMLButtonElement>('[data-dialog-choice]') ?? []);
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        e.preventDefault();
        onClose();
      } else if (done && hasChoices && /^[1-9]$/.test(key)) {
        const i = Number(key) - 1;
        if (node.choices && i < node.choices.length) onChoose(i);
      } else if (key === 'e') {
        // E does what the interact key does everywhere else: skip the typing, go to the next line, or pick
        // the highlighted choice. Holding it down doesn't race through a conversation.
        e.preventDefault();
        if (e.repeat) return;
        if (!done || !hasChoices) return primary();
        if (performance.now() - choicesAt.current < 250) return;
        const buttons = choiceButtons();
        (buttons.find((b) => b === document.activeElement) ?? buttons[0])?.click();
      } else if (done && hasChoices && /^arrow(up|down|left|right)$/.test(key)) {
        e.preventDefault();
        const buttons = choiceButtons();
        const at = buttons.findIndex((b) => b === document.activeElement);
        const step = key === 'arrowup' || key === 'arrowleft' ? -1 : 1;
        buttons[(Math.max(at, 0) + step + buttons.length) % buttons.length]?.focus({ preventScroll: true });
      } else if ((key === 'enter' || key === ' ') && document.activeElement === document.body) {
        e.preventDefault();
        primary();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node, done]);

  return (
    <div ref={boxRef} className="absolute inset-x-2 bottom-2 z-[60] sm:inset-x-4 sm:bottom-4">
      <div role="dialog" aria-label={`${node.speaker} says`} className="flex gap-3 rounded-3xl border border-black/10 bg-surface p-3 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] sm:gap-4 sm:p-4">
        <div className="hidden h-24 w-20 shrink-0 items-end justify-center rounded-2xl border border-black/10 bg-surface-inset p-1.5 sm:flex">
          <PortraitArt node={node} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-deep">{node.speaker}</p>
          <p className="sr-only" role="status" aria-live="polite">
            {node.speaker} says: {node.text}
          </p>
          <p className="mt-1 min-h-[3.2rem] text-[15px] leading-relaxed text-ink sm:text-base" aria-hidden="true" onClick={() => !done && setShown(node.text.length)}>
            {node.text.slice(0, shown)}
            {!done && <span className="opacity-40">▌</span>}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {done && hasChoices ? (
              node.choices!.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  className={i === 0 ? btnPrimary : btnSecondary}
                  data-dialog-primary={i === 0 ? '' : undefined}
                  data-dialog-choice=""
                  onClick={() => onChoose(i)}
                  aria-keyshortcuts={String(i + 1)}
                >
                  {i + 1}. {c.label}
                </button>
              ))
            ) : (
              <button type="button" className={btnPrimary} data-dialog-primary="" onClick={primary}>
                {!done ? 'Skip' : node.next ? 'Continue' : 'Close'}
              </button>
            )}
            <span className="text-xs text-[#8C7C6D]">{done && hasChoices ? 'Arrows to pick, E to choose · Esc to close' : 'E to continue · Esc to close'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
