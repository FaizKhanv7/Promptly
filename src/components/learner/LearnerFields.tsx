import { Check } from 'lucide-react';
import {
  EXPERIENCE,
  GOALS,
  GRADES,
  INTERESTS,
  LEARNER_BLOBS,
  LEARNER_COLORS,
  LEARNER_ICONS,
  PIP_AVATARS,
  MAX_INTERESTS,
  STYLES,
  MAX_NAME,
  ROLES,
  SUBJECTS,
  TEACHER_GOALS,
  type Learner,
} from '../../lib/learner';
import BlobAvatar from '../BlobAvatar';

// The questions behind a learner profile, shared by /welcome (one at a time)
// and /profile (all together).

type FieldProps = { learner: Learner; onChange: (patch: Partial<Learner>) => void };

const chip = (on: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
    on ? 'border-[#1FB85A] bg-[#F0FDF5] text-[#0F5230]' : 'border-edge bg-white text-[#3A302A] hover:border-[#1FB85A]/60'
  }`;

const card = (on: boolean) =>
  `flex w-full flex-col items-start rounded-xl border p-4 text-left transition-colors ${
    on ? 'border-[#1FB85A] bg-[#F0FDF5]' : 'border-edge bg-white hover:border-[#1FB85A]/60'
  }`;

export function Avatar({ learner, size = 'md' }: { learner: Pick<Learner, 'name' | 'color'> & { icon?: Learner['icon']; blob?: Learner['blob'] }; size?: 'sm' | 'md' | 'lg' | 'pick' }) {
  const box = size === 'sm' ? 'h-7 w-7 text-xs' : size === 'lg' ? 'h-16 w-16 text-2xl' : size === 'pick' ? 'h-14 w-14 text-xl' : 'h-10 w-10 text-base';
  if (learner.blob) return <BlobAvatar name={learner.blob} className={box} />;
  const pip = learner.icon && learner.icon !== 'letter' ? PIP_AVATARS[learner.icon] : null;
  if (pip) {
    // Pip is pale green, so it sits on a light disc ringed in the learner's colour.
    return (
      <span
        aria-hidden="true"
        className={`keep-white flex flex-none items-center justify-center overflow-hidden rounded-full bg-[#FFFDF8] ${box}`}
        style={{ boxShadow: `inset 0 0 0 ${size === 'sm' ? 2 : 2.5}px ${learner.color}` }}
      >
        <img src={pip.src} alt="" draggable={false} className="h-[86%] w-[86%] select-none object-contain" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={`keep-white flex flex-none items-center justify-center rounded-full font-semibold text-white ${box}`} style={{ backgroundColor: learner.color }}>
      {learner.name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

export function NameField({ learner, onChange, autoFocus }: FieldProps & { autoFocus?: boolean }) {
  return (
    <div>
      <label htmlFor="learner-name" className="text-sm font-semibold text-ink">Your name or a nickname</label>
      <div className="mt-2 flex items-center gap-3">
        <Avatar learner={learner} />
        <input
          id="learner-name"
          value={learner.name}
          maxLength={MAX_NAME}
          autoComplete="nickname"
          autoFocus={autoFocus}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder={learner.role === 'teacher' ? 'e.g. Ms. Rivera' : 'e.g. Sam'}
          className="w-full max-w-xs rounded-xl border border-edge bg-white px-4 py-2.5 text-base text-ink outline-none focus:border-[#1FB85A] focus:ring-2 focus:ring-[#1FB85A]/20"
        />
      </div>
      <p className="mt-2 text-xs text-ink-muted">{learner.role === 'teacher' ? 'The name your students know you by is plenty.' : 'A first name or nickname is plenty.'}</p>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-ink">Avatar color</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LEARNER_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChange({ color })}
              aria-label={`Color ${color}`}
              aria-pressed={learner.color === color}
              className={`flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 transition ${learner.color === color ? 'ring-2 ring-ink' : 'hover:scale-110'}`}
              style={{ backgroundColor: color }}
            >
              {learner.color === color && <Check className="h-4 w-4 text-white" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-ink">Avatar</legend>
        <div className="mt-3 flex flex-wrap gap-3">
          {LEARNER_BLOBS.map((blob, i) => (
            <button
              key={blob}
              type="button"
              onClick={() => onChange({ blob })}
              aria-label={`Blob avatar: ${blob}`}
              title={blob}
              aria-pressed={learner.blob === blob}
              style={{ '--i': i } as React.CSSProperties}
              className={`av-pick rounded-full ring-offset-2 ring-offset-[#F4F2EC] transition ${learner.blob === blob ? 'ring-2 ring-ink' : 'hover:-translate-y-0.5'}`}
            >
              <span key={learner.blob === blob ? 'on' : 'off'} className={`block ${learner.blob === blob ? 'av-picked' : ''}`}>
                <BlobAvatar name={blob} className="h-12 w-12" />
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs font-semibold text-ink-muted">Or Pip, or your initial</p>
        <div className="mt-3 flex flex-wrap gap-3">
          {LEARNER_ICONS.map((icon, i) => (
            <button
              key={icon}
              type="button"
              onClick={() => onChange({ icon, blob: null })}
              aria-label={icon === 'letter' ? 'Use my first initial' : PIP_AVATARS[icon].label}
              title={icon === 'letter' ? 'My initial' : PIP_AVATARS[icon].label}
              aria-pressed={!learner.blob && learner.icon === icon}
              style={{ '--i': i } as React.CSSProperties}
              className={`av-pick rounded-full ring-offset-2 ring-offset-[#F4F2EC] transition ${!learner.blob && learner.icon === icon ? 'ring-2 ring-ink' : 'hover:-translate-y-0.5'}`}
            >
              {/* Re-keyed on selection so the "picked" bounce plays each time. */}
              <span key={!learner.blob && learner.icon === icon ? 'on' : 'off'} className={`block ${!learner.blob && learner.icon === icon ? 'av-picked' : ''}`}>
                <Avatar learner={{ ...learner, icon, blob: null }} size="pick" />
              </span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function GradeField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">Grade</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {GRADES.map((grade) => (
          <button key={grade} type="button" aria-pressed={learner.grade === grade} onClick={() => onChange({ grade })} className={chip(learner.grade === grade)}>
            {grade === 'Other' ? 'Something else' : `Grade ${grade}`}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function InterestsField({ learner, onChange }: FieldProps) {
  const toggle = (id: Learner['interests'][number]) => {
    const has = learner.interests.includes(id);
    if (!has && learner.interests.length >= MAX_INTERESTS) return;
    onChange({ interests: has ? learner.interests.filter((i) => i !== id) : [...learner.interests, id] });
  };
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">Interests</legend>
      <p className="mt-1 text-xs text-ink-muted">Pick up to {MAX_INTERESTS}. Pip uses them for its examples.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {INTERESTS.map(({ id, label }) => {
          const on = learner.interests.includes(id);
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)} disabled={!on && learner.interests.length >= MAX_INTERESTS} className={`${chip(on)} disabled:opacity-40`}>
              {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />} {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function GoalField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">Goal</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {GOALS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={learner.goal === id} onClick={() => onChange({ goal: id })} className={card(learner.goal === id)}>
            <span className="text-sm font-semibold text-ink">{label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ExperienceField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">How much you’ve used AI</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {EXPERIENCE.map(({ id, label, detail }) => (
          <button key={id} type="button" aria-pressed={learner.experience === id} onClick={() => onChange({ experience: id })} className={card(learner.experience === id)}>
            <span className="text-sm font-semibold text-ink">{label}</span>
            <span className="mt-0.5 text-xs text-ink-body">{detail}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function StyleField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">How Pip should explain things</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {STYLES.map(({ id, label, detail }) => (
          <button key={id} type="button" aria-pressed={learner.style === id} onClick={() => onChange({ style: id })} className={card(learner.style === id)}>
            <span className="text-sm font-semibold text-ink">{label}</span>
            <span className="mt-0.5 text-xs text-ink-body">{detail}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function WeeklyGoalField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">Weekly goal</legend>
      <p className="mt-1 text-xs text-ink-muted">How many days a week you want to study. Any lesson, quiz or game counts.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5, 6, 7].map((days) => (
          <button key={days} type="button" aria-pressed={learner.weeklyGoal === days} onClick={() => onChange({ weeklyGoal: days })} className={chip(learner.weeklyGoal === days)}>
            {days} {days === 1 ? 'day' : 'days'}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function RoleField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">You are</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {ROLES.map(({ id, label, detail }) => (
          <button key={id} type="button" aria-pressed={learner.role === id} onClick={() => onChange({ role: id })} className={card(learner.role === id)}>
            <span className="text-sm font-semibold text-ink">{label}</span>
            <span className="mt-0.5 text-xs text-ink-body">{detail}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SubjectField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">Subject you teach</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {SUBJECTS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={learner.subject === id} onClick={() => onChange({ subject: id })} className={chip(learner.subject === id)}>
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function GradesTaughtField({ learner, onChange }: FieldProps) {
  const toggle = (grade: Learner['gradesTaught'][number]) => {
    const has = learner.gradesTaught.includes(grade);
    const next = has ? learner.gradesTaught.filter((g) => g !== grade) : [...learner.gradesTaught, grade];
    onChange({ gradesTaught: GRADES.filter((g) => next.includes(g)) });
  };
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">Grades you teach</legend>
      <p className="mt-1 text-xs text-ink-muted">Pick all that apply.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {GRADES.map((grade) => {
          const on = learner.gradesTaught.includes(grade);
          return (
            <button key={grade} type="button" aria-pressed={on} onClick={() => toggle(grade)} className={chip(on)}>
              {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />} {grade === 'Other' ? 'Something else' : `Grade ${grade}`}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function TeacherGoalField({ learner, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">What you want from Promptly</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {TEACHER_GOALS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={learner.teacherGoal === id} onClick={() => onChange({ teacherGoal: id })} className={card(learner.teacherGoal === id)}>
            <span className="text-sm font-semibold text-ink">{label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
