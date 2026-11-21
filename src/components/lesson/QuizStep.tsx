import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Lock, Trophy, RotateCw } from 'lucide-react';
import type { Module } from '../../data/modules';
import type { QuizAttempt } from '../../context/ProgressContext';
import { getSource } from '../../data/sources';
import { accountStorageKey } from '../../lib/accountStorage';
import { buildQuestionAttempt, type BankId, type BankRotation } from '../../lib/gameLogic';
import { commitRotation, getQuestions, pickBankForNewAttempt } from '../../lib/gameBanks';
import { usePersistentState } from '../../lib/usePersistentState';
import { recordLearning } from '../../lib/learningEvents';
import PipTutor from './PipTutor';
import LessonAssist from './LessonAssist';

export type QuizResponse = { questionId: string; selectedIndex: number; isCorrect: boolean };
type QuizState = {
  seed: number; bank: BankId; rotation: BankRotation; mode: 'summary' | 'active'; index: number; selected: number | null;
  score: number; responses: QuizResponse[]; result: { score: number; total: number; passed: boolean } | null;
};
const valid = (x: unknown): x is QuizState => !!x && typeof x === 'object' && typeof (x as QuizState).seed === 'number' && ['A', 'B', 'C'].includes((x as QuizState).bank) && typeof (x as QuizState).index === 'number' && Array.isArray((x as QuizState).responses);
type Props = { module: Module; passingScore: number; unlocked: boolean; bestAttempt: QuizAttempt | undefined; onSubmit: (score: number, total: number, responses: QuizResponse[]) => boolean };

