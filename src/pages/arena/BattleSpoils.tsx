// The end-of-battle card. A won fight pays out: coins drop onto the credits line, the numbers count up as they land, and each reward has its
// own pixel icon. Rewards sit in one ledger (icon, name, amount) instead of a grid of tinted chips, and the review of missed questions
// reads as a plain list underneath.
// Polish direction informed by unslop, Damir Sokolovsky (@heydamir), CC BY 4.0.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { useArena, type BattleReward } from '../../arena/ArenaContext';
import { ELITE } from '../../arena/data/enemies';
import { RARITY_STYLE, ROLE_INFO, SPECIES_BY_ID } from '../../arena/data/pets';
import { TOPICS } from '../../arena/data/topics';
import { getSource } from '../../data/sources';
import { playSfx } from '../../arena/lib/sfx';
import PetArt from '../../arena/art/PetArt';
import { Chip, btnPrimary, btnSecondary } from '../../arena/ui';
import type { BattleState } from '../../arena/lib/battle';
import type { Enemy } from '../../arena/types';
import './BattleSpoils.css';

// ── pixel icons: one art pixel per rect, drawn in the same palette as the world ─────────────────────────────────────────────────────────
const PAL: Record<string, string> = { D: '#5a3a14', Y: '#f1bd45', L: '#fff0a6', S: '#c98a1f', B: '#8a5a2a', G: '#f1bd45', C: '#6fd9e8', c: '#2fa3b8', P: '#d98a8a', W: '#fff7dc', R: '#b3342f', K: '#3a2a1a' };
const ICONS: Record<string, string[]> = {
  coin: ['..DDDDD..', '.DLLYYYD.', 'DLLYYYYYD', 'DLYYSSYYD', 'DYYYSSYSD', 'DYYYYYYSD', 'DYYYYYSSD', '.DSSSSSD.', '..DDDDD..'],
  chest: ['..DDDDDDD..', '.DBBBBBBBD.', 'DBBLLLLLBBD', 'DDDDGGGDDDD', 'DBBBBGBBBBD', 'DBBBBBBBBBD', 'DBBBBBBBBBD', '.DDDDDDDDD.'],
  gem: ['...DDD...', '..DLLCD..', '.DLLCCCD.', 'DLCCCCCcD', '.DCCCCcD.', '..DCCcD..', '...DcD...'],
  paw: ['..D...D..', '.DPD.DPD.', '..D...D..', 'DD.DDD.DD', 'DPDPPPDPD', '.DPPPPPD.', '.DPPPPPD.', '..DDDDD..'],
  star: ['....D....', '...DYD...', '...DYD...', 'DDDDLYDDD', '.DYYYYYD.', '..DYYYD..', '.DYYDYYD.', '.DDD.DDD.'],
  crown: ['D...D...D', 'DD.DYD.DD', 'DYDDYDDYD', 'DYYYYYYYD', 'DYRYYYRYD', 'DDDDDDDDD'],
  key: ['.DDD....', 'DYYYD...', 'DYDYD...', 'DYYYDDDD', '.DDDYYYD', '....DYDD', '....DYYD', '.....DDD'],
  gift: ['..DD.DD..', '.D.DDD.D.', '.DDDDDDD.', 'DRRRWRRRD', 'DRRRWRRRD', 'DDDDWDDDD', 'DRRRWRRRD', '.DDDDDDD.'],
};

export function PixelIcon({ name, px = 2, className }: { name: keyof typeof ICONS; px?: number; className?: string }) {
  const rows = ICONS[name];
  const w = Math.max(...rows.map((r) => r.length));
  return (
    <svg width={w * px} height={rows.length * px} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" className={className} aria-hidden="true" style={{ display: 'block' }}>
      {rows.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={`${x},${y}`} x={x} y={y} width="1" height="1" fill={PAL[c]} />)))}
    </svg>
  );
}

