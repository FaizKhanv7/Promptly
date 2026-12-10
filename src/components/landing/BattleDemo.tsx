import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import Sprite from '../../arena/sprites/Sprite';
import TrainerArt from '../../arena/art/TrainerArt';
import MonsterArt from '../../arena/art/MonsterArt';
import BattleBackdrop from '../../arena/art/BattleBackdrop';
import { SPECIES_BY_ID } from '../../arena/data/pets';
import { ENEMIES, SPELLS } from '../../arena/data/enemies';
import { QUESTIONS } from '../../arena/data/questions';
import { playSfx } from '../../arena/lib/sfx';
import type { ArenaQuestion, Difficulty, Spell } from '../../arena/types';
import { prefersReducedMotion } from '../../lib/motion';

// A one-fight taste of the Arena on the home page: a real drifter from the first
// zone, the real spells, the Waystation arena and real course questions. Nothing
// here is saved.

const ENEMY = ENEMIES.find((e) => e.id === 'data-gremlin') ?? ENEMIES[0];
const RESCUE = SPECIES_BY_ID[ENEMY.rescueSpeciesId ?? 'datapup'];
const RESCUE_NAME = RESCUE?.name ?? 'A new partner';
const PLAYER_HP = 40;
const LETTERS = ['A', 'B', 'C', 'D'];

type Phase = 'pick' | 'ask' | 'hit' | 'miss' | 'won' | 'lost';

/** Questions short enough to read inside the frame, by difficulty, shuffled. */
function buildPool(): Record<Difficulty, ArenaQuestion[]> {
  const fits = QUESTIONS.filter((q) => q.prompt.length <= 120 && q.choices.length >= 3 && q.choices.length <= 4 && q.choices.every((c) => c.length <= 64));
  const pick = (d: Difficulty) => {
    const list = fits.filter((q) => q.difficulty === d);
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  return { easy: pick('easy'), medium: pick('medium'), hard: pick('hard') };
}

/** The course stores the right answer in a fixed slot, so mix the choices for each ask. */
function shuffleChoices(q: ArenaQuestion): ArenaQuestion {
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, choices: order.map((i) => q.choices[i]), correctIndex: order.indexOf(q.correctIndex) };
}

function trim(text: string, max = 190) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

