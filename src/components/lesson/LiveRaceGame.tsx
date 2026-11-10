import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, CheckCircle2, XCircle, Trophy } from 'lucide-react';
import type { Module } from '../../data/modules';
import { getQuestions } from '../../lib/gameBanks';
import { buildQuestionAttempt } from '../../lib/gameLogic';
import { accountStorageKey } from '../../lib/accountStorage';
import { usePersistentState } from '../../lib/usePersistentState';
import { useGameRoom } from '../../lib/multiplayer';
import RoomSetup from './RoomSetup';
import RacerTrack from './RacerTrack';

type Room = ReturnType<typeof useGameRoom>;
type Progress = { index: number; streak: number; best: number; selected: number | null; reported: boolean };
const fresh = (): Progress => ({ index: 0, streak: 0, best: 0, selected: null, reported: false });
const valid = (x: unknown): x is Progress => !!x && typeof x === 'object' && typeof (x as Progress).index === 'number' && typeof (x as Progress).streak === 'number';

/** Every player receives the host's bank and seed, so the same questions and choices appear in the same order. */
export default function LiveRaceGame({ module: mod, complete, onComplete }: { module: Module; complete: boolean; onComplete: () => void }) {
  const room = useGameRoom(`live-${mod.id}`);
  if (room.phase === 'setup' || room.phase === 'lobby' || !room.config || !room.roomCode) {
    return <RoomSetup room={room} title="Live Trivia Race" />;
  }
  return <Round key={`${room.roomCode}:${room.round}`} mod={mod} room={room} complete={complete} onComplete={onComplete} />;
}

function Round({ mod, room, complete, onComplete }: { mod: Module; room: Room; complete: boolean; onComplete: () => void }) {
  const config = room.config!;
  const order = useMemo(() => buildQuestionAttempt(getQuestions(mod, config.bank), config.seed), [mod, config.bank, config.seed]);
  const target = order.length;
  const key = accountStorageKey(`promptly-live-v1:${mod.id}:${room.roomCode}:${room.round}:${room.selfId}`);
  const [progress, setProgress] = usePersistentState(key, fresh, valid);
  const question = order[progress.index % target];
  const selfFinished = room.racers.find((r) => r.id === room.selfId)?.finished || progress.reported;
  const winner = room.results.find((r) => r.finished);
  const reportProgress = room.setSelfProgress;

  useEffect(() => {
    if (progress.selected === null || progress.reported) return;
    const id = window.setTimeout(() => {
      const correct = progress.selected === question.correctIndex;
      if (correct) {
        const streak = progress.streak + 1;
        const finished = streak >= target;
        reportProgress(Math.round((streak / target) * 100), finished);
        if (finished && !complete) onComplete();
        setProgress((p) => ({ ...p, index: finished ? p.index : p.index + 1, streak, best: Math.max(p.best, streak), selected: null, reported: finished }));
      } else {
        reportProgress(0);
        setProgress((p) => ({ ...p, index: 0, streak: 0, selected: null }));
      }
    }, 700);
    return () => window.clearTimeout(id);
  }, [progress.selected, progress.streak, progress.reported, question.correctIndex, target, reportProgress, complete, onComplete, setProgress]);

  const handleAnswer = (choiceIndex: number) => {
    if (progress.selected !== null || selfFinished) return;
    setProgress((p) => ({ ...p, selected: choiceIndex }));
  };

  return (
    <div className="max-w-xl">
      <div className="pb-6 mb-6 border-b border-white/10">
        <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Live standings</p>
        <RacerTrack racers={room.racers} selfId={room.selfId} />
      </div>
      {selfFinished ? (
        <div className="border-t border-white/10 pt-8 text-center">
          <Trophy className="w-9 h-9 text-amber-300 mx-auto mb-4" strokeWidth={1.25} />
          <p className="text-white text-lg font-normal mb-1">
            {winner?.id === room.selfId ? 'You won the race!' : winner ? `${winner.name} finished first` : 'You finished the streak!'}
          </p>
          <p className="text-white/50 text-sm mb-6">Best streak this round: {progress.best}</p>
          <button type="button" onClick={room.leaveRoom} className="text-sm px-5 py-2.5 rounded-full border border-white/15 text-white/70 hover:text-white hover:border-white/30 transition-colors">Leave room</button>
        </div>
      ) : (
        <div className="border-t border-white/10 pt-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-white/40 text-xs">Streak toward {target} in a row</p>
            {progress.streak > 0 && <span className="inline-flex items-center gap-1 text-amber-300/80 text-xs"><Flame className="w-3.5 h-3.5" />{progress.streak}</span>}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={`${progress.index}-${progress.streak}`} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
              <p className="text-white text-base font-normal mb-5 leading-snug">{question.prompt}</p>
              <div className="flex flex-col gap-2">
                {question.choices.map((choice, i) => {
                  const isCorrect = i === question.correctIndex;
                  const isChosen = progress.selected === i;
                  const showState = progress.selected !== null;
                  return <button key={i} type="button" onClick={() => handleAnswer(i)} disabled={showState} className={`text-left text-sm px-4 py-2.5 rounded-lg border transition-colors flex items-center gap-2 ${showState && isCorrect ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' : showState && isChosen ? 'border-red-400/40 bg-red-400/10 text-red-200' : 'border-white/10 text-white/70 hover:border-white/25 hover:bg-white/5 disabled:hover:bg-transparent'}`}>
                    {showState && isCorrect && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}{showState && isChosen && !isCorrect && <XCircle className="w-3.5 h-3.5 shrink-0" />}{choice}
                  </button>;
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
