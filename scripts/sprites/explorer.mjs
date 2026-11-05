// The player: a young explorer with a teal flight jacket, ember scarf and a
// lamp on their pack. World frames are 16x24; battle poses are 48x72.
import { OUTLINE, Pix } from './canvas.mjs';
import { RAMPS } from './palette.mjs';

const SKIN = ['#966c6c', '#e6904e', '#fca790', '#fdcbb0'];
const HAIR = ['#2e222f', '#45293f', '#6b3e75'];
const JACKET = ['#0b5e65', '#0b8a8f', '#0eaf9b', '#30e1b9'];
const SCARF = ['#b33831', '#ea4f36', '#f57d4a'];
const PANTS = ['#2e222f', '#323353', '#484a77'];
const BOOT = ['#2e222f', '#694f62', '#966c6c'];
const LENS = ['#fbb954', '#fbff86'];

/** dir: 'down' | 'up' | 'side' (side faces right). frame 0-3 is a walk cycle. */
export function explorerWorld(dir, frame) {
  const p = new Pix(16, 24);
  const stride = [0, 1, 0, -1][frame];
  const bob = frame % 2 === 1 ? 1 : 0;
  const y0 = 2 + bob;

  if (dir === 'side') {
    // Legs scissor front to back.
    p.rect(6 + stride, 18 + bob, 2, 3 - bob, PANTS[1]).rect(6 + stride, 21, 3, 2, BOOT[1]);
    p.rect(8 - stride, 18 + bob, 2, 3 - bob, PANTS[2]).rect(8 - stride, 21, 3, 2, BOOT[2]);
    // Pack, then body.
    p.rect(3, y0 + 10, 3, 6, RAMPS.gold[1]).rect(3, y0 + 10, 1, 6, RAMPS.gold[2]).set(4, y0 + 12, LENS[1]);
    p.rect(5, y0 + 9, 6, 7, JACKET[1]).rect(9, y0 + 10, 2, 5, JACKET[2]).rect(5, y0 + 14, 6, 2, JACKET[0]);
    p.rect(7 - stride, y0 + 10, 2, 5, JACKET[2]).rect(7 - stride, y0 + 15, 2, 1, SKIN[2]);
    p.rect(5, y0 + 8, 6, 2, SCARF[1]).rect(5, y0 + 8, 6, 1, SCARF[2]).rect(3, y0 + 9, 2, 2, SCARF[0]);
    // Head.
    p.rect(4, y0, 9, 9, HAIR[1]).rect(7, y0 + 3, 6, 6, SKIN[2]).rect(5, y0 + 1, 7, 2, HAIR[2]);
    p.set(4, y0, null).set(4, y0 + 8, null).set(12, y0 + 8, null);
    p.rect(12, y0 + 4, 1, 3, SKIN[3]).rect(10, y0 + 4, 1, 2, OUTLINE).rect(6, y0 + 3, 2, 3, HAIR[1]);
    p.rect(6, y0 - 1, 7, 3, RAMPS.ink[3]).rect(8, y0 - 1, 4, 2, LENS[0]).set(10, y0 - 1, LENS[1]);
    return p.outline();
  }

  const back = dir === 'up';
  // Legs.
  p.rect(5, 18 + (stride > 0 ? 1 : 0), 2, 3, PANTS[1]).rect(9, 18 + (stride < 0 ? 1 : 0), 2, 3, PANTS[2]);
  p.rect(4, 21 + (stride > 0 ? 1 : 0), 3, 2 - (stride > 0 ? 1 : 0), BOOT[1]).rect(9, 21 + (stride < 0 ? 1 : 0), 3, 2 - (stride < 0 ? 1 : 0), BOOT[2]);
  // Body and arms.
  p.rect(4, y0 + 9, 8, 7, JACKET[1]).rect(5, y0 + 10, 6, 3, JACKET[2]).rect(4, y0 + 14, 8, 2, JACKET[0]);
  p.rect(3, y0 + 10 + stride, 1, 5, JACKET[2]).rect(12, y0 + 10 - stride, 1, 5, JACKET[1]);
  p.set(3, y0 + 15 + stride, SKIN[2]).set(12, y0 + 15 - stride, SKIN[2]);
  if (back) {
    p.rect(5, y0 + 10, 6, 6, RAMPS.gold[1]).rect(5, y0 + 10, 6, 1, RAMPS.gold[2]).rect(7, y0 + 12, 2, 2, LENS[1]);
  } else {
    p.rect(7, y0 + 10, 2, 5, JACKET[3]);
  }
  p.rect(4, y0 + 8, 8, 2, SCARF[1]).rect(4, y0 + 8, 8, 1, SCARF[2]);
  // Head: a big chibi head reads better than a realistic one at this size.
  p.rect(3, y0, 10, 9, HAIR[1]);
  if (back) {
    p.rect(4, y0 + 2, 8, 3, HAIR[2]).rect(5, y0 + 6, 6, 1, HAIR[0]);
  } else {
    p.rect(4, y0 + 4, 8, 5, SKIN[2]).rect(4, y0 + 4, 8, 1, SKIN[3]);
    p.rect(5, y0 + 5, 2, 2, OUTLINE).rect(9, y0 + 5, 2, 2, OUTLINE).set(5, y0 + 5, RAMPS.ink[6]).set(9, y0 + 5, RAMPS.ink[6]);
    p.rect(3, y0 + 2, 10, 2, HAIR[2]).set(4, y0 + 4, HAIR[1]).set(11, y0 + 4, HAIR[1]).set(7, y0 + 4, HAIR[1]);
  }
  p.set(3, y0 + 8, null).set(12, y0 + 8, null);
  // Goggles pushed up on the forehead.
  p.rect(3, y0 - 1, 10, 3, RAMPS.ink[3]).rect(3, y0, 10, 1, RAMPS.ink[1]);
  if (!back) p.rect(4, y0 - 1, 3, 3, LENS[0]).rect(9, y0 - 1, 3, 3, LENS[0]).set(5, y0 - 1, LENS[1]).set(10, y0 - 1, LENS[1]);
  return p.outline();
}

