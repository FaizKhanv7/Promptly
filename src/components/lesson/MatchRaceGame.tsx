import { useEffect, useMemo, useState } from 'react';
import { Clock3, RotateCcw, Trophy, Users, UserRound } from 'lucide-react';
import type { Module } from '../../data/modules';
import { commitRotation, getPairs, pickBankForNewAttempt } from '../../lib/gameBanks';
import { mulberry32, seededShuffle, type BankId, type BankRotation } from '../../lib/gameLogic';
import { accountStorageKey } from '../../lib/accountStorage';
import { usePersistentState } from '../../lib/usePersistentState';
import { useGameRoom } from '../../lib/multiplayer';
import RoomSetup from './RoomSetup';

type Tile = { key: string; pairId: string; label: string };
type Room = ReturnType<typeof useGameRoom>;
type Progress = { matched: string[]; selected: string | null; wrong: string[]; startedAt: number | null; finishedMs: number | null };
type SoloAttempt = Progress & { bank: BankId; seed: number; rotation: BankRotation };
const fresh = (): Progress => ({ matched: [], selected: null, wrong: [], startedAt: null, finishedMs: null });
const valid = (x: unknown): x is Progress => {
  if (!x || typeof x !== 'object') return false;
  const p = x as Progress;
  return Array.isArray(p.matched) && (p.selected === null || typeof p.selected === 'string') &&
    Array.isArray(p.wrong) && (p.startedAt === null || typeof p.startedAt === 'number') &&
    (p.finishedMs === null || typeof p.finishedMs === 'number');
};
const seconds = (ms: number) => (ms / 1000).toFixed(1);

export default function MatchRaceGame({ module: mod, complete, onComplete }: { module: Module; complete: boolean; onComplete: () => void }) {
  const room = useGameRoom(`match-${mod.id}`);
  const [mode, setMode] = useState<'choose' | 'solo' | 'multiplayer'>('choose');
  useEffect(() => { if (room.phase !== 'setup') setMode('multiplayer'); }, [room.phase]);
  if (mode === 'choose') return <div className="max-w-3xl rounded-3xl keep-white bg-[#0b2a1a] p-6 text-white shadow-2xl sm:p-9">
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">Match</p>
    <h2 className="mt-2 text-2xl font-semibold">Find every matching pair</h2>
    <p className="mt-2 text-sm text-slate-300">All cards are visible. Pick a term and its definition as fast as you can.</p>
    <div className="mt-7 grid gap-3 sm:grid-cols-2">
      <button type="button" onClick={() => setMode('solo')} className="rounded-2xl border border-emerald-300/25 bg-[#1d4a33] p-6 text-left hover:bg-[#2a5e43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
        <UserRound className="mb-4 h-6 w-6 text-cyan-300" /><span className="block text-lg font-medium">Play solo</span><span className="mt-1 block text-sm text-slate-300">Beat your best time.</span>
      </button>
      <button type="button" onClick={() => setMode('multiplayer')} className="rounded-2xl border border-emerald-300/25 bg-[#1d4a33] p-6 text-left hover:bg-[#2a5e43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
        <Users className="mb-4 h-6 w-6 text-cyan-300" /><span className="block text-lg font-medium">Play with friends</span><span className="mt-1 block text-sm text-slate-300">Share a room code and race to finish.</span>
      </button>
    </div>
  </div>;
  if (mode === 'solo') return <SoloRound mod={mod} complete={complete} onComplete={onComplete} onExit={() => setMode('choose')} />;
  if (room.phase === 'setup' || room.phase === 'lobby' || !room.config || !room.roomCode) return <div>
    {room.phase === 'setup' && <button type="button" onClick={() => setMode('choose')} className="mb-5 text-sm text-sky-300 hover:text-white">← Solo or multiplayer</button>}
    <RoomSetup room={room} title="Multiplayer Match" />
  </div>;
  return <MultiplayerRound key={`${room.roomCode}:${room.round}`} mod={mod} room={room} complete={complete} onComplete={onComplete} onExit={() => { room.leaveRoom(); setMode('choose'); }} />;
}

