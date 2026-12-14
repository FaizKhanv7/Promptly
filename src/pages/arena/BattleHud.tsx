// The battle's on-stage interface: a compact status plate on the ground under each fighter, a glowing ring under whoever is
// acting, the spell book in the bottom-left corner with its ability cards fanned out beside it, and the pet's order cards in
// the bottom-right corner.

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Brain, FlaskConical, Globe, Leaf, Library, Lightbulb, Lock, Palette, Rocket, Scale, ShieldHalf, Sparkles, Star, Wrench, Zap, type LucideIcon } from 'lucide-react';
import { MODULES } from '../../data/modules';
import { ITEMS, type ItemId } from '../../arena/data/items';
import { BUFFS, type BuffId } from '../../arena/data/trader';
import type { TopicId } from '../../arena/types';
import { ELEMENT_STYLE, type Element, type PetMoveId, type PetMoveKind } from '../../arena/data/petMoves';
import { SPRITES } from '../../arena/sprites/manifest';
import { Sigil } from './BattleBook';
import './BattleHud.css';

const TOPIC_ICON: Record<string, LucideIcon> = { brain: Brain, wrench: Wrench, scale: Scale, globe: Globe, palette: Palette, rocket: Rocket, leaf: Leaf };

export function TopicIcon({ topic, className = 'h-3 w-3' }: { topic: TopicId; className?: string }) {
  const Icon = TOPIC_ICON[MODULES.find((m) => m.id === topic)?.icon ?? 'brain'] ?? Brain;
  return <Icon className={className} aria-hidden="true" />;
}

type Pt = { x: number; y: number };

