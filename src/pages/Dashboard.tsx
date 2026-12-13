import LearningPlan from '../components/LearningPlan';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Brain, Wrench, Scale, Globe, Palette, Rocket, Leaf, HardDrive, Trophy, UserCircle, Award } from 'lucide-react';
import { STEP_ORDER, MODULES } from '../data/modules';
import { BADGES, type Badge } from '../data/badges';
import { useLearner } from '../lib/useLearner';
import PathCard from '../components/learner/PathCard';
import WeeklyGoal from '../components/learner/WeeklyGoal';
import StudySkyline from '../components/StudySkyline';
import { useStudyActivity } from '../lib/studyDays';
import { courseProgressMeters, useProgress } from '../context/ProgressContext';
import { getMasteryLevel } from '../lib/mastery';
import ProgressBar from '../components/ProgressBar';
import ModeSwitch from '../components/ModeSwitch';
import Badge3D from '../components/Badge3D';
import MasteryPill from '../components/MasteryPill';
import BadgeModal from '../components/BadgeModal';
import LearningAnalytics from '../components/LearningAnalytics';
import MyClasses from '../components/learner/MyClasses';
import { useLearningEvents } from '../lib/useLearningEvents';

const ICONS = { brain: Brain, wrench: Wrench, scale: Scale, globe: Globe, palette: Palette, rocket: Rocket, leaf: Leaf };

export function SaveStatus({ pro = false }: { pro?: boolean }) {
  const { persistenceStatus, backupProgress } = useProgress();
  const warning = persistenceStatus === 'unsaved' || persistenceStatus === 'unavailable';
  const message = {
    saved: 'Saved on this device.',
    saving: 'Saving on this device…',
    unsaved: 'Device storage is full. Recent changes are unsaved.',
    unavailable: 'Device storage is unavailable. Recent changes may be unsaved.',
  }[persistenceStatus];
  return (
    <span role="status" className={`inline-flex flex-wrap items-center gap-1.5 text-xs ${warning
      ? (pro ? 'font-semibold text-amber-200' : 'font-semibold text-amber-800') : pro ? 'text-white/60' : 'text-[#75675A]'}`}>
      <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
      {message}
      {warning
        ? <button type="button" onClick={backupProgress} className="underline">Download backup</button>
        : <Link to="/profile" className={`underline ${pro ? 'text-sky-300' : 'text-brand-deep'}`}>Back up or move it</Link>}
    </span>
  );
}

