// The walkable world: a 72x44 tile map in five districts, rendered at game
// scale with a follow camera.
//
// Performance notes (this screen redraws as you walk, so it's kept light):
//   * Only tiles near the camera are drawn, and plain ground tiles aren't
//     DOM nodes at all: the checker + grid is one CSS background on the world.
//   * Tiles, buildings and entities are separate memoized layers, so taking a
//     step re-renders only the player, pet and camera, not the whole world.
//   * Nothing on the map runs a per-element paint animation (no animated
//     backgrounds, no backdrop blur, no blurred shadows).
//
// Controls: arrow keys / WASD walk freely in eight directions (there is no
// click-to-walk), with an on-screen pad on touch devices. E / Enter / Space
// uses whatever you face or stand next to, and clicking a character, drifter
// or object within reach does the same. Pushing against a sealed gate says
// what opens it. M opens the world map for fast travel.
//
// Movement runs in a requestAnimationFrame loop (see ./motion.ts): speed is
// scaled by frame time, diagonals are normalized, and walls slide. The loop
// writes the player, pet and camera positions straight to the DOM; React
// state only changes when the player crosses into a new tile, so walking
// never re-renders the map.
//
// Accessibility: a live region announces what's beside you, every
// interaction is plain text in a dialog, motion effects switch off with
// prefers-reduced-motion, and the "List" tab offers the same fights and
// shop without walking.

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { accountStorageKey } from '../../lib/accountStorage';
import { POS_KEY, regionAt } from './region';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Gift, Hand, Library as LibraryIcon, Map as MapIcon, Navigation2, PawPrint, ScrollText, X } from 'lucide-react';
import { useArena } from '../ArenaContext';
import { ELITE_UNLOCK_ID, ENEMY_BY_ID } from '../data/enemies';
import { HASTE_STEP } from '../data/trader';
import Vitals from './Vitals';
import { QUESTS } from '../data/quests';
import { dropin } from '../lib/dropins';
import { DropWalker } from '../art/SheetSprite';
import { unlockHint } from '../lib/unlock';
import { playSfx } from '../lib/sfx';
import FxCanvas, { type FxApi } from '../fx/FxCanvas';
import MonsterArt from '../art/MonsterArt';
import WorldPet from '../art/WorldPet';
import TrainerArt from '../art/TrainerArt';
import { GrassLife, TreeFall, WaterGlints, WorldParticles } from './WorldAmbience';
import { treeFallAt } from './treeFall';
import { useWizardImage } from '../wizard/WizardSprite';
import type { WizardLook } from '../wizard/look';
import { AntennaPulse, BuildingSvg, CacheSvg, CircuitBit, CrateSvg, GateSvg, LedsSvg, NpcSvg, PadSvg, RackSvg, TerminalSvg } from '../art/WorldArt';
import PropArt from '../art/PropArt';
import { SPRITES_ON } from '../sprites/flag';
import { TILE, worldTileSize } from '../sprites/scale';
import Sprite from '../sprites/Sprite';
import { SPRITES, hasSprite, spriteLeft } from '../sprites/manifest';
import TerrainCanvas from './TerrainCanvas';
import { facingFor, followStep, inputVector, moveWithCollision, PET_TRAIL_GAP, pushTrail, seedPetTrail, tileOf, trailPoint, type Trail, type Vec } from './motion';
import { Bar } from '../ui';
import Dialogue from './Dialogue';
import MissionOverlay from './MissionOverlay';
import PuzzleRoom from './PuzzleRoom';
import LibraryInterior from './LibraryInterior';
import { useLearned } from '../useLearned';
import { booksForRegionName, booksLabel } from '../data/regionBooks';
import { bookDone, regionLock, studiedModules } from '../lib/knowledge';
import { PUZZLES, type PuzzleId } from '../lib/puzzles';
import QuestLog from './QuestLog';
import WorldMapOverlay from './WorldMapOverlay';
import { dialogFor, gateDialog, type DialogNode } from './dialogs';
import {
  BUILDINGS,
  DIRS,
  DISTRICTS,
  ENTITIES,
  LIBRARY,
  GRID,
  MAP_H,
  MAP_W,
  PADS,
  PROPS,
  RIVER,
  START,
  biomeFrameAt,
  districtAt,
  isFrostAt,
  treeSheetAt,
  entityAt,
  enemyPosition,
  freeNeighbor,
  inBounds,
  tileBlocked,
  type Dir,
  type District,
  type Gates,
  type TileKind,
  type WorldEntity,
  setGoneEnemies,
  setRoamingEnemies,
} from './map';
import { advanceRoaming, initialRoaming } from './roaming';
import type { Equipped } from '../types';

type Daylight = 'day' | 'dusk' | 'night';
/** Dusk from 5 pm, night from 8 pm until 6 am. */
function daylightNow(): Daylight {
  const h = new Date().getHours();
  return h >= 20 || h < 6 ? 'night' : h >= 17 ? 'dusk' : 'day';
}


const LEVEL_KEY = 'promptly-arena-lastlevel-v1';
// Time per tile. Slower than a jog so the world feels walkable, not rushed.
const STEP_MS = 230;

function loadPos(gates: Gates): { x: number; y: number } {
  try {
    const raw = window.localStorage.getItem(accountStorageKey(POS_KEY));
    if (raw) {
      const p = JSON.parse(raw);
      if (Number.isInteger(p?.x) && Number.isInteger(p?.y) && inBounds(p.x, p.y) && !tileBlocked(p.x, p.y, gates) && !entityAt(p.x, p.y)) {
        return { x: p.x, y: p.y };
      }
    }
  } catch {
    // fall through to the start tile
  }
  return START;
}

const KEY_DIRS: Record<string, Dir> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

const entKey = (e: WorldEntity) => `${e.type}:${e.id}:${e.x},${e.y}`;

/** How far (in tiles) a boss or mini-boss can spot the player from. */
const SIGHT_RANGE = 5.5;
/** Ordinary drifters notice you much closer than bosses do: step inside this many tiles and the fight starts. */
export const AGGRO_RADIUS = 2.5;
type EnemyEntity = Extract<WorldEntity, { type: 'enemy' }>;

/** How long a beaten regular drifter stays off the map before it respawns. Bosses and mini-bosses stay beaten. */
export const RESPAWN_MS = 5 * 60 * 1000;
/** A beaten drifter leaves the map. Regulars come back after RESPAWN_MS (and always, as Elites, once the Breach Warden falls). */
const isGone = (id: string, cleared: string[], defeatedAt: Record<string, number> | undefined, now: number) =>
  cleared.includes(id) &&
  (ENEMY_BY_ID[id].kind !== 'regular' || (!cleared.includes(ELITE_UNLOCK_ID) && now - (defeatedAt?.[id] ?? 0) < RESPAWN_MS));

/** Drifters with a clear line of sight to the player: bosses and mini-bosses from afar, regulars only up close. */
function watchers(p: { x: number; y: number }, gates: Gates): EnemyEntity[] {
  const out: EnemyEntity[] = [];
  for (const home of ENTITIES) {
    if (home.type !== 'enemy') continue;
    const e = { ...home, ...enemyPosition(home) };
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    if (Math.hypot(dx, dy) > (ENEMY_BY_ID[e.id].kind === 'regular' ? AGGRO_RADIUS : SIGHT_RANGE)) continue;
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    let clear = true;
    for (let i = 1; i < n && clear; i++) clear = !tileBlocked(Math.round(e.x + (dx * i) / n), Math.round(e.y + (dy * i) / n), gates);
    if (clear) out.push(e);
  }
  return out;
}

