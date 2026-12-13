// Inside the Library: a room you walk around in, like the rest of Driftfall.
//
// The stacks on the left hold a bookcase per module: walk up to one and its book (the
// module's article) comes off the shelf and opens. The computer lab on the right has a
// computer per module with its video and flashcards. Pip works the desk under the great
// window and says what to study next.
// Finishing anything completes the same course step as the module pages, and
// drifters outside only ask about what's been studied (../lib/knowledge.ts).
// Walk out through the door at the bottom, or press Escape.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useArena } from '../ArenaContext';
import { MODULES } from '../../data/modules';
import { accountStorageKey } from '../../lib/accountStorage';
import { stageOf } from '../data/pets';
import { newlyAskable, pipAdvice, studiedCount, type Learned, type StudyTarget } from '../lib/knowledge';
import { playSfx } from '../lib/sfx';
import { useLearned } from '../useLearned';
import { NpcSvg } from '../art/WorldArt';
import PetArt from '../art/PetArt';
import TrainerArt from '../art/TrainerArt';
import { WORLD_SIZE_LIBRARY } from '../wizard/render';
import FxCanvas, { type FxApi } from '../fx/FxCanvas';
import { SPRITES_ON } from '../sprites/flag';
import { TILE } from '../sprites/scale';
import Sprite from '../sprites/Sprite';
import { SPRITES } from '../sprites/manifest';
import Dialogue from './Dialogue';
import type { DialogNode } from './dialogs';
import LibraryReader, { StudyMeter, cover, shortTitle, type ReaderView } from './LibraryReader';
import LibraryBook, { type BookOrigin } from './LibraryBook';
import { LibraryBanner, TargetMarker } from './LibraryCoach';
import { TUTORIAL_MODULE, skipTutorial, tutorialSkipped, tutorialStep } from './libraryTutorial';
import { DESKS, DIR_STEP, DOOR_X, FIRE_AT, PIP_AT, PIP_DESK, ROOM_H, ROOM_PIECES, ROOM_SPAWN, ROOM_W, SCONCES, STACKS, TABLES, roomBlocked, roomTileSize, routeTo, spotAt, type Dir, type RoomSpot } from './libraryMap';

const STEP_MS = 170;
const VISITED_KEY = 'promptly-library-visited-v1';
const KEY_DIRS: Record<string, Dir> = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };

type Pt = { x: number; y: number };
/** What's open: a module's book (and the shelf it came off) or a module's computer. */
type Open = { kind: 'book'; id: string; from: BookOrigin | null } | ReaderView;

const moduleAt = (index: number) => MODULES[index] ?? null;

/** What a spot is called, and what pressing E there does. */
function describe(spot: RoomSpot, learned: Learned): { name: string; verb: string } {
  if (spot.kind === 'shelf') {
    const m = moduleAt(spot.index);
    return { name: m ? `${shortTitle(m.id)} book` : 'Bookcase', verb: m && learned[m.id]?.article ? 'Read again' : 'Read' };
  }
  if (spot.kind === 'pc') {
    const m = moduleAt(spot.index);
    return { name: m ? `${shortTitle(m.id)} computer` : 'Computer', verb: 'Use' };
  }
  if (spot.kind === 'pip') return { name: 'Pip', verb: 'Talk' };
  if (spot.kind === 'door') return { name: 'Way out', verb: 'Leave' };
  return { name: spot.name, verb: 'Look' };
}

/** Where a spot's label sits, in tiles: the middle of its top edge. */
function labelAt(spot: RoomSpot, tile: Pt): Pt {
  if (spot.kind === 'shelf') {
    const s = STACKS[spot.index];
    return { x: s.x + 2, y: s.row - 2.65 };
  }
  if (spot.kind === 'pc') {
    const d = DESKS[Math.floor(spot.index / 2)];
    return { x: d.x + (spot.index % 2) * 2 + 1, y: d.row - 1.85 };
  }
  if (spot.kind === 'pip') return { x: PIP_DESK.x + PIP_DESK.w / 2, y: PIP_AT.y - 1.1 };
  if (spot.kind === 'door') return { x: DOOR_X[0] + 1, y: ROOM_H - 1.1 };
  return { x: tile.x + 0.5, y: tile.y - 0.2 };
}

