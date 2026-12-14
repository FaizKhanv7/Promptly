// Inside the Library: a room you walk around in, like the rest of Driftfall.
//
// The stacks on the left hold a bookcase per module: walk up to one and its book (the
// module's article) comes off the shelf and opens. The computer lab on the right has a
// computer per module with its video and flashcards. Pip works the desk under the great
// window and says what to study next.
// Finishing anything completes the same course step as the module pages, and
// drifters outside only ask about what's been studied (../lib/knowledge.ts).
// Walk out through the door at the bottom, or press Escape.
//
// Walking works like the map outside (./motion.ts): WASD or the arrow keys, moved by speed x frame time, eight ways,
// sliding along furniture. Clicks don't walk you anywhere; clicking something you're next to uses it, and Pip's
// "show me" and the walkthrough's "take me there" walk you over on a route.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useArena } from '../ArenaContext';
import { MODULES } from '../../data/modules';
import { accountStorageKey } from '../../lib/accountStorage';
import { bookDone, newlyAskable, pipAdvice, studiedCount, type Learned, type StudyTarget } from '../lib/knowledge';
import { playSfx } from '../lib/sfx';
import { useLearned } from '../useLearned';
import { NpcSvg } from '../art/WorldArt';
import WorldPet from '../art/WorldPet';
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
import { facingFor, followStep, inputVector, moveWithCollision, PET_TRAIL_GAP, pushTrail, seedPetTrail, tileOf, trailPoint, type Trail, type Vec } from './motion';
import LibraryPath, { type PathPt } from './LibraryPath';
import { DESKS, DIR_STEP, DOOR_X, FIRE_AT, PIP_AT, PIP_DESK, ROOM_H, ROOM_PIECES, ROOM_SPAWN, ROOM_W, SCONCES, STACKS, TABLES, roomBlocked, roomTileSize, routeTo, spotAt, type Dir, type RoomSpot } from './libraryMap';

/** Walking speed, in tiles a second. */
const SPEED = 1000 / 170;
const NEIGHBOURS = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const;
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