/** Battle poses, 48x72. pose: 'idle' (frames 0-3), 'cast' (0-1) or 'hurt'. */
export function explorerBattle(pose, frame = 0) {
  const p = new Pix(48, 72);
  const breathe = pose === 'idle' && frame >= 2 ? 1 : 0;
  const y = 10 + breathe;
  const lean = pose === 'hurt' ? -2 : pose === 'cast' ? 1 : 0;
  const cx = 22 + lean;

  // Pack with its lamp, behind everything.
  p.rect(cx - 15, y + 26, 10, 19, RAMPS.gold[1]).rect(cx - 15, y + 26, 10, 3, RAMPS.gold[3]).rect(cx - 15, y + 40, 10, 5, RAMPS.gold[0]);
  p.ball(cx - 13, y + 22, 4, 4, RAMPS.ember.slice(2), { bias: 0.25 });
  // Legs and boots.
  p.rect(cx - 8, 52, 7, 12, PANTS[1]).rect(cx - 8, 52, 3, 12, PANTS[2]);
  p.rect(cx + 3, 52, 7, 12, PANTS[1]).rect(cx + 3, 52, 3, 12, PANTS[2]);
  p.rect(cx - 10, 63, 10, 6, BOOT[1]).rect(cx - 10, 63, 10, 2, BOOT[2]).rect(cx - 10, 68, 10, 1, RAMPS.gold[3]);
  p.rect(cx + 2, 63, 10, 6, BOOT[1]).rect(cx + 2, 63, 10, 2, BOOT[2]).rect(cx + 2, 68, 10, 1, RAMPS.gold[3]);
  // Jacket.
  p.ball(cx + 1, y + 34, 13, 15, JACKET, { bias: 0.1 });
  p.rect(cx - 12, y + 44, 26, 3, JACKET[0]).rect(cx, y + 26, 2, 21, JACKET[3]);
  p.rect(cx - 12, y + 46, 26, 2, RAMPS.gold[2]);
  // Back arm, then scarf and head.
  p.ball(cx - 12, y + 34, 4, 10, JACKET, { bias: -0.1 });
  p.rect(cx - 14, y + 42, 5, 4, SKIN[2]);
  p.ball(cx + 1, y + 24, 12, 4, SCARF, { bias: 0.15 });
  p.rect(cx - 16, y + 24, 7, 9, SCARF[1]).rect(cx - 16, y + 24, 3, 9, SCARF[2]);
  // Head.
  p.ball(cx + 1, y + 11, 15, 14, HAIR, { bias: 0.2 });
  p.ball(cx + 3, y + 14, 11, 10, SKIN, { bias: 0.35 });
  if (pose === 'hurt') {
    p.line(cx - 3, y + 11, cx + 1, y + 15, OUTLINE).line(cx + 1, y + 11, cx - 3, y + 15, OUTLINE);
    p.line(cx + 6, y + 11, cx + 10, y + 15, OUTLINE).line(cx + 10, y + 11, cx + 6, y + 15, OUTLINE);
    p.rect(cx + 2, y + 19, 4, 2, RAMPS.ember[0]);
  } else {
    p.rect(cx - 3, y + 10, 4, 6, OUTLINE).rect(cx + 6, y + 10, 4, 6, OUTLINE);
    p.rect(cx - 3, y + 10, 2, 2, RAMPS.ink[6]).rect(cx + 6, y + 10, 2, 2, RAMPS.ink[6]);
    p.rect(cx + 2, y + 19, 3, 1, SKIN[0]);
  }
  p.rect(cx - 10, y + 2, 22, 7, HAIR[1]).rect(cx - 8, y + 3, 16, 3, HAIR[2]);
  p.poly([[cx - 8, y + 8], [cx - 2, y + 8], [cx - 6, y + 13]], HAIR[1]);
  // Goggles.
  p.rect(cx - 13, y - 1, 28, 5, RAMPS.ink[2]);
  p.ball(cx - 4, y + 1, 4, 4, RAMPS.gold.slice(2), { bias: 0.2 });
  p.ball(cx + 7, y + 1, 4, 4, RAMPS.gold.slice(2), { bias: 0.2 });
  // Front arm: down at rest, raised with a glowing cell when casting.
  if (pose === 'cast') {
    const lift = frame === 1 ? 3 : 0;
    p.poly([[cx + 10, y + 28], [cx + 15, y + 26], [cx + 22, y + 32 - lift], [cx + 19, y + 36 - lift]], JACKET[2]);
    p.rect(cx + 19, y + 28 - lift, 5, 5, SKIN[2]);
    p.ball(cx + 22, y + 26 - lift, 4 + lift / 2, 4 + lift / 2, RAMPS.teal.slice(3), { bias: 0.4 });
  } else {
    p.ball(cx + 13, y + 34, 4, 10, JACKET, { bias: 0.05 });
    p.rect(cx + 11, y + 42, 5, 4, SKIN[2]);
    p.ball(cx + 15, y + 48, 3, 3, RAMPS.teal.slice(3), { bias: 0.4 });
  }
  return p.outline();
}