/** How tall each piece's art stands, in tiles, so a click on the top of a bookcase still means the bookcase. */
const PIECE_H: Record<string, number> = { stack: 3.6, pcdesk: 2.9, pipdesk: 2.7, table: 2.25 };
const TALL = [
  ...STACKS.map((p) => ({ ...p, h: PIECE_H.stack })),
  ...DESKS.map((p) => ({ ...p, h: PIECE_H.pcdesk })),
  { ...PIP_DESK, h: PIECE_H.pipdesk },
  ...TABLES.map((p) => ({ ...p, h: PIECE_H.table })),
].sort((a, b) => b.row - a.row);

/** The tile a click means. Tall art (bookcases, the desk's monitors, the counter, the table) counts as its own tile. */
function tileForClick(px: number, py: number, T: number): Pt {
  const x = Math.floor(px / T);
  const y = Math.floor(py / T);
  for (const p of TALL) if (x >= p.x && x < p.x + p.w && py >= (p.row + 1 - p.h) * T && py < (p.row + 1) * T) return { x, y: p.row };
  if (px >= (PIP_AT.x + 0.1) * T && px < (PIP_AT.x + 1.9) * T && py >= (PIP_AT.y - 1.2) * T && py < (PIP_AT.y + 1) * T) return { ...PIP_AT };
  if (y >= 0 && y < 4) return { x, y: 3 };
  return { x, y };
}

/** The bookcase or computer tile for a module, on the side nearest the player. */
function targetTile(t: StudyTarget, from: Pt): Pt {
  const i = Math.max(0, MODULES.findIndex((m) => m.id === t.moduleId));
  if (t.step === 'article') {
    const s = STACKS[i];
    return { x: Math.min(s.x + 3, Math.max(s.x, from.x)), y: s.row };
  }
  const d = DESKS[Math.floor(i / 2)];
  return { x: d.x + (i % 2) * 2 + (from.x > d.x + (i % 2) * 2 ? 1 : 0), y: d.row };
}

