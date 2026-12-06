// Canvas drawing for the AI Royale arena. All art is original and drawn in code:
// a sunny meadow, a river with two wooden bridges, cartoon castle towers, and cute
// round robots for the troops. Everything is drawn in arena units (100 x 160) and
// scaled to the canvas, so the picture stays crisp at any size.
import { BRIDGE_HALF, BRIDGE_X, FIELD_H, FIELD_W, RIVER_HALF, RIVER_Y } from '../data/royaleCards';
import type { RoyaleCard } from '../data/royaleCards';
import { mulberry32 } from './gameLogic';
import { UI_FONT } from './typography';
import { translateText } from './pageTranslator';
import { PLAYER_MIN_Y, type Effect, type Engine, type Tower, type Unit } from './royaleEngine';

export type View = {
  selected: RoyaleCard | null;
  hover: { x: number; y: number } | null;
};

const TEAM = {
  player: { main: '#188f46', dark: '#0f5230', light: '#3eea80' },
  bot: { main: '#6f635b', dark: '#4f443d', light: '#dcd4ce' },
} as const;

/** Arena units per canvas pixel width. */
const unitScale = (pixelWidth: number) => pixelWidth / FIELD_W;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ── Static background (grass, trees, paths) ───────────────────────────────
export function buildBackground(pixelWidth: number): HTMLCanvasElement {
  const s = unitScale(pixelWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(FIELD_W * s);
  canvas.height = Math.round(FIELD_H * s);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(s, s);
  const rand = mulberry32(2024);

  // Mowed-lawn stripes.
  for (let y = 0; y < FIELD_H; y += 10) {
    ctx.fillStyle = (y / 10) % 2 === 0 ? '#3eea80' : '#3eea80';
    ctx.fillRect(0, y, FIELD_W, 10);
  }

  // Tan paths along each lane and a plaza under each tower.
  const path = '#84f1ae';
  const edge = '#3eea80';
  const lane = (x: number, y0: number, y1: number) => {
    ctx.fillStyle = edge;
    roundRect(ctx, x - 8, y0, 16, y1 - y0, 3);
    ctx.fill();
    ctx.fillStyle = path;
    roundRect(ctx, x - 6.6, y0 + 0.8, 13.2, y1 - y0 - 1.6, 2.4);
    ctx.fill();
  };
  lane(BRIDGE_X.left, 30, RIVER_Y - RIVER_HALF + 1);
  lane(BRIDGE_X.right, 30, RIVER_Y - RIVER_HALF + 1);
  lane(BRIDGE_X.left, RIVER_Y + RIVER_HALF - 1, 130);
  lane(BRIDGE_X.right, RIVER_Y + RIVER_HALF - 1, 130);
  const plaza = (x: number, y: number, rx: number, ry: number) => {
    ctx.fillStyle = edge;
    ctx.beginPath(); ctx.ellipse(x, y, rx + 1.2, ry + 1.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = path;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  };
  plaza(50, 24, 21, 12);
  plaza(50, 136, 21, 12);
  plaza(20, 36, 14, 9);
  plaza(80, 36, 14, 9);
  plaza(20, 124, 14, 9);
  plaza(80, 124, 14, 9);
  // Path between each king and its princess towers.
  ctx.fillStyle = path;
  ctx.fillRect(26, 28, 48, 5);
  ctx.fillRect(26, 127, 48, 5);

  // Little flowers.
  const flowerColors = ['#ffffff', '#84f1ae', '#968a81', '#1fb85a'];
  for (let i = 0; i < 70; i++) {
    const x = 4 + rand() * (FIELD_W - 8);
    const y = 4 + rand() * (FIELD_H - 8);
    if (Math.abs(y - RIVER_Y) < RIVER_HALF + 4) continue;
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath(); ctx.arc(x, y, 0.55, 0, Math.PI * 2); ctx.fill();
  }

  // Hedge + trees along both sides.
  for (const side of [0, 1]) {
    const edgeX = side === 0 ? 0 : FIELD_W;
    ctx.fillStyle = '#188f46';
    ctx.fillRect(side === 0 ? 0 : FIELD_W - 4, 0, 4, FIELD_H);
    for (let y = 4; y < FIELD_H; y += 9 + rand() * 4) {
      if (Math.abs(y - RIVER_Y) < RIVER_HALF + 3) continue;
      const r = 3.6 + rand() * 1.6;
      const x = edgeX + (side === 0 ? 1.6 : -1.6) + (rand() - 0.5) * 1.5;
      ctx.fillStyle = 'rgba(15, 82, 48, .25)';
      ctx.beginPath(); ctx.ellipse(x + 0.6, y + r * 0.8, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#188f46';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1fb85a';
      ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  return canvas;
}

// ── Towers ────────────────────────────────────────────────────────────────
function drawTower(ctx: CanvasRenderingContext2D, t: Tower) {
  const team = TEAM[t.side];
  const w = t.king ? 21 : 14;
  const h = t.king ? 19 : 13;
  const x = t.x;
  const y = t.y;

  // shadow
  ctx.fillStyle = 'rgba(6, 44, 24, .28)';
  ctx.beginPath(); ctx.ellipse(x + 1, y + h / 2 + 0.5, w * 0.62, 3, 0, 0, Math.PI * 2); ctx.fill();

  if (!t.alive) {
    // rubble + smoke
    ctx.fillStyle = '#1fb85a';
    for (const [dx, dy, r] of [[-5, 1, 2.6], [0, 2.5, 3.2], [5, 0.5, 2.4], [-2, -1.5, 2], [3, -2, 1.8]] as const) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#c5ccda';
    ctx.beginPath(); ctx.arc(x - 1, y + 1, 1.6, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // stone body
  const bx = x - w / 2;
  const by = y - h / 2 + 2;
  ctx.fillStyle = '#1fb85a';
  roundRect(ctx, bx - 0.6, by - 0.6, w + 1.2, h + 1.2, 1.6); ctx.fill();
  ctx.fillStyle = '#d4dbea';
  roundRect(ctx, bx, by, w, h, 1.4); ctx.fill();
  // bricks
  ctx.strokeStyle = 'rgba(24, 143, 70, .5)';
  ctx.lineWidth = 0.35;
  for (let row = 1; row < 4; row++) {
    const ry = by + (h / 4) * row;
    ctx.beginPath(); ctx.moveTo(bx, ry); ctx.lineTo(bx + w, ry); ctx.stroke();
    for (let c = 0; c < 4; c++) {
      const cx = bx + (w / 4) * c + (row % 2 ? w / 8 : 0);
      ctx.beginPath(); ctx.moveTo(cx, ry); ctx.lineTo(cx, ry - h / 4); ctx.stroke();
    }
  }
  // door + arrow slit
  ctx.fillStyle = '#136e37';
  roundRect(ctx, x - 1.8, by + h - 5.4, 3.6, 5.4, 1.6); ctx.fill();
  ctx.fillStyle = '#0f5230';
  roundRect(ctx, x - 0.5, by + 2.4, 1, 3.2, 0.5); ctx.fill();

  // team-colored battlements
  const merlons = t.king ? 5 : 4;
  const mw = w / merlons;
  ctx.fillStyle = team.main;
  for (let i = 0; i < merlons; i++) {
    if (i % 2 === 1) continue;
    ctx.fillRect(bx + i * mw, by - 3, mw, 3.4);
  }
  ctx.fillStyle = team.dark;
  ctx.fillRect(bx - 0.6, by - 0.2, w + 1.2, 1.4);

  // roof / crown
  if (t.king) {
    ctx.fillStyle = team.main;
    ctx.beginPath(); ctx.moveTo(x - 6.5, by - 3); ctx.lineTo(x, by - 12.5); ctx.lineTo(x + 6.5, by - 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = team.light;
    ctx.beginPath(); ctx.moveTo(x - 2.5, by - 6); ctx.lineTo(x, by - 12.5); ctx.lineTo(x + 1.5, by - 6); ctx.closePath(); ctx.fill();
    // gold crown
    ctx.fillStyle = '#84f1ae';
    ctx.beginPath();
    ctx.moveTo(x - 3.4, by - 9.6); ctx.lineTo(x - 3.4, by - 14); ctx.lineTo(x - 1.6, by - 12.2); ctx.lineTo(x, by - 15.2);
    ctx.lineTo(x + 1.6, by - 12.2); ctx.lineTo(x + 3.4, by - 14); ctx.lineTo(x + 3.4, by - 9.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1fb85a';
    ctx.fillRect(x - 3.4, by - 10.6, 6.8, 1);
  } else {
    ctx.fillStyle = team.main;
    ctx.beginPath(); ctx.moveTo(x - 4.6, by - 3); ctx.lineTo(x, by - 9.5); ctx.lineTo(x + 4.6, by - 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = team.light;
    ctx.beginPath(); ctx.moveTo(x - 1.6, by - 5.2); ctx.lineTo(x, by - 9.5); ctx.lineTo(x + 1, by - 5.2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4f443d'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(x, by - 9.5); ctx.lineTo(x, by - 12.5); ctx.stroke();
    ctx.fillStyle = '#84f1ae';
    ctx.beginPath(); ctx.moveTo(x, by - 12.5); ctx.lineTo(x + 3, by - 11.5); ctx.lineTo(x, by - 10.5); ctx.closePath(); ctx.fill();
  }

  if (t.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.6, t.flash * 4)})`;
    roundRect(ctx, bx, by - 3, w, h + 3, 1.4); ctx.fill();
  }

  // health bar
  const barW = t.king ? 17 : 13;
  const barY = by + h + 2.4;
  ctx.fillStyle = 'rgba(6, 44, 24, .75)';
  roundRect(ctx, x - barW / 2 - 0.5, barY - 0.5, barW + 1, 3.6, 1.8); ctx.fill();
  ctx.fillStyle = team.main;
  roundRect(ctx, x - barW / 2, barY, Math.max(1.2, (barW * t.hp) / t.maxHp), 2.6, 1.3); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 2.4px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.ceil(t.hp)}`, x, barY + 1.4);
}

// ── Troops: cute round robots ─────────────────────────────────────────────
const BODY: Record<string, { color: string; r: number }> = {
  chatbot: { color: '#3eea80', r: 3 },
  'neural-net': { color: '#188f46', r: 2.5 },
  gpt: { color: '#1fb85a', r: 3.3 },
  claude: { color: '#968a81', r: 4.4 },
  transformer: { color: '#3eea80', r: 5.4 },
};

function drawFace(ctx: CanvasRenderingContext2D, r: number, look: number, happy: boolean) {
  const ex = r * 0.38;
  const ey = -r * 0.1;
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(sx * ex, ey, r * 0.3, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#062c18';
    ctx.beginPath(); ctx.arc(sx * ex, ey + look * r * 0.1, r * 0.16, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#062c18';
  ctx.lineWidth = r * 0.12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (happy) ctx.arc(0, r * 0.22, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
  else { ctx.moveTo(-r * 0.2, r * 0.45); ctx.lineTo(r * 0.2, r * 0.45); }
  ctx.stroke();
}

function drawUnit(ctx: CanvasRenderingContext2D, e: Engine, u: Unit, now: number) {
  const team = TEAM[u.side];
  const body = BODY[u.cardId] ?? { color: '#84f1ae', r: 3 };
  const r = body.r;
  const age = Math.max(0, e.time - u.born);
  const pop = age < 0.3 ? 0.4 + 0.6 * Math.min(1, age / 0.3) + Math.sin(Math.min(1, age / 0.3) * Math.PI) * 0.22 : 1;
  const bob = Math.sin(now * 9 + u.id * 1.7) * 0.55;
  const stunned = e.time < u.stunnedUntil;
  const look = u.side === 'player' ? -1 : 1;

  ctx.save();
  ctx.translate(u.x, u.y);
  ctx.scale(pop, pop);

  // ground ring in team color
  ctx.fillStyle = 'rgba(30, 50, 40, .22)';
  ctx.beginPath(); ctx.ellipse(0.4, r * 0.85, r * 1.05, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.main;
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(0, r * 0.8, r * 1.1, r * 0.46, 0, 0, Math.PI * 2); ctx.stroke();

  ctx.translate(0, stunned ? 0 : bob * -1);

  // type-specific back parts
  if (u.cardId === 'claude') {
    ctx.fillStyle = team.dark;
    roundRect(ctx, -r * 0.95, -r * 0.1, r * 0.55, r * 1.5, r * 0.25); ctx.fill();
  }
  if (u.cardId === 'transformer') {
    ctx.fillStyle = '#188f46';
    ctx.beginPath(); ctx.ellipse(0, r * 0.55, r * 1.05, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26d46b';
    ctx.beginPath(); ctx.ellipse(0, r * 0.25, r * 1.0, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // body
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.1);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, body.color);
  grad.addColorStop(1, body.color);
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(6, 44, 24, .55)';
  ctx.lineWidth = 0.55;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // team belly stripe
  ctx.fillStyle = team.main;
  ctx.beginPath(); ctx.arc(0, 0, r, 0.2 * Math.PI, 0.8 * Math.PI); ctx.closePath(); ctx.fill();

  drawFace(ctx, r, look, !stunned);

  // antennas / extras
  ctx.strokeStyle = '#062c18'; ctx.lineWidth = 0.45; ctx.lineCap = 'round';
  if (u.cardId === 'chatbot') {
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r - 1.6); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -1.6, -r - 4.8, 4.2, 3, 1.2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3eea80';
    for (const dx of [-0.7, 0.3, 1.3]) { ctx.beginPath(); ctx.arc(dx, -r - 3.3, 0.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (u.cardId === 'gpt') {
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.92); ctx.lineTo(-r * 0.8, -r - 1.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.92); ctx.lineTo(r * 0.8, -r - 1.6); ctx.stroke();
    ctx.fillStyle = '#bbf7d2';
    ctx.beginPath(); ctx.arc(-r * 0.8, -r - 1.8, 0.7, 0, Math.PI * 2); ctx.arc(r * 0.8, -r - 1.8, 0.7, 0, Math.PI * 2); ctx.fill();
    // little blaster arm
    ctx.fillStyle = '#062C18';
    roundRect(ctx, r * 0.7, r * 0.1, 3, 1.5, 0.7); ctx.fill();
  } else if (u.cardId === 'claude') {
    ctx.fillStyle = team.light;
    roundRect(ctx, r * 0.45, -r * 0.15, r * 0.7, r * 1.35, r * 0.28); ctx.fill();
    ctx.strokeStyle = team.dark; ctx.lineWidth = 0.4; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(r * 0.8, r * 0.5, r * 0.14, 0, Math.PI * 2); ctx.fill();
  } else if (u.cardId === 'transformer') {
    ctx.strokeStyle = '#136e37'; ctx.lineWidth = 0.6;
    for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(-r * 0.5, -r - 0.3 + k * 1.1); ctx.lineTo(r * 0.5, -r - 0.3 + k * 1.1); ctx.stroke(); }
  } else if (u.cardId === 'neural-net') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.4;
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(-r - 1.2, -1.2); ctx.moveTo(r, 0); ctx.lineTo(r + 1.2, -1.2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-r - 1.4, -1.4, 0.7, 0, Math.PI * 2); ctx.arc(r + 1.4, -1.4, 0.7, 0, Math.PI * 2); ctx.fill();
  }

  if (u.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, u.flash * 5)})`;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  }

  if (stunned) {
    for (let i = 0; i < 3; i++) {
      const a = now * 5 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#bbf7d2';
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.9, -r - 1.6 + Math.sin(a) * 0.7, 0.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // health bar (only once hurt)
  if (u.hp < u.maxHp) {
    const barW = Math.max(6, r * 2);
    const y = u.y - r - (u.cardId === 'chatbot' || u.cardId === 'gpt' ? 6 : 3);
    ctx.fillStyle = 'rgba(6, 44, 24, .75)';
    roundRect(ctx, u.x - barW / 2 - 0.4, y - 0.4, barW + 0.8, 2.2, 1.1); ctx.fill();
    ctx.fillStyle = team.main;
    roundRect(ctx, u.x - barW / 2, y, Math.max(0.8, (barW * u.hp) / u.maxHp), 1.4, 0.7); ctx.fill();
  }
}

// ── Effects ───────────────────────────────────────────────────────────────
function drawEffect(ctx: CanvasRenderingContext2D, fx: Effect) {
  const p = 1 - fx.ttl / fx.maxTtl;
  if (fx.kind === 'shot') {
    const x = fx.x + (fx.x2 - fx.x) * p;
    const y = fx.y + (fx.y2 - fx.y) * p;
    ctx.strokeStyle = fx.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(fx.x + (fx.x2 - fx.x) * Math.max(0, p - 0.4), fy(fx, Math.max(0, p - 0.4))); ctx.lineTo(x, y); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fx.color;
    ctx.beginPath(); ctx.arc(x, y, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (fx.kind === 'ring') {
    const r = fx.radius * (0.25 + 0.75 * Math.sqrt(p));
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.fillStyle = fx.color;
    ctx.globalAlpha *= 0.28;
    ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    ctx.globalAlpha = Math.max(0, 1 - p * p);
    ctx.font = `bold 3.4px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = 'rgba(6, 44, 24, .9)';
    const y = fx.y - p * 6;
    const label = translateText(fx.text);
    ctx.strokeText(label, fx.x, y);
    ctx.fillStyle = fx.color;
    ctx.fillText(label, fx.x, y);
    ctx.globalAlpha = 1;
  }
}
const fy = (fx: Effect, p: number) => fx.y + (fx.y2 - fx.y) * p;

// ── River + bridges ───────────────────────────────────────────────────────
function drawRiver(ctx: CanvasRenderingContext2D, now: number) {
  const top = RIVER_Y - RIVER_HALF;
  const h = RIVER_HALF * 2;
  const grad = ctx.createLinearGradient(0, top, 0, top + h);
  grad.addColorStop(0, '#3eea80');
  grad.addColorStop(1, '#188f46');
  ctx.fillStyle = grad;
  ctx.fillRect(0, top, FIELD_W, h);
  ctx.fillStyle = '#bbf7d2';
  ctx.fillRect(0, top, FIELD_W, 0.8);
  ctx.fillRect(0, top + h - 0.8, FIELD_W, 0.8);
  ctx.strokeStyle = 'rgba(255, 255, 255, .55)';
  ctx.lineWidth = 0.55;
  ctx.lineCap = 'round';
  for (let row = 0; row < 3; row++) {
    const y = top + 2.2 + row * 3;
    for (let i = 0; i < 6; i++) {
      const x = ((i * 19 + now * (6 + row * 2) + row * 7) % (FIELD_W + 12)) - 6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2.5, y - 1, x + 5, y); ctx.stroke();
    }
  }
}

function drawBridge(ctx: CanvasRenderingContext2D, cx: number) {
  const x = cx - BRIDGE_HALF;
  const y = RIVER_Y - RIVER_HALF - 2;
  const w = BRIDGE_HALF * 2;
  const h = RIVER_HALF * 2 + 4;
  ctx.fillStyle = 'rgba(6, 44, 24, .25)';
  ctx.fillRect(x + 0.8, y + 1.2, w, h);
  ctx.fillStyle = '#188f46';
  roundRect(ctx, x, y, w, h, 1.2); ctx.fill();
  ctx.strokeStyle = '#136e37';
  ctx.lineWidth = 0.4;
  for (let py = y + 2; py < y + h; py += 2) { ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke(); }
  ctx.fillStyle = '#0f5230';
  ctx.fillRect(x - 0.4, y - 0.4, 1.6, h + 0.8);
  ctx.fillRect(x + w - 1.2, y - 0.4, 1.6, h + 0.8);
  ctx.fillStyle = '#1fb85a';
  for (const py of [y + 0.4, y + h / 2, y + h - 1.2]) {
    ctx.fillRect(x - 0.8, py, 2.4, 1.6);
    ctx.fillRect(x + w - 1.6, py, 2.4, 1.6);
  }
}

// ── Whole frame ───────────────────────────────────────────────────────────
export function renderArena(ctx: CanvasRenderingContext2D, pixelWidth: number, e: Engine, now: number, view: View, background: HTMLCanvasElement | null) {
  const s = unitScale(pixelWidth);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, FIELD_W * s, FIELD_H * s);
  if (background) ctx.drawImage(background, 0, 0, FIELD_W * s, FIELD_H * s);
  ctx.setTransform(s, 0, 0, s, 0, 0);

  drawRiver(ctx, now);
  drawBridge(ctx, BRIDGE_X.left);
  drawBridge(ctx, BRIDGE_X.right);

  // Where the player may drop a troop.
  const sel = view.selected;
  if (sel && sel.kind === 'troop') {
    ctx.fillStyle = 'rgba(24, 143, 70, .2)';
    ctx.fillRect(0, PLAYER_MIN_Y, FIELD_W, FIELD_H - PLAYER_MIN_Y);
    ctx.strokeStyle = 'rgba(255, 255, 255, .85)';
    ctx.setLineDash([2.5, 2.5]);
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(0, PLAYER_MIN_Y); ctx.lineTo(FIELD_W, PLAYER_MIN_Y); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Depth-sort towers and troops by y so lower things overlap higher ones.
  const items: { y: number; draw: () => void }[] = [];
  for (const t of Object.values(e.towers)) items.push({ y: t.y, draw: () => drawTower(ctx, t) });
  for (const u of e.units) items.push({ y: u.y, draw: () => drawUnit(ctx, e, u, now) });
  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  for (const fx of e.effects) drawEffect(ctx, fx);

  // Placement ghost.
  if (sel && view.hover) {
    const { x, y } = view.hover;
    if (sel.kind === 'spell') {
      ctx.fillStyle = sel.color;
      ctx.globalAlpha = 0.28;
      ctx.beginPath(); ctx.arc(x, y, sel.radius ?? 14, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = sel.color; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(x, y, sel.radius ?? 14, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (y >= PLAYER_MIN_Y) {
      ctx.globalAlpha = 0.6;
      const r = BODY[sel.id]?.r ?? 3;
      ctx.fillStyle = BODY[sel.id]?.color ?? '#84f1ae';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = TEAM.player.main; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(x, y, r + 0.6, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}
