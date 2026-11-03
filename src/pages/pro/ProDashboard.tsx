import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cloud, CloudOff, Flame, Loader2, RotateCcw, Trophy, UserCircle, ArrowRight } from 'lucide-react';
import { PRO_TRACKS } from '../../data/proTracks';
import { evaluateProBadges, type ProBadge } from '../../data/proBadges';
import {
  getMastery,
  loadProProgress,
  PRO_PROGRESS_UPDATED_EVENT,
  saveProProgress,
  type MasteryLevel,
  type ProProgressMap,
} from '../../lib/proProgress';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { useProgress } from '../../context/ProgressContext';
import ProgressBar from '../../components/ProgressBar';
import ClassroomPanel from '../../components/ClassroomPanel';
import { useProOutlet } from './ProLayout';

// The Standard dashboard, in the Professional look: level and XP, mastery per
// track instead of per module, badges, and the classroom panel. Square
// pixels throughout, to match the hero.

const MASTERY_STYLE: Record<MasteryLevel | 'none', { label: string; pill: string; pixel: string }> = {
  none: { label: 'Not started', pill: 'text-white/30 border-white/10 bg-white/[0.02]', pixel: 'bg-white/10' },
  introduced: { label: 'Introduced', pill: 'text-amber-300/90 border-amber-400/25 bg-amber-400/5', pixel: 'bg-amber-300/70' },
  practiced: { label: 'Practiced', pill: 'text-sky-300 border-sky-400/30 bg-sky-400/5', pixel: 'bg-sky-400' },
  mastered: { label: 'Mastered', pill: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/5', pixel: 'bg-emerald-400' },
};

// A track's overall tier: only "mastered" once every lesson is.
function trackMastery(lessonIds: string[], progress: ProProgressMap): MasteryLevel | 'none' {
  const levels = lessonIds.map((id) => getMastery(id, progress));
  if (levels.length && levels.every((l) => l === 'mastered')) return 'mastered';
  if (levels.some((l) => l === 'mastered' || l === 'practiced')) return 'practiced';
  if (levels.some((l) => l === 'introduced')) return 'introduced';
  return 'none';
}

// The badge's own 8x8 pixel icon, drawn as square cells; lit and glowing once earned.
function PixelIcon({ icon, color, earned }: { icon: ProBadge['icon']; color: string; earned: boolean }) {
  return (
    <span className="grid grid-cols-8 gap-[2px]" aria-hidden="true">
      {icon.flatMap((row, y) =>
        row.split('').map((ch, x) => (
          <span
            key={`${y}-${x}`}
            className="h-[7px] w-[7px]"
            style={{
              background: ch === '#' ? (earned ? color : 'rgba(255,255,255,0.13)') : 'transparent',
              boxShadow: ch === '#' && earned ? `0 0 5px ${color}` : undefined,
            }}
          />
        )),
      )}
    </span>
  );
}

function SyncStatus() {
  const { user, isConfigured } = useAuth();
  const { syncState } = useProgress();
  if (!isConfigured) return null;
  if (!user) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-white/50">
        <CloudOff className="w-3.5 h-3.5" />
        Saved on this device only.{' '}
        <Link to="/login" className="text-sky-300 underline hover:text-sky-200">
          Sign in
        </Link>{' '}
        to sync.
      </span>
    );
  }
  if (syncState === 'syncing') {
    return (
      <span className="inline-flex items-center gap-1.5 text-white/40 text-xs">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Syncing...
      </span>
    );
  }
  if (syncState === 'error') return <span className="inline-flex items-center gap-1.5 text-xs text-red-300"><CloudOff className="h-3.5 w-3.5" />Could not load progress. Refresh to retry.</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-sky-300/80 text-xs">
      <Cloud className="w-3.5 h-3.5" />
      Synced
    </span>
  );
}

