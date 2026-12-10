import { useEffect, useRef, useState } from 'react';
import { Box, Layers, Pause, Play, Scissors } from 'lucide-react';
import { createFactoryScene, type FactoryApi, type SceneCamera, type SceneMode, type StationId } from './scene';

type Props = {
  /** Called once the scene exists, with the handle the page drives it through. */
  onApi: (api: FactoryApi | null) => void;
  onStation?: (id: StationId) => void;
  className?: string;
};

const MODES: { id: SceneMode; label: string; Icon: typeof Box }[] = [
  { id: 'assembled', label: 'Assembled', Icon: Box },
  { id: 'cutaway', label: 'Cutaway', Icon: Scissors },
  { id: 'stations', label: 'Stations', Icon: Layers },
];
const CAMERAS: { id: SceneCamera; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
  { id: 'follow', label: 'Follow' },
];

/** The 3D machine in a dark frame, with its own view controls. */
export default function AgentFactory3D({ onApi, onStation, className = '' }: Props) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<FactoryApi | null>(null);
  const handlers = useRef({ onApi, onStation });
  handlers.current = { onApi, onStation };
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<SceneMode>('assembled');
  const [cam, setCam] = useState<SceneCamera>('overview');
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    let disposed = false;
    let dispose: (() => void) | undefined;
    void document.fonts.ready.then(() => {
      if (disposed) return;
      const made = createFactoryScene(el, {
        onStation: (id) => handlers.current.onStation?.(id),
        onCamera: (c) => setCam(c),
        onError: (m) => setError(m),
        onReady: () => setReady(true),
      });
      if (!made) return;
      dispose = made.dispose;
      apiRef.current = made.api;
      handlers.current.onApi(made.api);
    });
    return () => {
      disposed = true;
      apiRef.current = null;
      handlers.current.onApi(null);
      dispose?.();
    };
  }, []);

  const chip = (active: boolean) =>
    `rounded-lg px-3 py-2 text-xs font-medium transition-colors ${active ? 'bg-[#ff7a1a] text-[#211c0d]' : 'text-[#a2a4a8] hover:bg-white/5 hover:text-[#f4f1ea]'}`;

  return (
    <div
      className={`keep-white relative overflow-hidden rounded-[28px] bg-[radial-gradient(ellipse_at_50%_40%,#22262c_0%,#121417_70%)] text-[#f4f1ea] ${className}`}
    >
      <div
        ref={sceneRef}
        className="absolute inset-0"
        role="img"
        aria-label="A 3D machine with five stations, Goal, Planner, Tools, Writer and Checker, joined by a conveyor belt. Drag to rotate, scroll to zoom, click a station to look closer."
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_48%,transparent_35%,rgba(0,0,0,0.5)_100%)]" />

      {!ready && !error && (
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 text-xs text-[#8c8f95]">
          <span className="h-4 w-4 animate-spin rounded-full border border-[#ff7a1a33] border-t-[#ff7a1a]" />
          Assembling the factory
        </div>
      )}
      {error && (
        <div role="alert" className="absolute inset-x-6 top-1/3 mx-auto max-w-sm rounded-xl border border-[#ff7a1a30] bg-[#191b1f] p-5 text-sm">
          <strong className="font-medium text-[#ff7a1a]">Couldn't start the 3D scene</strong>
          <p className="mt-2 text-[#9da1a8]">{error}</p>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 sm:p-4">
        <nav aria-label="Machine view" className="pointer-events-auto flex gap-1 rounded-xl border border-white/10 bg-[#191c20]/90 p-1 backdrop-blur">
          {MODES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => {
                setMode(id);
                apiRef.current?.setMode(id);
              }}
              className={`${chip(mode === id)} flex items-center gap-1.5`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <nav aria-label="Camera" className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 text-[11px]">
          <span className="mr-1 tracking-[0.14em] text-[#5f6670]">VIEW</span>
          {CAMERAS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={cam === id}
              onClick={() => apiRef.current?.setCamera(id)}
              className={`rounded px-2 py-1 transition-colors ${cam === id ? 'text-[#f4f1ea] underline decoration-[#ff7a1a] decoration-2 underline-offset-4' : 'text-[#7d838c] hover:text-[#f4f1ea]'}`}
            >
              {label}
            </button>
          ))}
          <span className="mx-1 h-3 w-px bg-white/10" />
          <button
            type="button"
            onClick={() => {
              setPaused(!paused);
              apiRef.current?.setPaused(!paused);
            }}
            aria-label={paused ? 'Resume the machine' : 'Pause the machine'}
            className="rounded p-1 text-[#9aa0a8] hover:text-[#f4f1ea]"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </nav>
      </div>
    </div>
  );
}