export default function QuizStep({ module: mod, passingScore, unlocked, bestAttempt, onSubmit }: Props) {
  const fresh = (): QuizState => ({ ...pickBankForNewAttempt(mod.id, 'mc'), mode: bestAttempt?.passed ? 'summary' : 'active', index: 0, selected: null, score: 0, responses: [], result: null });
  const key = accountStorageKey(`promptly-quiz-v2:${mod.id}`);
  const [state, setState, reset] = usePersistentState(key, fresh, valid);
  useEffect(() => commitRotation(mod.id, 'mc', state.rotation), [mod.id, state.rotation]);
  const questions = useMemo(() => getQuestions(mod, state.bank), [mod, state.bank]);
  const order = useMemo(() => buildQuestionAttempt(questions, state.seed), [questions, state.seed]);
  const index = Math.min(state.index, Math.max(0, order.length - 1));
  const question = order[index];
  const isLast = index === order.length - 1;
  const source = question?.sourceId ? getSource(question.sourceId) : undefined;

  if (!unlocked) return <div className="max-w-xl border-t border-white/10 pt-8 text-center">
    <Lock className="w-8 h-8 text-white/20 mx-auto mb-4" strokeWidth={1.25} />
    <p className="text-white text-base font-normal mb-2">Quiz locked</p>
    <p className="text-white/50 text-sm font-light leading-relaxed">Complete the article, flashcards, video, and mini-game first to unlock this module’s mastery quiz.</p>
  </div>;

  const startQuiz = () => reset({ ...pickBankForNewAttempt(mod.id, 'mc'), mode: 'active', index: 0, selected: null, score: 0, responses: [], result: null });
  const handleCheck = (choiceIndex: number) => {
    if (state.selected !== null) return;
    recordLearning({ source: 'quiz', concept: mod.id, activity: question.id, correct: choiceIndex === question.correctIndex });
    const correct = choiceIndex === question.correctIndex;
    const original = questions.find((q) => q.id === question.id);
    const originalIndex = original?.choices.indexOf(question.choices[choiceIndex]) ?? -1;
    setState((s) => ({ ...s, selected: choiceIndex, score: s.score + (correct ? 1 : 0),
      responses: [...s.responses, { questionId: question.id, selectedIndex: originalIndex, isCorrect: correct }] }));
  };
  const handleNext = () => {
    if (state.selected === null) return;
    if (!isLast) { setState((s) => ({ ...s, index: s.index + 1, selected: null })); return; }
    const passed = onSubmit(state.score, order.length, state.responses);
    setState((s) => ({ ...s, result: { score: s.score, total: order.length, passed }, mode: 'summary' }));
  };

  if (state.mode === 'summary') {
    const shown = state.result ?? (bestAttempt ? { score: bestAttempt.score, total: bestAttempt.total, passed: bestAttempt.passed } : null);
    return <div className="max-w-xl"><div className="border-t border-white/10 pt-8 text-center">
      {shown?.passed ? <Trophy className="w-9 h-9 text-amber-300 mx-auto mb-4" strokeWidth={1.25} /> : <RotateCw className="w-9 h-9 text-white/25 mx-auto mb-4" strokeWidth={1.25} />}
      <p className="text-white/40 text-xs uppercase tracking-widest mb-2">{shown?.passed ? 'Mastery achieved' : 'Not quite there yet'}</p>
      <p className="text-white text-3xl font-light mb-1">{shown?.score}/{shown?.total}</p>
      <p className="text-white/50 text-sm mb-6">{shown?.passed ? 'You passed this module’s quiz. Nice work.' : `You need ${Math.ceil(passingScore * order.length)}/${order.length} to pass. Review and try again.`}</p>
      <button type="button" onClick={startQuiz} className="inline-flex items-center gap-2 text-sm px-5 py-2.5 rounded-full bg-white text-black hover:bg-white/90"><RotateCw className="w-4 h-4" />{shown?.passed ? 'Retake quiz' : 'Try again'}</button>
    </div></div>;
  }

  // Pip gets the question as this learner sees it, and their pick (if any) in that same order.
  const pickedOriginal = state.selected === null ? undefined : state.selected;
  return <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,36rem)_minmax(0,22rem)] lg:items-start">
    <div className="max-w-xl">
    <p className="mb-3 text-sm text-sky-200">Pass this quiz with at least {Math.ceil(passingScore * order.length)} of {order.length} correct.</p>
    <div className="flex items-center gap-1.5 mb-6">{order.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < index ? 'bg-sky-400' : i === index ? 'bg-sky-300/60' : 'bg-white/10'}`} />)}</div>
    <AnimatePresence mode="wait"><motion.div key={question.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
      <p className="text-white/40 text-xs mb-2">Question {index + 1} of {order.length}</p>
      <p className="text-white text-lg font-normal mb-6 leading-snug">{question.prompt}</p>
      <div className="flex flex-col gap-2">{question.choices.map((choice, i) => {
        const isCorrect = i === question.correctIndex;
        const isChosen = state.selected === i;
        const showState = state.selected !== null;
        return <button key={i} type="button" onClick={() => handleCheck(i)} disabled={showState} className={`text-left text-sm px-4 py-3 rounded-lg border transition-colors flex items-center gap-2.5 ${showState && isCorrect ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' : showState && isChosen ? 'border-red-400/40 bg-red-400/10 text-red-200' : 'border-white/10 text-white/70 hover:border-white/25 hover:bg-white/5 disabled:hover:bg-transparent'}`}>
          {showState && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}{showState && isChosen && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}<span>{choice}</span>
        </button>;
      })}</div>
      {state.selected !== null && <div className="mt-5 pt-5 border-t border-white/10">
        <p className="text-white/60 text-xs font-light leading-relaxed">{question.explanation}</p>
        <LessonAssist key={question.id} moduleId={mod.id} questionId={question.id} choiceIndex={state.selected} reviewed={question.explanation} />
        {source && <a href={source.url} target="_blank" rel="noreferrer" className="inline-block mt-2 text-sky-400/80 hover:text-sky-300 text-xs transition-colors">Source: {source.title}</a>}
        <div className="flex justify-end mt-6"><button type="button" onClick={handleNext} className="inline-flex items-center gap-2 bg-white text-black text-sm px-5 py-2 rounded-full hover:bg-white/90">{isLast ? 'Finish quiz' : 'Next question'}</button></div>
      </div>}
    </motion.div></AnimatePresence>
    </div>
    <div className="lg:sticky lg:top-24 lg:h-[560px]">
      <PipTutor key={question.id} moduleId={mod.id} questionId={question.id} question={{ prompt: question.prompt, choices: question.choices }} choiceIndex={pickedOriginal} />
    </div>
  </div>;
}
