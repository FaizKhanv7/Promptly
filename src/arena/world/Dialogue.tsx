import { useEffect, useRef, useState } from 'react';
import MonsterArt from '../art/MonsterArt';
import { CacheSvg, GateSvg, NpcSvg, PadSvg, TerminalSvg } from '../art/WorldArt';
import { btnPrimary, btnSecondary } from '../ui';
import type { DialogNode, Portrait } from './dialogs';

function PortraitArt({ node }: { node: DialogNode }) {
  const p: Portrait = node.portrait;
  if (p === 'pip' || p === 'vendor' || p === 'tipbot') return <NpcSvg id={p} />;
  if (p === 'pad') return <PadSvg active />;
  if (p === 'sign') return <TerminalSvg />;
  if (p === 'chest') return <CacheSvg open />;
  if (p === 'gate') return <GateSvg open={false} locked />;
  return <MonsterArt enemyId={node.enemyId ?? 'buzzword-blob'} size={84} />;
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (done && hasChoices && /^[1-9]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (node.choices && i < node.choices.length) onChoose(i);
      } else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) {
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
      <div role="dialog" aria-label={`${node.speaker} says`} className="flex gap-3 rounded-3xl border-2 border-[#3B2F27] bg-[#FFFFFF] p-3 shadow-[0_6px_0_#3B2F27] sm:gap-4 sm:p-4">
        <div className="hidden h-24 w-20 shrink-0 items-end justify-center rounded-2xl border-2 border-[#3B2F27]/40 bg-[#F3F4F6] p-1.5 sm:flex">
          <PortraitArt node={node} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#317F4F]">{node.speaker}</p>
          <p className="sr-only" role="status" aria-live="polite">
            {node.speaker} says: {node.text}
          </p>
          <p className="mt-1 min-h-[3.2rem] text-[15px] leading-relaxed text-[#241C18] sm:text-base" aria-hidden="true" onClick={() => !done && setShown(node.text.length)}>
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
            <span className="text-xs text-[#8C7C6D]">Esc to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