function SoloRound({ mod, complete, onComplete, onExit }: { mod: Module; complete: boolean; onComplete: () => void; onExit: () => void }) {
  const [attempt, setAttempt] = useState<SoloAttempt>(() => ({ ...fresh(), startedAt: Date.now(), ...pickBankForNewAttempt(mod.id, 'pairs') }));
  const bestKey = accountStorageKey(`promptly-match-best-v1:${mod.id}`);
  const [best, setBest] = useState<number | null>(() => {
    try { const value = localStorage.getItem(bestKey); return value === null ? null : Number(value); } catch { return null; }
  });
  useEffect(() => commitRotation(mod.id, 'pairs', attempt.rotation), [mod.id, attempt.rotation]);
  const finish = (elapsed: number) => {
    if (!complete) onComplete();
    if (best === null || elapsed < best) {
      setBest(elapsed);
      try { localStorage.setItem(bestKey, String(elapsed)); } catch { /* optional best time */ }
    }
  };
  const replay = () => {
    const next = pickBankForNewAttempt(mod.id, 'pairs');
    commitRotation(mod.id, 'pairs', next.rotation);
    setAttempt({ ...fresh(), startedAt: Date.now(), ...next });
  };
  return <Board key={`${attempt.bank}:${attempt.seed}`} mod={mod} bank={attempt.bank} seed={attempt.seed} progress={attempt} setProgress={setAttempt} onFinish={finish} best={best} onReplay={replay} onExit={onExit} />;
}

function MultiplayerRound({ mod, room, complete, onComplete, onExit }: { mod: Module; room: Room; complete: boolean; onComplete: () => void; onExit: () => void }) {
  const config = room.config!;
  const key = accountStorageKey(`promptly-match-v2:${mod.id}:${room.roomCode}:${room.round}:${room.selfId}`);
  const [progress, setProgress] = usePersistentState(key, fresh, valid);
  const pairCount = getPairs(mod, config.bank).length;
  const finished = progress.matched.length === pairCount;
  const reportProgress = room.setSelfProgress;
  useEffect(() => {
    reportProgress(Math.round((progress.matched.length / pairCount) * 100), finished);
    if (finished && !complete) onComplete();
  }, [progress.matched.length, pairCount, finished, reportProgress, complete, onComplete]);
  return <Board mod={mod} bank={config.bank} seed={config.seed} progress={progress} setProgress={setProgress}
    startedAt={room.raceStartedAt} onFinish={() => {}} onExit={onExit} results={room.results} selfId={room.selfId} />;
}

