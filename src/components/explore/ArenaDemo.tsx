import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Coins, Flame, Gift, Hammer, Heart, KeyRound, LogOut, Map as MapIcon, Maximize2, Music, PawPrint, ScrollText, ShieldHalf, Sparkles, Star, Swords, Volume2, Zap } from 'lucide-react';
import { BUILDINGS, DIRS, ENTITIES, GRID, MAP_H, MAP_W, PROPS, START, districtAt, findPath, type Dir } from '../../arena/world/map';
import { ENEMIES, MAX_TOKENS, SPELLS } from '../../arena/data/enemies';
import { TOPICS } from '../../arena/data/topics';
import { TILE, worldTileSize } from '../../arena/sprites/scale';
import { QUESTIONS } from '../../arena/data/questions';
import { Cursor, DemoWindow, useBeats, useOnScreen, type Beat } from './demoKit';

// A bit quicker than the game's 230 ms per tile, so the walk to the boss doesn't drag.
const STEP_MS = 150;
const HEADER = 52;
const BOSS_ENTITY = ENTITIES.find((e) => e.type === 'enemy' && e.id === 'jargon-jester')!;
const BOSS = ENEMIES.find((e) => e.id === BOSS_ENTITY.id)!;
const NOVA = SPELLS.find((s) => s.id === 'nova')!;
const ARC = SPELLS.find((s) => s.id === 'bolt')!;
// The battle screen's own styles (ArenaBattle.tsx).
const SPELL_STYLE = {
  spark: { grad: 'linear-gradient(160deg,#BBF7D2,#3EEA80)', Icon: Sparkles },
  bolt: { grad: 'linear-gradient(160deg,#BBF7D2,#3EEA80)', Icon: Zap },
  nova: { grad: 'linear-gradient(160deg,#84F1AE,#188F46)', Icon: Star },
} as const;
const MOVE_INFO = {
  strike: { label: 'Strike', verb: 'strike', tip: 'A miss and it hits back.', color: '#4F443D', bg: '#EDE8E4', Icon: Swords },
  guard: { label: 'Guard', verb: 'guard', tip: 'Pulse and Arc halved, Nova soaked 88%. Build charge instead.', color: '#2F5E8A', bg: '#E1EDF8', Icon: ShieldHalf },
  heavy: { label: 'Heavy', verb: 'wind up a heavy blow', tip: 'Hits hard. A right answer staggers it ×1.5, and Guard blocks most of it.', color: '#9E3B2F', bg: '#FBE4DF', Icon: Hammer },
} as const;
const ANSWER_COLORS = ['#6F635B', '#1FB85A', '#188F46', '#136E37'];
// The Warden's real opening (strike, guard, heavy), joined two right answers
// in with 2 charge, and the damage the game works out for a level 6 explorer
// (×1.15 level, ×1.25 weakness): Arc with the streak bonus, Guard while it
// guards (a Nova would be soaked), then Nova, ready after 3 in a row, staggering
// the heavy blow. Every right answer earns a charge.
const ROUNDS = [
  { move: 'strike', act: 'bolt', tokens: 2, streak: 2, damage: Math.round(ARC.damage * 1.15 * 1.25 * 1.5), floater: '' },
  { move: 'guard', act: 'guard', tokens: 2 - ARC.cost + 1, streak: 3, damage: 0, floater: '' },
  { move: 'heavy', act: 'nova', tokens: 2 - ARC.cost + 2, streak: 4, damage: Math.round(NOVA.damage * 1.15 * 1.25 * 1.5), floater: 'STAGGERED!' },
] as const;
// The game's own question bank, on the topic the boss is weak to: a boss asks
// its spells one tier harder (Arc and Nova are hard), and Guard is easy.
const BOSS_QS = {
  hard: QUESTIONS.filter((q) => q.topic === BOSS.weakness && q.difficulty === 'hard'),
  easy: QUESTIONS.filter((q) => q.topic === BOSS.weakness && q.difficulty === 'easy'),
};

