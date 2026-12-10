import { useCallback, useEffect, useLayoutEffect, useRef, useState, type AnimationEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MonsterArt from '../../arena/art/MonsterArt';
import { SPRITES } from '../../arena/sprites/manifest';
import type { ArenaRegion } from '../../arena/world/region';
import { ENEMIES } from '../../arena/data/enemies';
import { SPECIES_BY_ID } from '../../arena/data/pets';
import { useAccessibility } from '../../context/AccessibilityContext';

/**
 * The landing's bestiary: Driftfall's grimoire. It lies closed until it
 * scrolls into view, then the cover swings open and the pages turn, one
 * Driftling per spread (portrait on the left, field notes on the right).
 * Narrow screens show one page at a time.
 */

const MODULE: Record<string, string> = {
  fundamentals: 'Fundamentals',
  tools: 'AI Tools',
  ethics: 'Ethics',
  'real-world': 'Real World',
  creativity: 'Creativity',
  future: 'Future of AI',
  sustainability: 'Sustainability',
};

const REGION: Record<ArenaRegion, string> = {
  waystation_deck: 'Waystation Deck',
  shardwood: 'Shardwood',
  lumen_flats: 'Lumen Flats',
  ember_reach: 'Ember Reach',
  the_breach: 'The Breach',
  frostspire: 'Frostspire',
  the_undercity: 'The Undercity',
  the_sanctum: 'The Sanctum',
};

const MOVE: Record<string, string> = {
  strike: 'Quick strikes',
  heavy: 'Winds up a heavy blow',
  guard: 'Hides behind its guard',
  drain: 'Drains your charge',
};

// A drifter weak to each module, then the Reach's mini-boss and bosses, each in the arena it haunts.
const BEASTS: [string, ArenaRegion][] = [
  ['data-gremlin', 'waystation_deck'], ['static-sprite', 'lumen_flats'], ['facet-beetle', 'shardwood'], ['slag-crawler', 'ember_reach'],
  ['gloom-moth', 'shardwood'], ['bit-blob', 'frostspire'], ['crate-mimic', 'waystation_deck'], ['mossbound-sloth', 'lumen_flats'],
  ['token-thief', 'ember_reach'], ['jargon-jester', 'the_breach'], ['iron-golem', 'the_undercity'], ['mirror-hydra', 'the_sanctum'],
];
type Foe = (typeof ENEMIES)[number];
const SHOWN = BEASTS.map(([id, region]) => ({ e: ENEMIES.find((x) => x.id === id), region })).filter((b): b is { e: Foe; region: ArenaRegion } => !!b.e);
const KIND: Record<Foe['kind'], string> = { regular: 'Drifter', miniboss: 'Mini-boss', boss: 'Boss' };

type Page = { key: string; label: string; render: (big: boolean, go: (page: number) => void) => ReactNode };

/** Pages 0–1 are the title and contents; each beast takes two; the last two close the book. */
const FIRST_BEAST = 2;
const PAGES: Page[] = [
  {
    key: 'title',
    label: 'Title page',
    render: () => (
      <div className="bk-title">
        <p className="bk-kicker">Field guide</p>
        <h3 className="lp-display">Bestiary of the Shattered Reach</h3>
        <span className="lp-underline" aria-hidden="true" />
        <p>
          Creatures twisted by the Fracture. Each one is weak to a different module, so what you study decides how hard you hit.
        </p>
        <p className="bk-count"><b>{ENEMIES.length}</b> drifters known · <b>{ENEMIES.filter((e) => e.kind !== 'regular').length}</b> guard the way</p>
        <p className="bk-hint">Turn the page <span aria-hidden="true">→</span></p>
      </div>
    ),
  },
  {
    key: 'contents',
    label: 'Contents',
    render: (_big, go) => (
      <div className="bk-contents">
        <p className="bk-kicker">Contents</p>
        <ol>
          {SHOWN.map(({ e }, i) => (
            <li key={e.id}>
              <button type="button" onClick={() => go(FIRST_BEAST + i * 2)} className={e.kind !== 'regular' ? 'is-boss' : ''}>
                <span>{e.name}</span>
                <i aria-hidden="true" />
                <span>{FIRST_BEAST + i * 2 + 1}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    ),
  },
  ...SHOWN.flatMap(({ e, region }): Page[] => [
    {
      key: `${e.id}-art`,
      label: `${e.name}, portrait`,
      render: (big) => (
        <div className={`bk-portrait ${e.kind !== 'regular' ? 'is-boss' : ''}`}>
          <p className="bk-kicker">{KIND[e.kind]} · {REGION[region]}</p>
          <h3 className="lp-display">{e.name}</h3>
          <div className="bk-plate px" style={{ backgroundImage: `url(${SPRITES[`arena-${region}-scene`]?.src ?? '/assets/arena/backdrop-day.png'})` }} aria-hidden="true">
            <MonsterArt enemyId={e.id} size={(e.kind === 'regular' ? 128 : 144) * (big ? 2 : 1)} pixelScale={big ? 2 : 1} />
          </div>
        </div>
      ),
    },
    {
      key: `${e.id}-notes`,
      label: `${e.name}, field notes`,
      render: () => (
        <div className="bk-notes">
          <p className="bk-kicker">Field notes</p>
          <p className="bk-quote">“{e.tagline}”</p>
          <dl className="bk-stats">
            <div><dt>Health</dt><dd>{e.hp} HP</dd></div>
            <div><dt>Attack</dt><dd>{e.attack}</dd></div>
            <div><dt>Fights by</dt><dd>{(e.signature && MOVE[e.signature]) || 'Plain strikes'}</dd></div>
            <div><dt>Weak to</dt><dd>{e.id === 'jargon-jester' ? 'The modules’ vocabulary' : `${MODULE[e.weakness] ?? e.weakness} questions`}</dd></div>
            <div><dt>Found in</dt><dd>{REGION[region]}</dd></div>
            <div><dt>Reward</dt><dd>{e.xp} XP · {e.credits} credits</dd></div>
            {e.rescueSpeciesId && SPECIES_BY_ID[e.rescueSpeciesId] && <div><dt>Rescues</dt><dd>{SPECIES_BY_ID[e.rescueSpeciesId].name}</dd></div>}
          </dl>
          <p className="bk-tip">
            {e.id === 'jargon-jester'
              ? 'The Warden only takes vocabulary. Know your terms before you knock.'
              : `Study ${MODULE[e.weakness] ?? e.weakness} first: its questions hit this one hardest.`}
          </p>
        </div>
      ),
    },
  ]),
  {
    key: 'more',
    label: 'More drifters',
    render: () => (
      <div className="bk-title">
        <p className="bk-kicker">Unrecorded</p>
        <h3 className="lp-display">+{ENEMIES.length - SHOWN.length} more out in the Reach</h3>
        <span className="lp-underline" aria-hidden="true" />
        <p>The rest of these pages are blank. Fill them in yourself: every drifter you beat in Driftfall is logged in your own grimoire.</p>
        <div className="bk-silhouettes px" aria-hidden="true">
          {ENEMIES.filter((e) => !SHOWN.some((s) => s.e.id === e.id)).slice(0, 4).map((e) => (
            <MonsterArt key={e.id} enemyId={e.id} variant="world" size={48} pixelScale={2} />
          ))}
        </div>
      </div>
    ),
  },
  {
    key: 'end',
    label: 'Enter the Arena',
    render: () => (
      <div className="bk-title bk-end">
        <h3 className="lp-display">Ready to meet them?</h3>
        <p>No account and no download. Pick a partner and step into the Waystation.</p>
        <Link to="/arena" className="lp-btn lp-btn--green">Enter the Arena</Link>
      </div>
    ),
  },
];

type Turn = { dir: 1 | -1; from: number; to: number };

export default function BestiaryBook() {
  const { reduceMotion } = useAccessibility();
  const rootRef = useRef<HTMLDivElement>(null);
  const [single, setSingle] = useState(false);
  const [big, setBig] = useState(true);
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [pos, setPos] = useState(0); // first page on show
  const [turn, setTurn] = useState<Turn | null>(null);
  const per = single ? 1 : 2;
  const last = PAGES.length - per;

  // One page at a time when two won't fit side by side.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const check = () => {
      const w = el.clientWidth;
      setSingle(w < 720);
      setBig((w < 720 ? w : w / 2) >= 400);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setPos((p) => p - (p % per)), [per]);

  // The cover swings open the first time the book is well into view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || open || opening) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      if (reduceMotion) setOpen(true);
      else setOpening(true);
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, [open, opening, reduceMotion]);

  const flip = useCallback((to: number) => {
    if (!open || turn) return;
    const target = Math.max(0, Math.min(last, to - (to % per)));
    if (target === pos) return;
    if (reduceMotion) { setPos(target); return; }
    // A jump turns a single leaf; the pages under it are the destination's.
    setTurn({ dir: target > pos ? 1 : -1, from: pos, to: target });
  }, [open, turn, last, per, pos, reduceMotion]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); flip(pos + per); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); flip(pos - per); }
  };

  const page = (i: number, side: 'l' | 'r' | 's') => {
    const p = PAGES[i];
    return (
      <div className={`bk-page bk-page--${side === 's' ? 'r' : side}`}>
        {p && <div className="bk-page__in">{p.render(big, flip)}</div>}
        {p && <span className="bk-folio" aria-hidden="true">{i + 1}</span>}
      </div>
    );
  };

  // What lies flat under a turning leaf, and what the leaf shows on each face.
  let left = pos;
  let right = pos + 1;
  let leaf: { front: number | null; back: number | null; dir: 1 | -1 } | null = null;
  if (turn) {
    const { dir, from, to } = turn;
    if (single) {
      left = dir > 0 ? to : from;
      leaf = dir > 0 ? { front: from, back: null, dir } : { front: to, back: null, dir };
    } else if (dir > 0) {
      left = from; right = to + 1;
      leaf = { front: from + 1, back: to, dir };
    } else {
      left = to; right = from + 1;
      leaf = { front: to + 1, back: from, dir };
    }
  }

  const title = (i: number) => PAGES[i]?.label.split(',')[0] ?? '';
  const here = single ? `Page ${pos + 1} of ${PAGES.length}` : `Pages ${pos + 1}–${pos + 2} of ${PAGES.length}`;

  return (
    <div className="bk-wrap">
      <div
        ref={rootRef}
        className={`bk ${single ? 'bk--single' : ''} ${open ? 'is-open' : opening ? 'is-opening' : 'is-closed'}`}
        role="region"
        aria-roledescription="book"
        aria-label="Bestiary"
        tabIndex={open ? 0 : -1}
        onKeyDown={onKey}
      >
        <div className="bk-spread">
          <div className="bk-base" aria-hidden="true" />
          {single ? (
            <div className="bk-side bk-side--s" aria-live="polite">{page(left, 's')}</div>
          ) : (
            <>
              <div className="bk-side bk-side--l">{open ? page(left, 'l') : null}</div>
              <div className="bk-side bk-side--r" aria-live="polite">{page(right, 'r')}</div>
            </>
          )}

          {leaf && (
            <div
              className={`bk-leaf ${leaf.dir > 0 ? 'bk-leaf--fwd' : 'bk-leaf--back'}`}
              onAnimationEnd={(e: AnimationEvent) => { if (e.target === e.currentTarget) { setPos(turn!.to); setTurn(null); } }}
              aria-hidden="true"
            >
              <div className="bk-face bk-face--front">{leaf.front !== null ? page(leaf.front, 'r') : null}</div>
              <div className="bk-face bk-face--back">{leaf.back !== null ? page(leaf.back, 'l') : <div className="bk-page bk-page--blank" />}</div>
            </div>
          )}

          {!open && (
            <div
              className="bk-leaf bk-cover"
              onAnimationEnd={(e: AnimationEvent) => { if (e.target === e.currentTarget) { setOpen(true); setOpening(false); } }}
              aria-hidden="true"
            >
              <div className="bk-face bk-face--front bk-cover__front px" />
              <div className="bk-face bk-face--back">{single ? <div className="bk-page bk-page--blank" /> : page(0, 'l')}</div>
            </div>
          )}
        </div>

        {!open && !opening && (
          <button type="button" className="bk-openbtn lp-btn lp-btn--sm" onClick={() => (reduceMotion ? setOpen(true) : setOpening(true))}>
            Open the bestiary
          </button>
        )}
      </div>

      <div className={`bk-controls ${open ? '' : 'is-hidden'}`}>
        <button type="button" className="lp-arrow bk-arrow" onClick={() => flip(pos - per)} disabled={!open || pos === 0} aria-label="Previous page">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <p className="bk-where" aria-live="polite">
          <span className="sr-only">{here}. </span>
          <span aria-hidden="true">{title(pos)}{!single && PAGES[pos + 1] && title(pos + 1) !== title(pos) ? ` · ${title(pos + 1)}` : ''}</span>
        </p>
        <button type="button" className="lp-arrow bk-arrow" onClick={() => flip(pos + per)} disabled={!open || pos >= last} aria-label="Next page">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="bk-ribbons" role="group" aria-label="Jump to a Driftling">
        {SHOWN.map(({ e }, i) => {
          const at = FIRST_BEAST + i * 2;
          const on = pos <= at + 1 && at < pos + per;
          return (
            <button key={e.id} type="button" className={`bk-tab px ${on ? 'is-on' : ''}`} onClick={() => flip(at)} disabled={!open} aria-label={e.name} aria-pressed={on} title={e.name}>
              <MonsterArt enemyId={e.id} variant="world" size={32} pixelScale={1} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