/** A number that counts up from zero once it is on screen. */
function CountUp({ to, delay = 0, prefix = '+' }: { to: number; delay?: number; prefix?: string }) {
  const reduce = !!useReducedMotion();
  const [n, setN] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return;
    const c = animate(0, to, { duration: Math.min(1.4, 0.45 + to * 0.012), delay, ease: [0.2, 0, 0, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [to, delay, reduce]);
  return <span className="sp-num">{prefix}{n}</span>;
}

/** Coins that fall from the top of the card and bounce once on the credits line, then settle into it. */
function CoinDrop({ count, floorY, soundOn }: { count: number; floorY: number; soundOn: boolean }) {
  const coins = useMemo(
    () => Array.from({ length: count }, (_, i) => {
      const r = (s: number) => { const v = Math.sin((i + 1) * 12.9898 * s) * 43758.5453; return v - Math.floor(v); };
      return { x: 6 + r(1) * 88, drift: (r(2) - 0.5) * 28, delay: 0.5 + i * 0.045 + r(3) * 0.12, spin: 2 + Math.floor(r(4) * 3), hop: 14 + r(5) * 22 };
    }),
    [count],
  );
  useEffect(() => {
    if (!soundOn) return;
    const ids = [0.9, 1.1, 1.3, 1.55].map((s) => window.setTimeout(() => playSfx('coin', true), s * 1000));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [soundOn]);
  return (
    <div className="sp-coins" aria-hidden="true">
      {coins.map((c, i) => (
        <motion.span
          key={i}
          className="sp-coin"
          style={{ left: `${c.x}%` }}
          initial={{ y: -48, x: 0, opacity: 0 }}
          animate={{
            y: [-48, floorY, floorY - c.hop, floorY, floorY - c.hop * 0.3, floorY],
            x: [0, c.drift * 0.6, c.drift, c.drift * 1.1, c.drift * 1.15, c.drift * 1.15],
            opacity: [0, 1, 1, 1, 1, 0],
            scaleX: [1, 0.2, 1, 0.2, 1, 1],
          }}
          transition={{ duration: 1.5, delay: c.delay, times: [0, 0.42, 0.6, 0.76, 0.86, 1], ease: 'easeIn' }}
        >
          <PixelIcon name="coin" px={2} />
        </motion.span>
      ))}
    </div>
  );
}

function SourceLine({ id }: { id?: string }) {
  const src = id ? getSource(id) : undefined;
  if (!src) return null;
  return (
    <p className="sp-source">
      Source: <a href={src.url} target="_blank" rel="noreferrer">{src.title}</a>
    </p>
  );
}

type Row = { key: string; icon: keyof typeof ICONS; label: ReactNode; note?: string; value: ReactNode; up?: boolean; credits?: boolean };

export default function ResultPanel({ state, enemy, reward, onRestart }: { state: BattleState; enemy: Enemy; reward: BattleReward | null; onRestart: () => void }) {
  const { save } = useArena();
  const reduce = !!useReducedMotion();
  const won = state.phase === 'won';
  const missed = state.history.filter((h) => !h.correct);
  const byTopic = Object.entries(
    state.history.reduce<Record<string, { right: number; total: number }>>((acc, h) => {
      const cur = acc[h.topic] ?? { right: 0, total: 0 };
      acc[h.topic] = { right: cur.right + (h.correct ? 1 : 0), total: cur.total + 1 };
      return acc;
    }, {}),
  );
  const newSpecies = reward?.newPet ? SPECIES_BY_ID[reward.newPet.speciesId] : null;

  // where the coins land: the middle of the credits line, measured in this panel's own coordinates
  const rootRef = useRef<HTMLDivElement>(null);
  const creditsRef = useRef<HTMLLIElement>(null);
  const [floorY, setFloorY] = useState(0);
  useLayoutEffect(() => {
    if (!reward || !creditsRef.current || !rootRef.current) return;
    const a = creditsRef.current.getBoundingClientRect();
    const b = rootRef.current.getBoundingClientRect();
    setFloorY(a.top - b.top + a.height / 2 - 14);
  }, [reward]);

  const total = reward ? reward.credits + reward.chest : 0;
  const rows: Row[] = reward
    ? [
        { key: 'credits', icon: 'coin', label: 'Credits', note: reward.elite ? `Elite ×${ELITE.credits}` : reward.firstClear ? '' : 'Replay', value: <CountUp to={reward.credits} delay={1.0} />, credits: true },
        ...(reward.chest > 0 ? [{ key: 'chest', icon: 'chest' as const, label: 'Chest', note: '', value: <CountUp to={reward.chest} delay={1.25} /> }] : []),
        { key: 'xp', icon: 'gem', label: 'Driftfall XP', note: '', value: <CountUp to={reward.xp} delay={1.4} /> },
        ...(reward.petName ? [{ key: 'pet', icon: 'paw' as const, label: reward.petName, note: reward.petLeveledUp ? 'Level up' : 'XP', value: <CountUp to={reward.petXp} delay={1.55} />, up: reward.petLeveledUp }] : []),
        ...(reward.trainerLevelUp ? [{ key: 'lvl', icon: 'star' as const, label: 'Explorer level', note: '', value: <span className="sp-num">{reward.trainerLevelUp}</span>, up: true }] : []),
        ...(reward.petEvolvedTo ? [{ key: 'evo', icon: 'star' as const, label: 'Evolved into', note: '', value: <span className="sp-num sp-text">{reward.petEvolvedTo}</span>, up: true }] : []),
        ...(reward.elite ? [{ key: 'elite', icon: 'crown' as const, label: 'Elites beaten', note: reward.eliteCount < ELITE.crownAt ? `${ELITE.crownAt} for the Rift Crown` : '', value: <span className="sp-num">{reward.eliteCount}</span> }] : []),
        ...(reward.dropItem ? [{ key: 'drop', icon: 'gift' as const, label: 'Unlocked', note: '', value: <span className="sp-num sp-text">{reward.dropItem.name}</span>, up: true }] : []),
        ...(reward.keyEarned ? [{ key: 'key', icon: 'key' as const, label: 'Power Core', note: 'Earned', value: <span className="sp-num">+1</span>, up: true }, { key: 'badge', icon: 'star' as const, label: 'Badge earned', note: 'Find it on your dashboard', value: <span className="sp-num sp-text">Breach Breaker</span> }] : []),
      ]
    : [];

  return (
    <div className="sp" ref={rootRef}>
      {won && reward && total > 0 && !reduce && <CoinDrop count={Math.max(10, Math.min(30, Math.round(total / 2)))} floorY={floorY} soundOn={save.sound} />}

      <header role="status" className="sp-head">
        <h2 className={`sp-title ${won ? 'is-won' : ''}`}>{won ? (state.rescued ? 'Pet rescued' : 'Victory') : 'Defeated'}</h2>
        <p className="sp-sub">
          {won ? (state.rescued ? `${enemy.name} ran away and the pet it guarded joins you` : `${enemy.name} ran away`) : `${enemy.name} won this round. Review what you missed, then try again`}
        </p>
      </header>

      {!reward && <p className="sp-sub sp-wait">Counting rewards…</p>}

      {reward && newSpecies && reward.newPet && (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.35, ease: [0.2, 0, 0, 1] }} className="sp-pet">
          <div className="arena-float"><PetArt speciesId={newSpecies.id} size={120} shiny={reward.newPet.shiny} /></div>
          <div>
            <p className="sp-h">New pet unlocked</p>
            <p className="sp-pet-name">{newSpecies.name}</p>
            <div className="sp-chips">
              <Chip color={RARITY_STYLE[newSpecies.rarity].color} bg={RARITY_STYLE[newSpecies.rarity].bg}>{RARITY_STYLE[newSpecies.rarity].label}</Chip>
              <Chip>{ROLE_INFO[newSpecies.role].label}</Chip>
              {reward.newPet.shiny && <Chip color="#136E37" bg="#DDFBE8">Shiny</Chip>}
            </div>
            <p className="sp-fact">{newSpecies.fact}</p>
          </div>
        </motion.section>
      )}

      {reward && (
        <section aria-label="Rewards" className="sp-ledger-wrap">
          <h3 className="sp-h">Spoils</h3>
          <ul className="sp-ledger">
            {rows.map((r, i) => (
              <motion.li key={r.key} ref={r.credits ? creditsRef : undefined} initial={reduce ? false : { opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.1, duration: 0.3, ease: [0.2, 0, 0, 1] }} className={`sp-row ${r.up ? 'is-up' : ''}`}>
                <span className="sp-ico"><PixelIcon name={r.icon} px={2} /></span>
                <span className="sp-label">{r.label}{r.note ? <small>{r.note}</small> : null}</span>
                {r.value}
              </motion.li>
            ))}
          </ul>
        </section>
      )}

      {byTopic.length > 0 && (
        <section className="sp-topics">
          <h3 className="sp-h">By topic</h3>
          <ul>
            {byTopic.map(([topic, s]) => (
              <li key={topic}>
                <span>{TOPICS[topic as keyof typeof TOPICS].label}</span>
                <span className="sp-pips" aria-hidden="true">
                  {Array.from({ length: Math.min(8, s.total) }, (_, k) => <i key={k} className={k < Math.round((s.right / s.total) * Math.min(8, s.total)) ? 'on' : ''} />)}
                </span>
                <b>{s.right}/{s.total}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {missed.length > 0 && (
        <section className="sp-review">
          <h3 className="sp-h">Review what you missed</h3>
          <ul>
            {missed.map((m, i) => (
              <li key={`${m.qid}-${i}`}>
                <p className="sp-q">{m.prompt}</p>
                <p><span>You chose</span> {m.chosenText}</p>
                <p className="sp-right"><span>Correct</span> {m.correctText}</p>
                <p className="sp-why">{m.explanation}</p>
                <SourceLine id={m.sourceId} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="sp-actions">
        <Link to="/arena" data-autofocus="" className={btnPrimary}>Back to the map</Link>
        <button type="button" className={btnSecondary} onClick={onRestart}>
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {won ? 'Fight again' : 'Try again'}
        </button>
      </div>
    </div>
  );
}
