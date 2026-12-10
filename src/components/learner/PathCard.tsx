import { Link } from 'react-router-dom';
import { ArrowRight, Check, Compass, Cpu, Route } from 'lucide-react';
import { MODULES } from '../../data/modules';
import { useProgress } from '../../context/ProgressContext';
import { goalShort, interestLabel, planFor } from '../../lib/learner';
import { useLearner } from '../../lib/useLearner';
import { Avatar } from './LearnerFields';

const titleOf = (id: string) => MODULES.find((m) => m.id === id)?.title ?? id;
const numberOf = (id: string) => MODULES.findIndex((m) => m.id === id) + 1;

/** "Your path": the learner's next module, chosen from their answers. */
export default function PathCard() {
  const learner = useLearner();
  const { moduleProgress } = useProgress();

  if (!learner) {
    return (
      <Link to="/welcome" className="group flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#BBF7D2] bg-[#F0FDF5] p-5 sm:p-6 hover:border-[#1FB85A]">
        <span className="flex items-center gap-3">
          <Route className="h-5 w-5 flex-none text-brand-deep" aria-hidden="true" />
          <span>
            <span className="block font-semibold text-ink">Get your own module order</span>
            <span className="block text-sm text-ink-body">Six quick questions. No account, nothing to sign up for.</span>
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-deep">
          Set up my path <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </Link>
    );
  }

  const plan = planFor(learner, (id) => moduleProgress[id]?.isComplete ?? false);
  return (
    <section aria-labelledby="your-path" className="rounded-3xl border border-edge bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar learner={learner} />
          <div>
            <h2 id="your-path" className="font-semibold text-ink">
              {plan.next ? `${learner.name}, here’s your next step` : `${learner.name}, you’ve finished every module`}
            </h2>
            <p className="text-sm text-ink-body">
              {learner.goal ? `Ordered to help you ${goalShort(learner.goal)}.` : 'Ordered from the basics up.'}{' '}
              <Link to="/profile" className="font-medium text-brand-deep underline underline-offset-2">Change</Link>
            </p>
          </div>
        </div>
        {!plan.next && (
          <Link to="/certificate" className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24]">
            Get your certificate <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
        {plan.next && (
          <Link to={`/modules/${plan.next}`} className="keep-white inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24]">
            Module {numberOf(plan.next)}: {titleOf(plan.next)} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>

      <ol className="mt-5 flex flex-wrap gap-1.5" aria-label="Your module order">
        {plan.order.map((id, i) => {
          const done = moduleProgress[id]?.isComplete;
          const next = id === plan.next;
          return (
            <li key={id}>
              <Link
                to={`/modules/${id}`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  next ? 'border-[#1FB85A] bg-[#F0FDF5] text-[#0F5230]' : done ? 'border-edge text-ink-muted line-through decoration-[#1FB85A]/60' : 'border-edge text-[#3A302A] hover:border-[#1FB85A]/60'
                }`}
              >
                {done ? <Check className="h-3 w-3 text-[#1FB85A]" aria-hidden="true" /> : <span className="text-ink-muted">{i + 1}</span>}
                {titleOf(id)}
              </Link>
            </li>
          );
        })}
      </ol>

      {(plan.spotlight || plan.stretch) && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-edge pt-4 text-sm text-ink-body">
          {plan.spotlight && (
            <p>
              <Compass className="mr-1.5 inline h-4 w-4 text-brand-deep" aria-hidden="true" />
              Into {interestLabel(plan.spotlight.interest).toLowerCase()}? Don’t miss{' '}
              <Link to={`/modules/${plan.spotlight.moduleId}`} className="font-medium text-brand-deep underline underline-offset-2">{titleOf(plan.spotlight.moduleId)}</Link>.
            </p>
          )}
          {plan.stretch && (
            <p>
              <Cpu className="mr-1.5 inline h-4 w-4 text-brand-deep" aria-hidden="true" />
              Already use AI a lot? Try the{' '}
              <Link to="/pro/lab/neural-network" className="font-medium text-brand-deep underline underline-offset-2">neural network lab</Link>.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
