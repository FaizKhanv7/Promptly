import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { shuffleChoices, mulberry32, newSeed } from '../lib/gameLogic';
import {
  Heart,
  Bookmark,
  MessageCircle,
  Share2,
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useProgress } from '../context/ProgressContext';

type QuickQuizQuestion = {
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Data ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */

interface BlastVideo {
  id: number;
  src: string;
  creator: string;
  handle: string;
  title: string;
  avatarColor: string;
  quiz: QuickQuizQuestion[];
}

const BLASTS: BlastVideo[] = [
  {
    id: 1,
    src: '/videos/short1.mp4',
    creator: 'Aria Chen',
    handle: '@ariachen_ai',
    title: 'What is a neural network?',
    avatarColor: '#317F4F',
    quiz: [
      {
        prompt: 'What is a neural network designed to do?',
        choices: ['Follow one fixed rule forever', 'Learn patterns from examples', 'Store every website on the internet'],
        correctIndex: 1,
        explanation: 'Neural networks learn patterns from training examples, then use those patterns to make predictions.',
      },
      {
        prompt: 'What usually improves a neural network during training?',
        choices: ['Feedback on how close its predictions were', 'Changing the screen brightness', 'Adding more app icons'],
        correctIndex: 0,
        explanation: 'Training repeatedly compares predictions with known answers and adjusts the model based on the error.',
      },
    ],
  },
  {
    id: 2,
    src: '/videos/short2.mp4',
    creator: 'Marcus Obi',
    handle: '@marcusobi',
    title: 'How AI learns from data',
    avatarColor: '#6B5B8A',
    quiz: [
      {
        prompt: 'Training data is best described as…',
        choices: ['Examples used to help a model learn patterns', 'A list of model passwords', 'Only the final answer a model gives'],
        correctIndex: 0,
        explanation: 'Training data contains examples from which a model can learn useful statistical patterns.',
      },
      {
        prompt: 'Why does data quality matter?',
        choices: ['Poor data can lead to poor or biased outputs', 'It only changes the color of the app', 'It removes the need to test a model'],
        correctIndex: 0,
        explanation: 'A model reflects patterns in its data, including gaps, mistakes, and bias.',
      },
    ],
  },
  {
    id: 3,
    src: '/videos/short3.mp4',
    creator: 'Lena Park',
    handle: '@lenapark_tech',
    title: 'Bias in AI — a real problem',
    avatarColor: '#A0522D',
    quiz: [
      {
        prompt: 'AI bias can happen when…',
        choices: ['Training data has uneven or unfair patterns', 'A user opens a new browser tab', 'The model uses electricity'],
        correctIndex: 0,
        explanation: 'Uneven representation or historical bias in training data can produce unfair model behavior.',
      },
      {
        prompt: 'A useful way to check for AI bias is to…',
        choices: ['Test results across different groups and contexts', 'Assume every output is neutral', 'Only test the easiest cases'],
        correctIndex: 0,
        explanation: 'Testing across relevant groups helps uncover performance differences that one average score can hide.',
      },
    ],
  },
  {
    id: 4,
    src: '/videos/short5.mp4',
    creator: 'Dev Anand',
    handle: '@devanand_edu',
    title: 'Prompt engineering 101',
    avatarColor: '#278F4F',
    quiz: [
      {
        prompt: 'A strong AI prompt usually includes…',
        choices: ['A clear goal and useful context', 'Only one vague word', 'A random collection of emojis'],
        correctIndex: 0,
        explanation: 'Clear goals, context, and constraints give an AI system a better chance to provide a useful response.',
      },
      {
        prompt: 'If an AI response misses the mark, a good next step is to…',
        choices: ['Refine the prompt with clearer details', 'Treat the first answer as permanently final', 'Delete all your source material'],
        correctIndex: 0,
        explanation: 'Iterating with clearer constraints or examples is often the most effective way to improve a response.',
      },
    ],
  },
  {
    id: 5,
    src: '/videos/ai-fundamentals.mp4',
    creator: 'Sofia Reyes',
    handle: '@sofiareyes',
    title: 'AI fundamentals every student needs',
    avatarColor: '#B85C38',
    quiz: [
      {
        prompt: 'Generative AI is mainly used to…',
        choices: ['Create new content such as text or images', 'Guarantee that every claim is true', 'Replace the need for human judgment'],
        correctIndex: 0,
        explanation: 'Generative AI creates outputs based on patterns it learned, but its work still needs human review.',
      },
      {
        prompt: 'What is a responsible habit when using AI?',
        choices: ['Verify important information with reliable sources', 'Copy every answer without reading it', 'Share private information in every prompt'],
        correctIndex: 0,
        explanation: 'AI can make mistakes, so important facts and decisions should always be checked against reliable sources.',
      },
    ],
  },
];

/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Quiz Drawer ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */

function QuizDrawer({
  open,
  onClose,
  blast,
}: {
  open: boolean;
  onClose: () => void;
  blast: BlastVideo;
}) {
  const { awardXp } = useProgress();
  const [index, setIndex] = useState(0);
  const [attemptSeed, setAttemptSeed] = useState(() => newSeed());
  const questions = useMemo(() => {
    const rand = mulberry32(attemptSeed);
    return blast.quiz.map((question) => shuffleChoices(question, rand));
  }, [blast, attemptSeed]);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<{ score: number; passed: boolean; awarded: boolean } | null>(null);
  const question = questions[index];
  const isLast = index === blast.quiz.length - 1;

  useEffect(() => {
    if (!open) return;
    setAttemptSeed(newSeed());
    setIndex(0);
    setSelected(null);
    setScore(0);
    setResult(null);
  }, [open, blast.id]);

  const chooseAnswer = (choiceIndex: number) => {
    if (selected !== null || result) return;
    setSelected(choiceIndex);
    if (choiceIndex === question.correctIndex) setScore((current) => current + 1);
  };

  const nextQuestion = () => {
    if (!isLast) {
      setIndex((current) => current + 1);
      setSelected(null);
      return;
    }

    const finalScore = score;
    const passed = finalScore === blast.quiz.length;
    const awarded = passed && awardXp(`blast-quiz-${blast.id}`, 10, 'Blast quiz complete');
    setResult({ score: finalScore, passed, awarded });
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto z-50 bg-[#FFFFFF] rounded-t-3xl shadow-2xl max-h-[75vh] overflow-y-auto border-t border-[#E5E7EB]"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1 cursor-pointer" onClick={onClose}>
              <div className="w-12 h-1.5 rounded-full bg-[#E5E7EB]" />
            </div>

            <div className="px-6 pt-3 pb-10">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-[#241C18] font-bold text-xl">Quick Quiz</h3>
                <button
                  onClick={onClose}
                  className="text-xs px-3 py-1 rounded-full bg-[#E5E7EB] text-[#63564A] hover:bg-[#D1D5DB] transition-colors"
                >
                  Close
                </button>
              </div>
              <p className="text-[#8C7A64] text-sm mb-6">
                Based on: <span className="font-medium text-[#317F4F]">{blast.title}</span>
              </p>

              {result ? (
                <div className="rounded-2xl border border-[#B7E8CA] bg-[#E9FDF1] p-6 text-center">
                  <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${result.passed ? 'bg-[#C4F8D8] text-[#317F4F]' : 'bg-[#F7E5DF] text-[#B4563D]'}`}>
                    {result.passed ? <Check className="h-7 w-7" strokeWidth={3} /> : <MessageCircle className="h-7 w-7" />}
                  </div>
                  <p className="mt-4 text-xl font-bold text-[#241C18]">{result.score}/{blast.quiz.length} correct</p>
                  <p className="mt-2 text-sm text-[#63564A]">
                    {result.passed
                      ? result.awarded
                        ? 'Perfect! You earned 10 XP.'
                        : 'Perfect! You already earned this Blast’s XP reward.'
                      : 'Review the Blast and try again for the XP reward.'}
                  </p>
                  <button
                    type="button"
                    onClick={result.passed ? onClose : () => {
                      setIndex(0);
                      setSelected(null);
                      setScore(0);
                      setResult(null);
                    }}
                    className="mt-5 rounded-full bg-[#0D6E32] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0A5727]"
                  >
                    {result.passed ? 'Back to Blasts' : 'Try again'}
                  </button>
                </div>
              ) : (
                <div>
                  <div className="mb-5 flex gap-1.5">
                    {blast.quiz.map((_, questionIndex) => (
                      <span
                        key={questionIndex}
                        className={`h-1.5 flex-1 rounded-full ${questionIndex <= index ? 'bg-[#25D468]' : 'bg-[#E5E7EB]'}`}
                      />
                    ))}
                  </div>
                  <p className="mb-5 text-lg font-semibold leading-snug text-[#241C18]">{question.prompt}</p>
                  <div className="flex flex-col gap-2">
                    {question.choices.map((choice, choiceIndex) => {
                      const hasAnswered = selected !== null;
                      const isCorrect = choiceIndex === question.correctIndex;
                      const isSelected = choiceIndex === selected;
                      return (
                        <button
                          key={choice}
                          type="button"
                          disabled={hasAnswered}
                          onClick={() => chooseAnswer(choiceIndex)}
                          className={`rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                            hasAnswered && isCorrect
                              ? 'border-[#2ED36D] bg-[#D8FBE5] text-[#0D6E32]'
                              : hasAnswered && isSelected
                                ? 'border-[#D98972] bg-[#FBEAE5] text-[#8A3B2D]'
                                : 'border-[#E5E7EB] bg-white text-[#4C4035] hover:border-[#6DBF8C] hover:bg-[#EFFDF4]'
                          }`}
                        >
                          {choice}
                        </button>
                      );
                    })}
                  </div>
                  {selected !== null && (
                    <div className="mt-5 border-t border-[#E5E7EB] pt-4">
                      <p className="text-xs leading-relaxed text-[#75685B]">{question.explanation}</p>
                      <button
                        type="button"
                        onClick={nextQuestion}
                        className="mt-4 rounded-full bg-[#0D6E32] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0A5727]"
                      >
                        {isLast ? 'Finish quiz' : 'Next question'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Action Button Component ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */

function ActionButton({
  icon,
  label,
  active,
  activeColor,
  onClick,
}: {
  icon: React.ReactNode;
  label: string | number;
  active?: boolean;
  activeColor?: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 group focus:outline-none select-none"
    >
      <motion.div
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.88 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        className="w-12 h-12 rounded-full flex items-center justify-center bg-[#F3F4F6]/90 hover:bg-[#DEFBE9] text-[#241C18] border border-[#E5E7EB] shadow-md transition-colors"
        style={
          active
            ? {
                backgroundColor: activeColor ? `${activeColor}22` : '#4E704022',
                borderColor: activeColor || '#317F4F',
                color: activeColor || '#317F4F',
              }
            : undefined
        }
      >
        {icon}
      </motion.div>
      <span className="text-xs font-medium text-[#63564A] group-hover:text-[#241C18] transition-colors">
        {label}
      </span>
    </button>
  );
}

/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Single Vertical Video Card (YouTube Shorts style) ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */

function BlastPlayerCard({
  blast,
  isActive,
  onNext,
  onPrev,
  canNext,
  canPrev,
}: {
  blast: BlastVideo;
  isActive: boolean;
  onNext: () => void;
  onPrev: () => void;
  canNext: boolean;
  canPrev: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  // Random static counts
  const [likeCount, setLikeCount] = useState(140 + blast.id * 37);
  const [saveCount, setSaveCount] = useState(24 + blast.id * 8);

  // Play/pause based on active slide
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.currentTime = 0;
      const playPromise = v.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }, [isActive]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (v && v.duration) {
      setProgress((v.currentTime / v.duration) * 100);
    }
  };

  const toggleLike = () => {
    setLiked((p) => !p);
    setLikeCount((c) => (liked ? c - 1 : c + 1));
  };

  const toggleSave = () => {
    setSaved((p) => !p);
    setSaveCount((c) => (saved ? c - 1 : c + 1));
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <div className="flex items-center justify-center gap-4 sm:gap-6 w-full max-w-4xl mx-auto px-4">
        {/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Centered Rounded Vertical Video Card ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */}
        <div
          className="relative w-[340px] sm:w-[380px] md:w-[410px] aspect-[9/16] max-h-[calc(100vh-140px)] rounded-3xl overflow-hidden bg-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 flex-shrink-0 select-none group keep-white"
          onClick={togglePlay}
        >
          {/* Video */}
          <video
            ref={videoRef}
            src={blast.src}
            className="w-full h-full object-cover cursor-pointer"
            loop
            playsInline
            muted={muted}
            onTimeUpdate={handleTimeUpdate}
            preload="metadata"
          />

          {/* Dark gradient overlays ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stronger top scrim so controls are always legible */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/50 pointer-events-none" />

          {/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Top video controls overlay ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */}
          <div
            className="absolute top-4 inset-x-4 z-20 flex items-center justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Play/Pause indicator button */}
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:text-white/70 transition-colors"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            {/* Mute button */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMuted((m) => !m)}
                className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:text-white/70 transition-colors"
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Bottom Overlay: Profile, Handle, Subscribe, Title ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */}
          <div
            className="absolute bottom-3 inset-x-4 z-20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Creator Row */}
            <div className="flex items-center gap-2.5 mb-2.5">
              {/* Profile Avatar */}
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-md border-2 border-white/60"
                style={{ backgroundColor: blast.avatarColor }}
              >
                {blast.creator[0]}
              </div>

              {/* Name & Handle */}
              <div className="flex-1 min-w-0">
                <span className="text-white text-xs sm:text-sm font-semibold leading-none drop-shadow block truncate">
                  {blast.handle}
                </span>
              </div>

              {/* Subscribe button */}
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => setSubscribed((s) => !s)}
                className="flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-all duration-200"
                style={
                  subscribed
                    ? {
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        color: 'rgba(255,255,255,0.85)',
                        border: '1px solid rgba(255,255,255,0.3)',
                      }
                    : {
                        backgroundColor: '#FFFFFF',
                        color: '#241C18',
                      }
                }
              >
                {subscribed ? 'Subscribed' : 'Subscribe'}
              </motion.button>
            </div>

            {/* Video Title */}
            <p className="text-white text-sm font-semibold leading-snug drop-shadow-md line-clamp-2 pr-2">
              {blast.title}
            </p>
          </div>

          {/* Playback progress bar */}
          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
            <div
              className="h-full bg-[#84F1AE] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ YouTube-Style Action Column on the Right ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */}
        <div className="flex flex-col items-center gap-4 flex-shrink-0">
          {/* Like */}
          <ActionButton
            icon={
              <Heart
                className="w-5 h-5"
                fill={liked ? 'currentColor' : 'none'}
                strokeWidth={liked ? 0 : 2}
              />
            }
            label={likeCount}
            active={liked}
            activeColor="#EF4444"
            onClick={toggleLike}
          />

          {/* Quiz (Comment style) */}
          <ActionButton
            icon={<MessageCircle className="w-5 h-5" strokeWidth={2} />}
            label="Quiz"
            onClick={() => setQuizOpen(true)}
          />

          {/* Save / Bookmark */}
          <ActionButton
            icon={
              <Bookmark
                className="w-5 h-5"
                fill={saved ? 'currentColor' : 'none'}
                strokeWidth={saved ? 0 : 2}
              />
            }
            label={saveCount}
            active={saved}
            activeColor="#317F4F"
            onClick={toggleSave}
          />

          {/* Share */}
          <ActionButton
            icon={copied ? <Check className="w-5 h-5 text-[#317F4F]" /> : <Share2 className="w-5 h-5" strokeWidth={2} />}
            label={copied ? 'Copied!' : 'Share'}
            onClick={handleShare}
          />

          {/* Navigation Up / Down buttons */}
          <div className="flex flex-col gap-2 pt-2 border-t border-[#E5E7EB]/80">
            <button
              onClick={onPrev}
              disabled={!canPrev}
              aria-label="Previous video"
              className={`w-10 h-10 rounded-full flex items-center justify-center border border-[#E5E7EB] transition-all ${
                canPrev
                  ? 'bg-[#FFFFFF] hover:bg-[#E5E7EB] text-[#241C18] shadow-sm cursor-pointer'
                  : 'bg-[#FFFFFF]/40 text-[#A0917F]/40 cursor-not-allowed border-transparent'
              }`}
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              onClick={onNext}
              disabled={!canNext}
              aria-label="Next video"
              className={`w-10 h-10 rounded-full flex items-center justify-center border border-[#E5E7EB] transition-all ${
                canNext
                  ? 'bg-[#FFFFFF] hover:bg-[#E5E7EB] text-[#241C18] shadow-sm cursor-pointer'
                  : 'bg-[#FFFFFF]/40 text-[#A0917F]/40 cursor-not-allowed border-transparent'
              }`}
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <QuizDrawer
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        blast={blast}
      />
    </>
  );
}

/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Main Blasts Page ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */

export default function Blasts() {
  const [current, setCurrent] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const touchStartY = useRef<number | null>(null);
  const isScrolling = useRef(false);
  const previousCurrent = useRef(current);

  // Scroll the active slide into view whenever current changes
  useEffect(() => {
    const el = slideRefs.current[current];
    if (!el) return;
    const wrapped =
      (previousCurrent.current === BLASTS.length - 1 && current === 0) ||
      (previousCurrent.current === 0 && current === BLASTS.length - 1);
    el.scrollIntoView({ behavior: wrapped ? 'auto' : 'smooth', block: 'start' });
    previousCurrent.current = current;
  }, [current]);

  const goNext = useCallback(() => {
    if (isScrolling.current) return;
    isScrolling.current = true;
    setCurrent((c) => (c + 1) % BLASTS.length);
    setTimeout(() => { isScrolling.current = false; }, 600);
  }, []);

  const goPrev = useCallback(() => {
    if (isScrolling.current) return;
    isScrolling.current = true;
    setCurrent((c) => (c - 1 + BLASTS.length) % BLASTS.length);
    setTimeout(() => { isScrolling.current = false; }, 600);
  }, []);

  // Wheel scrolling ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â accumulate delta then snap
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let accum = 0;
    const THRESHOLD = 65;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      accum += e.deltaY;
      if (accum > THRESHOLD) {
        accum = 0;
        goNext();
      } else if (accum < -THRESHOLD) {
        accum = 0;
        goPrev();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [goNext, goPrev]);

  // Touch swiping
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const delta = touchStartY.current - e.changedTouches[0].clientY;
    if (delta > 50) goNext();
    else if (delta < -50) goPrev();
    touchStartY.current = null;
  };

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  return (
    <div
      ref={scrollRef}
      className="h-screen overflow-y-scroll select-none bg-[#FFFFFF] blasts-scroll"
      style={{ scrollSnapType: 'y mandatory', scrollbarWidth: 'none' }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Hide scrollbar in webkit */}
      <style>{`.blasts-scroll::-webkit-scrollbar { display: none; }`}</style>

      {BLASTS.map((blast, i) => (
        <div
          key={blast.id}
          ref={(el) => { slideRefs.current[i] = el; }}
          className="h-screen flex flex-col items-center justify-center pt-20 pb-6"
          style={{ scrollSnapAlign: 'start' }}
        >
          <BlastPlayerCard
            blast={blast}
            isActive={i === current}
            onNext={goNext}
            onPrev={goPrev}
            canNext
            canPrev
          />
        </div>
      ))}
    </div>
  );
}