/** Whether two tiles belong to the same thing (a bookcase is four tiles wide, a computer desk two). */
function sameSpot(a: RoomSpot | null, b: RoomSpot | null): boolean {
  return !!a && !!b && a.kind === b.kind && ('index' in a ? 'index' in b && a.index === b.index : true) && (a.kind !== 'note' || (b.kind === 'note' && a.text === b.text));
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

export default function LibraryInterior({ onExit, guideBook }: { onExit: () => void; guideBook?: string | null }) {
  const { save, activePet } = useArena();
  const learned = useLearned();
  const count = studiedCount(learned);
  const reduce = !!useReducedMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<FxApi>(null);
  const [size, setSize] = useState({ w: 1100, h: 640 });
  const T = roomTileSize(size.w, size.h);
  const scale = T / TILE;

  // The tile you're on, as state so the labels re-render when it changes.
  const [pos, setPos] = useState<Pt>(ROOM_SPAWN);
  const [facing, setFacing] = useState<Dir>('up');
  const [moving, setMoving] = useState(false);
  const [petSide, setPetSide] = useState<'left' | 'right'>('left');
  const [petMoving, setPetMoving] = useState(false);
  const [walkHint, setWalkHint] = useState(false);
  const [reader, setReader] = useState<Open | null>(null);
  const [dialog, setDialog] = useState<DialogNode | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const [toast, setToast] = useState<string[] | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [skipped, setSkipped] = useState(() => tutorialSkipped());
  const tutStep = tutorialStep(learned);
  const tutOn = !skipped && tutStep !== 'done';

  // A locked fight sent you here for a book: a path leads from your tile to its bookcase, then to its computer, until it's finished.
  const guideIndex = guideBook ? MODULES.findIndex((m) => m.id === guideBook) : -1;
  const guiding = guideIndex >= 0 && !bookDone(learned, MODULES[guideIndex].id);
  const guideAtShelf = guiding && !learned[MODULES[guideIndex].id]?.article;
  const pathSteps = useMemo<PathPt[]>(() => {
    if (!guiding) return [];
    const route = routeTo(pos, targetTile({ moduleId: MODULES[guideIndex].id, step: guideAtShelf ? 'article' : 'video' }, pos));
    if (!route) return [];
    const out: PathPt[] = [];
    let at = { ...pos };
    for (const dir of route.path) {
      const [dx, dy] = DIR_STEP[dir];
      at = { x: at.x + dx, y: at.y + dy };
      out.push(at);
    }
    return out;
  }, [guiding, guideAtShelf, guideIndex, pos]);

  const posRef = useRef<Pt>(ROOM_SPAWN);
  const facingRef = useRef<Dir>('up');
  const readerRef = useRef<Open | null>(null);
  const dialogRef = useRef<DialogNode | null>(null);
  const leavingRef = useRef(false);
  const heldRef = useRef<Dir[]>([]);
  // Where the feet are, in tiles (whole numbers are tile centres); posRef is the tile that's in.
  const fposRef = useRef<Vec>({ ...ROOM_SPAWN });
  const petRef = useRef<Vec>(seedPetTrail(ROOM_SPAWN, 'right')[1]);
  const trailRef = useRef<Trail>(seedPetTrail(ROOM_SPAWN, 'right'));
  /** A walk Pip or the walkthrough asked for: tile centres to pass through, then which way to face and what to do. */
  const routeRef = useRef<{ path: Pt[]; face: Dir; then: (() => void) | null } | null>(null);
  const roomEl = useRef<HTMLDivElement>(null);
  const playerEl = useRef<HTMLDivElement>(null);
  const petEl = useRef<HTMLDivElement>(null);
  const hintTimer = useRef<number | null>(null);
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
  const camera = (n: number, t: number, view: number, room: number) => Math.round(room <= view ? (view - room) / 2 : Math.min(0, Math.max(view - room, view / 2 - (n + 0.5) * t)));
  // On a phone the HUD gets its own strip under the room instead of covering the door.
  const camFor = (p: Vec, t: number, w: number, h: number) => ({ x: camera(p.x, t, w, ROOM_W * t), y: camera(p.y, t, w < 640 ? h - 110 : h, ROOM_H * t) });
  const viewRef = useRef({ T, w: size.w, h: size.h });
  viewRef.current = { T, w: size.w, h: size.h };
  const { x: offX, y: offY } = camFor(fposRef.current, T, size.w, size.h);
  const screenOf = (p: Pt) => {
    const c = camFor(fposRef.current, T, size.w, size.h);
    return { x: c.x + (p.x + 0.5) * T, y: c.y + (p.y + 0.4) * T };
  };

  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    heldRef.current = [];
    routeRef.current = null;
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
    routeRef.current = null;
    playSfx('select', save.sound);
    setReader(v);
  };

  const closeReader = () => {
    setReader(null);
    rootRef.current?.focus();
  };

  const say = (node: DialogNode) => {
    heldRef.current = [];
    routeRef.current = null;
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

  /** Walk next to a tile on a route, face it, then run `then` (Pip's "show me" and the walkthrough's "take me there"). */
  function goTo(tile: Pt, then?: () => void) {
    const here = posRef.current;
    if (tile.x === here.x && tile.y === here.y) return;
    const route = routeTo(here, tile);
    if (!route) return;
    heldRef.current = [];
    const path: Pt[] = [{ ...here }];
    for (const d of route.path) {
      const [dx, dy] = DIR_STEP[d];
      const last = path[path.length - 1];
      path.push({ x: last.x + dx, y: last.y + dy });
    }
    routeRef.current = { path, face: route.face, then: then ?? null };
  }

  /** Writes the room camera, the player and the pet to the DOM. Called every frame by the loop and after every render. */
  const paint = () => {
    const { T: t, w, h } = viewRef.current;
    const p = fposRef.current;
    const pet = petRef.current;
    const cam = camFor(p, t, w, h);
    if (roomEl.current) roomEl.current.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0)`;
    if (playerEl.current) {
      playerEl.current.style.transform = `translate3d(${Math.round(p.x * t)}px, ${Math.round(p.y * t)}px, 0)`;
      playerEl.current.style.zIndex = String(10 + Math.round(p.y));
    }
    if (petEl.current) {
      petEl.current.style.transform = `translate3d(${Math.round(pet.x * t)}px, ${Math.round(pet.y * t)}px, 0)`;
      petEl.current.style.zIndex = String(10 + Math.round(pet.y));
    }
  };
  const paintRef = useRef(paint);
  paintRef.current = paint;
  useLayoutEffect(() => paintRef.current());

  // The walking loop: held keys (or a route) -> a direction, moved by speed x frame time, with collision; then the pet.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let walked = 0;
    let wasMoving = false;
    let petWasMoving = false;
    let side: 'left' | 'right' = 'left';
    const turn = (d: Dir) => {
      if (d === facingRef.current) return;
      facingRef.current = d;
      setFacing(d);
    };
    const frame = (now: number) => {
      raf = window.requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const busy = !!readerRef.current || !!dialogRef.current || leavingRef.current;
      let v = busy ? { x: 0, y: 0 } : inputVector(heldRef.current);
      let dist = SPEED * dt;
      const route = routeRef.current;
      if (v.x !== 0 || v.y !== 0) {
        routeRef.current = null;
        const lastKey = heldRef.current[heldRef.current.length - 1];
        const [kx, ky] = lastKey ? DIR_STEP[lastKey] : [0, 0];
        turn(lastKey && (kx * v.x > 0 || ky * v.y > 0) ? lastKey : facingFor(v, facingRef.current));
      } else if (route && !busy) {
        // Head for the next tile centre on the route; at the end, face the thing and use it.
        const p = fposRef.current;
        const goal = route.path[0];
        const gap = goal ? Math.hypot(goal.x - p.x, goal.y - p.y) : 0;
        if (!goal || gap < 1e-3) {
          route.path.shift();
          if (route.path.length === 0) {
            routeRef.current = null;
            turn(route.face);
            route.then?.();
          }
        } else {
          v = { x: (goal.x - p.x) / gap, y: (goal.y - p.y) / gap };
          dist = Math.min(dist, gap);
          turn(facingFor(v, facingRef.current));
        }
      }
      let moved = 0;
      if (v.x !== 0 || v.y !== 0) {
        const r = moveWithCollision(fposRef.current, v, dist, solidRef.current);
        fposRef.current = r.p;
        moved = r.moved;
        // Pushing down into the doorway walks you out.
        if (r.hit && v.y > 0 && r.hit.y === ROOM_H - 1 && DOOR_X.includes(r.hit.x)) leaveRef.current();
        walked += r.moved;
        if (walked >= 1) {
          walked = 0;
          playSfx('step', soundRef.current);
        }
        const tile = tileOf(fposRef.current);
        if (tile.x !== posRef.current.x || tile.y !== posRef.current.y) {
          posRef.current = tile;
          setPos(tile);
        }
        trailRef.current = pushTrail(trailRef.current, fposRef.current);
      }
      const isMoving = moved > 0;
      if (isMoving !== wasMoving) {
        wasMoving = isMoving;
        setMoving(isMoving);
      }

      // The pet stays far enough behind to keep its sprite clear of the wizard.
      const before = petRef.current;
      const pet = followStep(before, trailPoint(trailRef.current, PET_TRAIL_GAP), dt, SPEED * 1.6);
      petRef.current = pet;
      const pv = { x: pet.x - before.x, y: pet.y - before.y };
      const petMovingNow = dt > 0 && Math.hypot(pv.x, pv.y) > 0.4 * dt;
      if (petMovingNow) {
        if (Math.abs(pv.x) > 0.3 * Math.hypot(pv.x, pv.y)) {
          const sd = pv.x < 0 ? 'left' : 'right';
          if (sd !== side) {
            side = sd;
            setPetSide(sd);
          }
        }
      }
      if (petMovingNow !== petWasMoving) {
        petWasMoving = petMovingNow;
        setPetMoving(petMovingNow);
      }
      paintRef.current();
    };
    raf = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(raf);
    // The loop is made once and reaches everything else through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const solidRef = useRef((tx: number, ty: number) => roomBlocked(tx, ty));
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  const soundRef = useRef(save.sound);
  soundRef.current = save.sound;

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
        if (!heldRef.current.includes(dir)) heldRef.current.push(dir);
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
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
  }, []);

  const showWalkHint = () => {
    setWalkHint(true);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setWalkHint(false), 4000);
  };

  /** The tile of `spot` right beside the player, if there is one. */
  const besideTile = (spot: RoomSpot): Pt | null => {
    const { x, y } = posRef.current;
    for (const [dx, dy] of NEIGHBOURS) if (sameSpot(spotAt(x + dx, y + dy), spot)) return { x: x + dx, y: y + dy };
    return null;
  };

  // A click uses what you're standing next to. It doesn't walk you anywhere: that's the keys' job.
  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (busy()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const tile = tileForClick(e.clientX - r.left, e.clientY - r.top, T);
    if (tile.x < 0 || tile.y < 0 || tile.x >= ROOM_W || tile.y >= ROOM_H) return;
    const spot = spotAt(tile.x, tile.y);
    const near = spot && besideTile(spot);
    if (spot && near) {
      const { x, y } = posRef.current;
      face(facingFor({ x: near.x - x, y: near.y - y }, facingRef.current));
      activate(spot);
    } else {
      showWalkHint();
    }
  };

  /** The on-screen hand button: whatever you face, or else anything right beside you. */
  const useNearby = () => {
    if (busy()) return;
    const f = facedTile();
    const { x, y } = posRef.current;
    const spot = spotAt(f.x, f.y) ?? NEIGHBOURS.map(([dx, dy]) => spotAt(x + dx, y + dy)).find(Boolean) ?? null;
    activate(spot);
  };

  const dpad = (dir: Dir, down: boolean) => {
    if (busy()) return;
    if (down) {
      routeRef.current = null;
      if (!heldRef.current.includes(dir)) heldRef.current.push(dir);
    } else heldRef.current = heldRef.current.filter((d) => d !== dir);
  };
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const tile = tileForClick(e.clientX - r.left, e.clientY - r.top, T);
    setHover((h) => (h && h.x === tile.x && h.y === tile.y ? h : tile));
  };

  const faced = facedTile();
  const facedSpot = spotAt(faced.x, faced.y);
  const hoverSpot = hover ? spotAt(hover.x, hover.y) : null;
  const hoverNear = !!hoverSpot && !!besideTile(hoverSpot);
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
          d.name
        )}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="application"
      aria-label="Inside the Library. Use the arrow keys or W A S D to walk. Face a bookcase, a computer or Pip and press E. Press Escape or walk out of the door at the bottom to leave."
      className="absolute inset-0 z-[80] overflow-hidden bg-[#140C08] outline-none"
    >
      {/* The room */}
      <div
        ref={roomEl}
        className="absolute left-0 top-0"
        style={{ width: roomW, height: roomH, cursor: hoverNear ? 'pointer' : 'default' }}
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

        {/* Pet, trotting along behind (the walking loop positions it) */}
        {activePet && (
          <div ref={petEl} className="pointer-events-none absolute left-0 top-0" style={{ width: T, height: T }}>
            <div className="absolute bottom-0 left-1/2 rounded-[50%] bg-black/20" style={{ width: T * 0.56, height: T * 0.16, marginLeft: -T * 0.28 }} />
            <div className="absolute bottom-1 left-1/2" style={{ width: T * 1.5, height: T * 1.5, marginLeft: -T * 0.75 }}>
              <WorldPet pet={activePet} T={T} facing={facing} side={petSide} moving={petMoving} />
            </div>
          </div>
        )}

        {/* You */}
        <div ref={playerEl} className="pointer-events-none absolute left-0 top-0" style={{ width: T, height: T }}>
          <div className="absolute bottom-0 left-1/2 rounded-[50%] bg-black/20" style={{ width: T * 0.72, height: T * 0.2, marginLeft: -T * 0.36 }} />
          <div className="absolute bottom-1 left-1/2" style={{ width: T, height: T * 1.5, marginLeft: -T / 2 }}>
            <TrainerArt equipped={save.equipped} wizard={save.wizard} worldSize={WORLD_SIZE_LIBRARY} size={T} variant="world" facing={facing} moving={moving} pixelScale={scale} />
          </div>
        </div>

        {pathSteps.length > 0 && <LibraryPath from={pos} steps={pathSteps} T={T} w={ROOM_W * T} h={ROOM_H * T} />}
        {guideAtShelf && !reader && !dialog && !leaving && !(tutOn && tutStep === 'book' && guideIndex === 0) && (() => {
          const s = STACKS[guideIndex];
          return <TargetMarker left={s.x * T} top={(s.row + 1 - PIECE_H.stack) * T} width={s.w * T} height={PIECE_H.stack * T} label="Read this book" />;
        })()}
        {guiding && !guideAtShelf && !reader && !dialog && !leaving && (() => {
          const d = DESKS[Math.floor(guideIndex / 2)];
          return <TargetMarker left={(d.x + (guideIndex % 2) * 2) * T} top={(d.row + 1 - PIECE_H.pcdesk) * T} width={2 * T} height={PIECE_H.pcdesk * T} label="Flashcards + video" />;
        })()}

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
              ? 'Walk to the glowing bookcase on the left and press E (or tap Use). The book opens so you can flip through it.'
              : 'You’ve read the book. The computer next door has the flashcards and the video. Walk up and press E (or tap Use) to switch it on.'
          }
          goLabel={tutStep === 'book' ? 'Take me to the book' : 'Take me to the computer'}
          onGo={goTutorial}
          onSkip={() => {
            skipTutorial();
            setSkipped(true);
          }}
        />
      )}

      {guiding && !tutOn && !dialog && !reader && !leaving && (
        <p className="keep-white pointer-events-none absolute left-1/2 top-2 z-[75] -translate-x-1/2 border-2 border-[#241C18] bg-[#2A1C15]/95 px-3 py-1.5 text-center text-xs font-bold text-[#FBF1DE]">
          Follow the path to {guideAtShelf ? 'read' : 'finish the flashcards and video for'} {MODULES[guideIndex].title}
        </p>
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
              <span className="hidden [@media(pointer:coarse)]:inline">Walk with the pad. Tap Use next to a bookcase, a computer or Pip.</span>
            </p>
            <button type="button" onClick={leave} aria-keyshortcuts="Escape" className="pointer-events-auto border-2 border-[#241C18] bg-[#FBF1DE] px-3 py-2 text-sm font-bold text-[#241C18] hover:bg-[#FFE9B0] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#E0A93B]">
              Leave <span className="font-normal text-[#5A4A3E] [@media(pointer:coarse)]:hidden">(Esc)</span>
            </button>
          </div>
        </div>
      )}

      {/* On-screen pad and use button for touch screens */}
      {!dialog && !reader && !leaving && (
        <>
          <div className="keep-white pointer-events-auto absolute bottom-36 left-3 z-[76] hidden select-none grid-cols-3 gap-1 [@media(pointer:coarse)]:grid">
            {([
              { d: 'up', label: '▲', c: 'col-start-2' },
              { d: 'left', label: '◀', c: 'col-start-1 row-start-2' },
              { d: 'down', label: '▼', c: 'col-start-2 row-start-2' },
              { d: 'right', label: '▶', c: 'col-start-3 row-start-2' },
            ] as const).map(({ d, label, c }) => (
              <button
                key={d}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className={`${c} flex h-12 w-12 touch-none items-center justify-center border-2 border-[#241C18] bg-[#FBF1DE] text-sm text-[#241C18] active:bg-[#FFE9B0]`}
                onPointerDown={() => dpad(d, true)}
                onPointerUp={() => dpad(d, false)}
                onPointerLeave={() => dpad(d, false)}
                onPointerCancel={() => dpad(d, false)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={useNearby}
            className="keep-white pointer-events-auto absolute bottom-40 right-4 z-[76] hidden h-14 w-14 items-center justify-center border-2 border-[#241C18] bg-[#F2C94C] text-sm font-bold text-[#241C18] active:translate-y-0.5 [@media(pointer:coarse)]:flex"
          >
            Use
          </button>
        </>
      )}

      <AnimatePresence>
        {walkHint && !dialog && !reader && !leaving && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="keep-white pointer-events-none absolute inset-x-0 bottom-20 z-[90] mx-auto w-fit max-w-[90%] border-2 border-[#241C18] bg-[#2A1C15]/95 px-3 py-1.5 text-center text-xs text-[#FBF1DE] sm:text-sm"
          >
            <span className="[@media(pointer:coarse)]:hidden">Walk over with WASD or the arrow keys, then press E.</span>
            <span className="hidden [@media(pointer:coarse)]:inline">Walk over with the pad, then tap Use.</span>
          </motion.p>
        )}
      </AnimatePresence>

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
