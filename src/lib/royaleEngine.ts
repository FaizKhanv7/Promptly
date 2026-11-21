// Pure battle engine for the AI Royale mini-game. No React or DOM in here, so the
// whole match can be stepped and tested headlessly. Coordinates are in the arena's
// own units (see FIELD_W / FIELD_H in data/royaleCards.ts); y grows downward, the
// player's side is the bottom half and the bot's side is the top half.
import {
  BRIDGE_X,
  FIELD_H,
  FIELD_W,
  MATCH_SECONDS,
  MAX_ENERGY,
  RIVER_HALF,
  RIVER_Y,
  ROYALE_CARDS,
  ROYALE_TOWER_STATS,
  TOWER_POSITIONS,
  getCard,
  type RoyaleCard,
  type TowerKey,
} from '../data/royaleCards.ts';

export type Side = 'player' | 'bot';
export type Lane = 'left' | 'right';
export type Winner = Side | 'draw';

export type Unit = {
  id: number;
  side: Side;
  cardId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  splashRadius?: number;
  cooldown: number; // ms until the next attack
  stunnedUntil: number; // engine time (s)
  lane: Lane;
  flash: number; // seconds of "just got hit" flash left
  born: number; // engine time (s) it was deployed, for the pop-in animation
};

export type Tower = {
  key: TowerKey;
  side: Side;
  king: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  attackMs: number;
  cooldown: number;
  alive: boolean;
  flash: number;
};

export type Effect = {
  id: number;
  kind: 'shot' | 'ring' | 'text';
  x: number;
  y: number;
  x2: number;
  y2: number;
  color: string;
  ttl: number;
  maxTtl: number;
  radius: number;
  text: string;
};

export type Engine = {
  time: number;
  units: Unit[];
  towers: Record<TowerKey, Tower>;
  effects: Effect[];
  energy: Record<Side, number>;
  queues: Record<Side, string[]>;
  botTimer: number;
  winner: Winner | null;
  nextId: number;
};

export const MOVE_SCALE = 1.5; // card speeds were tuned for a smaller field
export const ATTACK_MS = 1000;
export const PLAYER_REGEN_PER_S = 0.25; // answering questions is the main way to earn energy
export const BOT_REGEN_PER_S = 1 / 2.8;
export const BOT_THINK_S = 1.8;
export const PLAYER_MIN_Y = RIVER_Y + RIVER_HALF + 3; // troops may only be dropped past this line
export const BOT_MAX_Y = RIVER_Y - RIVER_HALF - 3;

type Rand = () => number;