// The game's own tree variety: the same hash and per-district frames as the Overworld.
function hash(x: number, y: number, s = 0): number {
  let n = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(s + 1, 982451653);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
const BIOMES = ['plaza', 'farm', 'park', 'den', 'core'];
const biome = (x: number, y: number) => Math.max(0, BIOMES.indexOf(districtAt(x, y)?.id ?? 'plaza'));
const PROP_SIZE: Record<string, [number, number]> = { lamp: [16, 32], relay: [16, 40], planter: [16, 16], billboard: [32, 32], solar: [48, 32], datacenter: [64, 56], greenhouse: [48, 40], ruin: [32, 32] };
const BUILDING_SIZE: Record<string, [number, number]> = { lab: [48, 56], kiosk: [32, 40], dome: [48, 56] };
const LAYERS = ['body', 'jacket-robe-sage', 'head', 'hat-hat-pointy', 'tool-wand-amber'];

function Sprite({ src, fw, fh, sw, sh, frame = 0, row = 0, scale, flip = false, style }: { src: string; fw: number; fh: number; sw: number; sh: number; frame?: number; row?: number; scale: number; flip?: boolean; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        width: fw * scale,
        height: fh * scale,
        backgroundImage: `url(${src})`,
        backgroundSize: `${sw * scale}px ${sh * scale}px`,
        backgroundPosition: `-${frame * fw * scale}px -${row * fh * scale}px`,
        imageRendering: 'pixelated',
        transform: flip ? 'scaleX(-1)' : undefined,
        ...style,
      }}
    />
  );
}

function Explorer({ facing, frame, scale, view = 'world' }: { facing: Dir; frame: number; scale: number; view?: 'world' | 'battle' }) {
  const world = view === 'world';
  const [fw, fh, sw, sh] = world ? [16, 24, 64, 72] : [64, 96, 256, 288];
  const row = world ? (facing === 'down' ? 0 : facing === 'up' ? 1 : 2) : 0;
  return (
    <div className="relative" style={{ width: fw * scale, height: fh * scale }}>
      {LAYERS.map((l) => (
        <div key={l} className="absolute inset-0">
          <Sprite src={`/assets/arena/player-${view}-${l}.png`} fw={fw} fh={fh} sw={sw} sh={sh} frame={frame % 4} row={row} flip={world && facing === 'left'} scale={scale} />
        </div>
      ))}
    </div>
  );
}

