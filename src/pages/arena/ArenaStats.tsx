import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useArena } from '../../arena/ArenaContext';
import { useProgress } from '../../context/ProgressContext';
import { TOPICS } from '../../arena/data/topics';
import { Bar, Card, btnPrimary, btnSecondary } from '../../arena/ui';
import type { TopicId } from '../../arena/types';

const MIN_ANSWERS = 3;

export default function ArenaStats() {
  const { save, resetArena } = useArena();
  const { resetProgress } = useProgress();
  const [alsoReading, setAlsoReading] = useState(false);
  const nav = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [erased, setErased] = useState(false);

  const rows = (Object.keys(TOPICS) as TopicId[])
    .filter((t) => TOPICS[t].zone === 'basics' || (save.topicStats[t]?.total ?? 0) > 0)
    .map((t) => {
      const s = save.topicStats[t] ?? { right: 0, total: 0 };
      return { id: t, ...s, pct: s.total > 0 ? Math.round((s.right / s.total) * 100) : null };
    });

  const answered = rows.reduce((n, r) => n + r.total, 0);
  const right = rows.reduce((n, r) => n + r.right, 0);
  const ranked = rows.filter((r) => r.total >= MIN_ANSWERS && r.pct !== null).sort((a, b) => (a.pct as number) - (b.pct as number));
  const weakest = ranked[0];
  const strongest = ranked.length > 1 ? ranked[ranked.length - 1] : undefined;

  const tone = (pct: number) => (pct >= 80 ? '#188F46' : pct >= 60 ? '#1FB85A' : '#6F635B');

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#615448]">Battles won</p>
          <p className="mt-1 text-3xl font-semibold text-ink">
            {save.battlesWon}
            <span className="text-base font-semibold text-[#615448]"> / {save.battlesPlayed}</span>
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#615448]">Answer accuracy</p>
          <p className="mt-1 text-3xl font-semibold text-ink">{answered > 0 ? `${Math.round((right / answered) * 100)}%` : '–'}</p>
          <p className="text-xs text-[#615448]">{answered} questions answered</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#615448]">Pets collected</p>
          <p className="mt-1 text-3xl font-semibold text-ink">{save.pets.length}</p>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <h2 className="text-xl font-bold text-ink">Accuracy by topic</h2>
        <p className="mt-1 text-sm text-[#615448]">
          The arena serves more questions from topics you miss, so weak spots come up more often until they get stronger.
        </p>

        <ul className="mt-4 space-y-4">
          {rows.map((r) => (
            <li key={r.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-ink">{TOPICS[r.id].label}</span>
                <span className="text-xs font-semibold text-[#615448]">{r.pct === null ? 'Not played yet' : `${r.pct}% · ${r.right}/${r.total}`}</span>
              </div>
              <div className="mt-1">
                <Bar value={r.pct ?? 0} max={100} color={r.pct === null ? '#D1D5DB' : tone(r.pct)} label={`${TOPICS[r.id].label} accuracy`} />
              </div>
            </li>
          ))}
        </ul>

        {answered === 0 && <p className="mt-4 text-sm text-[#615448]">Win a battle to start filling this in.</p>}

        {weakest && (weakest.pct as number) < 80 && (
          <div className="mt-5 rounded-2xl border border-black/10 bg-surface-inset p-4">
            <p className="text-sm font-bold text-ink">Your weak spot: {TOPICS[weakest.id].label}</p>
            <p className="mt-1 text-sm text-[#615448]">
              You’re at {weakest.pct}% there. Review the lesson, then come back and beat it.
            </p>
            <Link to={`/modules/${TOPICS[weakest.id].moduleId}`} className="mt-2 inline-block text-sm font-semibold text-brand-deep underline underline-offset-2">
              Open the module
            </Link>
          </div>
        )}
        {strongest && weakest && strongest.id !== weakest.id && (
          <p className="mt-3 text-sm text-brand-deep">
            <span className="font-bold">Strongest:</span> {TOPICS[strongest.id].label} ({strongest.pct}%)
          </p>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {erased ? (
          <>
            <span className="text-sm font-semibold text-[#4F443D]">Progress erased. Next, design your wizard, then pick a pet partner.</span>
            <button type="button" className={btnPrimary} onClick={() => nav('/arena/wizard')}>
              Go to the wizard page
            </button>
          </>
        ) : confirming ? (
          <>
            <span className="text-sm font-semibold text-[#4F443D]">Erase all Arena progress (pets, credits, stats)?</span>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => {
                resetArena();
                if (alsoReading) resetProgress();
                setConfirming(false);
                setErased(true);
              }}
            >
              Yes, erase it
            </button>
            <button type="button" className={btnSecondary} onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <label className="flex w-full items-start gap-2 text-sm text-[#4F443D]">
              <input type="checkbox" className="mt-0.5 h-4 w-4" checked={alsoReading} onChange={(e) => setAlsoReading(e.target.checked)} />
              <span>
                <span className="font-semibold">Also reset my reading progress.</span> This clears your course progress on the main site too, and locks the drifters until you read their books again.
              </span>
            </label>
          </>
        ) : (
          <button type="button" className={btnSecondary} onClick={() => setConfirming(true)}>
            Reset Arena progress
          </button>
        )}
      </div>
    </div>
  );
}