export default function ProDashboard() {
  const { setOutlineHeadings, setBreadcrumbs } = useProOutlet();
  const { user, isConfigured } = useAuth();
  const { profile } = useProfile();
  const { xp, totalXpPossible, level, resetProgress } = useProgress();
  const [proProgress, setProProgress] = useState<ProProgressMap>(loadProProgress);

  useEffect(() => {
    setBreadcrumbs([{ label: 'Promptly Pro', to: '/pro' }, { label: 'Dashboard' }]);
    setOutlineHeadings([]);
  }, [setBreadcrumbs, setOutlineHeadings]);

  useEffect(() => {
    const handleUpdate = () => setProProgress(loadProProgress());
    window.addEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(PRO_PROGRESS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const totalLessons = PRO_TRACKS.reduce((acc, t) => acc + t.lessons.length, 0);
  const totalCompleted = PRO_TRACKS.reduce((acc, t) => acc + t.lessons.filter((l) => proProgress[l.id]?.completed).length, 0);
  const totalMinutes = PRO_TRACKS.reduce((acc, t) => acc + t.lessons.reduce((sum, l) => sum + l.estimatedMinutes, 0), 0);

  const badges = evaluateProBadges(proProgress);
  const earnedCount = badges.filter((b) => b.earned).length;

  const handleReset = () => {
    if (window.confirm('Reset all progress on this device? This can’t be undone.')) {
      resetProgress();
      saveProProgress({});
    }
  };

  const stats = [
    { label: 'Lessons complete', value: `${totalCompleted} / ${totalLessons}` },
    { label: 'Overall progress', value: `${Math.round((totalCompleted / (totalLessons || 1)) * 100)}%` },
    { label: 'Curriculum time', value: `~${Math.round(totalMinutes / 60)} hrs` },
    { label: 'Badges earned', value: `${earnedCount} / ${badges.length}` },
  ];

  return (
    <div className="px-6 sm:px-8 md:px-12 pt-16 pb-24">
      <div className="max-w-6xl mx-auto">
        <p className="text-sky-400 text-xs tracking-widest uppercase mb-4">Dashboard</p>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-white text-4xl sm:text-5xl font-light leading-[1.1] tracking-tight">Your progress</h1>
          <SyncStatus />
        </div>

        {isConfigured && user && !profile && (
          <div className="mt-6 border-l-2 border-sky-400/30 pl-4 py-1 text-sm text-white/60 max-w-xl">
            You haven’t set up a public profile yet.{' '}
            <Link to="/profile" className="text-sky-300 hover:text-sky-200 transition-colors">
              Choose a display name
            </Link>{' '}
            to appear on the leaderboard.
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-10">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl liquid-glass p-4">
              <p className="text-white/40 text-[11px] uppercase tracking-widest">{s.label}</p>
              <p className="text-white text-2xl font-light mt-1.5">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
          <div className="rounded-2xl liquid-glass p-6 lg:col-span-1">
            <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Level</p>
            <p className="text-white text-2xl font-light mb-4">{level.name}</p>
            <ProgressBar
              percent={level.xpForNext ? (level.xpIntoLevel / level.xpForNext) * 100 : 100}
              trailing={level.xpForNext ? `${level.xpIntoLevel}/${level.xpForNext} XP` : 'Max level'}
            />
            <p className="text-white/40 text-xs mt-4">
              {xp} / {totalXpPossible} total XP earned
            </p>

            {profile && (
              <div className="flex items-center gap-1.5 mt-3 text-sm">
                <Flame className={`w-4 h-4 ${profile.current_streak > 0 ? 'text-orange-400' : 'text-white/20'}`} />
                <span className={profile.current_streak > 0 ? 'text-white/80' : 'text-white/30'}>
                  {profile.current_streak > 0 ? `${profile.current_streak}-day streak` : 'No active streak'}
                </span>
                {profile.longest_streak > profile.current_streak && (
                  <span className="text-white/30 text-xs">· best {profile.longest_streak}</span>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2 mt-5 pt-5 border-t border-white/10">
              <Link to="/leaderboard" className="inline-flex items-center gap-2 text-sky-300 hover:text-sky-200 text-sm transition-colors">
                <Trophy className="w-4 h-4" />
                View leaderboard
              </Link>
              <Link to="/profile" className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm transition-colors">
                <UserCircle className="w-4 h-4" />
                {profile ? 'Edit my profile' : 'Set up my profile'}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl liquid-glass p-6 lg:col-span-2">
            <p className="text-white/40 text-xs uppercase tracking-widest mb-5">Track mastery</p>
            <div className="flex flex-col gap-6">
              {PRO_TRACKS.map((track) => {
                const done = track.lessons.filter((l) => proProgress[l.id]?.completed).length;
                const percent = Math.round((done / track.lessons.length) * 100);
                const tier = trackMastery(
                  track.lessons.map((l) => l.id),
                  proProgress,
                );
                const style = MASTERY_STYLE[tier];
                return (
                  <div key={track.id}>
                    <Link to={`/pro/track/${track.id}`} className="group flex items-center gap-3 mb-2">
                      <span className="text-white/85 text-sm group-hover:text-white transition-colors">{track.title}</span>
                      <span className="flex items-center gap-2 ml-auto shrink-0">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${style.pill}`}>
                          {style.label}
                        </span>
                        <span className="text-white/30 text-xs">
                          {done}/{track.lessons.length}
                        </span>
                      </span>
                    </Link>
                    <ProgressBar percent={percent} />
                    {/* one square per lesson, coloured by its own mastery tier */}
                    <div className="flex flex-wrap gap-1 mt-3">
                      {track.lessons.map((lesson) => {
                        const lessonTier = getMastery(lesson.id, proProgress) ?? 'none';
                        return (
                          <Link
                            key={lesson.id}
                            to={`/pro/track/${track.id}/${lesson.id}`}
                            title={`${lesson.title}: ${MASTERY_STYLE[lessonTier].label}`}
                            className={`h-3 w-3 ${MASTERY_STYLE[lessonTier].pixel} hover:scale-125 transition-transform`}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl liquid-glass p-6">
          <p className="text-white/40 text-xs uppercase tracking-widest mb-5">
            Pro badges: {earnedCount}/{badges.length} earned
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {badges.map(({ badge, value, target, earned }) => (
              <div
                key={badge.id}
                className={`border p-4 flex flex-col items-center text-center gap-3 ${
                  earned ? 'bg-white/[0.04]' : 'border-white/10 bg-white/[0.02]'
                }`}
                style={earned ? { borderColor: `${badge.color}66` } : undefined}
              >
                <PixelIcon icon={badge.icon} color={badge.color} earned={earned} />
                <p className={`text-xs ${earned ? 'text-white/90' : 'text-white/50'}`}>{badge.title}</p>
                <p className="text-white/30 text-[11px] leading-snug">{badge.description}</p>
                {/* a row of square pips shows how close a locked badge is */}
                <div className="flex items-center gap-2 mt-auto">
                  <div className="h-1.5 w-20 bg-white/10">
                    <div className="h-full" style={{ width: `${(value / target) * 100}%`, background: badge.color }} />
                  </div>
                  <span className="text-[10px] text-white/40 tabular-nums">
                    {earned ? 'Earned' : `${value}/${target}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <ClassroomPanel variant="pro" />

        {profile?.role === 'teacher' && profile.teacher_verified && <section className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-sky-300/20 bg-sky-300/[0.05] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-white">Teacher workspace</p>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
              Preview the matching teacher dashboard for the sample classroom.
            </p>
          </div>
          <Link
            to="/teacher?demo=1"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-sky-300 px-3 py-2 text-xs font-semibold text-[#04140a]"
          >
            Teacher view <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>}

        <button onClick={handleReset} className="inline-flex items-center gap-2 mt-8 text-white/30 hover:text-white/60 text-xs transition-colors">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset progress on this device
        </button>
      </div>
    </div>
  );
}