export default function BattleDemo() {
  const pool = useMemo(buildPool, []);
  const used = useRef<Record<Difficulty, number>>({ easy: 0, medium: 0, hard: 0 });
  const timers = useRef<number[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState({ w: 640, h: 360 });
  const wide = scene.w >= 540;

  const [phase, setPhase] = useState<Phase>('pick');
  const [spell, setSpell] = useState<Spell>(SPELLS[1]);
  const [question, setQuestion] = useState<ArenaQuestion | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [enemyHp, setEnemyHp] = useState(ENEMY.hp);
  const [playerHp, setPlayerHp] = useState(PLAYER_HP);
  const [enemyAnim, setEnemyAnim] = useState<'idle' | 'charge' | 'attack' | 'hurt'>('idle');
  const [enemyHit, setEnemyHit] = useState(0);
  const [casting, setCasting] = useState(false);
  const [hurt, setHurt] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [bolt, setBolt] = useState(0);
  const [dmg, setDmg] = useState<{ key: number; who: 'enemy' | 'player'; value: number } | null>(null);
  const [sound, setSound] = useState(false);
  const [turns, setTurns] = useState(0);

  // Sprites only stay crisp at whole scales, so the stage picks one by width.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScene({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, prefersReducedMotion() ? Math.min(ms, 60) : ms));
  };
  const sfx = (kind: Parameters<typeof playSfx>[0]) => playSfx(kind, sound);

  const choose = (s: Spell) => {
    const list = pool[s.difficulty].length ? pool[s.difficulty] : pool.medium;
    const q = list[used.current[s.difficulty] % list.length];
    used.current[s.difficulty] += 1;
    setSpell(s);
    setQuestion(shuffleChoices(q));
    setChosen(null);
    setPhase('ask');
    sfx('select');
  };

  const answer = (i: number) => {
    if (phase !== 'ask' || !question) return;
    setChosen(i);
    setTurns((t) => t + 1);
    if (i === question.correctIndex) {
      setPhase('hit');
      setCasting(true);
      setBolt((b) => b + 1);
      sfx('cast');
      later(430, () => {
        const next = Math.max(0, enemyHp - spell.damage);
        setEnemyHp(next);
        setEnemyAnim('hurt');
        setEnemyHit((h) => h + 1);
        setDmg({ key: Date.now(), who: 'enemy', value: spell.damage });
        sfx('hit');
        later(650, () => {
          setCasting(false);
          setEnemyAnim('idle');
          if (next <= 0) {
            setPhase('won');
            sfx('win');
          }
        });
      });
    } else {
      setPhase('miss');
      setEnemyAnim('charge');
      sfx('miss');
      later(240, () => setEnemyAnim('attack'));
      later(420, () => {
        const next = Math.max(0, playerHp - ENEMY.attack);
        setPlayerHp(next);
        setHurt(true);
        setShaking(true);
        later(360, () => setShaking(false));
        setDmg({ key: Date.now(), who: 'player', value: ENEMY.attack });
        later(650, () => {
          setHurt(false);
          setEnemyAnim('idle');
          if (next <= 0) setPhase('lost');
        });
      });
    }
  };

  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setEnemyHp(ENEMY.hp);
    setPlayerHp(PLAYER_HP);
    setEnemyAnim('idle');
    setCasting(false);
    setHurt(false);
    setDmg(null);
    setQuestion(null);
    setChosen(null);
    setTurns(0);
    setPhase('pick');
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (phase !== 'ask' || !question || e.altKey || e.metaKey || e.ctrlKey) return;
    if ((e.target as HTMLElement).closest('input, textarea')) return;
    const k = e.key.toUpperCase();
    const i = /^[1-4]$/.test(k) ? Number(k) - 1 : LETTERS.indexOf(k);
    if (i >= 0 && i < question.choices.length) {
      e.preventDefault();
      answer(i);
    }
  };

  const enemyGone = phase === 'won';
  const enemyPct = (enemyHp / ENEMY.hp) * 100;
  const playerPct = (playerHp / PLAYER_HP) * 100;
  const right = question ? question.choices[question.correctIndex] : '';

  const status =
    phase === 'pick'
      ? turns === 0
        ? `A wild ${ENEMY.name} blocks the path. Pick a spell: stronger spells ask harder questions.`
        : `${ENEMY.name} is still standing. Pick your next spell.`
      : phase === 'ask'
      ? `Casting ${spell.name}. Answer to land it.`
      : phase === 'hit'
      ? `Correct! ${spell.name} hits for ${spell.damage}.`
      : phase === 'miss'
      ? `Not quite. The answer was “${right}”. ${ENEMY.name} hits back for ${ENEMY.attack}.`
      : phase === 'won'
      ? `Victory! ${ENEMY.name} is beaten and ${RESCUE_NAME} is free.`
      : 'Knocked out. Read the explanations and try again.';

  return (
    <div className="bd lp-frame" onKeyDown={onKey}>
      <i className="lp-gem lp-gem--tl" /><i className="lp-gem lp-gem--tr" /><i className="lp-gem lp-gem--bl" /><i className="lp-gem lp-gem--br" />
      <div className="lp-frame__inner">
        <div
          ref={stageRef}
          className={`bd__stage ${shaking ? 'is-shaking' : ''}`}
          role="img"
          aria-label={`Battle scene: you against ${ENEMY.name}. Your HP ${playerHp} of ${PLAYER_HP}, ${ENEMY.name} HP ${enemyHp} of ${ENEMY.hp}.`}
        >
          <BattleBackdrop mood="day" region="waystation_deck" scene={scene} />
          <div className="bd__turn lp-plate lp-plate__title">{phase === 'won' ? 'Victory' : phase === 'lost' ? 'Knocked out' : phase === 'miss' ? 'Enemy turn' : 'Your turn'}</div>

          <div className="bd__hp bd__hp--enemy lp-plate" aria-hidden="true">
            <div className="bd__hp-row">{ENEMY.name}<small>LVL 2</small></div>
            <div className="bd__bar">HP<span className="bd__bar-track"><span className="bd__bar-fill" style={{ display: 'block', width: `${enemyPct}%` }} /></span>{enemyHp}/{ENEMY.hp}</div>
          </div>

          <div key={`enemy-${enemyHit}`} className={`bd__actor bd__actor--enemy ${enemyHit && enemyAnim === 'hurt' ? 'is-hit' : ''} ${enemyGone ? 'is-gone' : ''}`}>
            <span className="bd__shadow" />
            <MonsterArt
              enemyId={ENEMY.id}
              variant={wide ? 'battle' : 'world'}
              size={wide ? 128 : 72}
              pixelScale={wide ? 1 : 3}
              hurt={enemyAnim === 'hurt'}
              charging={enemyAnim === 'charge'}
              attacking={enemyAnim === 'attack'}
            />
          </div>

          <div className={`bd__actor bd__actor--player ${hurt ? 'is-hit' : ''}`}>
            {wide ? (
              <TrainerArt variant="battle" size={108} pixelScale={1} casting={casting} hurt={hurt} />
            ) : (
              <TrainerArt variant="world" facing="right" size={54} pixelScale={2} hurt={hurt} />
            )}
          </div>

          <div className="bd__hp bd__hp--player lp-plate" aria-hidden="true">
            <div className="bd__hp-row">You<small>LVL 3</small></div>
            <div className="bd__bar">HP<span className="bd__bar-track"><span className="bd__bar-fill is-good" style={{ display: 'block', width: `${playerPct}%` }} /></span>{playerHp}/{PLAYER_HP}</div>
          </div>

          {bolt > 0 && phase === 'hit' && (
            <span
              key={`bolt-${bolt}`}
              className="bd__bolt"
              style={{ '--bolt': spell.color, '--from-x': wide ? '22%' : '20%', '--from-y': '50%', '--to-x': '78%', '--to-y': '40%' } as CSSProperties}
            />
          )}
          {dmg && <span key={dmg.key} className={`bd__dmg bd__dmg--${dmg.who}`} aria-hidden="true">-{dmg.value}</span>}
        </div>

        <div className="bd__panel">
          <p className="sr-only" aria-live="polite">{status}</p>

          {phase === 'pick' && (
            <>
              <p className="bd__say" aria-hidden="true">
                {turns === 0 ? <>A wild <b>{ENEMY.name}</b> blocks the path. Pick a spell: stronger spells ask harder questions.</> : <><b>{ENEMY.name}</b> is still standing. Pick your next spell.</>}
              </p>
              <div className="bd__spells">
                {SPELLS.map((s) => (
                  <button key={s.id} type="button" className="bd__spell lp-chunk" style={{ '--c': s.color } as CSSProperties} onClick={() => choose(s)}>
                    <strong><i />{s.name}</strong>
                    <span>{s.damage} dmg · {s.difficulty} question</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {(phase === 'ask' || phase === 'hit' || phase === 'miss') && question && (
            <>
              <div className="bd__q">
                <div className="bd__prompt">
                  <small>{spell.name} · {spell.difficulty}</small>
                  {question.prompt}
                </div>
                <div className="bd__choices" role="group" aria-label="Answers">
                  {question.choices.map((c, i) => {
                    const state = phase === 'ask' ? '' : i === question.correctIndex ? 'is-right' : i === chosen ? 'is-wrong' : '';
                    return (
                      <button key={c} type="button" className={`bd__choice lp-chunk ${state}`} disabled={phase !== 'ask'} onClick={() => answer(i)}>
                        <kbd>{LETTERS[i]}</kbd>
                        <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {phase !== 'ask' && (
                <div className="bd__row">
                  <p className="bd__say" aria-hidden="true">
                    {phase === 'hit' ? <><b>Correct!</b> {spell.name} hits for {spell.damage}.</> : <><b>Not quite.</b> {ENEMY.name} hits back for {ENEMY.attack}.</>}
                    <span className="bd__why" style={{ display: 'block' }}>{trim(question.explanation)}</span>
                  </p>
                  {enemyHp > 0 && playerHp > 0 && (
                    <button type="button" className="lp-btn lp-btn--sm lp-btn--green" onClick={() => setPhase('pick')}>Next turn</button>
                  )}
                </div>
              )}
            </>
          )}

          {phase === 'won' && (
            <div className="bd__win">
              <div className="px" aria-hidden="true"><Sprite id={`pet-${RESCUE?.id ?? 'datapup'}-0-battle`} scale={2} /></div>
              <div>
                <p className="bd__win-title">Victory!</p>
                <p className="bd__say">+{ENEMY.xp} XP · +{ENEMY.credits} credits · <b>{RESCUE_NAME}</b> joins your team.</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <Link to="/arena" className="lp-btn lp-btn--sm">Play the full Arena</Link>
                  <button type="button" className="lp-btn lp-btn--sm lp-btn--paper" onClick={reset}>Fight again</button>
                </div>
              </div>
            </div>
          )}

          {phase === 'lost' && (
            <div className="bd__row" style={{ marginTop: 0 }}>
              <p className="bd__say"><b>Knocked out.</b> Every wrong answer showed you why. Try again.</p>
              <button type="button" className="lp-btn lp-btn--sm" onClick={reset}>Fight again</button>
            </div>
          )}

          <div className="bd__row" style={{ marginTop: 12 }}>
            <span className="text-[12px] font-bold text-[rgba(255,244,220,0.6)]">Real questions from the course · keys 1–4 work too</span>
            <button type="button" className="bd__sound" aria-pressed={sound} onClick={() => setSound((s) => !s)}>
              {sound ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
              Sound {sound ? 'on' : 'off'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
