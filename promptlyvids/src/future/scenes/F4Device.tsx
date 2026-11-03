import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card} from '../../lib/ui';
import {cue} from '../cues';
import {BoltIcon, ChipIcon, CloudIcon, LockIcon, PhoneIcon, ServerIcon} from '../icons';
import {Slot, Tag, TermPill} from '../parts';

const T = {
  dev: cue('Then there’s on-device'),
  term: cue('on-device AI'),
  smaller: cue('Smaller, efficient models'),
  phone: cue('on a phone or laptop'),
  instead: cue('instead of sending every task'),
  server: cue('to a distant server'),
  faster: cue('make some tasks faster'),
  stays: cue('data stays on the device'),
  tradeoff: cue('The trade-off is that'),
  local: cue('a smaller, local model'),
  larger: cue('as a larger system'),
};

const L = {x: 90, y: 270, w: 800, h: 500};
const R = {x: 1030, y: 270, w: 800, h: 500};

/** Dots that orbit a chip, always inside the device frame: the task never leaves the device. */
const Orbit: React.FC<{cx: number; cy: number; r: number; t: number; on: boolean}> = ({cx, cy, r, t, on}) => {
  if (!on) return null;
  return (
    <>
      <div style={{position: 'absolute', left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `4px dashed ${C.mintDeep}`, boxSizing: 'border-box'}} />
      {[0, 1, 2].map((i) => {
        const a = t * 2.2 + (i * Math.PI * 2) / 3;
        return <div key={i} style={{position: 'absolute', left: cx + r * Math.cos(a) - 9, top: cy + r * Math.sin(a) - 9, width: 18, height: 18, borderRadius: '50%', background: C.mint, border: `3px solid ${C.ink}`}} />;
      })}
    </>
  );
};