function HpBar({ value, max, tall = false }: { value: number; max: number; tall?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-full border border-black/10 bg-surface-track ${tall ? 'h-4' : 'h-3'}`}>
      <div className="absolute inset-y-0 left-0 bg-[linear-gradient(180deg,#46EA85,#26A75C)] transition-[width] duration-500" style={{ width: `${(value / max) * 100}%` }} />
      <div className="absolute inset-x-1 top-[2px] h-[30%] rounded-full bg-white/35" />
    </div>
  );
}

type B = 'clickGround' | 'walk' | 'toBoss' | 'fight' | 'intro'
  | 'menu1' | 'pick1' | 'q1' | 'toA1' | 'hit1'
  | 'menu2' | 'pick2' | 'q2' | 'toA2' | 'hit2'
  | 'menu3' | 'pick3' | 'q3' | 'toA3' | 'hit3'
  | 'skip' | 'won';

/**
 * A miniature of the real Driftfall Arena, played by a cursor: the actual map
 * image, trees, props, sprites and interface, at the game's own tile size.
 * The cursor clicks the ground, the explorer walks the game's shortest path to
 * the Breach Warden, and plays its real opening: Arc on a strike, Guard
 * while it guards, and a Nova that staggers its heavy blow.
 */
export default function ArenaDemo() {
  const root = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(root);
  const [size, setSize] = useState({ w: 1100, h: 640 });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 1100, h: el.clientHeight || 640 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = size.w;
  const H = size.h - HEADER;
  // The game's own tile size for a viewport this big.
  const T = worldTileSize(W, H, MAP_W, MAP_H);
  const PX = T / TILE;

  const path = useMemo(() => {
    const dirs = findPath(START, { x: BOSS_ENTITY.x, y: BOSS_ENTITY.y }, { m: true, b: true }) ?? [];
    const cells = [{ x: START.x, y: START.y, d: 'right' as Dir }];
    for (const d of dirs.slice(0, -1)) {
      const p = cells[cells.length - 1];
      cells.push({ x: p.x + DIRS[d][0], y: p.y + DIRS[d][1], d });
    }
    return cells;
  }, []);

  const beats = useMemo<Beat<B>[]>(
    () => [
      { beat: 'clickGround', ms: 1300 },
      { beat: 'walk', ms: (path.length - 1) * STEP_MS + 250 },
      { beat: 'toBoss', ms: 900 },
      { beat: 'fight', ms: 600 },
      { beat: 'intro', ms: 1700 },
      { beat: 'menu1', ms: 1100 }, { beat: 'pick1', ms: 800 }, { beat: 'q1', ms: 1400 }, { beat: 'toA1', ms: 800 }, { beat: 'hit1', ms: 1400 },
      { beat: 'menu2', ms: 2600 }, { beat: 'pick2', ms: 800 }, { beat: 'q2', ms: 1200 }, { beat: 'toA2', ms: 800 }, { beat: 'hit2', ms: 1200 },
      { beat: 'menu3', ms: 2200 }, { beat: 'pick3', ms: 800 }, { beat: 'q3', ms: 1200 }, { beat: 'toA3', ms: 800 }, { beat: 'hit3', ms: 1600 },
      { beat: 'skip', ms: 1400 },
      { beat: 'won', ms: 3400 },
    ],
    [path.length],
  );
  const { beat, loop, reduced } = useBeats(beats, onScreen, 'walk');

  const [stepIdx, setStepIdx] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (beat === 'clickGround') setStepIdx(0);
    if (beat !== 'walk') return;
    const t = window.setInterval(() => setStepIdx((i) => Math.min(path.length - 1, i + 1)), STEP_MS);
    return () => window.clearInterval(t);
  }, [beat, path.length, loop]);
  useEffect(() => {
    if (!onScreen || reduced) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 125);
    return () => window.clearInterval(t);
  }, [onScreen, reduced]);

  const here = reduced ? path[Math.floor(path.length / 2)] : path[beat === 'clickGround' ? 0 : stepIdx];
  const walking = beat === 'walk' && stepIdx < path.length - 1;
  const facing: Dir = walking
    ? path[Math.min(path.length - 1, stepIdx + 1)].d
    : beat === 'clickGround'
      ? 'down'
      : (['up', 'down', 'left', 'right'] as Dir[]).find((d) => here.x + DIRS[d][0] === BOSS_ENTITY.x && here.y + DIRS[d][1] === BOSS_ENTITY.y) ?? 'right';

  const camX = Math.max(0, Math.min(MAP_W * T - W, here.x * T + T / 2 - W / 2));
  const camY = Math.max(0, Math.min(MAP_H * T - H, here.y * T + T / 2 - H / 2));
  const x0 = Math.max(0, Math.floor(camX / T) - 3);
  const x1 = Math.min(MAP_W - 1, Math.ceil((camX + W) / T) + 3);
  const y0 = Math.max(0, Math.floor(camY / T) - 3);
  const y1 = Math.min(MAP_H - 1, Math.ceil((camY + H) / T) + 3);

  const objects: React.ReactNode[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const k = GRID[y][x];
      if (k !== 'tree' && k !== 'rock') continue;
      objects.push(
        <div key={`t${x},${y}`} className="absolute" style={{ left: x * T, top: y * T, width: T, height: T, zIndex: 10 + y }}>
          {k === 'tree' ? (
            <Sprite src="/assets/arena/tree.png" fw={24} fh={32} sw={240} sh={32} frame={biome(x, y) * 2 + Math.floor(hash(x, y, 15) * 2)} scale={PX} style={{ position: 'absolute', bottom: 0, left: -T / 4 }} />
          ) : (
            <Sprite src="/assets/arena/boulder.png" fw={16} fh={16} sw={80} sh={16} frame={biome(x, y)} scale={PX} style={{ position: 'absolute', bottom: 0 }} />
          )}
        </div>,
      );
    }
  }
  for (const p of PROPS) {
    if (p.x > x1 || p.x + p.w < x0 || p.y > y1 || p.y + p.h < y0) continue;
    const [fw, fh] = PROP_SIZE[p.kind] ?? [16, 16];
    objects.push(
      <div key={`p${p.x},${p.y}`} className="absolute" style={{ left: p.x * T, top: p.y * T, width: p.w * T, height: p.h * T, zIndex: 10 + p.y + p.h - 1 }}>
        <Sprite src={`/assets/arena/prop-${p.kind}.png`} fw={fw} fh={fh} sw={fw} sh={fh} scale={PX} style={{ position: 'absolute', bottom: 0, left: 0 }} />
      </div>,
    );
  }
  for (const b of BUILDINGS) {
    if (b.x > x1 || b.x + b.w < x0 || b.y > y1 || b.y + b.h < y0) continue;
    const [fw, fh] = BUILDING_SIZE[b.id];
    objects.push(
      <div key={b.id} className="absolute" style={{ left: b.x * T, top: b.y * T, width: b.w * T, height: b.h * T, zIndex: 10 + b.y + b.h - 1 }}>
        <Sprite src={`/assets/arena/building-${b.id}.png`} fw={fw} fh={fh} sw={fw} sh={fh} scale={PX} style={{ position: 'absolute', bottom: 0, left: 0 }} />
      </div>,
    );
  }
  for (const e of ENTITIES) {
    if (e.type !== 'enemy' || e.x < x0 || e.x > x1 || e.y < y0 || e.y > y1) continue;
    const big = e.id === 'token-thief' || e.id === 'jargon-jester';
    const s = big ? 40 : 24;
    const name = ENEMIES.find((x) => x.id === e.id)?.name;
    objects.push(
      <div key={e.id} className="absolute" style={{ left: e.x * T, top: e.y * T, width: T, height: T, zIndex: 10 + e.y }}>
        <div className="absolute bottom-0 left-1/2 h-2 w-8 -translate-x-1/2 rounded-[50%] bg-black/20" />
        <Sprite src={`/assets/arena/enemy-${e.id}-world.png`} fw={s} fh={s} sw={s} sh={s} frame={0} scale={PX} style={{ position: 'absolute', bottom: 0, left: (T - s * PX) / 2 }} />
        {e.id === BOSS_ENTITY.id && ['toBoss', 'fight'].includes(beat) && (
          <span className="absolute left-1/2 whitespace-nowrap rounded-full border border-black/10 bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow" style={{ top: -s * PX + T - 30, transform: 'translateX(-50%)' }}>{name} · Click to fight</span>
        )}
      </div>,
    );
  }

  const screen = (x: number, y: number) => ({ x: x * T + T / 2 - camX, y: y * T + T / 2 - camY + HEADER });
  const goal = path[path.length - 1];

  // Battle state
  const ORDER: B[] = ['intro', 'menu1', 'pick1', 'q1', 'toA1', 'hit1', 'menu2', 'pick2', 'q2', 'toA2', 'hit2', 'menu3', 'pick3', 'q3', 'toA3', 'hit3', 'skip', 'won'];
  const at = ORDER.indexOf(beat);
  const battle = at >= 0;
  const r = Math.max(0, Math.min(2, Math.floor((at - 1) / 5)));
  const round = ROUNDS[r];
  const stage = at <= 0 || at >= 16 ? '' : beat.replace(/\d$/, '');
  const pool = round.act === 'guard' ? BOSS_QS.easy : BOSS_QS.hard;
  const q = pool[(Math.floor(r / 2) + loop * 2) % pool.length];
  const menu = stage === 'menu' || stage === 'pick';
  const asking = stage === 'q' || stage === 'toA';
  const hit = stage === 'hit';
  const done = (n: number) => at >= 5 * n + 5; // round n's answer has landed
  const dealt = ROUNDS.reduce((sum, rd, i) => sum + (done(i) ? rd.damage : 0), 0);
  // At half health it seals itself in its Logic Lock, so the Nova stops there until the lock is broken.
  const bossHp = beat === 'won' ? 0 : Math.max(Math.ceil(BOSS.hp / 2), BOSS.hp - dealt);
  // Casting spends charge as the question opens; the right answer earns one back.
  const spell = round.act === 'guard' ? null : SPELLS.find((s) => s.id === round.act)!;
  const tokens = at >= 16 ? round.tokens + 1 : round.tokens - (asking || hit ? (spell?.cost ?? 0) : 0) + (hit ? 1 : 0);
  // Nova spends the run; anything else adds to it. Three in a row earned a hint.
  const streak = done(2) ? 0 : done(1) ? 4 : done(0) ? 3 : 2;
  const hints = done(0) ? 1 : 0;
  const move = MOVE_INFO[round.move];
  const nova = !!spell;
  const intent = spell ? `${spell.name} · Hard question` : 'Guard · Easy question';

  const novaRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const [aims, setAims] = useState({ nova: { x: 0, y: 0 }, answer: { x: 0, y: 0 } });
  useEffect(() => {
    const a = root.current?.getBoundingClientRect();
    if (!a) return;
    const at = (el: HTMLElement | null) => {
      const b = el?.getBoundingClientRect();
      return b ? { x: b.left - a.left + b.width * 0.5, y: b.top - a.top + b.height * 0.55 } : null;
    };
    setAims((cur) => ({ nova: at(novaRef.current) ?? cur.nova, answer: at(answerRef.current) ?? cur.answer }));
  }, [beat, W]);

  let cursor = screen(goal.x, goal.y);
  if (beat === 'clickGround') cursor = screen(Math.min(START.x + 6, MAP_W - 1), START.y);
  if (beat === 'toBoss' || beat === 'fight') cursor = screen(BOSS_ENTITY.x, BOSS_ENTITY.y);
  if (stage === 'pick') cursor = aims.nova;
  if (stage === 'toA' || stage === 'hit') cursor = aims.answer;
  if (beat === 'won' || beat === 'skip' || beat === 'intro') cursor = { x: W * 0.6, y: H * 0.7 };

  const bossSize = 144 * Math.max(1.4, Math.min(2.4, H / 260));
  const trainerScale = Math.max(1.6, Math.min(2.6, H / 230));

  return (
    <DemoWindow path="arena">
      <div ref={root} className="relative overflow-hidden bg-white" style={{ height: 'clamp(460px, 56vw, 660px)' }}>
        {/* The game's header */}
        <div className="relative z-[60] flex items-center gap-3 border-b border-[#E5E7EB]/80 bg-white/95 px-4" style={{ height: HEADER }}>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm text-[#615448]"><ArrowLeft className="h-4 w-4" /> Exit</span>
          <span className="hidden items-center gap-2 md:flex"><img src="/edupip.png" alt="" className="h-7 w-7 object-contain" /><span className="font-semibold tracking-wider text-ink">DRIFTFALL</span></span>
          <nav className="mx-auto hidden gap-1.5 sm:flex">
            {['World', 'List', 'Pets', 'Stats'].map((t, i) => (
              <span key={t} className={`rounded-full px-3.5 py-1.5 text-sm ${i === 0 ? 'bg-[#DDFBE8] font-medium text-brand-deep' : 'text-[#615448]'}`}>{t}</span>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:ml-0">
            <span className="rounded-full bg-[#DDFBE8] px-2.5 py-1 text-sm font-medium text-brand-deep">Lv 6</span>
            <span className="hidden items-center gap-1 rounded-full bg-surface-inset px-2.5 py-1 text-sm font-medium text-ink md:inline-flex"><KeyRound className="h-4 w-4" /> 3/4</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-inset px-2.5 py-1 text-sm font-medium text-ink"><Coins className="h-4 w-4 text-brand-deep" /> 340</span>
            <span className="hidden h-8 w-8 items-center justify-center rounded-full text-[#615448] lg:flex"><Volume2 className="h-4 w-4" /></span>
            <span className="hidden h-8 w-8 items-center justify-center rounded-full text-[#615448] lg:flex"><Music className="h-4 w-4" /></span>
            <span className="hidden h-8 w-8 items-center justify-center rounded-full text-[#615448] lg:flex"><Maximize2 className="h-4 w-4" /></span>
          </div>
        </div>

        {/* Overworld */}
        <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ top: HEADER }}>
          <div className="absolute left-0 top-0" style={{ width: MAP_W * T, height: MAP_H * T, transform: `translate3d(${-camX}px, ${-camY}px, 0)`, transition: walking ? `transform ${STEP_MS}ms linear` : 'transform 300ms ease-out', backgroundImage: 'url(/assets/arena/ground.png)', backgroundSize: `${MAP_W * T}px ${MAP_H * T}px`, imageRendering: 'pixelated' }}>
            {objects}
            <div className="absolute left-0 top-0" style={{ width: T, height: T, transform: `translate3d(${here.x * T}px, ${here.y * T}px, 0)`, transition: walking ? `transform ${STEP_MS}ms linear` : undefined, zIndex: 10 + here.y }}>
              <div className="absolute bottom-0 left-1/2 h-2 w-9 -translate-x-1/2 rounded-[50%] bg-black/20" />
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2"><Explorer facing={facing} frame={walking ? tick : 0} scale={PX} /></div>
            </div>
          </div>

          {/* World HUD: explorer card and quest */}
          <div className="absolute left-3 top-3 z-[50] w-[min(300px,45%)] space-y-2">
            <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-2.5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
              <div className="relative shrink-0">
                <div className="relative h-14 w-14 overflow-hidden rounded-full border border-black/10 bg-gradient-to-b from-[#DEFBE9] to-[#46EA85]">
                  <div className="absolute left-1/2 top-[2px] -translate-x-1/2"><Explorer facing="down" frame={0} scale={3.4} /></div>
                </div>
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-black/10 bg-[#F2C94C] text-xs font-semibold text-ink">6</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">Explorer</p>
                <div className="mt-1 h-3 overflow-hidden rounded-full border border-black/10 bg-surface-track"><div className="h-full w-[64%] bg-[linear-gradient(180deg,#46EA85,#26A75C)]" /></div>
                <p className="mt-0.5 text-xs font-bold text-[#615448]">96 / 150 XP</p>
              </div>
            </div>
            <div className="hidden rounded-2xl border border-black/10 bg-white p-2.5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] sm:block">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-deep"><ScrollText className="h-3.5 w-3.5" /> Quest</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">Into the Breach</p>
              <p className="text-xs text-[#615448]">Open the east gate and defeat the Breach Warden.</p>
            </div>
          </div>

          {beat === 'clickGround' && (
            <span className="pointer-events-none absolute z-20 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/90 ad-ping" style={{ left: cursor.x, top: cursor.y - HEADER }} />
          )}
          <div className="keep-white pointer-events-none absolute bottom-3 left-1/2 z-[50] hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/80 px-4 py-1.5 text-xs text-white md:block">
            Click a character, drifter or chest to interact · click the ground to walk · WASD to move · M for the map
          </div>
          <div className="absolute bottom-3 right-3 z-[50] flex gap-2">
            {([['Map', MapIcon], ['Daily', Gift], ['Pets', PawPrint]] as const).map(([label, Icon]) => (
              <span key={label} className="flex h-12 w-12 flex-col items-center justify-center rounded-2xl border border-black/10 bg-gradient-to-b from-white to-[#DEFBE9] text-[#1B673B] shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
                <Icon className="h-4 w-4" />
                <span className="mt-0.5 text-xs font-semibold uppercase tracking-wide">{label}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Battle */}
        {battle && (
          <div className="ad-flash absolute inset-0 z-[70] overflow-hidden">
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: 'url(/assets/arena/backdrop-boss.png)', imageRendering: 'pixelated' }} />
            <div className="absolute" style={{ right: '14%', top: '24%' }}>
              <div className="absolute -bottom-2 left-1/2 h-6 w-[70%] -translate-x-1/2 rounded-[50%] bg-black/15" />
              <div className={hit ? 'ad-hurt' : ''} style={{ opacity: beat === 'won' ? 0.2 : 1, transition: 'opacity .6s' }}>
                <Sprite src={`/assets/arena/enemy-${BOSS.id}-battle.png`} fw={144} fh={144} sw={144} sh={144} frame={0} row={0} scale={bossSize / 144} />
              </div>
              {menu && (
                <span key={r} className={`qb-msg absolute -top-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1 text-base font-semibold shadow-[0_6px_18px_-8px_rgba(0,0,0,0.6)] ${round.move === 'heavy' ? 'arena-telegraph' : ''}`} style={{ background: move.bg, borderColor: move.color, color: move.color }}>
                  <move.Icon className="h-4 w-4" /> {move.label}
                </span>
              )}
              {hit && nova && <span className="keep-white qb-msg absolute -top-2 left-1/2 -translate-x-1/2 text-4xl font-bold drop-shadow-[0_2px_0_#241C18]" style={{ color: '#3EEA80' }}>-{round.damage}</span>}
              {hit && round.floater && <span className="qb-msg absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap text-2xl font-bold drop-shadow-[0_2px_0_#241C18]" style={{ color: '#F5B7A8' }}>{round.floater}</span>}
            </div>
            <div className="absolute" style={{ left: '12%', bottom: '14%' }}>
              <Explorer facing="right" frame={tick} scale={trainerScale} view="battle" />
              {hit && <span className="qb-msg absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-2xl font-bold drop-shadow-[0_2px_0_#241C18]" style={{ color: nova ? '#F2C94C' : '#B9D6F2' }}>{nova ? '+1 charge' : 'GUARD UP'}</span>}
            </div>

            {/* HUD plates */}
            <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
              <div className="w-[min(320px,44%)] rounded-2xl border border-black/10 bg-white/95 p-2.5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
                <div className="flex items-center justify-between text-sm"><span className="inline-flex items-center gap-1.5 font-semibold text-ink"><Heart className="h-4 w-4 fill-ink-muted text-ink-muted" /> You · Lv 6</span><span className="text-xs font-bold text-[#615448]">96 / 110</span></div>
                <div className="mt-1.5"><HpBar value={96} max={110} /></div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase text-[#615448]">
                  Charge {Array.from({ length: MAX_TOKENS }, (_, i) => <i key={i} className={`h-2.5 w-2.5 rounded-full ${i < tokens ? 'bg-[#E0A93B]' : 'bg-surface-track'}`} />)}
                  <span className="ml-1">Streak</span> {Array.from({ length: 3 }, (_, i) => <i key={i} className={`h-2.5 w-2.5 rounded-full ${i < streak ? 'bg-[#3EEA80]' : 'bg-surface-track'}`} />)}
                  <span className="ml-1">Hints {hints}</span>
                </div>
              </div>
              <div className="w-[min(340px,46%)] rounded-2xl border border-black/10 bg-white/95 p-2.5 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
                <div className="flex items-center justify-between text-sm"><span className="inline-flex items-center gap-1.5 font-semibold text-ink">{BOSS.name} <span className="rounded-full bg-[#EDE8E4] px-2.5 py-1 text-xs font-semibold text-[#4F443D]">Boss</span></span><span className="text-xs font-bold text-[#615448]">{bossHp} / {BOSS.hp}</span></div>
                <div className="mt-1.5"><HpBar value={bossHp} max={BOSS.hp} tall /></div>
                <p className="mt-1 text-xs font-semibold text-[#615448]">Weak to: {TOPICS[BOSS.weakness].label}</p>
              </div>
            </div>
            <span className="absolute right-3 top-[6.6rem] inline-flex h-8 items-center gap-1.5 rounded-xl border border-black/10 bg-white/95 px-3 text-xs font-bold text-ink"><LogOut className="h-3.5 w-3.5" /> Retreat</span>

            {beat === 'intro' && (
              <div className="keep-white absolute inset-x-0 top-[38%] bg-gradient-to-r from-transparent via-ink/85 to-transparent py-4 text-center text-3xl font-semibold text-white" style={{ textShadow: '0 3px 0 #4F443D' }}>
                A wild {BOSS.name} appears!
              </div>
            )}
            {streak >= 2 && beat !== 'won' && (
              <div className="absolute left-1/2 top-[6.2rem] -translate-x-1/2"><span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-gradient-to-b from-[#84F1AE] to-[#1FB85A] px-4 py-1 text-sm font-semibold text-[#062C18]"><Flame className="h-4 w-4" /> {streak} in a row</span></div>
            )}

            {menu && (
              <div className="qb-msg absolute inset-x-0 bottom-0 flex justify-center p-3">
                <div className="w-full max-w-3xl rounded-2xl border border-black/10 bg-white/95 p-4 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)]">
                  <div className="flex items-baseline justify-between gap-2"><p className="text-lg font-semibold text-ink">Choose an ability</p><p className="text-xs font-bold text-[#615448]">Charge: {tokens} / {MAX_TOKENS}</p></div>
                  {round.move !== 'strike' && (
                    <p className="mt-2 flex items-start gap-2 rounded-xl px-3 py-2 text-sm font-semibold" style={{ background: move.bg, color: move.color }}>
                      <move.Icon className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{BOSS.name} is about to {move.verb}. {move.tip}</span>
                    </p>
                  )}
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    {SPELLS.map((sp, i) => {
                      const ok = tokens >= sp.cost && streak >= (sp.streak ?? 0);
                      const st = SPELL_STYLE[sp.id as keyof typeof SPELL_STYLE];
                      const aimed = stage === 'pick' && sp.id === round.act;
                      return (
                        <div key={sp.id} ref={sp.id === round.act ? novaRef : undefined} className={`relative overflow-hidden rounded-2xl border p-3 text-left shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] transition-transform ${aimed ? '-translate-y-1 border-ink' : 'border-black/10'} ${ok ? '' : 'opacity-45'}`} style={{ background: st.grad }}>
                          <span className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-base font-semibold text-ink"><st.Icon className="h-4 w-4" /> {sp.name}</span>
                            <span className="hidden rounded-md bg-ink/85 px-1.5 py-0.5 text-xs font-bold text-[#FFFFFF] sm:inline">{i + 1}</span>
                          </span>
                          <span className="mt-1 flex items-end justify-between">
                            <span className="text-2xl font-semibold leading-none text-ink">{sp.damage}<span className="ml-1 text-xs font-bold">dmg</span></span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF]/85 px-2 py-0.5 text-xs font-semibold text-[#0F5230]">{sp.streak ? `${sp.streak} in a row` : sp.cost ? <><Zap className="h-3.5 w-3.5" />{sp.cost}</> : 'Free'}</span>
                          </span>
                          {!ok && <span className="mt-1 block text-xs font-semibold text-[#4F443D]">{sp.streak ? `${streak}/${sp.streak} in a row` : 'Not enough charge'}</span>}
                          {ok && round.move === 'guard' && <span className="mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: MOVE_INFO.guard.bg, color: MOVE_INFO.guard.color }}>{sp.id === 'nova' ? 'Soaked ×0.12' : 'Guarded ×0.5'}</span>}
                          {ok && round.move === 'heavy' && <span className="mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: MOVE_INFO.heavy.bg, color: MOVE_INFO.heavy.color }}>Stagger ×1.5</span>}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <span ref={!nova ? novaRef : undefined} className={`inline-flex items-center justify-center gap-2 rounded-full border bg-surface px-5 py-2.5 text-sm font-medium text-ink ${stage === 'pick' && !nova ? 'border-ink bg-surface-inset' : 'border-black/10'}`}>
                      <ShieldHalf className="h-4 w-4" /> 4. Guard (block 70%)
                    </span>
                    <span className="hidden text-xs text-[#615448] md:inline">Keys: 1–3 abilities · 4 guard · H hint</span>
                  </div>
                </div>
              </div>
            )}
            {(asking || hit) && (
              <div className="qb-msg absolute inset-0 flex items-center justify-center bg-ink/55 p-3 sm:p-6">
                <div className="w-full max-w-3xl rounded-2xl border border-black/10 bg-surface p-4 shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#DDFBE8] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#136E37]">{TOPICS[BOSS.weakness].label}</span>
                    <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#6B5F54]">{intent}</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold leading-snug text-ink sm:text-xl">{q.prompt}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.choices.slice(0, 4).map((c, i) => {
                      const right = i === q.correctIndex;
                      const tone = hit ? (right ? 'border-brand-deep bg-[#DDF6E7]' : 'border-ink/25 bg-surface opacity-60') : 'border-ink bg-surface';
                      return (
                        <div key={c} ref={right ? answerRef : undefined} className={`flex items-center gap-3 rounded-2xl border-[3px] px-3 py-2 text-[13px] font-bold leading-snug text-ink shadow-[0_8px_24px_-12px_rgba(36,28,24,0.3)] ${tone}`}>
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black/10 text-sm font-semibold text-[#FFFFFF]" style={{ background: hit && right ? '#136E37' : ANSWER_COLORS[i] }}>
                            {hit && right ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
                          </span>
                          <span>{c}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
            {beat === 'skip' && <div className="keep-white qb-msg absolute inset-x-0 bottom-8 mx-auto w-fit rounded-full bg-ink/85 px-4 py-2 text-sm font-semibold text-white">Logic Lock! Four quick answers break it, a round later…</div>}
            {beat === 'won' && (
              <div className="qb-msg absolute inset-x-0 top-[30%] flex justify-center px-4">
                <div className="w-full max-w-md rounded-2xl border border-black/10 bg-surface px-6 py-5 text-center shadow-lg">
                  <p className="text-4xl font-semibold tracking-wide" style={{ color: '#1FB85A', textShadow: '0 3px 0 #241C18' }}>VICTORY!</p>
                  <p className="mt-1 text-sm text-[#615448]">{BOSS.name} has been defeated.</p>
                  <div className="mt-4 grid gap-2 text-left sm:grid-cols-2">
                    <span className="flex items-center gap-2 rounded-xl bg-[#DDFBE8] px-3 py-2 text-sm font-semibold text-[#0F5230]"><Coins className="h-4 w-4" /> +{BOSS.credits} credits</span>
                    <span className="flex items-center gap-2 rounded-xl bg-[#DDFBE8] px-3 py-2 text-sm font-semibold text-brand-deep">+{BOSS.xp} Driftfall XP</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <Cursor x={cursor.x} y={cursor.y} clicking={beat === 'fight' || stage === 'hit' || stage === 'q'} hidden={beat === 'walk' || beat === 'intro' || beat === 'skip' || stage === 'menu'} />
      </div>
    </DemoWindow>
  );
}