function Board<T extends Progress>({ mod, bank, seed, progress, setProgress, startedAt, onFinish, best, onReplay, onExit, results, selfId }: {
  mod: Module; bank: BankId; seed: number; progress: T; setProgress: React.Dispatch<React.SetStateAction<T>>;
  startedAt?: number | null; onFinish: (elapsed: number) => void; best?: number | null; onReplay?: () => void; onExit: () => void;
  results?: Room['results']; selfId?: string;
}) {
  const pairs = useMemo(() => getPairs(mod, bank), [mod, bank]);
  const board = useMemo(() => seededShuffle(pairs.flatMap((pair): Tile[] => [
    { key: `${pair.id}:term`, pairId: pair.id, label: pair.term },
    { key: `${pair.id}:def`, pairId: pair.id, label: pair.definition },
  ]), mulberry32(seed)), [pairs, seed]);
  const [now, setNow] = useState(Date.now());
  const finished = progress.matched.length === pairs.length;
  const clockStart = startedAt ?? progress.startedAt;
  const elapsed = progress.finishedMs ?? (clockStart ? Math.max(0, now - clockStart) : 0);
  useEffect(() => {
    if (!clockStart || finished) return;
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [clockStart, finished]);
  useEffect(() => {
    if (progress.wrong.length !== 2) return;
    const timer = window.setTimeout(() => setProgress((p) => ({ ...p, wrong: [], selected: null })), 650);
    return () => window.clearTimeout(timer);
  }, [progress.wrong, setProgress]);
  const select = (tile: Tile) => {
    if (finished || progress.wrong.length || progress.matched.includes(tile.pairId) || progress.selected === tile.key) return;
    const start = clockStart ?? Date.now();
    if (!progress.selected) {
      setProgress((p) => ({ ...p, startedAt: p.startedAt ?? start, selected: tile.key }));
      return;
    }
    const first = board.find((item) => item.key === progress.selected);
    if (first?.pairId !== tile.pairId) {
      setProgress((p) => ({ ...p, wrong: [p.selected!, tile.key] }));
      return;
    }
    const matched = [...progress.matched, tile.pairId];
    const finishMs = matched.length === pairs.length ? Date.now() - start : null;
    setProgress((p) => ({ ...p, startedAt: p.startedAt ?? start, matched, selected: null, finishedMs: finishMs }));
    if (finishMs !== null) onFinish(finishMs);
  };
  return <div className="max-w-5xl rounded-3xl keep-white bg-[#0b2a1a] px-4 py-6 text-white shadow-2xl sm:px-8 sm:py-8">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
      <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">Match</p><p className="mt-1 text-sm text-slate-300">Choose a term, then its matching definition.</p></div>
      <div className="flex items-center gap-2 rounded-full bg-[#1d4a33] px-4 py-2 font-mono text-xl font-semibold tabular-nums" aria-label={`Time ${seconds(elapsed)} seconds`}><Clock3 className="h-4 w-4 text-cyan-300" /> {seconds(elapsed)}s</div>
    </div>
    {results && <div className="mt-5 flex flex-wrap gap-2" aria-label="Live standings">{results.map((player, index) =>
      <span key={player.id} className={`rounded-full border px-3 py-1.5 text-xs ${player.id === selfId ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-100' : 'border-white/15 bg-white/5 text-slate-300'}`}>
        {index + 1}. {player.name}{player.id === selfId ? ' (you)' : ''} · {player.finished && player.elapsedMs !== null ? `${seconds(player.elapsedMs)}s` : `${player.progress}%`}
      </span>)}</div>}
    <div className="mt-6 flex flex-wrap items-end justify-between gap-2"><p className="text-sm text-slate-300">{progress.matched.length}/{pairs.length} pairs matched</p>{best !== undefined && best !== null && <p className="text-sm text-cyan-200">Best: {seconds(best)}s</p>}</div>
    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">{board.map((tile) => {
      const matched = progress.matched.includes(tile.pairId);
      const selected = progress.selected === tile.key;
      const wrong = progress.wrong.includes(tile.key);
      return <button key={tile.key} type="button" onClick={() => select(tile)} disabled={matched || finished || progress.wrong.length > 0} aria-pressed={selected}
        className={`min-h-32 rounded-2xl border p-3 text-center text-sm leading-snug transition sm:min-h-40 sm:p-4 sm:text-base lg:min-h-44 lg:text-lg ${matched ? 'border-emerald-300/30 bg-emerald-300/10 text-emerald-100 opacity-60' : wrong ? 'border-rose-300 bg-rose-300/20 text-white' : selected ? 'border-cyan-200 bg-[#8795b6] text-white' : 'border-[#687695] bg-[#1d4a33] text-white hover:bg-[#2a5e43]'} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300`}>{tile.label}</button>;
    })}</div>
    {finished && <div className="mt-7 rounded-2xl border border-cyan-300/25 bg-cyan-300/10 p-5 text-center">
      <Trophy className="mx-auto mb-2 h-7 w-7 text-amber-300" /><h3 className="text-xl font-semibold">All pairs matched!</h3><p className="mt-1 text-sm text-slate-200">Your time: {seconds(elapsed)} seconds</p>
      {results && <p className="mt-2 text-sm text-cyan-100">{results[0]?.finished ? `${results[0].id === selfId ? 'You are' : `${results[0].name} is`} the fastest finisher` : 'Waiting for the other players to finish…'}</p>}
    </div>}
    <div className="mt-6 flex flex-wrap gap-3">{onReplay && <button type="button" onClick={onReplay} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#0b2a1a] hover:bg-slate-200"><RotateCcw className="h-4 w-4" /> Play again</button>}
      <button type="button" onClick={onExit} className="rounded-full border border-white/25 px-5 py-2.5 text-sm text-slate-200 hover:border-white/60 hover:text-white">{results ? 'Leave room' : 'Change mode'}</button></div>
  </div>;
}