/** A row of small pips: charge, or the pet's meter. */
export function Pips({ filled, total, color, label }: { filled: number; total: number; color: string; label: string }) {
  return (
    <span className="hud-pips" role="img" aria-label={`${label}: ${filled} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="hud-pip" style={i < filled ? { background: color, borderColor: '#2A1E14' } : undefined} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Health with its exact numbers printed on the bar; a pale trailing segment shows what the last hit took. */
export function PlateHp({ value, max, label, tone }: { value: number; max: number; label: string; tone: 'ally' | 'foe' }) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  const fill = tone === 'foe' ? '#B5382E' : pct > 30 ? '#2F8F57' : pct > 15 ? '#C08A1E' : '#B5382E';
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} className="hud-hp">
      <div className="hud-hp-ghost" style={{ width: `${pct}%` }} />
      <div className="hud-hp-fill" style={{ width: `${pct}%`, background: fill }} />
      <span className="hud-hp-text" aria-hidden="true">{Math.max(0, Math.round(value))} / {max}</span>
    </div>
  );
}

/**
 * A fighter's status, on the ground right under its feet: name and level, an optional weakness badge, health with numbers,
 * and a row of pips or a short note.
 */
export function UnitPlate({
  at,
  width,
  name,
  level,
  hp,
  maxHp,
  tone,
  weakness,
  tag,
  children,
}: {
  at: Pt;
  width: number;
  name: string;
  level: number;
  /** Leave out for a fighter whose health is shared with the wizard's. */
  hp?: number;
  maxHp?: number;
  tone: 'ally' | 'foe';
  weakness?: { topic: TopicId; label: string };
  tag?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={`hud-plate hud-plate-${tone}`} style={{ left: at.x, top: at.y, width }}>
      <div className="hud-plate-head">
        <span className="hud-level" aria-label={`Level ${level}`}>
          <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" /> {level}
        </span>
        <span className="hud-name">{name}</span>
        {tag}
      </div>
      {hp !== undefined && maxHp !== undefined && <PlateHp value={hp} max={maxHp} label={`${name} health`} tone={tone} />}
      {(weakness || children) && (
        <div className="hud-plate-foot">
          {weakness && (
            <span className="hud-weak" title={`Weak to ${weakness.label}`}>
              Weak to <TopicIcon topic={weakness.topic} /> <span className="sr-only">{weakness.label}</span>
            </span>
          )}
          {children}
        </div>
      )}
    </div>
  );
}

/** The glowing ring on the ground under the fighter whose move it is. */
export function ActorRing({ at, width, color }: { at: Pt; width: number; color: string }) {
  const reduce = !!useReducedMotion();
  return (
    <motion.div
      layout={!reduce}
      className="hud-ring"
      style={{ left: at.x - width / 2, top: at.y - width * 0.13, width, height: width * 0.26, '--ring': color } as CSSProperties}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      aria-hidden="true"
    >
      <span className="hud-ring-inner" />
    </motion.div>
  );
}

export type Ability = {
  key: string;
  id: 'spark' | 'bolt' | 'nova' | 'guard';
  name: string;
  /** Damage, or 0 for Guard. */
  power: number;
  /** 1-5: how sure the hit is, from the question's difficulty (easier questions are easier to land). */
  aim: number;
  /** Right answers it takes, counting the one that casts it. */
  questions: number;
  /** Charge it spends (one is earned per right answer). */
  cost: number;
  /** Right answers in a row it needs and uses up (Nova). */
  streak?: number;
  difficulty: string;
  blurb: string;
  ink: string;
  disabled: boolean;
  /** Why the card can't be played right now. */
  note?: string;
};

const MAX_POWER = 100;

function Bars({ value, of, label }: { value: number; of: number; label: string }) {
  return (
    <span className="hud-bars" role="img" aria-label={`${label}: ${value} of ${of}`}>
      {Array.from({ length: of }, (_, i) => <span key={i} className={i < value ? 'is-on' : ''} aria-hidden="true" />)}
    </span>
  );
}

function Tooltip({ a }: { a: Ability }) {
  return (
    <div className="hud-tip" role="tooltip" id={`tip-${a.id}`}>
      <p className="hud-tip-name" style={{ color: a.ink }}>{a.name}</p>
      <p className="hud-tip-blurb">{a.blurb}</p>
      <dl className="hud-tip-stats">
        <dt>Power</dt>
        <dd><Bars value={a.power ? Math.max(1, Math.round((a.power / MAX_POWER) * 5)) : 0} of={5} label="Power" /> <span>{a.power ? `${a.power} dmg` : 'none'}</span></dd>
        <dt>Aim</dt>
        <dd><Bars value={a.aim} of={5} label="Aim" /> <span>{a.difficulty}</span></dd>
        <dt>Questions</dt>
        <dd>{a.streak ? `${a.streak} right in a row` : a.questions === 1 ? '1 to cast' : `${a.questions}: charge from ${a.cost} right answers, then cast`}</dd>
        <dt>Cost</dt>
        <dd>{a.streak ? 'uses up the streak' : a.cost ? `${a.cost} charge` : 'free'}</dd>
      </dl>
      {a.note && <p className="hud-tip-note">{a.note}</p>}
    </div>
  );
}

/**
 * The spell book, closed in the bottom-left corner, with one card per ability fanned out beside it. Hovering or focusing a
 * card lifts it and shows its Power, Aim, question count and charge; clicking (or its number key) casts it.
 */
export function SpellFan({
  abilities,
  onCast,
  compact,
  charge,
  maxCharge,
  locked,
  nudge = 0,
  onLibrary,
}: {
  abilities: Ability[];
  onCast: (id: Ability['id']) => void;
  compact: boolean;
  charge: number;
  maxCharge: number;
  /** Why the book is locked (its region's book is unread). While set, the cards stay shut and the book explains itself. */
  locked?: string;
  /** Bumps when the player tries to cast while locked, so the explanation shows again. */
  nudge?: number;
  onLibrary?: () => void;
}) {
  const reduce = !!useReducedMotion();
  const [openState, setOpen] = useState(true);
  const [notice, setNotice] = useState(false);
  const open = !locked && openState;
  useEffect(() => {
    if (locked && nudge > 0) setNotice(true);
  }, [locked, nudge]);
  const [focus, setFocus] = useState<Ability['id'] | null>(null);
  const book = SPRITES['book-closed'];
  const n = abilities.length;
  return (
    <div className={`hud-fan ${compact ? 'is-compact' : ''}`} aria-label="Spell book">
      <button
        type="button"
        className="hud-book"
        onClick={() => (locked ? setNotice((n) => !n) : setOpen((o) => !o))}
        aria-expanded={open}
        aria-label={locked ? 'Spell book (locked)' : open ? 'Close the spell book' : 'Open the spell book'}
        data-locked={locked ? '' : undefined}
      >
        {book ? <img src={book.src} alt="" draggable={false} style={{ imageRendering: 'pixelated' }} /> : <span className="hud-book-fallback" />}
        {locked ? (
          <span className="hud-book-lock"><Lock className="h-4 w-4" aria-hidden="true" /> Locked</span>
        ) : (
          <span className="hud-book-charge"><Zap className="h-3 w-3" aria-hidden="true" /> {charge}/{maxCharge}</span>
        )}
      </button>
      {locked && notice && (
        <div className="hud-locknote" role="alert">
          <p className="hud-locknote-title"><Lock className="h-3.5 w-3.5" aria-hidden="true" /> Spellbook locked</p>
          <p>{locked}.</p>
          {onLibrary && (
            <button type="button" className="hud-locknote-go" onClick={onLibrary}>
              <Library className="h-3.5 w-3.5" aria-hidden="true" /> Go to the Library
            </button>
          )}
        </div>
      )}
      <ul className="hud-cards" data-open={open || undefined}>
        {abilities.map((a, i) => {
          const tilt = compact ? 0 : (i - (n - 1) / 2) * 5;
          const lifted = focus === a.id;
          return (
            <motion.li
              key={a.id}
              initial={reduce ? false : { opacity: 0, x: -60, rotate: -20 }}
              animate={open ? { opacity: 1, x: 0, rotate: lifted ? 0 : tilt, y: lifted ? -16 : Math.abs(tilt) * 1.2 } : { opacity: 0, x: -60 - i * 20, rotate: -20, y: 20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: reduce ? 0 : open ? i * 0.04 : 0 }}
              style={{ zIndex: lifted ? 10 : i, pointerEvents: open ? 'auto' : 'none' }}
            >
              <button
                type="button"
                className="hud-card"
                data-autofocus={i === 0 ? '' : undefined}
                disabled={a.disabled}
                aria-keyshortcuts={a.key}
                aria-describedby={lifted ? `tip-${a.id}` : undefined}
                onClick={() => onCast(a.id)}
                onPointerEnter={() => setFocus(a.id)}
                onPointerLeave={() => setFocus((f) => (f === a.id ? null : f))}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setFocus(a.id); }}
                onBlur={() => setFocus((f) => (f === a.id ? null : f))}
                style={{ '--ink': a.ink } as CSSProperties}
              >
                <span className="hud-card-key" aria-hidden="true">{a.key}</span>
                <span className="hud-card-sigil">
                  {a.id === 'guard' ? <ShieldHalf className="h-full w-full" aria-hidden="true" /> : <Sigil spell={a.id} className="h-full w-full" />}
                </span>
                <span className={`hud-card-name ${a.name.length > 6 ? 'is-long' : ''}`}>{a.name}</span>
                <span className="hud-card-meta">
                  {a.power ? `${a.power} dmg` : 'Block 70%'}
                  <span className="hud-card-cost">
                    {a.streak ? `${a.streak} in a row` : a.cost === 0 ? 'Free' : Array.from({ length: a.cost }, (_, k) => <span key={k} className="hud-card-stud" aria-hidden="true" />)}
                    {a.cost > 0 && <span className="sr-only">Costs {a.cost} charge</span>}
                  </span>
                </span>
                {a.note && <span className="hud-card-note">{a.note}</span>}
              </button>
              {lifted && <Tooltip a={a} />}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

/** A small pixel glyph for a pet move: its element for an attack, or what a support move does. */
export function MoveGlyph({ element, kind, className }: { element: Element; kind: PetMoveKind; className?: string }) {
  const paths: Record<string, string> = {
    fire: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 3 1 4 2 4 0-3-1-6 1-9z',
    storm: 'M14 1 4 14h7l-2 9 10-13h-7l2-9z',
    light: 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0-5v3m0 18v3M0 12h3m18 0h3M3.5 3.5l2 2m13 13 2 2m0-17-2 2m-13 13-2 2',
    crystal: 'M12 1 21 9 12 23 3 9z',
    shade: 'M15 2a10 10 0 1 0 7 15A8 8 0 0 1 15 2z',
    star: 'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z',
    shield: 'M12 1 21 5v6c0 6-4 10-9 12-5-2-9-6-9-12V5z',
    heal: 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z',
    insight: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12zm11-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  };
  const d = paths[kind === 'attack' ? element : kind];
  // The sun is drawn in outline (its rays are lines); the rest are solid shapes.
  const outline = kind === 'attack' && element === 'light';
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d={d} fill={outline ? 'none' : 'currentColor'} stroke={outline ? 'currentColor' : 'none'} strokeWidth={outline ? 2.5 : 0} fillRule="evenodd" />
      {kind === 'attack' && element === 'crystal' && <path d="M3 9h18M8 9l4 14 4-14" fill="none" stroke="#FFF8E6" strokeWidth="1.5" />}
    </svg>
  );
}

export type PetCard = {
  id: PetMoveId;
  key: string;
  name: string;
  kind: PetMoveKind;
  power: number;
  /** Turns it rests after use, and turns it still has to rest now. */
  cooldown: number;
  rest: number;
  /** Level that unlocks it, when the pet has not evolved far enough yet. */
  unlockAt?: number;
  blurb: string;
};

const KIND_LABEL: Record<PetMoveKind, string> = { attack: 'dmg', shield: 'Shield', heal: 'Heal', insight: 'Hint' };

/**
 * The pet's moves, bottom-right: pick one as its order for the turn (click or Q/W/E). The pet carries the order out when you
 * answer right. A move that is resting or not unlocked yet is greyed out and says why.
 */
export function PetOrders({
  petName,
  element,
  cards,
  order,
  onOrder,
  compact,
  stacked,
}: {
  petName: string;
  element: Element;
  cards: PetCard[];
  order: PetMoveId | null;
  onOrder: (id: PetMoveId) => void;
  compact: boolean;
  /** Not enough width beside the spell cards: sit above them instead. */
  stacked: boolean;
}) {
  const reduce = !!useReducedMotion();
  const [tip, setTip] = useState<PetMoveId | null>(null);
  const style = ELEMENT_STYLE[element];
  return (
    <div className={`hud-pets ${compact ? 'is-compact' : ''} ${stacked ? 'is-stacked' : ''}`} style={{ '--el': style.core, '--el-glow': style.glow } as CSSProperties}>
      <p className="hud-pets-label">
        {order
          ? <>{cards.find((c) => c.id === order)?.name ?? 'Move'} ready <span>· now cast a spell (1–4) and answer right: {petName} attacks too</span></>
          : <>{petName}’s attack <span>· 1) pick a move (Q/W/E)  2) cast a spell  3) answer right</span></>}
      </p>
      <div className="hud-pets-row" role="radiogroup" aria-label={`${petName}’s order for this turn`}>
        {cards.map((c, i) => {
          const locked = c.unlockAt !== undefined;
          const resting = !locked && c.rest > 0;
          const chosen = order === c.id;
          const stat = c.kind === 'attack' ? `${c.power} ${KIND_LABEL.attack}` : c.kind === 'heal' ? `Heal ${c.power}` : KIND_LABEL[c.kind];
          return (
            <motion.div key={c.id} className="hud-pcard-wrap" initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: chosen ? -8 : 0 }} transition={{ type: 'spring', stiffness: 320, damping: 24, delay: reduce ? 0 : i * 0.04 }}>
              <button
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-keyshortcuts={c.key}
                aria-describedby={tip === c.id ? `ptip-${c.id}` : undefined}
                disabled={locked || resting}
                className={`hud-pcard ${chosen ? 'is-chosen' : ''}`}
                onClick={() => onOrder(c.id)}
                onPointerEnter={() => setTip(c.id)}
                onPointerLeave={() => setTip((t) => (t === c.id ? null : t))}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setTip(c.id); }}
                onBlur={() => setTip((t) => (t === c.id ? null : t))}
              >
                <span className="hud-card-key" aria-hidden="true">{c.key}</span>
                <MoveGlyph element={element} kind={c.kind} className="hud-pcard-glyph" />
                <span className={`hud-pcard-name ${c.name.length > 10 ? 'is-long' : ''}`}>{c.name}</span>
                <span className="hud-pcard-meta">{locked ? `Lv ${c.unlockAt}` : resting ? `Rests ${c.rest}` : stat}</span>
                {chosen && <span className="hud-pcard-flag">Order</span>}
              </button>
              {tip === c.id && (
                <div className="hud-tip hud-ptip" role="tooltip" id={`ptip-${c.id}`}>
                  <p className="hud-tip-name" style={{ color: '#4A2E16' }}>{c.name}</p>
                  <p className="hud-tip-blurb">{c.blurb}</p>
                  <dl className="hud-tip-stats">
                    <dt>Element</dt>
                    <dd>{style.label}</dd>
                    <dt>Effect</dt>
                    <dd>{stat}</dd>
                    <dt>Rest</dt>
                    <dd>{c.cooldown ? `${c.cooldown} turn${c.cooldown > 1 ? 's' : ''} after use` : 'none, use it every turn'}</dd>
                  </dl>
                  {locked && <p className="hud-tip-note">Unlocks when your pet evolves at level {c.unlockAt}</p>}
                  {resting && <p className="hud-tip-note">Resting for {c.rest} more turn{c.rest > 1 ? 's' : ''}</p>}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

const ITEM_ICON: Record<ItemId, LucideIcon> = { potion: FlaskConical, mega: FlaskConical, cell: Zap, scroll: Lightbulb, charm: ShieldHalf };

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** A leather rucksack drawn in pixels: flap, two buckled straps, a zipped front pocket and a pocket on each side. */
function Backpack() {
  return (
    <svg viewBox="0 0 32 36" className="hud-pack-art" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="11" y="1" width="10" height="2" fill="#2A1A10" />
      <rect x="10" y="2" width="2" height="4" fill="#2A1A10" />
      <rect x="20" y="2" width="2" height="4" fill="#2A1A10" />
      <rect x="2" y="14" width="4" height="12" fill="#2A1A10" />
      <rect x="26" y="14" width="4" height="12" fill="#2A1A10" />
      <rect x="3" y="15" width="2" height="10" fill="#9A6234" />
      <rect x="27" y="15" width="2" height="10" fill="#9A6234" />
      <rect x="5" y="4" width="22" height="30" fill="#2A1A10" />
      <rect x="6" y="5" width="20" height="28" fill="#8B5A2B" />
      <rect x="6" y="5" width="20" height="11" fill="#A06A36" />
      <rect x="8" y="15" width="16" height="1" fill="#5E3A1B" />
      <rect x="9" y="6" width="2" height="1" fill="#C48A52" />
      <rect x="9" y="17" width="14" height="14" fill="#2A1A10" />
      <rect x="10" y="18" width="12" height="12" fill="#7A4D24" />
      <rect x="11" y="21" width="10" height="1" fill="#2A1A10" />
      <rect x="14" y="22" width="4" height="1" fill="#D9A441" />
      <rect x="9" y="5" width="2" height="14" fill="#5E3A1B" />
      <rect x="21" y="5" width="2" height="14" fill="#5E3A1B" />
      <rect x="8" y="11" width="4" height="4" fill="#2A1A10" />
      <rect x="20" y="11" width="4" height="4" fill="#2A1A10" />
      <rect x="9" y="12" width="2" height="2" fill="#E3B455" />
      <rect x="21" y="12" width="2" height="2" fill="#E3B455" />
      <rect x="6" y="33" width="20" height="1" fill="#5E3A1B" />
    </svg>
  );
}

/**
 * The Items tab: a leather backpack button, and when open a horizontal inventory of what you bought from the Trader.
 * `usable` says which items would do something right now. Timed spells show their clock; they run on their own once bought.
 */
export function ItemsBar({
  bag,
  usable,
  open,
  onToggle,
  onUse,
  buffs,
  high,
}: {
  bag: Record<ItemId, number>;
  usable: Record<ItemId, boolean>;
  open: boolean;
  onToggle: () => void;
  onUse: (id: ItemId) => void;
  buffs: Partial<Record<BuffId, number>> | undefined;
  /** Lift the strip above the ability cards on narrow screens. */
  high: boolean;
}) {
  const total = ITEMS.reduce((n, i) => n + (bag[i.id] ?? 0), 0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open]);
  const spells = BUFFS.filter((b) => b.id !== 'haste');
  return (
    <>
      <button type="button" className={`hud-pack ${open ? 'is-open' : ''}`} aria-expanded={open} aria-keyshortcuts="I" aria-label={`Items, ${total} in the bag`} onClick={onToggle}>
        <Backpack />
        <span className="hud-pack-n">{total}</span>
        <span className="hud-pack-label">Items · I</span>
      </button>
      {open && (
        <div className={`hud-items ${high ? 'is-high' : ''}`} role="group" aria-label="Items">
          <p className="hud-items-head"><b>Backpack</b><span>Free to use: it doesn't take your turn. Restock at the Trader.</span></p>
          <ul className="hud-items-row">
            {ITEMS.map((it) => {
              const Icon = ITEM_ICON[it.id];
              const n = bag[it.id] ?? 0;
              return (
                <li key={it.id}>
                  <button type="button" className="hud-slot" disabled={n < 1 || !usable[it.id]} onClick={() => onUse(it.id)} style={{ '--ink': it.color } as CSSProperties} title={it.long}>
                    <span className="hud-slot-n">×{n}</span>
                    <Icon className="hud-slot-ico" aria-hidden="true" />
                    <span className="hud-slot-name">{it.name}</span>
                    <span className="hud-slot-fx">{n < 1 ? 'None left' : usable[it.id] ? it.blurb : 'No use right now'}</span>
                  </button>
                </li>
              );
            })}
            {spells.map((b) => {
              const left = (buffs?.[b.id] ?? 0) - now;
              return (
                <li key={b.id}>
                  <div className={`hud-slot hud-slot-spell ${left > 0 ? 'is-on' : ''}`} style={{ '--ink': b.color } as CSSProperties} title={b.blurb}>
                    <span className="hud-slot-n">{left > 0 ? clock(left) : 'Off'}</span>
                    <Sparkles className="hud-slot-ico" aria-hidden="true" />
                    <span className="hud-slot-name">{b.name}</span>
                    <span className="hud-slot-fx">{left > 0 ? 'Running' : 'Buy at the Trader'}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