// ── Tiles ───────────────────────────────────────────────────────────────
function hash(x: number, y: number, s = 0): number {
  let n = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(s + 1, 982451653);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const isGrassy = (k: TileKind | undefined) => k === 'grass' || k === 'flowers' || k === 'tree' || k === 'rock' || k === 'cliff' || k === 'building';
const isWet = (k: TileKind | undefined) => k === 'water' || k === 'bridge';
const isRoad = (k: TileKind | undefined) => k === 'path' || k === 'bridge' || k === 'gateM' || k === 'gateB';

type Neighbors = { n?: TileKind; e?: TileKind; s?: TileKind; w?: TileKind };
const nb = (x: number, y: number): Neighbors => ({
  n: GRID[y - 1]?.[x], e: GRID[y]?.[x + 1], s: GRID[y + 1]?.[x], w: GRID[y]?.[x - 1],
});

/** Ground tiles draw nothing here: the checker and grid are the world's own background. */
const Tile = memo(function Tile({ kind, x, y, T, gateOpen, sprite }: { kind: TileKind; x: number; y: number; T: number; gateOpen: boolean; sprite: boolean }) {
  if (sprite) {
    // TerrainCanvas draws the ground; only gates change at runtime.
    if (kind !== 'gateM' && kind !== 'gateB') return null;
    return (
      <div className="absolute" style={{ left: x * T, top: y * T, width: T, height: T, zIndex: 10 + y }}>
        <Sprite id="gate" frame={gateOpen ? 1 : 0} scale={T / TILE} className="absolute bottom-0 left-0" fallback={<GateSvg open={gateOpen} locked={!gateOpen} />} />
      </div>
    );
  }
  // Racks and crates are drawn in the depth-sorted ObjectLayer, so the player can walk behind them.
  if (kind === 'tree' || kind === 'rock' || kind === 'cliff') return null;
  const traced = (kind === 'grass' || kind === 'flowers') && hash(x, y, 9) > 0.62;
  if (kind === 'grass' && !traced) return null;

  const n = nb(x, y);
  const style: React.CSSProperties = { position: 'absolute', left: x * T, top: y * T, width: T, height: T };

  if (kind === 'path' || kind === 'gateM' || kind === 'gateB') {
    // Data road with a dashed lane marking that follows the road's direction.
    const edge = 'rgba(38,50,44,0.32)';
    const sh: string[] = [];
    if (isGrassy(n.n)) sh.push(`inset 0 5px 0 ${edge}`);
    if (isGrassy(n.s)) sh.push(`inset 0 -5px 0 ${edge}`);
    if (isGrassy(n.w)) sh.push(`inset 5px 0 0 ${edge}`);
    if (isGrassy(n.e)) sh.push(`inset -5px 0 0 ${edge}`);
    style.background = (x + y) % 2 === 0 ? '#C4D3CB' : '#BCCDC4';
    const horiz = isRoad(n.e) || isRoad(n.w);
    const vert = isRoad(n.n) || isRoad(n.s);
    if (horiz && !vert) {
      style.backgroundImage = 'repeating-linear-gradient(90deg, rgba(63,191,115,0.85) 0 10px, transparent 10px 24px)';
      style.backgroundSize = '100% 4px';
      style.backgroundPosition = '0 50%';
      style.backgroundRepeat = 'no-repeat';
    } else if (vert && !horiz) {
      style.backgroundImage = 'repeating-linear-gradient(180deg, rgba(63,191,115,0.85) 0 10px, transparent 10px 24px)';
      style.backgroundSize = '4px 100%';
      style.backgroundPosition = '50% 0';
      style.backgroundRepeat = 'no-repeat';
    } else {
      style.backgroundImage = 'radial-gradient(circle at 50% 50%, rgba(63,191,115,0.9) 0 4px, transparent 5px)';
    }
    style.boxShadow = sh.join(',') || undefined;
  } else if (kind === 'water' || kind === 'bridge') {
    // Data stream: dark channel with glowing edges (static: animated
    // backgrounds on dozens of tiles repaint every frame).
    const glow = 'rgba(120,255,170,0.85)';
    const sh: string[] = [];
    if (kind === 'water') {
      if (!isWet(n.n)) sh.push(`inset 0 3px 0 ${glow}`);
      if (!isWet(n.s)) sh.push(`inset 0 -3px 0 ${glow}`);
      if (!isWet(n.w)) sh.push(`inset 3px 0 0 ${glow}`);
      if (!isWet(n.e)) sh.push(`inset -3px 0 0 ${glow}`);
    }
    style.background = (x + y) % 2 === 0 ? '#0F3D2E' : '#0C3527';
    if (kind === 'bridge') style.zIndex = 2;
    if (kind === 'water') style.backgroundImage = 'repeating-linear-gradient(100deg, rgba(110,255,170,0.20) 0 2px, transparent 2px 26px)';
    style.boxShadow = sh.join(',') || undefined;
  }

  return (
    <div style={style}>
      {traced && (
        <div className="absolute" style={{ left: `${8 + hash(x, y, 10) * 50}%`, top: `${20 + hash(x, y, 11) * 45}%`, width: '100%', height: '100%' }} aria-hidden="true">
          <CircuitBit color={hash(x, y, 13) > 0.5 ? '#4FB57C' : '#6FBF8D'} />
        </div>
      )}
      {kind === 'flowers' && <LedsSvg />}
      {kind === 'bridge' && (
        <div className="absolute inset-0">
          <div className="absolute inset-x-0 inset-y-[12%] border-y-[3px] border-ink" style={{ background: 'linear-gradient(180deg,#CBD8D1,#A9BAB1)', backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 11px, rgba(38,50,44,0.35) 11px 13px)' }} />
          <div className="absolute inset-x-0 top-[7%] h-[5%] bg-[#9DF4BE]" />
          <div className="absolute inset-x-0 bottom-[7%] h-[5%] bg-[#9DF4BE]" />
        </div>
      )}
      {(kind === 'gateM' || kind === 'gateB') && <GateSvg open={gateOpen} locked={!gateOpen} />}
    </div>
  );
});

type Range = { x0: number; x1: number; y0: number; y1: number };

const TileLayer = memo(function TileLayer({ T, gateM, gateB, sprite, x0, x1, y0, y1 }: { T: number; gateM: boolean; gateB: boolean; sprite: boolean } & Range) {
  const tiles: React.ReactNode[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const kind = GRID[y][x];
      const open = kind === 'gateM' ? gateM : kind === 'gateB' ? gateB : false;
      tiles.push(<Tile key={`${x},${y}`} kind={kind} x={x} y={y} T={T} gateOpen={open} sprite={sprite} />);
    }
  }
  return <>{tiles}</>;
});

function Slot({ x, y, T, z, children, w = 1, h = 1, className = '' }: { x: number; y: number; T: number; z: number; children: React.ReactNode; w?: number; h?: number; className?: string }) {
  return (
    <div className={`pointer-events-none absolute ${className}`} style={{ left: x * T, top: y * T, width: w * T, height: h * T, zIndex: z }}>
      {children}
    </div>
  );
}

function Anchored({ w, h, children, className = '' }: { w: number; h: number; children: React.ReactNode; className?: string }) {
  return (
    <div className={`absolute bottom-1 left-1/2 ${className}`} style={{ width: w, height: h, marginLeft: -w / 2 }}>
      {children}
    </div>
  );
}

function GroundShadow({ T, scale = 1 }: { T: number; scale?: number }) {
  return <div className="absolute bottom-0 left-1/2 rounded-[50%] bg-black/20" style={{ width: T * 0.8 * scale, height: T * 0.22 * scale, marginLeft: -(T * 0.4 * scale) }} aria-hidden="true" />;
}

const BuildingLayer = memo(function BuildingLayer({ T, x0, x1, y0, y1 }: { T: number } & Range) {
  return (
    <>
      {BUILDINGS.filter((b) => b.x + b.w >= x0 - 4 && b.x <= x1 + 4 && b.y + b.h >= y0 - 4 && b.y <= y1 + 4).map((b) => (
        <Slot key={b.id} x={b.x} y={b.y} w={b.w} h={b.h} T={T} z={10 + b.y + b.h - 1}>
          <div className="absolute inset-x-[2%] bottom-[-3%] h-[11%] rounded-[50%] bg-black/15" aria-hidden="true" />
          {SPRITES_ON ? <Sprite id={`building-${b.id}`} scale={T / TILE} className="absolute bottom-0" style={{ left: spriteLeft(`building-${b.id}`, T / TILE) }} fallback={<BuildingSvg id={b.id} />} /> : <BuildingSvg id={b.id} />}
          {!SPRITES_ON && b.id === 'lab' && (
            <div className="absolute" style={{ left: '80%', top: -T * 0.87 }}>
              <AntennaPulse />
            </div>
          )}
        </Slot>
      ))}
    </>
  );
});

/** One static ground theme per district, so each area reads differently at a glance. */
const DistrictGround = memo(function DistrictGround({ T }: { T: number }) {
  const theme = (id: string): React.CSSProperties => {
    switch (id) {
      case 'plaza': // clean paved plaza
        return { backgroundColor: 'rgba(255,255,255,0.30)', backgroundImage: 'linear-gradient(rgba(255,255,255,0.6) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.6) 2px, transparent 2px)', backgroundSize: `${T * 2}px ${T * 2}px`, boxShadow: `inset 0 0 ${T * 1.6}px rgba(255,255,255,0.75)` };
      case 'farm': // raised-floor server hall
        return { backgroundColor: 'rgba(30,90,70,0.10)', backgroundImage: 'repeating-linear-gradient(45deg, rgba(38,50,44,0.07) 0 2px, transparent 2px 12px)', boxShadow: `inset 0 0 ${T * 1.8}px rgba(20,70,50,0.22)` };
      case 'park': // lush research lawn
        return { backgroundColor: 'rgba(110,220,150,0.16)', backgroundImage: `radial-gradient(circle at 20% 30%, rgba(60,190,110,0.20) 0 ${T * 3}px, transparent ${T * 3.2}px), radial-gradient(circle at 72% 58%, rgba(60,190,110,0.17) 0 ${T * 4}px, transparent ${T * 4.2}px), radial-gradient(circle at 42% 88%, rgba(60,190,110,0.18) 0 ${T * 3}px, transparent ${T * 3.2}px)`, boxShadow: `inset 0 0 ${T * 1.6}px rgba(40,150,90,0.25)` };
      case 'den': // amber hazard zone
        return { backgroundColor: 'rgba(242,169,0,0.11)', backgroundImage: `repeating-linear-gradient(-45deg, rgba(242,169,0,0.16) 0 ${T * 0.18}px, transparent ${T * 0.18}px ${T * 0.55}px)`, boxShadow: `inset 0 0 0 4px rgba(242,169,0,0.5), inset 0 0 ${T * 2}px rgba(242,140,0,0.28)` };
      default: // the corrupted core
        return { backgroundColor: 'rgba(30,12,40,0.30)', backgroundImage: `repeating-linear-gradient(0deg, rgba(242,94,82,0.13) 0 2px, transparent 2px ${T * 0.35}px)`, boxShadow: `inset 0 0 0 4px rgba(242,94,82,0.5), inset 0 0 ${T * 2.2}px rgba(140,30,40,0.4)` };
    }
  };
  return (
    <>
      {DISTRICTS.map((d) => (
        <div key={d.id} className="pointer-events-none absolute" aria-hidden="true" style={{ left: d.x1 * T, top: d.y1 * T, width: (d.x2 - d.x1 + 1) * T, height: (d.y2 - d.y1 + 1) * T, ...theme(d.id) }} />
      ))}
    </>
  );
});

/** The data stream's flowing light: one strip over the whole river, so it costs a single animated element. */
const RiverFlow = memo(function RiverFlow({ T, sprite }: { T: number; sprite: boolean }) {
  const light = sprite ? '255,255,255' : '110,255,170';
  return (
    <div
      className="arena-flow pointer-events-none absolute"
      aria-hidden="true"
      style={{ left: RIVER.x * T, top: RIVER.y1 * T, width: T, height: (RIVER.y2 - RIVER.y1 + 1) * T, zIndex: 1, backgroundImage: `repeating-linear-gradient(180deg, rgba(${light},0) 0 28px, rgba(${light},0.34) 28px 32px, rgba(${light},0) 32px 64px)`, backgroundSize: '100% 64px' }}
    />
  );
});

/** Racks and crates, sorted by row so the player walks behind the ones further south. */
const biomeIndex = (x: number, y: number) => biomeFrameAt(x, y);
const TUNDRA_ROCKS = SPRITES['boulder-snow']?.anims.idle.frames ?? 1;
/** Sway, in degrees, per tree sheet: lush trees lean most, frost and dead wood barely move. */
const SWAY: Record<string, number> = { 'tree-green': 3.2, 'tree-shard': 2.4, 'tree-amber': 3.6, 'tree-ember': 1.6, 'tree-breach': 1.9, 'tree-tundra': 1.7, 'tree-sanctum': 1.5 };
/** Crystal trees shimmer as well as sway. */
const SHIMMER = new Set(['tree-shard', 'tree-breach']);

/** How long the coins stay showing after a cache is opened, before it reads as empty. */
const LOOT_SHOWN_MS = 1400;

/** A supply cache: closed and glinting; open with its coins for a moment; then open and empty. A cache opened earlier loads empty. */
function CacheArt({ opened, T, seed }: { opened: boolean; T: number; seed: number }) {
  const was = useRef(opened);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (opened && !was.current) {
      setFresh(true);
      const id = window.setTimeout(() => setFresh(false), LOOT_SHOWN_MS);
      was.current = true;
      return () => window.clearTimeout(id);
    }
    was.current = opened;
    return undefined;
  }, [opened]);
  const three = SPRITES['supply-cache']?.anims.idle.frames === 3;
  const frame = !opened ? 0 : fresh || !three ? 1 : 2;
  return (
    <div className={`absolute bottom-0 left-0 ${opened ? '' : 'cache-bob'}`} style={{ animationDelay: `${-Math.floor(seed * 3000)}ms` }}>
      {fresh && <div className="cache-glow-open absolute left-1/2 rounded-[50%]" style={{ width: T * 1.4, height: T * 0.7, marginLeft: -T * 0.7, bottom: -T * 0.05, background: 'radial-gradient(ellipse, rgba(255,214,102,0.45), rgba(255,214,102,0) 70%)' }} aria-hidden="true" />}
      <Sprite id={hasSprite('supply-cache') ? 'supply-cache' : 'chest'} frame={frame} scale={T / TILE} fallback={<CacheSvg open={opened} />} />
      {!opened && (
        <>
          <span className="cache-spark" style={{ left: T * 0.22, top: T * 0.18, animationDelay: `${-Math.floor(seed * 2400)}ms` }} aria-hidden="true" />
          <span className="cache-spark" style={{ left: T * 0.7, top: T * 0.34, animationDelay: `${-Math.floor(seed * 1900)}ms` }} aria-hidden="true" />
        </>
      )}
    </div>
  );
}