export function shuffleIds(rand: Rand): string[] {
  const ids = ROYALE_CARDS.map((card) => card.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

export function createEngine(rand: Rand = Math.random): Engine {
  const towers = {} as Record<TowerKey, Tower>;
  (Object.keys(TOWER_POSITIONS) as TowerKey[]).forEach((key) => {
    const king = key.endsWith('King');
    const stats = king ? ROYALE_TOWER_STATS.king : ROYALE_TOWER_STATS.side;
    const pos = TOWER_POSITIONS[key];
    towers[key] = {
      key,
      side: key.startsWith('player') ? 'player' : 'bot',
      king,
      x: pos.x,
      y: pos.y,
      hp: stats.hp,
      maxHp: stats.hp,
      damage: stats.damage,
      range: stats.range,
      attackMs: stats.attackMs,
      cooldown: 0,
      alive: true,
      flash: 0,
    };
  });
  return {
    time: 0,
    units: [],
    towers,
    effects: [],
    energy: { player: 3, bot: 3 },
    queues: { player: shuffleIds(rand), bot: shuffleIds(rand) },
    botTimer: 2.5,
    winner: null,
    nextId: 1,
  };
}

export const other = (side: Side): Side => (side === 'player' ? 'bot' : 'player');
export const handOf = (e: Engine, side: Side) => e.queues[side].slice(0, 4);
export const nextCardOf = (e: Engine, side: Side) => e.queues[side][4];

/** Crowns a side has won = enemy towers it has destroyed. */
export function crowns(e: Engine, side: Side): number {
  const enemy = other(side);
  return (Object.values(e.towers) as Tower[]).filter((t) => t.side === enemy && !t.alive).length;
}

const towerHpTotal = (e: Engine, side: Side) => (Object.values(e.towers) as Tower[]).filter((t) => t.side === side).reduce((sum, t) => sum + Math.max(0, t.hp), 0);

function decideByTime(e: Engine): Winner {
  const mine = crowns(e, 'player');
  const theirs = crowns(e, 'bot');
  if (mine !== theirs) return mine > theirs ? 'player' : 'bot';
  const hpPlayer = towerHpTotal(e, 'player');
  const hpBot = towerHpTotal(e, 'bot');
  if (hpPlayer === hpBot) return 'draw';
  return hpPlayer > hpBot ? 'player' : 'bot';
}

function addEffect(e: Engine, partial: Partial<Effect> & Pick<Effect, 'kind' | 'x' | 'y' | 'color' | 'ttl'>) {
  e.effects.push({ id: e.nextId++, x2: partial.x, y2: partial.y, radius: 0, text: '', maxTtl: partial.ttl, ...partial });
}

export function addEnergy(e: Engine, side: Side, amount: number) {
  e.energy[side] = Math.min(MAX_ENERGY, e.energy[side] + amount);
}

// ── Region helpers (which side of the river something is on) ──────────────
type Region = 'bot' | 'river' | 'player';
const regionOf = (y: number): Region => (y < RIVER_Y - RIVER_HALF ? 'bot' : y > RIVER_Y + RIVER_HALF ? 'player' : 'river');
const laneOfX = (x: number): Lane => (x < FIELD_W / 2 ? 'left' : 'right');

// ── Playing cards ─────────────────────────────────────────────────────────
export function canPlace(card: RoyaleCard, side: Side, y: number): boolean {
  if (card.kind === 'spell') return true;
  return side === 'player' ? y >= PLAYER_MIN_Y && y <= FIELD_H - 6 : y <= BOT_MAX_Y && y >= 6;
}

/** Deploys a card for `side` at (x, y). Returns false (and changes nothing) if it can't be played. */
export function playCard(e: Engine, side: Side, handIndex: number, x: number, y: number): boolean {
  if (e.winner) return false;
  const cardId = e.queues[side][handIndex];
  if (handIndex < 0 || handIndex > 3 || !cardId) return false;
  const card = getCard(cardId);
  if (e.energy[side] < card.cost) return false;
  const cx = Math.min(FIELD_W - 4, Math.max(4, x));
  const cy = Math.min(FIELD_H - 4, Math.max(4, y));
  if (!canPlace(card, side, cy)) return false;

  e.energy[side] -= card.cost;
  const queue = e.queues[side];
  e.queues[side] = [...queue.slice(0, handIndex), ...queue.slice(handIndex + 1), cardId];

  if (card.kind === 'troop') {
    const count = card.count ?? 1;
    const lane = laneOfX(cx);
    for (let i = 0; i < count; i++) {
      const jitter = count > 1 ? (i - (count - 1) / 2) * 6 : 0;
      e.units.push({
        id: e.nextId++,
        side,
        cardId,
        x: Math.min(FIELD_W - 4, Math.max(4, cx + jitter)),
        y: cy + (count > 1 ? (i % 2) * 3 : 0),
        hp: card.hp ?? 1,
        maxHp: card.hp ?? 1,
        damage: card.damage ?? 0,
        range: card.range ?? 6,
        speed: card.speed ?? 10,
        splashRadius: card.splashRadius,
        cooldown: 0,
        stunnedUntil: 0,
        lane,
        flash: 0,
        born: e.time,
      });
    }
    addEffect(e, { kind: 'ring', x: cx, y: cy, color: side === 'player' ? '#1fb85a' : '#968a81', ttl: 0.45, radius: 9 });
  } else {
    castSpell(e, card, side, cx, cy);
  }
  return true;
}

function castSpell(e: Engine, card: RoyaleCard, side: Side, x: number, y: number) {
  const radius = card.radius ?? 14;
  const foe = other(side);
  addEffect(e, { kind: 'ring', x, y, color: card.color, ttl: 0.7, radius });
  if (card.effect === 'damage') {
    for (const u of e.units) {
      if (u.side === foe && Math.hypot(u.x - x, u.y - y) <= radius) hit(e, u, card.power ?? 0);
    }
    for (const t of Object.values(e.towers)) {
      if (t.side === foe && t.alive && Math.hypot(t.x - x, t.y - y) <= radius + 6) hitTower(e, t, Math.round((card.power ?? 0) * 0.5));
    }
  } else if (card.effect === 'stun') {
    for (const u of e.units) {
      if (u.side === foe && Math.hypot(u.x - x, u.y - y) <= radius) u.stunnedUntil = e.time + (card.stunMs ?? 2000) / 1000;
    }
  } else if (card.effect === 'heal') {
    for (const u of e.units) {
      if (u.side === side && Math.hypot(u.x - x, u.y - y) <= radius) u.hp = Math.min(u.maxHp, u.hp + (card.power ?? 0));
    }
    for (const t of Object.values(e.towers)) {
      if (t.side === side && t.alive && Math.hypot(t.x - x, t.y - y) <= radius + 6) t.hp = Math.min(t.maxHp, t.hp + (card.power ?? 0));
    }
  }
}

function hit(e: Engine, unit: Unit, amount: number) {
  unit.hp -= amount;
  unit.flash = 0.16;
  if (amount >= 1) addEffect(e, { kind: 'text', x: unit.x, y: unit.y - 4, color: '#ffffff', ttl: 0.6, text: `${Math.round(amount)}` });
}

function hitTower(e: Engine, tower: Tower, amount: number) {
  if (!tower.alive) return;
  tower.hp -= amount;
  tower.flash = 0.16;
  if (tower.hp <= 0) {
    tower.hp = 0;
    tower.alive = false;
    addEffect(e, { kind: 'ring', x: tower.x, y: tower.y, color: '#84f1ae', ttl: 0.8, radius: tower.king ? 18 : 13 });
  }
}

// ── The per-frame step ────────────────────────────────────────────────────
export function stepEngine(e: Engine, dt: number, rand: Rand = Math.random) {
  if (e.winner) return;
  e.time += dt;
  addEnergy(e, 'player', PLAYER_REGEN_PER_S * dt);
  addEnergy(e, 'bot', BOT_REGEN_PER_S * dt);

  // Towers shoot the nearest enemy troop in range.
  for (const tower of Object.values(e.towers)) {
    if (!tower.alive) continue;
    tower.flash = Math.max(0, tower.flash - dt);
    tower.cooldown = Math.max(0, tower.cooldown - dt * 1000);
    if (tower.cooldown > 0) continue;
    let best: Unit | null = null;
    let bestDist = Infinity;
    for (const u of e.units) {
      if (u.side === tower.side || u.hp <= 0) continue;
      const d = Math.hypot(u.x - tower.x, u.y - tower.y);
      if (d <= tower.range && d < bestDist) { best = u; bestDist = d; }
    }
    if (best) {
      hit(e, best, tower.damage);
      tower.cooldown = tower.attackMs;
      addEffect(e, { kind: 'shot', x: tower.x, y: tower.y - 6, x2: best.x, y2: best.y, color: tower.side === 'player' ? '#3eea80' : '#dcd4ce', ttl: 0.14 });
    }
  }

  for (const u of e.units) stepUnit(e, u, dt);
  separate(e);
  e.units = e.units.filter((u) => u.hp > 0);

  e.effects = e.effects.filter((fx) => (fx.ttl -= dt) > 0);

  botThink(e, dt, rand);

  if (!e.towers.botKing.alive) e.winner = 'player';
  else if (!e.towers.playerKing.alive) e.winner = 'bot';
  else if (e.time >= MATCH_SECONDS) e.winner = decideByTime(e);
}

function stepUnit(e: Engine, u: Unit, dt: number) {
  if (u.hp <= 0) return;
  u.flash = Math.max(0, u.flash - dt);
  if (e.time < u.stunnedUntil) return;
  u.cooldown = Math.max(0, u.cooldown - dt * 1000);

  const foe = other(u.side);
  const sgn = u.side === 'player' ? -1 : 1; // direction of travel in y
  const myRegion = regionOf(u.y);
  const ranged = u.range >= 20;

  // 1. Nearest enemy troop we can actually reach.
  const aggro = Math.max(u.range + 4, 18);
  let targetUnit: Unit | null = null;
  let best = Infinity;
  for (const o of e.units) {
    if (o.side !== foe || o.hp <= 0) continue;
    if (!ranged && regionOf(o.y) !== myRegion) continue;
    const d = Math.hypot(o.x - u.x, o.y - u.y);
    if (d <= aggro && d < best) { best = d; targetUnit = o; }
  }

  // 2. Otherwise the tower at the end of our lane (or the king once that tower has fallen).
  let targetTower: Tower | null = null;
  let tx = 0;
  let ty = 0;
  let reach = 0;
  if (targetUnit) {
    tx = targetUnit.x;
    ty = targetUnit.y;
    reach = u.range + 2;
  } else {
    const laneKey = `${foe}${u.lane === 'left' ? 'Left' : 'Right'}` as TowerKey;
    const kingKey = `${foe}King` as TowerKey;
    targetTower = e.towers[laneKey].alive ? e.towers[laneKey] : e.towers[kingKey];
    tx = targetTower.x;
    ty = targetTower.y;
    reach = u.range + (targetTower.king ? 11 : 8);
  }

  const distance = Math.hypot(tx - u.x, ty - u.y);
  if (distance <= reach) {
    if (u.cooldown > 0) return;
    u.cooldown = ATTACK_MS;
    if (ranged) addEffect(e, { kind: 'shot', x: u.x, y: u.y, x2: tx, y2: ty, color: u.side === 'player' ? '#3eea80' : '#dcd4ce', ttl: 0.12 });
    if (targetUnit) {
      hit(e, targetUnit, u.damage);
      if (u.splashRadius) {
        for (const o of e.units) {
          if (o === targetUnit || o.side !== foe || o.hp <= 0) continue;
          if (Math.hypot(o.x - tx, o.y - ty) <= u.splashRadius) hit(e, o, u.damage);
        }
      }
    } else if (targetTower) {
      hitTower(e, targetTower, u.damage);
    }
    return;
  }

  // 3. Walk. Anything across the river has to go over the bridge in this unit's lane.
  let wx = tx;
  let wy = ty;
  const targetRegion = regionOf(ty);
  if (targetRegion !== myRegion && myRegion !== 'river') {
    const bridgeX = BRIDGE_X[u.lane];
    const mouthY = RIVER_Y - sgn * (RIVER_HALF + 3);
    if ((mouthY - u.y) * sgn > 0.5 || Math.abs(u.x - bridgeX) > 4) { wx = bridgeX; wy = mouthY; } // not at the bridge yet
    else { wx = bridgeX; wy = RIVER_Y + sgn * (RIVER_HALF + 4); } // on it: keep going
  } else if (myRegion === 'river') {
    wx = BRIDGE_X[u.lane];
    wy = RIVER_Y + sgn * (RIVER_HALF + 5);
    if (targetRegion === myRegion) { wx = tx; wy = ty; }
  }
  const dx = wx - u.x;
  const dy = wy - u.y;
  const len = Math.hypot(dx, dy) || 1;
  const step = Math.min(len, u.speed * MOVE_SCALE * dt);
  u.x += (dx / len) * step;
  u.y += (dy / len) * step;
}

/** Soft push so troops don't stack on one pixel. */
function separate(e: Engine) {
  const list = e.units;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = 4.2;
      if (d >= minD) continue;
      const nx = d > 0.001 ? dx / d : 1;
      const ny = d > 0.001 ? dy / d : 0;
      const push = (minD - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
    }
  }
  for (const u of list) {
    u.x = Math.min(FIELD_W - 3, Math.max(3, u.x));
    u.y = Math.min(FIELD_H - 3, Math.max(3, u.y));
  }
}

// ── The bot ───────────────────────────────────────────────────────────────
function botThink(e: Engine, dt: number, rand: Rand) {
  e.botTimer -= dt;
  if (e.botTimer > 0) return;
  e.botTimer = BOT_THINK_S * (0.8 + rand() * 0.5);

  const hand = handOf(e, 'bot');
  const options: { index: number; x: number; y: number }[] = [];
  hand.forEach((id, index) => {
    const card = getCard(id);
    if (card.cost > e.energy.bot) return;
    if (card.kind === 'troop') {
      // Push the lane where the player is weaker, otherwise pick one at random.
      const leftPower = e.towers.playerLeft.alive ? e.towers.playerLeft.hp : 0;
      const rightPower = e.towers.playerRight.alive ? e.towers.playerRight.hp : 0;
      const lane: Lane = leftPower === rightPower ? (rand() < 0.5 ? 'left' : 'right') : leftPower < rightPower ? 'left' : 'right';
      options.push({ index, x: BRIDGE_X[lane] + (rand() - 0.5) * 8, y: 44 + rand() * 24 });
      return;
    }
    // Spells only when they'd hit something.
    const playerUnits = e.units.filter((u) => u.side === 'player');
    const botUnits = e.units.filter((u) => u.side === 'bot');
    if (card.effect === 'heal') {
      const hurt = botUnits.filter((u) => u.hp < u.maxHp * 0.6);
      if (hurt.length >= 2) options.push({ index, x: hurt[0].x, y: hurt[0].y });
    } else if (playerUnits.length >= 2 || (card.effect === 'damage' && playerUnits.length >= 1)) {
      const target = playerUnits.reduce((best, u) => {
        const near = playerUnits.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) <= (card.radius ?? 14)).length;
        return near > best.near ? { u, near } : best;
      }, { u: playerUnits[0], near: 0 }).u;
      options.push({ index, x: target.x, y: target.y });
    }
  });
  if (options.length === 0) return;
  const pick = options[Math.floor(rand() * options.length)];
  playCard(e, 'bot', pick.index, pick.x, pick.y);
}