export default function Dashboard() {
  const studyActivity = useStudyActivity();
  // Analytics come from the learning events this account has recorded.
  const events = useLearningEvents();

  const learner = useLearner();
  const progress = useProgress();
  const { level, moduleProgress, earnedBadgeIds, badgeEarnedAt, completedSteps, resetProgress } = progress;
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);

  const handleReset = () => {
    if (window.confirm('Reset Standard course steps and quiz attempts on this device? This can’t be undone.')) {
      resetProgress();
    }
  };

  return (
    <section className="px-6 sm:px-8 md:px-12 pt-32 md:pt-40 pb-32 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="marker text-sm font-bold text-ink">Dashboard</p>
            <h1 className="mt-5 text-4xl sm:text-5xl md:text-6xl font-bold leading-tight tracking-tight text-ink">
              {learner ? `${learner.name}’s progress` : 'Your progress'}
            </h1>
            <div className="mt-4"><SaveStatus /></div>
          </div>
          <ModeSwitch />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0"><PathCard /><WeeklyGoal /></div>

        <MyClasses />

        <StudySkyline data={studyActivity} className="mt-4" />

        <LearningPlan events={events} />

        <div data-tour="analytics" className="mt-10">
          <p className="text-ink-muted text-sm font-medium mb-4">Your analytics</p>
          <LearningAnalytics events={events} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 mt-10 md:divide-x md:divide-white/10">
          <div className="md:col-span-1 md:pr-8">
            <p className="text-ink-muted text-sm font-medium mb-2">Level</p>
            <p className="text-white text-2xl font-light mb-4">{level.name}</p>
            <div className="flex flex-col gap-3">
              {courseProgressMeters(progress).map(({ label, percent, detail }) => (
                <div key={label}>
                  <p className="text-sm text-ink mb-1">{label}</p>
                  {percent !== null && <ProgressBar percent={percent} />}
                  <p className="text-xs text-ink-muted mt-1">{detail}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col mt-4 pt-4 border-t border-white/10">
              <Link
                to="/leaderboard"
                className="inline-flex min-h-9 items-center gap-2 text-sky-300 hover:text-sky-200 text-sm transition-colors"
              >
                <Trophy className="w-4 h-4" />
                View leaderboard
              </Link>
              <Link
                to="/certificate"
                className="inline-flex min-h-9 items-center gap-2 text-sky-300 hover:text-sky-200 text-sm transition-colors"
              >
                <Award className="w-4 h-4" />
                {moduleProgress && Object.values(moduleProgress).some((m) => m.isComplete) ? 'View my certificate' : 'Certificate (unlocks with a module)'}
              </Link>
              <Link
                to="/profile"
                className="inline-flex min-h-9 items-center gap-2 text-white/60 hover:text-white text-sm transition-colors"
              >
                <UserCircle className="w-4 h-4" />
                {learner ? 'Edit my profile' : 'Set up my profile'}
              </Link>
            </div>
          </div>

          <div className="md:col-span-2 md:pl-8">
            <p className="text-ink-muted text-sm font-medium mb-4">Module mastery</p>
            <div className="flex flex-col gap-5">
              {MODULES.map((mod) => {
                const Icon = ICONS[mod.icon];
                const moduleStatus = moduleProgress[mod.id];
                const mastery = getMasteryLevel(mod.id, completedSteps);
                const exempted = STEP_ORDER.filter((step) => progress.getStepStatus(mod.id, step) === 'exempted').length;
                return (
                  <Link key={mod.id} to={`/modules/${mod.id}`} className="group">
                    <div className="flex items-center gap-3 mb-2">
                      <Icon className="w-4 h-4 text-sky-300 shrink-0" strokeWidth={1.5} />
                      <span className="text-white/80 text-sm group-hover:text-white transition-colors">
                        {mod.title}
                      </span>
                      <span className="flex items-center gap-2 ml-auto shrink-0">
                        <MasteryPill level={mastery} />
                        <span className="text-white/30 text-xs">
                          {moduleStatus?.completed ?? 0}/{moduleStatus?.total ?? 5}
                        </span>
                      </span>
                    </div>
                    <ProgressBar percent={moduleStatus?.percent ?? 0} />
                    {exempted > 0 && <p className="mt-1 text-xs text-ink-muted">Mastered by assessment · {exempted} activities exempted</p>}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div data-tour="badges" className="mt-10 pt-8 border-t border-white/10">
          <p className="text-ink-muted text-sm font-medium mb-5">
            Badges: {earnedBadgeIds.length}/{BADGES.length} earned
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {BADGES.map((badge) => {
              const earned = earnedBadgeIds.includes(badge.id);
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => setSelectedBadge(badge)}
                  aria-label={`${badge.title}: ${earned ? 'earned, view details' : 'not yet earned, view criteria'}`}
                  className={`rounded-xl border p-4 flex flex-col items-center text-center gap-2 transition-colors hover:border-white/30 ${
                    earned ? 'border-sky-400/40 bg-sky-400/5' : 'border-white/10 bg-white/[0.02]'
                  }`}
                >
                  <Badge3D shape={badge.shape} color={badge.color} earned={earned} size={56} />
                  <p className={`text-xs font-normal ${earned ? 'text-white/90' : 'text-white/40'}`}>
                    {badge.title}
                  </p>
                  <p className="text-white/30 text-xs leading-snug">{badge.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleReset}
          className="inline-flex min-h-8 items-center gap-2 mt-8 text-white/60 hover:text-white text-xs transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Standard course progress
        </button>
      </div>

      <BadgeModal
        badge={selectedBadge}
        earned={selectedBadge ? earnedBadgeIds.includes(selectedBadge.id) : false}
        earnedAt={selectedBadge ? badgeEarnedAt[selectedBadge.id] : undefined}
        onClose={() => setSelectedBadge(null)}
      />
    </section>
  );
}