const ObjectLayer = memo(function ObjectLayer({ T, sprite, x0, x1, y0, y1 }: { T: number; sprite: boolean } & Range) {
  const out: React.ReactNode[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const kind = GRID[y][x];
      // Sprite cliffs are painted into the ground; the old art shows them as crates.
      if (kind !== 'tree' && kind !== 'rock' && !(kind === 'cliff' && !sprite)) continue;
      const frost = sprite && isFrostAt(x, y); // snowy boulders on Frostspire
      const sheet = kind === 'tree' ? treeSheetAt(x, y) : '';
      const frames = sheet ? SPRITES[sheet]?.anims.idle.frames ?? 0 : 0;
      const h = hash(x, y, 15);
      const tree = kind === 'tree' && frames > 0;
      const frame = tree ? Math.floor(h * frames) : 0;
      const falling = tree ? treeFallAt(sheet, frame) : null;
      out.push(
        <div key={`${x},${y}`} className="pointer-events-none absolute" style={{ left: x * T, top: y * T, width: T, height: T, zIndex: 10 + y }}>
          {sprite ? (
            <>
            <Sprite
              id={tree ? sheet : kind === 'tree' ? 'tree' : frost ? 'boulder-snow' : 'boulder'}
              frame={tree ? frame : kind === 'tree' ? biomeIndex(x, y) * 2 + Math.floor(h * 2) : frost ? Math.floor(h * TUNDRA_ROCKS) : biomeIndex(x, y)}
              scale={T / TILE}
              className={`absolute bottom-0 ${tree ? (SHIMMER.has(sheet) ? 'tree-sway tree-shimmer' : 'tree-sway') : ''}`}
              style={{
                left: kind === 'tree' ? -T / 4 : 0,
                ...(tree ? ({ '--sway': `${SWAY[sheet] ?? 1.2}deg`, animationDelay: `${-Math.floor(hash(x, y, 9) * 6000)}ms, ${-Math.floor(hash(x, y, 4) * 4000)}ms`, animationDuration: `${(3.6 + hash(x, y, 7) * 2.4).toFixed(2)}s, ${(2.6 + hash(x, y, 3) * 1.8).toFixed(2)}s` } as React.CSSProperties) : {}),
              }}
              fallback={kind === 'tree' ? <RackSvg variant={0} /> : <CrateSvg />}
            />
            {falling && <TreeFall T={T} x={x} y={y} recipe={falling} />}
            </>
          ) : kind === 'tree' ? (
            <RackSvg variant={Math.floor(h * 8)} />
          ) : (
            <CrateSvg />
          )}
        </div>,
      );
    }
  }
  return <>{out}</>;
});

const PropLayer = memo(function PropLayer({ T, x0, x1, y0, y1 }: { T: number } & Range) {
  return (
    <>
      {PROPS.filter((p) => p.x + p.w >= x0 - 4 && p.x <= x1 + 4 && p.y + p.h >= y0 - 4 && p.y <= y1 + 4).map((p) => (
        <Slot key={`${p.kind}-${p.x}-${p.y}`} x={p.x} y={p.y} w={p.w} h={p.h} T={T} z={10 + p.y + p.h - 1}>
          <PropArt prop={p} T={T} />
        </Slot>
      ))}
    </>
  );
});

type EntityLayerProps = {
  T: number;
  roamTick: number;
  /** "key:distance" pairs for entities within a few tiles of the player. */
  near: string;
  dialogOpen: boolean;
  cleared: string[];
  /** Comma-joined ids of beaten drifters that are off the map right now. */
  gone: string;
  chestsOpened: string[];
  puzzlesDone: string[];
  pads: string[];
  metGuide: boolean;
  claimable: boolean;
  missionDone: (id: string) => boolean;
  /** Key of the entity under the mouse, if any. */
  hover: string;
  /** Comma-joined ids of drifters with nothing to ask yet, because nothing has been studied. */
  locked: string;
  /** The Trader turns to watch the player walk by. */
  traderFacing: Dir;
} & Range;

const EntityLayer = memo(function EntityLayer({ T, near, dialogOpen, cleared, gone, chestsOpened, puzzlesDone, pads, metGuide, claimable, missionDone, hover, locked, traderFacing, x0, x1, y0, y1 }: EntityLayerProps) {
  const lockedSet = new Set(locked.split(','));
  const goneSet = new Set(gone.split(','));
  const nearMap = new Map<string, number>();
  if (near) for (const part of near.split('|')) {
    const i = part.lastIndexOf('=');
    nearMap.set(part.slice(0, i), Number(part.slice(i + 1)));
  }
  const inView = (e: WorldEntity) => {
    const p = e.type === 'enemy' ? enemyPosition(e) : e;
    return p.x >= x0 - 2 && p.x <= x1 + 2 && p.y >= y0 - 2 && p.y <= y1 + 2;
  };

  const hovered = hover ? ENTITIES.find((e) => entKey(e) === hover) : undefined;

  return (
    <>
      {hovered && (
        <Slot x={hovered.type === 'enemy' ? enemyPosition(hovered).x : hovered.x} y={hovered.type === 'enemy' ? enemyPosition(hovered).y : hovered.y} T={T} z={9 + hovered.y}>
          <div className="absolute left-1/2 rounded-[50%] border-[3px] border-[#F2C94C] bg-[#F2C94C]/20" style={{ width: T * 1.3, height: T * 0.55, marginLeft: -T * 0.65, bottom: -T * 0.08 }} aria-hidden="true" />
        </Slot>
      )}
      {ENTITIES.filter(inView).map((home) => {
        const e: WorldEntity = home.type === 'enemy' ? { ...home, ...enemyPosition(home) } : home;
        const key = entKey(home);
        const z = 10 + e.y;
        const dist = nearMap.get(key) ?? 99;
        const adjacent = dist === 1 && !dialogOpen;
        const prompt = adjacent && (
          <span className="absolute inset-x-0 mx-auto w-fit whitespace-nowrap rounded-full border border-black/10 bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]" style={{ top: -T * 1.05 }} aria-hidden="true">
            <span className="[@media(pointer:coarse)]:hidden">E to </span>
            <span className="hidden [@media(pointer:coarse)]:inline">Tap to </span>
            {e.type === 'enemy' ? (lockedSet.has(e.id) ? 'look' : 'fight') : e.type === 'chest' ? 'open' : e.type === 'pad' ? 'use' : e.type === 'sign' ? 'start a mission' : e.type === 'puzzle' ? 'fix it' : e.type === 'library' ? 'go in' : 'talk'}
          </span>
        );

        if (e.type === 'enemy') {
          const enemy = ENEMY_BY_ID[e.id];
          if (goneSet.has(e.id)) return null;
          // A regular that has respawned is a fresh fight, not a finished one (elites keep the tick).
          const done = cleared.includes(e.id) && !(enemy.kind === 'regular' && !cleared.includes(ELITE_UNLOCK_ID));
          const big = enemy.kind === 'boss';
          const s = SPRITES_ON ? (enemy.kind === 'regular' ? 24 : 40) * (T / TILE) : T * (big ? 2.3 : 1.8);
          const aura = enemy.kind === 'boss' ? '#F2C94C' : enemy.kind === 'miniboss' ? '#B07AE6' : '#F2766B';
          const isLocked = !done && lockedSet.has(e.id);
          return (
            <Slot key={key} x={e.x} y={e.y} T={T} z={z} className="enemy-roam">
              <GroundShadow T={T} scale={big ? 1.8 : 1.3} />
              {!done && !isLocked && enemy.kind === 'regular' && dist <= 9 && (
                <div className="aggro-ring absolute left-1/2 rounded-full" style={{ width: AGGRO_RADIUS * 2 * T, height: AGGRO_RADIUS * 2 * T, marginLeft: -AGGRO_RADIUS * T, top: T / 2 - AGGRO_RADIUS * T }} aria-hidden="true" />
              )}
              {!done && <div className="absolute left-1/2 rounded-full" style={{ width: s * 1.15, height: s * 1.15, marginLeft: -s * 0.575, bottom: -s * 0.1, background: `radial-gradient(circle, ${aura}66 0%, ${aura}00 68%)` }} aria-hidden="true" />}
              <Anchored w={s} h={s} className={SPRITES_ON ? '' : 'arena-breathe'}>
                <MonsterArt enemyId={e.id} size={s} variant="world" pixelScale={T / TILE} />
              </Anchored>
              {dist <= 4 && (
                <span className="absolute inset-x-0 mx-auto w-fit whitespace-nowrap rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-bold text-[#FFFFFF]" style={{ top: -T * (big ? 1.55 : 1.2) - (adjacent ? 22 : 0) }} aria-hidden="true">
                  {enemy.name}
                </span>
              )}
              {isLocked ? (
                <span className="absolute inset-x-0 mx-auto w-fit whitespace-nowrap rounded-full border border-black/10 bg-[#EDE3F7] px-1.5 text-[11px] font-bold leading-4 text-[#4E2F73]" style={{ top: -T * (big ? 0.9 : 0.55) }} aria-hidden="true">Study first</span>
              ) : !done ? (
                <span className="arena-float absolute inset-x-0 mx-auto w-fit rounded-full border border-black/10 bg-[#F8D9D6] px-1.5 text-[12px] font-semibold leading-4 text-[#8C2F2C]" style={{ top: -T * (big ? 0.9 : 0.55) }} aria-hidden="true">!</span>
              ) : (
                <span className="absolute inset-x-0 mx-auto w-fit rounded-full border border-black/10 bg-[#DEFBE9] px-1.5 text-[12px] font-semibold leading-4 text-[#1F8549]" style={{ top: -T * (big ? 0.9 : 0.55) }} aria-hidden="true">✓</span>
              )}
              {prompt}
            </Slot>
          );
        }
        if (e.type === 'library') {
          const fx = e.x - 1;
          const fy = e.y - 1;
          return (
            <Slot key={key} x={fx} y={fy} w={3} h={2} T={T} z={10 + e.y}>
              {SPRITES_ON && hasSprite('building-library') ? (
                <Sprite id="building-library" scale={T / TILE} className="absolute bottom-0" style={{ left: spriteLeft('building-library', T / TILE) }} />
              ) : (
                <div className="absolute inset-x-[6%] bottom-0 top-[-60%] border-2 border-[#241C18] bg-[#8D95A3]">
                  <div className="h-[45%] border-b-2 border-[#241C18] bg-[#3F8A80]" />
                  <div className="mx-auto mt-[6%] h-[40%] w-[22%] border-2 border-[#241C18] bg-[#A06F3F]" />
                </div>
              )}
              {dist <= 4 && (
                <span className="absolute inset-x-0 mx-auto w-fit whitespace-nowrap rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-bold text-[#FFFFFF]" style={{ top: -T * 1.9 - (adjacent ? 22 : 0) }} aria-hidden="true">
                  The Library
                </span>
              )}
              {adjacent && (
                <span className="absolute inset-x-0 mx-auto w-fit whitespace-nowrap rounded-full border border-black/10 bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]" style={{ top: -T * 1.9 + 4 }} aria-hidden="true">
                  Click to go in
                </span>
              )}
            </Slot>
          );
        }
        if (e.type === 'npc') {
          const flag = e.id === 'pip' && (!metGuide || claimable);
          return (
            <Slot key={key} x={e.x} y={e.y} T={T} z={z}>
              <GroundShadow T={T} />
              {e.id === 'pip' && !SPRITES_ON && <div className="absolute left-1/2 rounded-[50%]" style={{ width: T * 2, height: T * 0.9, marginLeft: -T, bottom: -T * 0.25, background: 'radial-gradient(ellipse, rgba(255,255,255,0.8), rgba(255,255,255,0) 70%)' }} aria-hidden="true" />}
              {e.id === 'pip' ? (
                <Anchored w={T * 1.3} h={T * 1.3}>
                  <NpcSvg id="pip" />
                </Anchored>
              ) : e.id === 'vendor' ? (
                <Anchored w={T * 1.2} h={T * 1.7} className="npc-bob">
                  <img src="/assets/arena/trader.png" alt="Trader" draggable={false} className="h-full w-full object-contain object-bottom [image-rendering:pixelated]" />
                </Anchored>
              ) : SPRITES_ON && (e.id as string) === 'vendor' && TRADER_DROP ? (
                <Anchored w={T * 1.5} h={T * 1.5}>
                  <DropWalker drop={TRADER_DROP} facing={traderFacing} moving={false} height={T * 1.4} w={T * 1.5} h={T * 1.5} fallback={<Sprite id="npc-vendor" scale={T / TILE} fallback={<NpcSvg id="vendor" />} />} label="Trader" />
                </Anchored>
              ) : SPRITES_ON ? (
                <Anchored w={T} h={T * 1.5} className="npc-bob">
                  <Sprite id={`npc-${e.id}`} scale={T / TILE} fallback={<NpcSvg id={e.id} />} />
                </Anchored>
              ) : (
                <Anchored w={T * 1.0} h={T * 1.32} className="arena-breathe">
                  <NpcSvg id={e.id} />
                </Anchored>
              )}
              {flag && (
                <span className="arena-float absolute inset-x-0 mx-auto w-fit rounded-full border border-black/10 bg-[#FBEBC0] px-1.5 text-[12px] font-semibold leading-4 text-[#6B4B00]" style={{ top: -T * 0.75 }} aria-hidden="true">!</span>
              )}
              {prompt}
            </Slot>
          );
        }
        if (e.type === 'sign') {
          return (
            <Slot key={key} x={e.x} y={e.y} T={T} z={z}>
              <GroundShadow T={T} scale={0.8} />
              {SPRITES_ON ? (
                <Anchored w={T} h={T * 1.5}>
                  <Sprite id="terminal" scale={T / TILE} fallback={<TerminalSvg />} />
                </Anchored>
              ) : (
                <Anchored w={T * 0.85} h={T * 1.05}>
                  <TerminalSvg />
                </Anchored>
              )}
              {!missionDone(e.id) && (
                <span className="absolute inset-x-0 mx-auto w-fit rounded-full border border-black/10 bg-[#DEFBE9] px-1.5 text-[11px] font-semibold leading-4 text-[#1F8549]" style={{ top: -T * 0.55 }} aria-hidden="true">?</span>
              )}
              {prompt}
            </Slot>
          );
        }
        if (e.type === 'puzzle') {
          const solved = puzzlesDone.includes(e.id);
          return (
            <Slot key={key} x={e.x} y={e.y} T={T} z={z}>
              <GroundShadow T={T} scale={0.8} />
              <Anchored w={T} h={T * 1.5}>
                <Sprite id={`puzzle-${e.id}`} frame={solved ? 1 : 0} scale={T / TILE} fallback={<TerminalSvg />} />
              </Anchored>
              {!solved && (
                <span className="arena-float absolute inset-x-0 mx-auto w-fit rounded-full border border-black/10 bg-[#FBEBC0] px-1.5 text-[12px] font-semibold leading-4 text-[#6B4B00]" style={{ top: -T * 0.75 }} aria-hidden="true">!</span>
              )}
              {dist <= 3 && (
                <span className="absolute inset-x-0 mx-auto w-fit whitespace-nowrap rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-bold text-[#FFFFFF]" style={{ top: -T * 1.15 - (adjacent ? 22 : 0) }} aria-hidden="true">
                  {PUZZLES[e.id].name}
                </span>
              )}
              {prompt}
            </Slot>
          );
        }
        if (e.type === 'pad') {
          return (
            <Slot key={key} x={e.x} y={e.y} T={T} z={z}>
              {pads.includes(e.id) && <div className="absolute left-1/2 rounded-[50%]" style={{ width: T * 2.2, height: T * 1.0, marginLeft: -T * 1.1, bottom: -T * 0.3, background: 'radial-gradient(ellipse, rgba(91,224,138,0.45), rgba(91,224,138,0) 70%)' }} aria-hidden="true" />}
              {SPRITES_ON ? (
                <div className="absolute bottom-0 left-0">
                  <Sprite id="pad" frame={pads.includes(e.id) ? 1 : 0} scale={T / TILE} fallback={<PadSvg active={pads.includes(e.id)} />} />
                </div>
              ) : (
                <Anchored w={T * 1.15} h={T * 0.95}>
                  <PadSvg active={pads.includes(e.id)} />
                </Anchored>
              )}
              {dist <= 3 && (
                <span className="absolute inset-x-0 mx-auto w-fit whitespace-nowrap rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-bold text-[#FFFFFF]" style={{ top: -T * 0.7 - (adjacent ? 22 : 0) }} aria-hidden="true">
                  {e.name}
                </span>
              )}
              {prompt}
            </Slot>
          );
        }
        const opened = chestsOpened.includes(e.id);
        return (
          <Slot key={key} x={e.x} y={e.y} T={T} z={z}>
            {!opened && <div className="cache-glow absolute left-1/2 rounded-[50%]" style={{ width: T * 1.7, height: T * 0.8, marginLeft: -T * 0.85, bottom: -T * 0.2, background: 'radial-gradient(ellipse, rgba(80,235,215,0.5), rgba(80,235,215,0) 70%)' }} aria-hidden="true" />}
            <GroundShadow T={T} scale={0.9} />
            {SPRITES_ON ? (
              <CacheArt opened={opened} T={T} seed={hash(e.x, e.y, 5)} />
            ) : (
              <Anchored w={T * 0.95} h={T * 0.8}>
                <CacheSvg open={opened} />
              </Anchored>
            )}
            {prompt}
          </Slot>
        );
      })}
    </>
  );
});