export const F4Device: React.FC = () => {
  const t = useT();
  const dev = pop(t, T.phone - 0.1, 12, 200);
  const chip = pop(t, T.smaller + 0.2, 12, 210);
  const srv = pop(t, T.server - 0.3, 12, 200);
  const lock = pop(t, T.stays - 0.3, 11, 230);
  const trade = pop(t, T.tradeoff, 12, 210);
  const bigBar = prog(t, T.larger - 0.8, 0.9);
  const smallBar = prog(t, T.local, 0.7);
  // the "instead" picture only moves while the narrator describes sending every task away, then it is set aside
  const alt = t >= T.instead - 0.1 && t < T.faster - 0.1;
  const path = prog(t, T.instead, 1.0);
  const lap = (t * 0.55) % 1;
  const setAside = prog(t, T.faster, 0.5);
  const serverGone = prog(t, T.tradeoff - 0.3, 0.3);
  const localOn = t >= T.phone;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <TermPill x={960} y={205} at={T.term} size={66}>
        On-device AI
      </TermPill>

      {/* on the device: the task stays inside */}
      {t < T.smaller ? (
        <Slot x={L.x} y={L.y} w={L.w} h={L.h} at={T.dev + 0.5} />
      ) : (
        <Card x={L.x} y={L.y} w={L.w} h={L.h} shadow={C.mint} style={{opacity: Math.min(1, dev * 2 + 0.4), transform: `scale(${0.92 + 0.08 * Math.min(1.04, dev)})`}}>
          <div style={{position: 'absolute', left: 30, top: 22, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>on the device</div>
          <div style={{position: 'absolute', right: 34, top: 24, width: 96, height: 96, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, lock * 2), transform: `scale(${Math.min(1.12, lock)})`}}>
            <LockIcon size={56} stroke={2.4} />
          </div>
          {/* phone */}
          <div style={{position: 'absolute', left: 60, top: 100, width: 190, height: 290, borderRadius: 36, border: `7px solid ${C.ink}`, background: C.white, boxSizing: 'border-box'}}>
            <div style={{position: 'absolute', left: 190 / 2 - 7 - 60, top: 290 / 2 - 7 - 60, width: 120, height: 120, borderRadius: 26, background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, chip * 2), transform: `scale(${0.6 + 0.4 * Math.min(1.1, chip)})`}}>
              <ChipIcon size={78} stroke={2} />
            </div>
            <Orbit cx={190 / 2 - 7} cy={290 / 2 - 7} r={74} t={t} on={localOn} />
          </div>
          {/* laptop */}
          <div style={{position: 'absolute', left: 310, top: 160, width: 400, height: 230, borderRadius: '24px 24px 8px 8px', border: `7px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', opacity: Math.min(1, dev * 2)}}>
            <div style={{position: 'absolute', left: 400 / 2 - 7 - 50, top: 230 / 2 - 7 - 50, width: 100, height: 100, borderRadius: 22, background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, chip * 2)}}>
              <ChipIcon size={64} stroke={2} />
            </div>
            <Orbit cx={400 / 2 - 7} cy={230 / 2 - 7} r={66} t={t} on={localOn} />
            <div style={{position: 'absolute', left: -22, right: -22, bottom: -34, height: 22, borderRadius: '0 0 18px 18px', background: C.ink}} />
          </div>
          <div style={{position: 'absolute', left: 60, top: 430, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap', opacity: Math.min(1, chip * 2)}}>smaller, efficient model · task stays inside</div>
        </Card>
      )}

      {/* a clearly separate comparison: the alternative of sending every task to a distant server */}
      <At x={960} y={520} opacity={Math.min(1, srv * 2)} scale={Math.min(1.05, srv)}>
        <div style={{width: 84, height: 84, borderRadius: '50%', background: C.white, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>vs</div>
      </At>
      {t < T.server - 0.3 ? (
        <Slot x={R.x} y={R.y} w={R.w} h={R.h} at={T.dev + 0.7} />
      ) : (
        <Card x={R.x} y={R.y} w={R.w} h={R.h} shadow={C.grayLight} style={{opacity: Math.min(1, srv * 2) * (1 - serverGone), display: serverGone >= 1 ? 'none' : 'block', transform: `scale(${0.92 + 0.08 * Math.min(1.04, srv)})`}}>
          <div style={{position: 'absolute', inset: 0, background: `rgba(251,251,248,${0.55 * setAside})`, zIndex: 5, pointerEvents: 'none'}} />
          <div style={{position: 'absolute', left: 30, top: 22, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, whiteSpace: 'nowrap'}}>instead: a distant server</div>
          <div style={{position: 'absolute', right: 30, top: 18}}>
            <CloudIcon size={64} stroke={2} />
          </div>
          {/* its own little device, sending the task away (this is the alternative, not the on-device path) */}
          <div style={{position: 'absolute', left: 50, top: 150, width: 110, height: 190, borderRadius: 26, border: `6px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <PhoneIcon size={56} stroke={2} />
          </div>
          <div style={{position: 'absolute', left: 175, top: 242, width: 270 * path, height: 0, borderTop: `7px dashed ${C.ink}`, opacity: Math.min(1, path * 2)}} />
          <div style={{position: 'absolute', left: 420, top: 214, opacity: path}}>
            <ArrowIcon size={56} stroke={3.4} />
          </div>
          {alt
            ? [0, 1, 2].map((i) => {
                const k = (lap + i / 3) % 1;
                return <div key={i} style={{position: 'absolute', left: 175 + 245 * k, top: 234, width: 16, height: 16, borderRadius: '50%', background: C.coral, border: `3px solid ${C.ink}`, opacity: path}} />;
              })
            : null}
          <div style={{position: 'absolute', left: 480, top: 120, display: 'flex', gap: 14}}>
            {[0, 1].map((i) => (
              <div key={i} style={{width: 118, height: 240, borderRadius: 22, border: `6px solid ${C.ink}`, background: i === 1 ? C.mintSoft : C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <ServerIcon size={76} stroke={2} />
              </div>
            ))}
          </div>
          <div style={{position: 'absolute', left: 30, bottom: 28, opacity: Math.min(1, path * 2) * (1 - Math.min(1, trade * 2))}}>
            <div style={{display: 'inline-block', padding: '4px 22px', borderRadius: 999, border: `4px solid ${C.ink}`, background: C.coralSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>every task sent away</div>
          </div>
        </Card>
      )}

      {/* faster, and private when data stays on the device */}
      <Tag at={T.faster} x={260} y={832} size={44} bg={C.mint}>
        <BoltIcon size={48} stroke={2.4} />
        faster
      </Tag>
      <At x={790} y={832} opacity={Math.min(1, lock * 2)} scale={Math.min(1.05, lock)}>
        <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 28px', background: C.white, border: `4px solid ${C.ink}`, borderRadius: 999, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>
          <LockIcon size={44} stroke={2.4} />
          data stays on the device
        </div>
      </At>

      {/* the trade-off: a smaller model may not handle every task as well */}
      {t >= T.tradeoff - 0.1 ? (
        <Card x={R.x} y={R.y} w={R.w} h={R.h} shadow={C.coral} style={{opacity: Math.min(1, trade * 2), transform: `translateX(${(1 - Math.min(1, trade)) * 60}px)`}}>
          <div style={{position: 'absolute', left: 30, top: 22, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>the trade-off</div>
          <div style={{position: 'absolute', left: 30, right: 30, top: 100, fontFamily: FONT_UI, fontWeight: 700, fontSize: 32, lineHeight: 1.18, color: C.inkSoft}}>a smaller, local model may not handle every task as well as a larger system</div>
          <div style={{position: 'absolute', left: 30, right: 30, top: 250}}>
            {[
              {label: 'local model', w: 0.42 * smallBar, bg: C.mint},
              {label: 'larger system', w: 0.92 * bigBar, bg: C.grayLight},
            ].map((b, i) => (
              <div key={b.label} style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: i ? 34 : 0, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>
                <div style={{width: 230}}>{b.label}</div>
                <div style={{flex: 1, height: 46, borderRadius: 23, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, overflow: 'hidden'}}>
                  <div style={{width: `${b.w * 100}%`, height: '100%', background: b.bg}} />
                </div>
              </div>
            ))}
          </div>
          <div style={{position: 'absolute', left: 30, bottom: 22, fontFamily: FONT_UI, fontWeight: 700, fontSize: 26, color: C.inkSoft}}>illustrative bars, not measured data</div>
        </Card>
      ) : null}
    </div>
  );
};