export default function LibraryInterior({ onExit }: { onExit: () => void }) {
  const { save, activePet } = useArena();
  const learned = useLearned();
  const count = studiedCount(learned);
  const reduce = !!useReducedMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<FxApi>(null);
  const [size, setSize] = useState({ w: 1100, h: 640 });
  const T = roomTileSize(size.w, size.h);
  const scale = T / TILE;

  const [pos, setPos] = useState<Pt>(ROOM_SPAWN);
  const [prev, setPrev] = useState<Pt>({ x: ROOM_SPAWN.x, y: ROOM_SPAWN.y });
  const [facing, setFacing] = useState<Dir>('up');
  const [moving, setMoving] = useState(false);
  const [reader, setReader] = useState<Open | null>(null);
  const [dialog, setDialog] = useState<DialogNode | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const [toast, setToast] = useState<string[] | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [skipped, setSkipped] = useState(() => tutorialSkipped());
  const tutStep = tutorialStep(learned);
  const tutOn = !skipped && tutStep !== 'done';

  const posRef = useRef<Pt>(ROOM_SPAWN);
  const facingRef = useRef<Dir>('up');
  const readerRef = useRef<Open | null>(null);
  const dialogRef = useRef<DialogNode | null>(null);
  const leavingRef = useRef(false);
  const heldRef = useRef<Dir[]>([]);
  const queueRef = useRef<Dir[]>([]);
  const afterRef = useRef<(() => void) | null>(null);
  const lastStep = useRef(-Infinity);
  const moveTimer = useRef<number | null>(null);
  readerRef.current = reader;
  dialogRef.current = dialog;

  const busy = () => !!readerRef.current || !!dialogRef.current || leavingRef.current;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    el.focus();
    return () => ro.disconnect();
  }, []);

  // Where the room sits on screen: centred when it fits, otherwise it follows the player.
  const roomW = ROOM_W * T;
  const roomH = ROOM_H * T;
  const camera = (n: number, view: number, room: number) => (room <= view ? (view - room) / 2 : Math.min(0, Math.max(view - room, view / 2 - (n + 0.5) * T)));
  const offX = camera(pos.x, size.w, roomW);
  // On a phone the HUD gets its own strip under the room instead of covering the door.
  const offY = camera(pos.y, size.w < 640 ? size.h - 110 : size.h, roomH);
  const screenOf = (p: Pt) => ({ x: offX + (p.x + 0.5) * T, y: offY + (p.y + 0.4) * T });

  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    heldRef.current = [];
    queueRef.current = [];
    setLeaving(true);
    playSfx('whoosh', save.sound);
    window.setTimeout(onExit, reduce ? 0 : 340);
  }, [onExit, reduce, save.sound]);

  /** Where on screen a module's bookcase is, for the book to fly from. */
  const shelfOrigin = (index: number): BookOrigin => {
    const s = STACKS[index];
    return { x: offX + (s.x + 2) * T - T * 0.22, y: offY + (s.row - 1.6) * T, w: T * 0.44, h: T * 0.7 };
  };

  const openReader = (v: Open) => {
    heldRef.current = [];
    queueRef.current = [];
    playSfx('select', save.sound);
    setReader(v);
  };

  const closeReader = () => {
    setReader(null);
    rootRef.current?.focus();
  };

  const say = (node: DialogNode) => {
    heldRef.current = [];
    queueRef.current = [];
    playSfx('select', save.sound);
    setDialog(node);
  };

  /** Walk to a bookcase or computer, then open it. */
  const walkToStudy = (t: StudyTarget) => {
    const goal = targetTile(t, posRef.current);
    goTo(goal, () => activate(spotAt(goal.x, goal.y)));
  };

  const tutTarget: StudyTarget = { moduleId: TUTORIAL_MODULE.id, step: tutStep === 'book' ? 'article' : 'video' };
  const goTutorial = () => walkToStudy(tutTarget);

  const pipTalk = (): DialogNode => {
    const advice = pipAdvice(learned, save.topicStats);
    const t = advice.target;
    const node: DialogNode = {
      speaker: 'Pip',
      portrait: 'pip',
      text: advice.text,
      choices: t
        ? [
            { label: t.step === 'article' ? 'Show me that book' : 'Show me that computer', run: () => { walkToStudy(t); return null; } },
            { label: 'Thanks, Pip', run: () => null },
          ]
        : undefined,
    };
    let first = false;
    try {
      first = !window.localStorage.getItem(accountStorageKey(VISITED_KEY));
      window.localStorage.setItem(accountStorageKey(VISITED_KEY), '1');
    } catch {
      // not fatal: Pip just gives the welcome again next time
    }
    if (!first) return node;
    return {
      speaker: 'Pip',
      portrait: 'pip',
      text: 'Welcome to the Library! The stacks on the left have a bookcase for every module, with its book. The computer lab on the right has each module’s video and flashcards.',
      next: {
        speaker: 'Pip',
        portrait: 'pip',
        text: 'Drifters out there only quiz you on what you’ve studied in here. Read a book and they can ask about it. Watch its video and they ask harder questions. The flashcards teach them new words to test you on.',
        next: tutOn
          ? { speaker: 'Pip', portrait: 'pip', text: 'Let’s do your first book together. Follow the banner at the top and the gold arrow in the room. I’ll talk you through it.', next: node }
          : node,
      },
    };
  };

  const activate = (spot: RoomSpot | null) => {
    if (!spot) return;
    if (spot.kind === 'shelf') {
      const m = moduleAt(spot.index);
      if (m) openReader({ kind: 'book', id: m.id, from: shelfOrigin(spot.index) });
    } else if (spot.kind === 'pc') {
      const m = moduleAt(spot.index);
      if (m) openReader({ kind: 'computer', id: m.id, tab: learned[m.id]?.flashcards && !learned[m.id]?.video ? 'video' : 'cards' });
    } else if (spot.kind === 'pip') {
      say(pipTalk());
    } else if (spot.kind === 'door') {
      leave();
    } else {
      say({ speaker: 'Pip', portrait: 'pip', text: spot.text });
    }
  };

  const facedTile = (): Pt => {
    const [dx, dy] = DIR_STEP[facingRef.current];
    return { x: posRef.current.x + dx, y: posRef.current.y + dy };
  };
  const interact = () => {
    const t = facedTile();
    activate(spotAt(t.x, t.y));
  };

  const face = (d: Dir) => {
    facingRef.current = d;
    setFacing(d);
  };

  /** One step. Returns false if something's in the way (or it's the door, which leaves). */
  const step = (d: Dir): boolean => {
    face(d);
    const [dx, dy] = DIR_STEP[d];
    const nx = posRef.current.x + dx;
    const ny = posRef.current.y + dy;
    if (ny === ROOM_H - 1 && DOOR_X.includes(nx)) {
      leave();
      return false;
    }
    if (roomBlocked(nx, ny)) return false;
    lastStep.current = performance.now();
    setPrev(posRef.current);
    posRef.current = { x: nx, y: ny };
    setPos(posRef.current);
    setMoving(true);
    if (moveTimer.current) window.clearTimeout(moveTimer.current);
    moveTimer.current = window.setTimeout(() => setMoving(false), STEP_MS + 90);
    playSfx('step', save.sound);
    return true;
  };
  const stepRef = useRef(step);
  stepRef.current = step;

  /** Walk next to a tile, face it, then run `then` (or walk onto it, if it's open floor). */
  function goTo(tile: Pt, then?: () => void) {
    const here = posRef.current;
    if (tile.x === here.x && tile.y === here.y) return;
    const route = routeTo(here, tile);
    if (!route) return;
    heldRef.current = [];
    if (then) {
      queueRef.current = [...route.path];
      afterRef.current = () => {
        face(route.face);
        then();
      };
    } else {
      queueRef.current = [...route.path, route.face];
      afterRef.current = null;
    }
  }

  // The walking clock: held keys first, then a clicked route.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (busy() || performance.now() - lastStep.current < STEP_MS) return;
      const held = heldRef.current;
      if (held.length) {
        stepRef.current(held[held.length - 1]);
        return;
      }
      const q = queueRef.current;
      if (q.length) {
        if (!stepRef.current(q.shift()!)) {
          queueRef.current = [];
          afterRef.current = null;
          return;
        }
        if (q.length) return;
      }
      if (afterRef.current && performance.now() - lastStep.current >= STEP_MS) {
        const f = afterRef.current;
        afterRef.current = null;
        f();
      }
    }, 30);
    return () => window.clearInterval(id);
    // busy() reads refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const interactRef = useRef(interact);
  interactRef.current = interact;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        if (readerRef.current) {
          e.preventDefault();
          setReader(null);
          rootRef.current?.focus();
        } else if (!dialogRef.current) {
          e.preventDefault();
          leave();
        }
        return;
      }
      if (busy()) return;
      const dir = KEY_DIRS[key];
      if (dir) {
        e.preventDefault();
        queueRef.current = [];
        afterRef.current = null;
        if (!heldRef.current.includes(dir)) heldRef.current.push(dir);
        if (!e.repeat && performance.now() - lastStep.current >= STEP_MS) stepRef.current(dir);
        return;
      }
      if (key === 'enter' || key === 'e' || key === ' ') {
        const onControl = t && (t.tagName === 'BUTTON' || t.tagName === 'A');
        if (onControl && key !== 'e') return;
        e.preventDefault();
        interactRef.current();
      }
    };
    const up = (e: KeyboardEvent) => {
      const dir = KEY_DIRS[e.key.toLowerCase()];
      if (dir) heldRef.current = heldRef.current.filter((d) => d !== dir);
    };
    const blur = () => {
      heldRef.current = [];
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leave]);

  // Arriving: a flash where the teleport lands, and Pip says hello on the first visit.
  useEffect(() => {
    const land = window.setTimeout(() => {
      const p = screenOf(posRef.current);
      fxRef.current?.ring(p, '#F2C94C', 120, 0.7);
      fxRef.current?.burst(p, { color: ['#F2C94C', '#FFE9A8', '#fff'], count: 26, speed: 240, size: 4, gravity: -60, life: 0.7 });
    }, 60);
    let greet: number | null = null;
    try {
      if (!window.localStorage.getItem(accountStorageKey(VISITED_KEY))) greet = window.setTimeout(() => say(pipTalk()), reduce ? 50 : 700);
    } catch {
      // storage off: no welcome, Pip still talks when you walk up
    }
    return () => {
      window.clearTimeout(land);
      if (greet) window.clearTimeout(greet);
    };
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Finishing a book, video or deck gives drifters something new to ask: say what.
  const lastLearned = useRef<Learned>(learned);
  useEffect(() => {
    const fresh = newlyAskable(lastLearned.current, learned);
    lastLearned.current = learned;
    if (fresh.length === 0) return;
    setToast(fresh);
    playSfx('levelup', save.sound);
    const t = window.setTimeout(() => setToast(null), 5200);
    return () => window.clearTimeout(t);
  }, [learned, save.sound]);

  useEffect(() => () => {
    if (moveTimer.current) window.clearTimeout(moveTimer.current);
  }, []);

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (busy()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const tile = tileForClick(e.clientX - r.left, e.clientY - r.top, T);
    if (tile.x < 0 || tile.y < 0 || tile.x >= ROOM_W || tile.y >= ROOM_H) return;
    const spot = spotAt(tile.x, tile.y);
    if (spot) {
      const f = facedTile();
      if (f.x === tile.x && f.y === tile.y) activate(spot);
      else goTo(tile, () => activate(spot));
    } else if (!roomBlocked(tile.x, tile.y)) {
      goTo(tile);
    }
  };
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const tile = tileForClick(e.clientX - r.left, e.clientY - r.top, T);
    setHover((h) => (h && h.x === tile.x && h.y === tile.y ? h : tile));
  };

  const faced = facedTile();
  const facedSpot = spotAt(faced.x, faced.y);
  const hoverSpot = hover ? spotAt(hover.x, hover.y) : null;
  const sameSpot = (a: RoomSpot | null, b: RoomSpot | null) => !!a && !!b && a.kind === b.kind && ('index' in a ? 'index' in b && a.index === b.index : true) && (a.kind !== 'note' || (b.kind === 'note' && a.text === b.text));
  const slide = reduce ? undefined : `transform ${STEP_MS}ms linear`;
  const cam = reduce ? undefined : `transform ${STEP_MS}ms linear`;
  const piece = (id: string) => SPRITES[id];

  const tag = (spot: RoomSpot, tile: Pt, prompt: boolean) => {
    const at = labelAt(spot, tile);
    const d = describe(spot, learned);
    return (
      <div
        className="pointer-events-none absolute z-[60] -translate-x-1/2 -translate-y-full whitespace-nowrap border-2 border-[#241C18] bg-[#FBF1DE] px-2 py-0.5 text-xs font-bold text-[#241C18]"
        style={{ left: at.x * T, top: at.y * T }}
      >
        {prompt ? (
          <>
            <span className="mr-1.5 inline-block border border-[#241C18] bg-[#F2C94C] px-1">E</span>
            {`${d.verb}: ${d.name}`}
          </>
        ) : (
          <>
            <span className="mr-1.5 inline-block border border-[#241C18] bg-[#FFE9A8] px-1">Click</span>
            {`${d.verb}: ${d.name}`}
          </>
        )}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="application"
      aria-label="Inside the Library. Use the arrow keys or W A S D to walk. Face a bookcase, a computer or Pip and press E. Click anything to walk to it. Press Escape or walk out of the door at the bottom to leave."
      className="absolute inset-0 z-[80] overflow-hidden bg-[#140C08] outline-none"
    >
      {/* The room */}
      <div
        className="absolute left-0 top-0"
        style={{ width: roomW, height: roomH, transform: `translate3d(${Math.round(offX)}px, ${Math.round(offY)}px, 0)`, transition: cam, cursor: hoverSpot ? 'pointer' : 'default' }}
        onClick={onClick}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        {SPRITES_ON ? (
          <Sprite id="library-room" scale={scale} className="absolute left-0 top-0" />
        ) : (
          <div className="absolute inset-0 bg-[#6B4A39]" />
        )}

        {/* Light and life on the walls and floor: candles, the fire, dust in the moonlight */}
        {SPRITES_ON && (
          <>
            {SCONCES.map((x) => (
              <div key={x} className="lib-flicker pointer-events-none absolute z-[9]" style={{ left: x * T - T * 0.75, top: 1.45 * T, opacity: 0.85 }} aria-hidden="true">
                <Sprite id="library-glow" scale={scale * 0.75} />
              </div>
            ))}
            <div className="lib-flicker pointer-events-none absolute z-[9]" style={{ left: (FIRE_AT.x - 2.2) * T, top: (FIRE_AT.y - 1.6) * T, animationDuration: '1.3s' }} aria-hidden="true">
              <Sprite id="library-glow" scale={scale * 2.2} />
            </div>
            <div className="pointer-events-none absolute z-[9]" style={{ left: FIRE_AT.x * T - 20 * scale, top: FIRE_AT.y * T - 21 * scale }} aria-hidden="true">
              <Sprite id="library-fire" scale={scale} />
            </div>
            {!reduce &&
              Array.from({ length: 12 }, (_, k) => (
                <span
                  key={k}
                  className="lib-mote pointer-events-none absolute z-[9] block bg-[#DDE6FF]"
                  style={{ left: (14.4 + ((k * 7) % 12) * 0.45) * T, top: (4.2 + ((k * 5) % 7) * 0.4) * T, width: Math.max(2, scale / 2), height: Math.max(2, scale / 2), animationDelay: `${-k * 0.6}s`, animationDuration: `${6 + (k % 4)}s` }}
                  aria-hidden="true"
                />
              ))}
          </>
        )}

        {/* The stacks, the lab desks, Pip's desk and the tables stand on the floor, so you can walk behind them. */}
        {ROOM_PIECES.map((p) => {
          const def = piece(p.id);
          const h = (def?.frameH ?? 32) * scale;
          return (
            <div key={`${p.id}-${p.x}-${p.row}`} className="pointer-events-none absolute" style={{ left: p.x * T, top: (p.row + 1) * T - h, zIndex: 10 + p.row }}>
              <Sprite id={p.id} scale={scale} />
            </div>
          );
        })}

        {/* What's been studied: a gold "Read" tag on a finished bookcase, a tag under each computer. */}
        {MODULES.map((m, i) => {
          const s = STACKS[i];
          const d = DESKS[Math.floor(i / 2)];
          const tagCls = 'pointer-events-none absolute whitespace-nowrap border border-[#241C18] px-1 text-[10px] font-bold leading-tight';
          return (
            <div key={m.id}>
              {learned[m.id]?.article && (
                <div className={`${tagCls} bg-[#F2C94C] text-[#241C18]`} style={{ left: (s.x + 2) * T, top: (s.row + 1) * T - T * 0.3, transform: 'translateX(-50%)', zIndex: 10 + s.row }}>
                  Read
                </div>
              )}
              {(learned[m.id]?.flashcards || learned[m.id]?.video) && (
                <div className={`${tagCls} text-[#FBF1DE]`} style={{ left: (d.x + (i % 2) * 2 + 1) * T, top: (d.row + 1) * T - T * 0.62, transform: 'translateX(-50%)', background: cover(m.id), zIndex: 10 + d.row }}>
                  {learned[m.id]?.flashcards && learned[m.id]?.video ? 'All done' : learned[m.id]?.flashcards ? 'Cards done' : 'Video done'}
                </div>
              )}
            </div>
          );
        })}

        {/* Books that fly around the room, flapping their covers */}
        {SPRITES_ON && !reduce &&
          [
            { x: 11, y: 6.2, cls: 'lib-fly-a', row: 'fly0', delay: 0 },
            { x: 26, y: 18.5, cls: 'lib-fly-b', row: 'fly1', delay: -9 },
            { x: 5.5, y: 14.8, cls: 'lib-fly-a', row: 'fly2', delay: -17 },
          ].map((b) => (
            <div key={b.row} className={`${b.cls} pointer-events-none absolute z-[60]`} style={{ left: b.x * T, top: b.y * T, animationDelay: `${b.delay}s` }} aria-hidden="true">
              <div className="lib-bob" style={{ animationDelay: `${b.delay / 3}s` }}>
                <Sprite id="library-flybook" anim={b.row} scale={scale} />
              </div>
            </div>
          ))}

        {/* Pip, standing behind the desk with head and eyes showing over it */}
        <div className="pointer-events-none absolute" style={{ left: (PIP_AT.x + 0.5) * T, top: (PIP_AT.y - 1.06) * T, width: T, height: T, zIndex: 10 + PIP_AT.y }}>
          <div className="arena-breathe absolute bottom-[4%] left-1/2" style={{ width: T * 1.25, height: T * 1.25, marginLeft: -T * 0.625 }}>
            <NpcSvg id="pip" />
          </div>
        </div>

        {/* Pet, one step behind */}
        {activePet && (
          <div className="pointer-events-none absolute left-0 top-0" style={{ width: T, height: T, transform: `translate3d(${prev.x * T}px, ${prev.y * T}px, 0)`, transition: slide, zIndex: 10 + prev.y }}>
            <div className="absolute bottom-0 left-1/2 rounded-[50%] bg-black/20" style={{ width: T * 0.56, height: T * 0.16, marginLeft: -T * 0.28 }} />
            <div className="absolute bottom-1 left-1/2" style={{ width: T * 1.5, height: T * 1.5, marginLeft: -T * 0.75 }}>
              <PetArt speciesId={activePet.speciesId} stage={stageOf(activePet.level)} shiny={activePet.shiny} size={SPRITES_ON ? T * 1.5 : T * 1.15} variant="world" flip={facing === 'left'} pixelScale={scale} />
            </div>
          </div>
        )}

        {/* You */}
        <div className="pointer-events-none absolute left-0 top-0" style={{ width: T, height: T, transform: `translate3d(${pos.x * T}px, ${pos.y * T}px, 0)`, transition: slide, zIndex: 10 + pos.y }}>
          <div className="absolute bottom-0 left-1/2 rounded-[50%] bg-black/20" style={{ width: T * 0.72, height: T * 0.2, marginLeft: -T * 0.36 }} />
          <div className="absolute bottom-1 left-1/2" style={{ width: T, height: T * 1.5, marginLeft: -T / 2 }}>
            <TrainerArt equipped={save.equipped} wizard={save.wizard} worldSize={WORLD_SIZE_LIBRARY} size={T} variant="world" facing={facing} moving={moving} pixelScale={scale} />
          </div>
        </div>

        {/* Walkthrough marker over the thing to use next */}
        {tutOn && !reader && !dialog && !leaving && tutStep === 'book' && (() => {
          const s = STACKS[0];
          return <TargetMarker left={s.x * T} top={(s.row + 1 - PIECE_H.stack) * T} width={s.w * T} height={PIECE_H.stack * T} label="Start here: read this book" />;
        })()}
        {tutOn && !reader && !dialog && !leaving && tutStep === 'computer' && (() => {
          const d = DESKS[0];
          return <TargetMarker left={d.x * T} top={(d.row + 1 - PIECE_H.pcdesk) * T} width={2 * T} height={PIECE_H.pcdesk * T} label="Now: use this computer" />;
        })()}

        {/* Labels: what you're facing (press E), and what the mouse is over. */}
        {!reader && !dialog && !leaving && facedSpot && tag(facedSpot, faced, true)}
        {!reader && !dialog && !leaving && hoverSpot && hover && !sameSpot(hoverSpot, facedSpot) && tag(hoverSpot, hover, false)}
      </div>

      <FxCanvas ref={fxRef} reduce={reduce} className="pointer-events-none absolute inset-0 z-[70] h-full w-full" />

      {tutOn && !dialog && !reader && !leaving && !toast && (
        <LibraryBanner
          at={tutStep === 'book' ? 0 : 3}
          title={tutStep === 'book' ? 'Pick up your first book' : 'Now the computer'}
          text={
            tutStep === 'book'
              ? 'Walk to the glowing bookcase on the left and press E (or click it). The book opens so you can flip through it.'
              : 'You’ve read the book. The computer next door has the flashcards and the video. Walk up and press E to switch it on.'
          }
          goLabel={tutStep === 'book' ? 'Take me to the book' : 'Take me to the computer'}
          onGo={goTutorial}
          onSkip={() => {
            skipTutorial();
            setSkipped(true);
          }}
        />
      )}

      {/* HUD, along the bottom wall either side of the door */}
      {!dialog && !reader && (
        <div className="keep-white pointer-events-none absolute inset-x-2 bottom-2 z-[75] flex flex-wrap items-end justify-between gap-2">
          <div className="border-2 border-[#241C18] bg-[#2A1C15]/95 px-3 py-1.5 text-[#FBF1DE]">
            <p className="text-sm font-bold leading-tight">The Library</p>
            <div className="mt-1">
              <StudyMeter learned={learned} count={count} />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <p className="hidden max-w-[15rem] border-2 border-[#241C18] bg-[#2A1C15]/95 px-2.5 py-1.5 text-[11px] leading-snug text-[#FBF1DE] lg:block">
              <span className="[@media(pointer:coarse)]:hidden">Arrows or WASD to walk. Face a bookcase, computer or Pip and press E.</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Tap a bookcase, a computer or Pip to walk over and use it.</span>
            </p>
            <button type="button" onClick={leave} aria-keyshortcuts="Escape" className="pointer-events-auto border-2 border-[#241C18] bg-[#FBF1DE] px-3 py-2 text-sm font-bold text-[#241C18] hover:bg-[#FFE9B0] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#E0A93B]">
              Leave <span className="font-normal text-[#5A4A3E] [@media(pointer:coarse)]:hidden">(Esc)</span>
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            className="keep-white pointer-events-none absolute left-1/2 top-4 z-[95] w-[min(92%,30rem)] -translate-x-1/2 border-2 border-[#241C18] bg-[#241C18] px-4 py-3 text-[#FBF1DE]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F2C94C]">Drifters learned something too</p>
            <p className="mt-1 text-sm">They can now ask you {toast.join(', ')}.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {reader?.kind === 'book' && (
        <LibraryBook
          key={reader.id}
          moduleId={reader.id}
          from={reader.from}
          onClose={closeReader}
          coach={tutOn && tutStep === 'book' && reader.id === TUTORIAL_MODULE.id}
          onGoComputer={() => {
            closeReader();
            walkToStudy({ moduleId: TUTORIAL_MODULE.id, step: 'video' });
          }}
        />
      )}
      {reader?.kind === 'computer' && <LibraryReader view={reader} onChange={setReader} onClose={closeReader} coach={tutOn && reader.id === TUTORIAL_MODULE.id} />}
      {dialog && (
        <Dialogue
          key={dialog.text}
          node={dialog}
          instant={reduce}
          onNext={() => {
            if (dialog.next) setDialog(dialog.next);
            else {
              dialog.onDone?.();
              setDialog(null);
              rootRef.current?.focus();
            }
          }}
          onChoose={(i) => {
            const r = dialog.choices?.[i].run();
            setDialog(r ? r : null);
            if (!r) rootRef.current?.focus();
          }}
          onClose={() => {
            setDialog(null);
            rootRef.current?.focus();
          }}
        />
      )}

      {/* Teleport flash: fades out on arrival, back in on the way out. */}
      {!reduce && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-[100] bg-[#FFF6DA]"
          initial={{ opacity: 1 }}
          animate={{ opacity: leaving ? 1 : 0 }}
          transition={{ duration: leaving ? 0.3 : 0.45, ease: 'easeOut' }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