/** The HUD portrait. Memoized: it only changes on a level-up or an outfit change, not on every step. */
/** The player's own wizard, head and shoulders, for the round portrait. */
function WizardHead({ look }: { look: WizardLook }) {
  const img = useWizardImage(look, 'battle');
  return (
    <div
      className="absolute inset-0"
      aria-hidden="true"
      style={{ backgroundImage: img ? `url(${img.src})` : undefined, backgroundRepeat: 'no-repeat', backgroundSize: '118px 158px', backgroundPosition: '-27px -4px', imageRendering: 'pixelated' }}
    />
  );
}

const PlayerPlate = memo(function PlayerPlate({ equipped, wizard, level, into, needed }: { equipped: Equipped; wizard?: WizardLook; level: number; into: number; needed: number }) {
  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-2.5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
      <div className="relative shrink-0">
        <div className="relative h-16 w-16 overflow-hidden rounded-full border border-black/10 bg-gradient-to-b from-[#DEFBE9] to-[#46EA85]">
          {wizard ? (
            <WizardHead look={wizard} />
          ) : (
            <div className="absolute left-1/2 top-[3px] -translate-x-1/2" style={{ width: 64 }}>
              <TrainerArt equipped={equipped} size={64} />
            </div>
          )}
        </div>
        <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-[#F2C94C] text-xs font-semibold text-ink" aria-label={`Level ${level}`}>
          {level}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">Explorer</p>
        <Bar value={needed ? into : 1} max={needed || 1} color="linear-gradient(180deg,#46EA85,#26A75C)" label="Explorer experience" height="h-3" />
        <p className="mt-0.5 text-[10px] font-bold text-[#615448]">{needed ? `${into} / ${needed} XP` : 'Max level'}</p>
      </div>
    </div>
  );
});

