import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MODULES, STEP_LABELS, STEP_ORDER, type StepId } from '../../data/modules';
import { useProgress } from '../../context/ProgressContext';
import { accountStorageKey } from '../../lib/accountStorage';
import { planFor } from '../../lib/learner';
import { weekDays, useStudyDays } from '../../lib/studyDays';
import { useLearner } from '../../lib/useLearner';
import { Avatar } from './LearnerFields';

function lastLesson(): { moduleId: string; step: StepId } | null {
  try {
    const v = JSON.parse(localStorage.getItem(accountStorageKey('promptly-last-lesson')) || 'null');
    return v && MODULES.some((m) => m.id === v.moduleId) && STEP_ORDER.includes(v.step) ? v : null;
  } catch {
    return null;
  }
}

/** The home page greeting for a returning learner, with one click back into the course. */
export default function WelcomeBack() {
  const learner = useLearner();
  const { moduleProgress, isStepComplete } = useProgress();
  const studied = useStudyDays();
  if (!learner) return null;

  const last = lastLesson();
  const resumable = last && !moduleProgress[last.moduleId]?.isComplete ? last : null;
  const next = planFor(learner, (id) => moduleProgress[id]?.isComplete ?? false).next;
  const moduleId = resumable?.moduleId ?? next;
  const step = resumable?.step ?? (moduleId ? STEP_ORDER.find((s) => !isStepComplete(moduleId, s)) : undefined);
  const title = MODULES.find((m) => m.id === moduleId)?.title;
  const thisWeek = weekDays().filter((d) => studied.has(d)).length;

  return (
    <div className="inline-flex max-w-full flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-[#E7EBE8] bg-white/90 py-2.5 pl-2.5 pr-3 shadow-sm backdrop-blur">
      <span className="flex items-center gap-3">
        <Avatar learner={learner} />
        <span>
          <span className="block text-sm font-semibold text-[#241C18]">Welcome back, {learner.name}</span>
          <span className="block text-xs text-[#5B4F45]">
            {learner.weeklyGoal ? `${thisWeek} of ${learner.weeklyGoal} study days this week` : `${thisWeek} study ${thisWeek === 1 ? 'day' : 'days'} this week`}
          </span>
        </span>
      </span>
      {moduleId && title ? (
        <Link to={`/modules/${moduleId}${step && step !== 'article' ? `?step=${step}` : ''}`} className="keep-white inline-flex min-w-0 items-center gap-2 rounded-full bg-[#241814] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3D2C24]">
          <span className="truncate">{resumable ? 'Continue' : 'Start'}: {title}{step ? ` · ${STEP_LABELS[step]}` : ''}</span>
          <ArrowRight className="h-4 w-4 flex-none" aria-hidden="true" />
        </Link>
      ) : (
        <Link to="/certificate" className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3D2C24]">
          Get your certificate <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
