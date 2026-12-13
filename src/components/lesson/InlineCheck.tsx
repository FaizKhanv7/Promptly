import { useMemo, useRef, useState } from 'react';
import { canonicalQuestionId, newSeed, shuffleChoices, mulberry32 } from '../../lib/gameLogic';
import { recordQuestionAnswer } from '../../lib/learningEvents';
import LessonAssist from './LessonAssist';
import { CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import type { InlineQuestion } from '../../data/modules';
import { getSource } from '../../data/sources';

// An ungraded "quick check" embedded mid-article. Immediate feedback,
// with one scored answer each time the check is opened, to help the student notice whether the section
// actually landed before they move on.
export default function InlineCheck({ question, moduleId }: { question: InlineQuestion; moduleId: string }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [seed] = useState(newSeed);
  const answered = useRef(false);
  const shown = useMemo(() => shuffleChoices({
    ...question,
    canonicalId: canonicalQuestionId(moduleId, question.id),
  }, mulberry32(seed)), [moduleId, question, seed]);

  function handleAnswer(index: number) {
    if (answered.current) return;
    answered.current = true;
    recordQuestionAnswer('lesson', moduleId, shown, index);
    setSelected(index);
  }
  const source = question.sourceId ? getSource(question.sourceId) : undefined;

  return (
    <div className="border-l-2 border-sky-400/30 pl-5 my-6">
      <div className="flex items-center gap-2 mb-3 text-sky-300/90 text-xs uppercase tracking-widest">
        <HelpCircle className="w-3.5 h-3.5" />
        Quick check
      </div>
      <p className="text-white text-sm font-normal mb-4">{question.prompt}</p>

      <div className="flex flex-col gap-2">
        {shown.choices.map((choice, i) => {
          const isSelected = selected === i;
          const isCorrect = i === shown.correctIndex;
          const showState = selected !== null;

          return (
            <button
              key={i}
              type="button"
              onClick={() => handleAnswer(i)}
              disabled={showState}
              className={`text-left text-sm px-4 py-2.5 rounded-lg border transition-colors flex items-center gap-2.5 ${
                showState && isCorrect
                  ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                  : showState && isSelected
                    ? 'border-red-400/40 bg-red-400/10 text-red-200'
                    : 'border-white/10 text-white/70 hover:border-white/25 hover:bg-white/5'
              }`}
            >
              {showState && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {showState && isSelected && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
              <span>{choice}</span>
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="text-white/60 text-xs font-light leading-relaxed">{question.explanation}</p>
          <LessonAssist key={selected} moduleId={moduleId} questionId={shown.canonicalId} choiceIndex={shown.choiceOrder[selected]} reviewed={question.explanation} />
          {source && (
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="inline-block mt-2 text-sky-400/80 hover:text-sky-300 text-xs transition-colors"
            >
              Source: {source.title} ({source.publisher})
            </a>
          )}
        </div>
      )}
    </div>
  );
}