function DockButton({ label, hint, onClick, hot = false, children }: { label: string; hint?: string; onClick: () => void; hot?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={hint ? `${label} (${hint})` : label}
      title={hint ? `${label} (${hint})` : label}
      className={`pointer-events-auto relative flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-black/10 bg-gradient-to-b from-[#FFFFFF] to-[#DEFBE9] text-[#1B673B] shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#1F8549] motion-reduce:transition-none ${hot ? 'ring-4 ring-[#F2C94C]' : ''}`}
    >
      {children}
      <span className="mt-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide">{label}</span>
      {hot && <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border border-black/10 bg-[#F2C94C]" aria-hidden="true" />}
    </button>
  );
}

/** The Trader's sheet, when one has been dropped into assets/npcs/. */
const TRADER_DROP = dropin('npcs', 'trader', 'vendor');

export default function Overworld() {
  const navigate = useNavigate();
  const reduce = !!useReducedMotion();
  // Real time of day, rechecked every few minutes so a long session drifts into dusk.
  const [daylight, setDaylight] = useState(daylightNow);
  useEffect(() => {
    const id = window.setInterval(() => setDaylight(daylightNow()), 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);
  const { save, trainer, activePet, claimQuests, openChest, markGuideMet, activatePad, claimDaily, dailyReady, missionDoneToday } = useArena();

  const learned = useLearned();
  const studiedAny = studiedModules(learned).length > 0;
  // The barriers open with the fights behind them, not with studying.
  const gates = useMemo<Gates>(
    () => ({ m: !unlockHint(ENEMY_BY_ID['token-thief'], save.cleared), b: !unlockHint(ENEMY_BY_ID['jargon-jester'], save.cleared) }),
    [save.cleared],
  );
  // Beaten regulars respawn after RESPAWN_MS: a clock wakes the map at the next one.
  const [clock, setClock] = useState(() => Date.now());
  const goneIds = useMemo(() => save.cleared.filter((id) => ENEMY_BY_ID[id] && isGone(id, save.cleared, save.defeatedAt, clock)).join(','), [save.cleared, save.defeatedAt, clock]);
  const goneRef = useRef(new Set(goneIds.split(',').filter(Boolean)));
  goneRef.current = new Set(goneIds.split(',').filter(Boolean));
  const [roamTick, setRoamTick] = useState(0);
  const roamRef = useRef(initialRoaming());
  useMemo(() => setGoneEnemies(new Set(goneIds.split(',').filter(Boolean))), [goneIds]);
  useEffect(() => {
    const now = Date.now();
    let next = Infinity;
    for (const id of goneIds.split(',')) if (id && ENEMY_BY_ID[id]?.kind === 'regular') next = Math.min(next, (save.defeatedAt?.[id] ?? 0) + RESPAWN_MS);
    if (!isFinite(next)) return;
    const t = window.setTimeout(() => setClock(Date.now()), Math.max(1000, next - now + 100));
    return () => window.clearTimeout(t);
  }, [goneIds, save.defeatedAt]);
  /** Before any book is read, drifters have nothing to ask: they get a "Study first" tag. A string, so the entity layer's memo holds. */
  const lockedIds = useMemo(() => (studiedAny ? '' : ENTITIES.filter((e) => e.type === 'enemy').map((e) => e.id).join(',')), [studiedAny]);

  const viewportRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<FxApi>(null);
  const [size, setSize] = useState({ w: 1100, h: 640 });
  // Game-scale tiles, but never small enough to leave an empty margin around the map.
  const T = SPRITES_ON ? worldTileSize(size.w, size.h, MAP_W, MAP_H) : Math.max(Math.round(Math.min(84, Math.max(44, size.w / 15))), Math.ceil(size.w / MAP_W), Math.ceil(size.h / MAP_H));
  const [groundFailed, setGroundFailed] = useState(false);
  const onGroundFail = useCallback(() => setGroundFailed(true), []);
  const spriteGround = SPRITES_ON && !groundFailed;

  // The tile the player stands in. The exact position is fposRef; this only changes when a new tile is entered.
  const [pos, setPos] = useState(() => loadPos(gates));
  const [facing, setFacing] = useState<Dir>('down');
  const [moving, setMoving] = useState(false);
  const [petMoving, setPetMoving] = useState(false);
  const [petSide, setPetSide] = useState<'left' | 'right'>('right');
  const [dialog, setDialog] = useState<DialogNode | null>(null);
  const [announce, setAnnounce] = useState('');
  const [encounter, setEncounter] = useState<string | null>(null);
  const [banner, setBanner] = useState<District | null>(() => districtAt(pos.x, pos.y) ?? null);
  const [showHint, setShowHint] = useState(true);
  const [questOpen, setQuestOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mission, setMission] = useState<string | null>(null);
  const [puzzle, setPuzzle] = useState<PuzzleId | null>(null);
  const [library, setLibrary] = useState(false);
  /** The book whose shelf the footprints in the Library lead to (set when a locked fight sends the player to read it). */
  const [libraryBook, setLibraryBook] = useState<string | null>(null);
  // A locked battle spellbook sends the player here with ?library=1&book=<id> to go and read the book.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('library') !== '1') return;
    navigate(window.location.pathname, { replace: true });
    setLibraryBook(q.get('book'));
    setLibrary(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [hover, setHover] = useState('');
  /** The boss that just spotted the player (shows the alert before the fight starts). */
  const [alertId, setAlertId] = useState<string | null>(null);

  const posRef = useRef(pos);
  /** Exact positions, in tiles: the player, the pet, and the trail of recent player positions the pet walks along. */
  const fposRef = useRef<Vec>({ ...pos });
  const petRef = useRef<Vec>(seedPetTrail(pos)[1]);
  const trailRef = useRef<Trail>(seedPetTrail(pos));
  const camRef = useRef({ x: 0, y: 0 });
  const worldEl = useRef<HTMLDivElement>(null);
  const playerEl = useRef<HTMLDivElement>(null);
  const petEl = useRef<HTMLDivElement>(null);
  /** When a sealed gate last spoke, so pushing against it doesn't reopen its message every frame. */
  const gateSaidAt = useRef(0);
  // Bosses that can currently see the player and have already had their chance to attack. Seeded with
  // whoever is in sight on arrival, so retreating from a fight doesn't instantly start it again.
  const aggroRef = useRef<Set<string> | null>(null);
  if (aggroRef.current === null) aggroRef.current = new Set(watchers(pos, gates).map((e) => e.id));
  const alertTimer = useRef<number | null>(null);
  const facingRef = useRef<Dir>('down');
  const dialogRef = useRef<DialogNode | null>(null);
  const overlayRef = useRef(false);
  const gatesRef = useRef(gates);
  const heldRef = useRef<Dir[]>([]);
  const leavingRef = useRef(false);
  // Latest interact(), for timers and key handlers created once (they'd otherwise see stale save data).
  const interactRef = useRef<(e: WorldEntity) => void>(() => {});
  const navTimer = useRef<number | null>(null);
  const bannerTimer = useRef<number | null>(null);
  const bannerBooks = banner ? booksForRegionName(banner.name) : null;
  const bannerUnread = bannerBooks ? bannerBooks.filter((id) => !bookDone(learned, id)).length : 0;
  const lastDistrict = useRef<string | null>(banner?.id ?? null);
  dialogRef.current = dialog;
  overlayRef.current = mapOpen || mission !== null || puzzle !== null || library;
  gatesRef.current = gates;

  useEffect(() => {
    setRoamingEnemies(roamRef.current);
    let tick = 0;
    const timer = window.setInterval(() => {
      if (dialogRef.current || overlayRef.current || leavingRef.current) return;
      const next = advanceRoaming(roamRef.current, ++tick, tileOf(fposRef.current), goneRef.current);
      if (Object.keys(next).every((id) => next[id].x === roamRef.current[id].x && next[id].y === roamRef.current[id].y)) return;
      roamRef.current = next;
      setRoamingEnemies(next);
      setRoamTick((n) => n + 1);
    }, 900);
    return () => {
      window.clearInterval(timer);
      setRoamingEnemies(null);
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const hint = window.setTimeout(() => setShowHint(false), 11000);
    bannerTimer.current = window.setTimeout(() => setBanner(null), 3400);
    return () => {
      window.clearTimeout(hint);
      if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
      if (navTimer.current) window.clearTimeout(navTimer.current);
      if (alertTimer.current) window.clearTimeout(alertTimer.current);
    };
  }, []);

  // Level-up celebration when returning from a battle that levelled the engineer.
  useEffect(() => {
    try {
      const last = Number(window.localStorage.getItem(accountStorageKey(LEVEL_KEY)) ?? trainer.level);
      if (trainer.level > last) {
        setLevelUp(trainer.level);
        window.setTimeout(() => fxRef.current?.confetti(), 400);
        playSfx('levelup', save.sound);
        window.setTimeout(() => setLevelUp(null), 4200);
      }
      window.localStorage.setItem(accountStorageKey(LEVEL_KEY), String(trainer.level));
    } catch {
      // celebration is optional
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // District banner on entering a new area.
  useEffect(() => {
    const d = districtAt(pos.x, pos.y);
    if (d && d.id !== lastDistrict.current) {
      lastDistrict.current = d.id;
      setBanner(d);
      if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
      bannerTimer.current = window.setTimeout(() => setBanner(null), 3000);
    }
  }, [pos]);

  // Camera: centred on the player's exact position, in whole pixels only (a fractional camera makes pixel art shimmer).
  const camAxis = (p: number, view: number, mapPx: number) => (mapPx <= view ? (mapPx - view) / 2 : Math.max(0, Math.min(mapPx - view, p - view / 2)));
  const camFor = (p: Vec, t: number, w: number, h: number) => ({
    x: Math.round(camAxis(p.x * t + t / 2, w, MAP_W * t)),
    y: Math.round(camAxis(p.y * t + t / 2, h, MAP_H * t)),
  });
  const { x: camX, y: camY } = camFor(fposRef.current, T, size.w, size.h);
  // Quickstep (from the Trader) shortens every step while it runs, so the player walks faster.
  const hasteOn = (save.buffs?.haste ?? 0) > Date.now();
  const stepMs = hasteOn ? Math.round(STEP_MS * HASTE_STEP) : STEP_MS;
  const speedRef = useRef(1000 / stepMs);
  speedRef.current = 1000 / stepMs;
  const viewRef = useRef({ T, w: size.w, h: size.h });
  viewRef.current = { T, w: size.w, h: size.h };
  // Effects are placed against the live camera, which moves between renders.
  const screenOf = (tx: number, ty: number, fx = 0.5, fy = 0.5) => ({ x: (tx + fx) * T - camRef.current.x, y: (ty + fy) * T - camRef.current.y });

  // Only the tiles around the camera are drawn. The range is rounded to
  // 4-tile steps so the tile layers don't re-render on every single step.
  const q4 = (v: number, up: boolean) => (up ? Math.ceil(v / 4) * 4 : Math.floor(v / 4) * 4);
  const range: Range = {
    x0: Math.max(0, q4(Math.floor(camX / T) - 2, false)),
    x1: Math.min(MAP_W - 1, q4(Math.ceil((camX + size.w) / T) + 2, true)),
    y0: Math.max(0, q4(Math.floor(camY / T) - 2, false)),
    y1: Math.min(MAP_H - 1, q4(Math.ceil((camY + size.h) / T) + 2, true)),
  };

  // Remember where you stand after every step, so leaving the map by any route (the top tabs, the browser's back button, a
  // reload) and coming back puts you in the same spot instead of at wherever you last started a fight.
  useEffect(() => {
    try {
      window.localStorage.setItem(accountStorageKey(POS_KEY), JSON.stringify(pos));
    } catch {
      // not fatal: you'll just restart at the plaza
    }
  }, [pos]);

  const savePos = () => {
    try {
      window.localStorage.setItem(accountStorageKey(POS_KEY), JSON.stringify(posRef.current));
    } catch {
      // not fatal: you'll just restart at the plaza
    }
  };

  const open = (node: DialogNode) => {
    heldRef.current = [];
    playSfx('select', save.sound);
    setDialog(node);
  };

  const startEncounter = (enemyId: string, elite = false) => {
    savePos();
    leavingRef.current = true;
    playSfx('encounter', save.sound);
    setDialog(null);
    setEncounter(enemyId);
    navTimer.current = window.setTimeout(() => navigate(`/arena/battle/${enemyId}${elite ? '?elite=1' : ''}`), reduce ? 150 : 1350);
  };

  const coinBurst = (p: { x: number; y: number }, n = 30) => {
    fxRef.current?.burst(p, { color: ['#F2C94C', '#FFE9A8', '#fff'], count: n, speed: 300, size: 4.5, gravity: 400, life: 1 });
    fxRef.current?.ring(p, '#F2C94C', 130);
  };

  /** Puts the player (and the pet, just behind) on a tile at once: teleports and stepping out of the Library. */
  const placeAt = (spot: Vec) => {
    heldRef.current = [];
    fposRef.current = { ...spot };
    trailRef.current = seedPetTrail(spot, facingRef.current === 'up' ? 'down' : facingRef.current === 'down' ? 'up' : facingRef.current === 'left' ? 'right' : 'left');
    petRef.current = trailRef.current[1];
    posRef.current = { x: spot.x, y: spot.y };
    setPos({ x: spot.x, y: spot.y });
  };

  /** Fast-travel to a linked pad. */
  const travelTo = (padId: string) => {
    const pad = PADS.find((p) => p.id === padId);
    if (!pad || !save.pads.includes(pad.id)) return;
    const spot = freeNeighbor(pad.x, pad.y, gatesRef.current);
    if (!spot) return;
    fxRef.current?.burst(screenOf(posRef.current.x, posRef.current.y, 0.5, 0.6), { color: ['#9DF4BE', '#B9F5CF', '#fff'], count: 22, speed: 240, size: 4, gravity: -60, life: 0.7 });
    playSfx('levelup', save.sound);
    placeAt(spot);
    setMapOpen(false);
  };

  /** Out of the Library: you're standing at its door on Waystation Deck, whichever way you came in. */
  const leaveLibrary = () => {
    setLibraryBook(null);
    const spot = { x: LIBRARY.x, y: LIBRARY.y + 1 };
    placeAt(spot);
    facingRef.current = 'down';
    setFacing('down');
    setLibrary(false);
    savePos();
    arrivedRef.current = true;
  };
  // The sparkle where you step out, once the camera has caught up with you.
  const arrivedRef = useRef(false);
  useEffect(() => {
    if (!arrivedRef.current || library) return;
    arrivedRef.current = false;
    const p = screenOf(pos.x, pos.y, 0.5, 0.6);
    fxRef.current?.ring(p, '#F2C94C', 110, 0.6);
    fxRef.current?.burst(p, { color: ['#F2C94C', '#FFE9A8', '#fff'], count: 18, speed: 200, size: 4, gravity: -60, life: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [library, pos]);

  const openDaily = () => {
    if (!dailyReady) {
      open({
        speaker: 'Pip',
        portrait: 'pip',
        text: `Today’s daily supply cache is already claimed. Streak: ${save.dailyStreak} day${save.dailyStreak === 1 ? '' : 's'}. Come back tomorrow, because every day in a row pays a bit more!`,
      });
      return;
    }
    open({
      speaker: 'Pip',
      portrait: 'pip',
      text: 'Your daily supply cache is ready! Come back every day in a row and the reward grows.',
      choices: [
        {
          label: 'Claim it',
          run: () => {
            const r = claimDaily();
            if (!r) return null;
            playSfx('coin', save.sound);
            coinBurst({ x: size.w / 2, y: size.h / 2 }, 40);
            return { speaker: 'Pip', portrait: 'pip', text: `+${r.credits} credits! That’s a ${r.streak}-day streak.` };
          },
        },
        { label: 'Later', run: () => null },
      ],
    });
  };

  const ctx = {
    save,
    go: (path: string) => {
      savePos();
      leavingRef.current = true;
      navigate(path);
    },
    fight: startEncounter,
    claimQuests: (ids: string[]) => {
      const r = claimQuests(ids);
      if (r.credits > 0) {
        playSfx('fanfare', save.sound);
        coinBurst(screenOf(posRef.current.x, posRef.current.y, 0.5, 0.3), 34);
      }
      return r;
    },
    openChest: (id: string, credits: number) => {
      openChest(id, credits);
      playSfx('coin', save.sound);
      const e = ENTITIES.find((en) => en.id === id);
      if (e) coinBurst(screenOf(e.x, e.y, 0.5, 0.4), 28);
    },
    markGuideMet,
    activatePad: (id: string) => {
      const fresh = activatePad(id);
      if (fresh) {
        playSfx('levelup', save.sound);
        const e = PADS.find((p) => p.id === id);
        if (e) fxRef.current?.ring(screenOf(e.x, e.y, 0.5, 0.6), '#9DF4BE', 150, 0.8);
      }
      return fresh;
    },
    openMap: () => setMapOpen(true),
    startMission: (terminalId: string) => setMission(terminalId),
    startPuzzle: (id: PuzzleId) => setPuzzle(id),
    missionDoneToday,
    learned,
    openLibrary: (bookId?: string) => {
      setLibraryBook(typeof bookId === 'string' ? bookId : null);
      window.dispatchEvent(new CustomEvent('arena-guide-action', { detail: 'library' }));
      heldRef.current = [];
      savePos();
      fxRef.current?.burst(screenOf(posRef.current.x, posRef.current.y, 0.5, 0.6), { color: ['#F2C94C', '#FFE9A8', '#fff'], count: 22, speed: 240, size: 4, gravity: -60, life: 0.6 });
      playSfx('whoosh', save.sound);
      setDialog(null);
      setLibrary(true);
    },
  };

  const interact = (entity: WorldEntity) => {
    if (entity.type === 'library') {
      ctx.openLibrary();
      return;
    }
    open(dialogFor(entity, ctx));
  };

  const faceToward = (e: WorldEntity) => {
    const dx = e.x - posRef.current.x;
    const dy = e.y - posRef.current.y;
    const dir: Dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    facingRef.current = dir;
    setFacing(dir);
  };

  interactRef.current = (e: WorldEntity) => {
    faceToward(e);
    interact(e);
  };

  // Bosses and mini-bosses attack on sight: step into one's line of sight and it starts the fight, no click
  // needed. Locked or already-beaten ones stay passive, and one that has had its chance won't re-trigger
  // until you leave its sight (so retreating, or a "Not yet", doesn't loop).
  useEffect(() => {
    if (leavingRef.current) return;
    const seen = watchers(pos, gates);
    const seenIds = new Set(seen.map((e) => e.id));
    const asked = aggroRef.current!;
    for (const id of [...asked]) if (!seenIds.has(id)) asked.delete(id);
    if (dialog || mapOpen || mission !== null || puzzle !== null || library) return;
    const hunter = seen.find((e) => !asked.has(e.id) && !save.cleared.includes(e.id) && !unlockHint(ENEMY_BY_ID[e.id], save.cleared) && !regionLock(e.id, learned));
    if (!hunter) return;
    asked.add(hunter.id);
    leavingRef.current = true;
    heldRef.current = [];
    faceToward(hunter);
    setAlertId(hunter.id);
    setAnnounce(`${ENEMY_BY_ID[hunter.id].name} spotted you!`);
    playSfx('zap', save.sound);
    const at = screenOf(hunter.x, hunter.y, 0.5, 0.45);
    fxRef.current?.ring(at, '#F2766B', 170, 0.6);
    fxRef.current?.burst(at, { color: ['#F2766B', '#FFD2CC', '#fff'], count: 22, speed: 260, size: 4, gravity: 0, life: 0.6 });
    alertTimer.current = window.setTimeout(
      () => {
        setAlertId(null);
        startEncounter(hunter.id);
      },
      reduce ? 150 : 900,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, roamTick, dialog, mapOpen, mission, puzzle, library]);

  /** The entity at a clicked tile. Sprites rise above their tile, so a click on a head counts too. */
  const pickEntity = (tx: number, ty: number): WorldEntity | undefined => {
    const direct = entityAt(tx, ty);
    if (direct) return direct;
    // Anywhere on the Library building (its walls and roof) means its door.
    if (Math.abs(tx - LIBRARY.x) <= 1 && ty >= LIBRARY.y - 3 && ty <= LIBRARY.y) return LIBRARY;
    const below = entityAt(tx, ty + 1);
    if (below && (below.type === 'enemy' || below.type === 'npc' || below.type === 'sign')) return below;
    const below2 = entityAt(tx, ty + 2);
    if (below2 && below2.type === 'enemy' && ENEMY_BY_ID[below2.id].kind === 'boss') return below2;
    return undefined;
  };

  /** What a tile holds for walking: solid ground, characters and objects (you walk up to them, not through them). */
  const solidAt = (tx: number, ty: number) => !inBounds(tx, ty) || tileBlocked(tx, ty, gatesRef.current) || !!entityAt(tx, ty);

  /** Writes the player, pet and camera positions to the DOM. Called every frame by the loop and after every render. */
  const paint = () => {
    const { T: t, w, h } = viewRef.current;
    const p = fposRef.current;
    const pet = petRef.current;
    const cam = camFor(p, t, w, h);
    camRef.current = cam;
    if (worldEl.current) worldEl.current.style.transform = `translate3d(${-cam.x}px, ${-cam.y}px, 0)`;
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

  // The walking loop: held keys -> a direction, moved by speed x frame time, with collision; then the pet follows.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let dust = 0;
    let wasMoving = false;
    let petWasMoving = false;
    let side: 'left' | 'right' = 'right';
    const frame = (now: number) => {
      raf = window.requestAnimationFrame(frame);
      // A long pause (a background tab) shouldn't turn into one giant step.
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const busy = !!dialogRef.current || overlayRef.current || leavingRef.current;
      const v = busy ? { x: 0, y: 0 } : inputVector(heldRef.current);
      const walking = v.x !== 0 || v.y !== 0;
      let moved = 0;

      if (walking) {
        // Face the key pressed last (so tapping a direction turns you even against a wall), or else the way you're going.
        const lastKey = heldRef.current[heldRef.current.length - 1];
        const dir = lastKey && (DIRS[lastKey][0] * v.x > 0 || DIRS[lastKey][1] * v.y > 0) ? lastKey : facingFor(v, facingRef.current);
        if (dir !== facingRef.current) {
          facingRef.current = dir;
          setFacing(dir);
        }
        const r = moveWithCollision(fposRef.current, v, speedRef.current * dt, solidRef.current);
        fposRef.current = r.p;
        moved = r.moved;
        if (r.hit && r.moved < 1e-4) gateRef.current(r.hit, now);
        // A dust puff and a footstep every tile walked.
        dust += r.moved;
        if (dust >= 1) {
          dust = 0;
          stepFxRef.current();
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

      // The pet follows far enough behind to keep its sprite clear of the wizard.
      const before = petRef.current;
      const goal = trailPoint(trailRef.current, PET_TRAIL_GAP);
      const pet = followStep(before, goal, dt, speedRef.current * 1.6);
      petRef.current = pet;
      const pv = { x: pet.x - before.x, y: pet.y - before.y };
      const petMovingNow = dt > 0 && Math.hypot(pv.x, pv.y) > 0.4 * dt;
      if (petMovingNow) {
        // Keep the fallback side view pointed in the direction of travel.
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
  }, []);
  // The loop is created once, so it reaches the latest collision, gate and footstep logic through refs.
  const solidRef = useRef(solidAt);
  solidRef.current = solidAt;
  const gateRef = useRef((hit: Vec, now: number) => {
    void hit;
    void now;
  });
  gateRef.current = (hit: Vec, now: number) => {
    const k = inBounds(hit.x, hit.y) ? GRID[hit.y][hit.x] : undefined;
    if ((k === 'gateM' || k === 'gateB') && tileBlocked(hit.x, hit.y, gatesRef.current) && now - gateSaidAt.current > 1500) {
      gateSaidAt.current = now;
      open(gateDialog(k === 'gateM' ? 'M' : 'B', save));
    }
  };
  const stepFxRef = useRef(() => {});
  stepFxRef.current = () => {
    const at = fposRef.current;
    fxRef.current?.burst(screenOf(at.x, at.y, 0.5, 0.9), { color: ['#B9D8C4', '#8FB9A0'], count: 2, speed: 30, size: 4, gravity: -10, life: 0.35, shape: 'smoke', spread: Math.PI });
    playSfx('step', save.sound);
  };

  /** What E / Enter uses: the thing you face, or else anything right beside you. */
  const reachable = (): WorldEntity | undefined => {
    const [dx, dy] = DIRS[facingRef.current];
    const { x, y } = posRef.current;
    return entityAt(x + dx, y + dy) ?? ([[0, 1], [1, 0], [-1, 0], [0, -1]] as const).map(([ax, ay]) => entityAt(x + ax, y + ay)).find(Boolean);
  };
  const reachRef = useRef(reachable);
  reachRef.current = reachable;

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'm' && !dialogRef.current && !leavingRef.current) {
        // The map overlay closes itself on M / Escape.
        if (!overlayRef.current) {
          e.preventDefault();
          heldRef.current = [];
          setMapOpen(true);
        }
        return;
      }
      const dir = KEY_DIRS[key];
      if (dir) {
        if (dialogRef.current || overlayRef.current) return;
        e.preventDefault();
        if (!heldRef.current.includes(dir)) heldRef.current.push(dir);
        return;
      }
      if ((key === 'enter' || key === 'e' || key === ' ') && !dialogRef.current && !overlayRef.current) {
        const onControl = t && (t.tagName === 'BUTTON' || t.tagName === 'A');
        if (onControl && key !== 'e') return;
        const ent = reachRef.current();
        if (ent) {
          e.preventDefault();
          interactRef.current(ent);
        }
      }
    };
    const release = (e: KeyboardEvent) => {
      const dir = KEY_DIRS[e.key.toLowerCase()];
      if (dir) heldRef.current = heldRef.current.filter((d) => d !== dir);
    };
    const clear = () => {
      heldRef.current = [];
    };
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', clear);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Which entities are close enough to show a name or an interact prompt.
  // Kept as a string so the memoized entity layer only re-renders when it changes.
  const near = useMemo(
    () =>
      ENTITIES.map((e) => {
        const p = e.type === 'enemy' ? enemyPosition(e) : e;
        return [entKey(e), Math.abs(p.x - pos.x) + Math.abs(p.y - pos.y)] as const;
      })
        .filter(([, d]) => d <= 4)
        .map(([k, d]) => `${k}=${d}`)
        .join('|'),
    [pos, roamTick],
  );
  // The Trader looks at the player while they are within a few tiles, and otherwise faces the path.
  const traderFacing = useMemo<Dir>(() => {
    const v = ENTITIES.find((e) => e.type === 'npc' && e.id === 'vendor');
    if (!v) return 'down';
    const dx = pos.x - v.x;
    const dy = pos.y - v.y;
    if (Math.hypot(dx, dy) > 5 || (dx === 0 && dy === 0)) return 'down';
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }, [pos]);
  const nearby = useMemo(() => ENTITIES.map((e): WorldEntity => e.type === 'enemy' ? { ...e, ...enemyPosition(e) } : e).filter((e) => Math.abs(e.x - pos.x) + Math.abs(e.y - pos.y) === 1 && !(e.type === 'enemy' && goneIds.split(',').includes(e.id))), [pos, goneIds, roamTick]);
  useEffect(() => {
    const name = (e: WorldEntity) =>
      e.type === 'enemy'
        ? ENEMY_BY_ID[e.id].name
        : e.type === 'npc'
          ? e.id === 'pip' ? 'Pip' : e.id === 'tipbot' ? 'a Tip Bot' : 'Vendor Bot'
          : e.type === 'sign' ? 'a Study Terminal' : e.type === 'pad' ? `the ${e.name} teleport pad` : e.type === 'puzzle' ? PUZZLES[e.id].name : e.type === 'library' ? 'the Library door' : 'a supply cache';
    setAnnounce(nearby.length > 0 ? `Next to ${nearby.map(name).join(' and ')}. Press Enter to interact.` : '');
  }, [nearby]);

  // No click-to-walk: you walk with the keys. A click still uses a character, drifter or object you are standing next to.
  const hintTimer = useRef<number | null>(null);
  const onWorldClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dialogRef.current || overlayRef.current || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const ent = pickEntity(Math.floor((e.clientX - rect.left + camRef.current.x) / T), Math.floor((e.clientY - rect.top + camRef.current.y) / T));
    if (ent && Math.abs(ent.x - posRef.current.x) + Math.abs(ent.y - posRef.current.y) <= 1) {
      faceToward(ent);
      interact(ent);
      return;
    }
    // Too far, or the ground: say how to get there.
    setShowHint(true);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setShowHint(false), 5000);
  };

  const onWorldMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!viewportRef.current || dialogRef.current || overlayRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const ent = pickEntity(Math.floor((e.clientX - rect.left + camRef.current.x) / T), Math.floor((e.clientY - rect.top + camRef.current.y) / T));
    const key = ent ? entKey(ent) : '';
    setHover((h) => (h === key ? h : key));
  };

  const dpad = (dir: Dir, down: boolean) => {
    if (dialogRef.current || overlayRef.current) return;
    if (down) {
      if (!heldRef.current.includes(dir)) heldRef.current.push(dir);
    } else heldRef.current = heldRef.current.filter((d) => d !== dir);
  };

  const claimable = QUESTS.some((q) => !save.questsClaimed.includes(q.id) && q.progress(save).done);
  const activeQuest = QUESTS.find((q) => !save.questsClaimed.includes(q.id));
  const activeProgress = activeQuest?.progress(save);

  // Where the current quest wants you to go.
  const target = useMemo(() => {
    if (!activeQuest) return null;
    const at = (id: string) => {
      const e = ENTITIES.find((entry) => entry.type === 'enemy' && entry.id === id)! as EnemyEntity;
      return { ...e, ...enemyPosition(e) };
    };
    const pipE = ENTITIES.find((e) => e.type === 'npc' && e.id === 'pip')!;
    if (claimable || !save.metGuide) return { x: pipE.x, y: pipE.y, label: 'Talk to Pip' };
    const nearest = (list: WorldEntity[]) => list.slice().sort((a, b) => Math.abs(a.x - pos.x) + Math.abs(a.y - pos.y) - (Math.abs(b.x - pos.x) + Math.abs(b.y - pos.y)))[0];
    const locked = new Set(lockedIds.split(','));
    const glitches = ENTITIES.filter((e) => e.type === 'enemy' && ENEMY_BY_ID[e.id].kind === 'regular' && !save.cleared.includes(e.id) && !locked.has(e.id)).map((e) => e.type === 'enemy' ? { ...e, ...enemyPosition(e) } : e);
    if (activeQuest.id === 'q-pals') {
      const wanted = glitches.filter((e) => e.type === 'enemy' && ENEMY_BY_ID[e.id].rescueSpeciesId && !save.pets.some((p) => p.speciesId === ENEMY_BY_ID[e.id].rescueSpeciesId));
      const n = nearest(wanted.length ? wanted : glitches);
      if (n) return { x: n.x, y: n.y, label: 'A drifter you can rescue' };
    }
    if (activeQuest.id === 'q-thief') {
      if (!gates.m) return { x: 52, y: 17, label: 'North barrier' };
      return { x: at('token-thief').x, y: at('token-thief').y, label: 'Charge Thief' };
    }
    if (activeQuest.id === 'q-jester') {
      if (!save.cleared.includes('token-thief')) {
        return gates.m ? { x: at('token-thief').x, y: at('token-thief').y, label: 'Charge Thief' } : { x: 52, y: 17, label: 'North barrier' };
      }
      if (!gates.b) return { x: 58, y: 34, label: 'East barrier' };
      return { x: at('jargon-jester').x, y: at('jargon-jester').y, label: 'Breach Warden' };
    }
    // Once an area's drifters are beaten the boss gates open: point at the nearest mini-boss or boss that is open and still standing.
    const dens = ENTITIES.filter((e) => e.type === 'enemy' && ENEMY_BY_ID[e.id].kind !== 'regular' && !save.cleared.includes(e.id) && !locked.has(e.id) && !unlockHint(ENEMY_BY_ID[e.id], save.cleared)).map((e) => e.type === 'enemy' ? { ...e, ...enemyPosition(e) } : e);
    const den = nearest(dens);
    if (den) return { x: den.x, y: den.y, label: ENEMY_BY_ID[den.id as string].kind === 'miniboss' ? `Mini-boss: ${ENEMY_BY_ID[den.id as string].name}` : `Boss: ${ENEMY_BY_ID[den.id as string].name}` };
    const n = nearest(glitches);
    if (n) return { x: n.x, y: n.y, label: 'Nearest drifter' };
    // Nothing studied yet, so no drifter has anything to ask: the Library first.
    if (!studiedAny) return { x: LIBRARY.x, y: LIBRARY.y, label: 'Study in the Library' };
    return { x: pipE.x, y: pipE.y, label: 'Talk to Pip' };
  }, [activeQuest, claimable, save.cleared, save.metGuide, save.pets, gates, pos, roamTick, lockedIds, studiedAny]);

  // Edge-of-screen arrow pointing at the quest target when it's off-screen.
  const arrow = (() => {
    if (!target || dialog || mapOpen || mission || puzzle || library) return null;
    const m = 64;
    const tx = (target.x + 0.5) * T - camX;
    const ty = (target.y + 0.5) * T - camY;
    // Hide the arrow once the target is comfortably on screen (a small margin, so it never sits on top of it).
    if (tx > 24 && tx < size.w - 24 && ty > 100 && ty < size.h - 24) return null;
    const cx = size.w / 2;
    const cy = size.h / 2;
    const dx = tx - cx;
    const dy = ty - cy;
    const k = Math.min((cx - m) / Math.max(1, Math.abs(dx)), (cy - m) / Math.max(1, Math.abs(dy)));
    return { x: cx + dx * k, y: cy + dy * k, deg: (Math.atan2(dy, dx) * 180) / Math.PI + 90, tiles: Math.round(Math.hypot(dx, dy) / T), label: target.label };
  })();

  const advance = () => {
    if (!dialog) return;
    if (dialog.next) setDialog(dialog.next);
    else {
      dialog.onDone?.();
      setDialog(null);
    }
  };
  const choose = (i: number) => {
    if (!dialog?.choices) return;
    const result = dialog.choices[i].run();
    setDialog(result ? result : null);
  };

  const enc = encounter ? ENEMY_BY_ID[encounter] : null;

  return (
    <div
      ref={viewportRef}
      role="application"
      aria-label="The Shattered Reach map. Use the arrow keys or W A S D to walk. Walk up to a drifter, character, terminal, chest or pad, face it and press E or Enter. Press M for the world map. The List tab offers the same fights without walking."
      className="relative h-full w-full select-none overflow-hidden bg-[#E3F5E9]"
    >
      {!reduce && SPRITES_ON && spriteGround && <WorldParticles region={regionAt(pos.x, pos.y)} T={T} />}

      {/* World. The ground is one CSS background: a checker plus a faint grid. */}
      <div
        data-arena-world
        ref={worldEl}
        className="absolute left-0 top-0"
        style={{
          width: MAP_W * T,
          height: MAP_H * T,
          willChange: 'transform',
          ...(spriteGround
            ? { backgroundColor: '#241C18' }
            : {
                backgroundColor: '#E3F5E9',
                backgroundImage: 'linear-gradient(rgba(63,191,115,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(63,191,115,0.16) 1px, transparent 1px), conic-gradient(#DBF0E2 25%, transparent 0 50%, #DBF0E2 0 75%, transparent 0)',
                backgroundSize: `${T}px ${T}px, ${T}px ${T}px, ${T * 2}px ${T * 2}px`,
              }),
          cursor: hover ? 'pointer' : 'default',
        }}
        onClick={onWorldClick}
        onMouseMove={onWorldMove}
        onMouseLeave={() => setHover('')}
      >
        {spriteGround ? <TerrainCanvas T={T} onFail={onGroundFail} /> : <DistrictGround T={T} />}
        <TileLayer T={T} gateM={gates.m} gateB={gates.b} sprite={spriteGround} {...range} />
        {!spriteGround && <RiverFlow T={T} sprite={false} />}
        <ObjectLayer T={T} sprite={SPRITES_ON} {...range} />
        <PropLayer T={T} {...range} />
        {!reduce && SPRITES_ON && spriteGround && (
          <>
            <WaterGlints T={T} {...range} />
            <GrassLife T={T} {...range} />
          </>
        )}
        <BuildingLayer T={T} {...range} />
        <EntityLayer
          T={T}
          roamTick={roamTick}
          near={near}
          dialogOpen={!!dialog}
          cleared={save.cleared}
          gone={goneIds}
          chestsOpened={save.chestsOpened}
          puzzlesDone={save.puzzlesDone}
          pads={save.pads}
          metGuide={save.metGuide}
          claimable={claimable}
          missionDone={missionDoneToday}
          hover={hover}
          locked={lockedIds}
          traderFacing={traderFacing}
          {...range}
        />

        {/* The pet trots along behind the player (the walking loop positions it). */}
        {activePet && (
          <div ref={petEl} className="pointer-events-none absolute left-0 top-0" style={{ width: T, height: T }}>
            <GroundShadow T={T} scale={0.95} />
            <Anchored w={T * 1.5} h={T * 1.5} className={SPRITES_ON ? '' : petMoving ? 'arena-walk' : 'arena-breathe'}>
              <WorldPet pet={activePet} T={T} facing={facing} side={petSide} moving={petMoving} />
            </Anchored>
          </div>
        )}

        {/* The engineer. Depth-sorted by row like every object (10 + row), so
            anything whose base is lower on screen (a lamp, a tree, a rack)
            draws in front when the player stands behind it. This was 11 +
            row, which tied with the object one row down and won the tie,
            making the player look like they were standing on top of it. */}
        <div ref={playerEl} className="pointer-events-none absolute left-0 top-0" style={{ width: T, height: T }}>
          <GroundShadow T={T} scale={0.9} />
          {SPRITES_ON ? (
            <Anchored w={T} h={T * 1.5}>
              <TrainerArt equipped={save.equipped} wizard={save.wizard} size={T} variant="world" facing={facing} moving={moving} pixelScale={T / TILE} />
            </Anchored>
          ) : (
            <Anchored w={T * 1.15} h={T * 1.37} className={moving ? 'arena-walk' : 'arena-breathe'}>
              <div style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}>
                <TrainerArt equipped={save.equipped} size={T * 1.15} />
              </div>
            </Anchored>
          )}
        </div>
      </div>

      {/* Ambient data bits (light: a dozen particles, no glow) */}
      <FxCanvas ref={fxRef} reduce={reduce} ambient fireflies={daylight !== 'day'} className="pointer-events-none absolute inset-0 z-[47] h-full w-full" />

      {/* The Reach follows your clock: warm at dusk, cool and dim at night (never too dark to read). */}
      {daylight !== 'day' && (
        <div
          className="pointer-events-none absolute inset-0 z-[45] transition-opacity duration-1000"
          aria-hidden="true"
          style={{
            mixBlendMode: 'multiply',
            background: daylight === 'dusk' ? 'linear-gradient(180deg, rgba(232,150,92,0.32), rgba(160,96,140,0.22))' : 'linear-gradient(180deg, rgba(46,58,120,0.42), rgba(30,40,90,0.34))',
          }}
        />
      )}

      {/* Soft vignette: one static gradient */}
      <div className="pointer-events-none absolute inset-0 z-[46]" aria-hidden="true" style={{ background: 'radial-gradient(ellipse at 50% 46%, transparent 62%, rgba(10,40,28,0.26) 100%)' }} />

      {/* HUD */}
      <div className="pointer-events-none absolute inset-0 z-[55]">
        {/* Player plate + quest tracker */}
        <div className="absolute left-3 top-3 w-[min(310px,72vw)] space-y-2">
          <PlayerPlate equipped={save.equipped} wizard={save.wizard} level={trainer.level} into={trainer.into} needed={trainer.needed} />
          <Vitals onTrader={() => { savePos(); navigate('/arena/trader'); }} />

          <button
            type="button"
            onClick={() => setQuestOpen((o) => !o)}
            aria-expanded={questOpen}
            className={`pointer-events-auto w-full rounded-2xl border border-black/10 bg-surface p-3 text-left shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#1F8549] ${claimable ? 'ring-4 ring-[#F2C94C]/70' : ''}`}
          >
            <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#1F8549]">
              <ScrollText className="h-3.5 w-3.5" aria-hidden="true" /> Quest {questOpen ? '(close)' : ''}
            </span>
            {activeQuest && activeProgress ? (
              <>
                <span className="mt-0.5 block text-sm font-bold text-ink">{activeQuest.title}</span>
                <span className="block text-xs text-[#615448]">{activeQuest.blurb}</span>
                <span className="mt-1 block text-xs font-bold text-ink">{activeProgress.done ? 'Done! Talk to Pip for your reward.' : activeProgress.label}</span>
              </>
            ) : (
              <span className="mt-0.5 block text-sm font-bold text-ink">All quests complete!</span>
            )}
          </button>
          {questOpen && (
            <div className="pointer-events-auto relative max-h-[50vh] overflow-y-auto">
              <QuestLog />
            </div>
          )}
        </div>

        {/* Button dock */}
        <div className="absolute bottom-4 right-4 flex gap-2.5 [@media(pointer:coarse)]:bottom-28">
          <DockButton label="Map" hint="M" onClick={() => setMapOpen(true)}>
            <MapIcon className="h-6 w-6" aria-hidden="true" />
          </DockButton>
          <DockButton label="Library" onClick={() => ctx.openLibrary()} hot={!studiedAny && save.metGuide}>
            <LibraryIcon className="h-6 w-6" aria-hidden="true" />
          </DockButton>
          <DockButton label="Daily" onClick={openDaily} hot={dailyReady && save.metGuide}>
            <Gift className="h-6 w-6" aria-hidden="true" />
          </DockButton>
          <DockButton label="Pets" onClick={() => { savePos(); navigate('/arena/pets'); }}>
            <PawPrint className="h-6 w-6" aria-hidden="true" />
          </DockButton>
        </div>

        {/* Quest direction arrow */}
        {arrow && (
          <div className="quest-pointer pointer-events-none absolute z-[56] flex flex-col items-center" style={{ left: arrow.x, top: arrow.y, transform: 'translate(-50%, -50%)' }} aria-hidden="true">
            <span className="quest-pointer-frame flex h-12 w-12 items-center justify-center border-[3px] border-[#2E222F] bg-[#F9C22B]">
              <span className="flex h-8 w-8 items-center justify-center border-2 border-[#7A3045] bg-[#FFF0B5]" style={{ transform: `rotate(${arrow.deg}deg)` }}><Navigation2 className="h-5 w-5 fill-[#6B3E75] text-[#2E222F]" /></span>
            </span>
            <span className="mt-2 max-w-40 border-2 border-[#2E222F] bg-[#FFF9EA] px-2 py-1 text-center text-[10px] font-bold leading-tight text-[#2E222F] shadow-[3px_3px_0_#2E222F]">
              <span className="block text-[8px] uppercase tracking-[0.15em] text-[#9E4539]">Quest · {arrow.tiles} tiles</span>
              {arrow.label}
            </span>
          </div>
        )}

        {/* On-screen pad for touch screens */}
        <div className="pointer-events-auto absolute bottom-4 left-4 hidden select-none grid-cols-3 gap-1.5 [@media(pointer:coarse)]:grid">
          {[
            { d: 'up' as Dir, I: ArrowUp, c: 'col-start-2' },
            { d: 'left' as Dir, I: ArrowLeft, c: 'col-start-1 row-start-2' },
            { d: 'down' as Dir, I: ArrowDown, c: 'col-start-2 row-start-2' },
            { d: 'right' as Dir, I: ArrowRight, c: 'col-start-3 row-start-2' },
          ].map(({ d, I, c }) => (
            <button
              key={d}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={`${c} flex h-14 w-14 touch-none items-center justify-center rounded-2xl border border-black/10 bg-surface shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] active:translate-y-0.5`}
              onPointerDown={() => dpad(d, true)}
              onPointerUp={() => dpad(d, false)}
              onPointerLeave={() => dpad(d, false)}
              onPointerCancel={() => dpad(d, false)}
            >
              <I className="h-6 w-6" />
            </button>
          ))}
        </div>
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-auto absolute bottom-6 right-5 hidden h-16 w-16 items-center justify-center rounded-full border border-black/10 bg-[#36C672] text-[#FFFFFF] shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] active:translate-y-0.5 [@media(pointer:coarse)]:flex"
          onClick={() => {
            const ent = reachable();
            if (ent && !dialogRef.current) interact(ent);
          }}
        >
          <Hand className="h-7 w-7" />
        </button>

        <AnimatePresence>
          {showHint && !dialog && !mapOpen && !mission && !puzzle && !library && (
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-x-0 bottom-4 mx-auto hidden w-fit max-w-[55%] rounded-full sm:block bg-ink/80 px-4 py-2 text-center text-xs font-semibold text-[#FFFFFF] sm:text-sm [@media(pointer:coarse)]:hidden">
              <b>WASD</b> or the <b>arrow keys</b> to walk · <b>E</b> to talk, fight or open what’s beside you · <b>M</b> for the map
            </motion.p>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {banner && (
            <motion.div key={banner.id} initial={{ opacity: 0, y: -24, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: reduce ? 0.01 : 0.6 }} className="absolute inset-x-0 top-[34%] flex flex-col items-center px-4 sm:top-[16%]">
              <span className="rounded-full bg-ink/75 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.3em] text-[#B9F5CF]">Now entering</span>
              <span className="mt-2 text-center text-2xl font-semibold tracking-wide text-[#FFFFFF] sm:text-4xl" style={{ textShadow: '0 2px 0 #241C18, 0 0 18px rgba(0,0,0,0.5)' }}>
                {banner.name}
              </span>
              <span className="mt-2 hidden rounded-full bg-ink/70 px-4 py-1 text-sm font-semibold text-[#FFFFFF] sm:inline">{banner.blurb}</span>
              {bannerBooks && (
                <span className="mt-1.5 rounded-full bg-ink/70 px-4 py-1 text-xs font-semibold text-[#FFFFFF] sm:text-sm">
                  Asks about {booksLabel(bannerBooks)}
                  {bannerUnread > 0 && <span className="text-[#F6C177]"> · {bannerBooks.length === 1 ? 'book not finished yet' : `${bannerUnread} book${bannerUnread === 1 ? '' : 's'} left to finish`}</span>}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {levelUp && (
            <motion.button
              type="button"
              onClick={() => setLevelUp(null)}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 220, damping: 14 }}
              className="pointer-events-auto absolute left-1/2 top-[28%] -translate-x-1/2 rounded-2xl border border-black/10 bg-gradient-to-b from-[#FFE9A8] to-[#F2C94C] px-10 py-5 text-center shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]"
            >
              <span className="block text-xs font-semibold uppercase tracking-[0.3em] text-[#6B4B00]">Level up!</span>
              <span className="block text-5xl font-semibold text-ink" style={{ textShadow: '0 3px 0 rgba(255,255,255,0.6)' }}>Engineer Lv {levelUp}</span>
              <span className="block text-sm font-bold text-[#6B4B00]">More health for every battle</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      {dialog && <Dialogue key={dialog.text} node={dialog} instant={reduce} onNext={advance} onChoose={choose} onClose={() => setDialog(null)} />}

      {mapOpen && (
        <WorldMapOverlay
          pos={pos}
          gates={gates}
          linkedPads={save.pads}
          cleared={save.cleared}
          chestsOpened={save.chestsOpened}
          target={target}
          onTravel={travelTo}
          onClose={() => setMapOpen(false)}
        />
      )}
      {mission && <MissionOverlay terminalId={mission} onClose={() => setMission(null)} />}
      {puzzle && <PuzzleRoom puzzleId={puzzle} onClose={() => setPuzzle(null)} />}
      {library && <LibraryInterior onExit={leaveLibrary} guideBook={libraryBook} />}

      {/* A boss spotted you */}
      <AnimatePresence>
        {alertId &&
          (() => {
            const be = ENTITIES.find((e) => e.type === 'enemy' && e.id === alertId);
            if (!be) return null;
            const at = screenOf(be.x, be.y, 0.5, 0.5);
            const big = ENEMY_BY_ID[alertId].kind === 'boss';
            return (
              <div key={alertId} className="pointer-events-none absolute z-[70] -translate-x-1/2 -translate-y-full" style={{ left: at.x, top: at.y - T * (big ? 1.5 : 1.1) }}>
                <motion.div
                  className="flex flex-col items-center"
                  initial={{ scale: 0.2, opacity: 0, y: 10 }}
                  animate={{ scale: [0.2, 1.35, 1], opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0.01 : 0.35 }}
                >
                  <span className="rounded-full border border-black/10 bg-[#F2766B] px-4 py-0.5 text-3xl font-semibold leading-tight text-[#FFFFFF] shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">!</span>
                  <span className="mt-1.5 whitespace-nowrap rounded-full border border-black/10 bg-surface px-3 py-0.5 text-xs font-semibold text-[#8C2F2C]">{ENEMY_BY_ID[alertId].name} spotted you!</span>
                </motion.div>
              </div>
            );
          })()}
      </AnimatePresence>

      {/* Battle transition */}
      <AnimatePresence>
        {enc && (
          <motion.div className="absolute inset-0 z-[90] flex flex-col items-center justify-center bg-[#0E1A14]" initial={{ clipPath: 'circle(0% at 50% 55%)' }} animate={{ clipPath: 'circle(150% at 50% 55%)' }} transition={{ duration: reduce ? 0.01 : 0.55, ease: 'easeIn' }}>
            {!reduce && <motion.div className="absolute inset-0 bg-surface" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />}
            <motion.div initial={{ scale: 0.2, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: reduce ? 0 : 0.4, type: 'spring', stiffness: 220, damping: 14 }}>
              <MonsterArt enemyId={enc.id} size={Math.min(320, size.h * 0.45)} />
            </motion.div>
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.65 }} className="mt-4 px-4 text-center text-3xl font-semibold text-[#FFFFFF] sm:text-5xl" style={{ textShadow: '0 4px 0 #8C2F2C' }}>
              A wild {enc.name} appears!
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {questOpen && (
        <button type="button" aria-label="Close quest log" onClick={() => setQuestOpen(false)} className="pointer-events-auto absolute left-[min(324px,74vw)] top-3 z-[56] flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-surface">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
