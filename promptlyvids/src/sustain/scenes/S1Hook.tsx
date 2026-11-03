import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, PersonIcon, RobotIcon} from '../../lib/ui';
import {cue} from '../cues';
import {Phone} from '../art';
import {BoltIcon, CalendarIcon, ChipIcon, ServerIcon} from '../icons';
import {Slot} from '../../future/parts';

const T = {
  ask: cue('When you ask an AI'),
  question: cue('a question'),
  answer: cue('the answer appears'),
  screen: cue('on a screen'),
  behind: cue('But behind that answer'),
  computers: cue('physical computers'),
  electricity: cue('using electricity'),
  cost: cue('So what does AI actually cost'),
  run: cue('cost to run'),
};

const P = {x: 100, y: 200, w: 420, h: 640};
const SV = {x: 730, y: 240, w: 500, h: 560};
const EL = {x: 1430, y: 240, w: 390, h: 560};

export const S1Hook: React.FC = () => {
  const t = useT();
  const phone = pop(t, T.ask - 0.05, 12, 200);
  const q = pop(t, T.question - 0.2, 12, 210);
  const a = pop(t, T.answer, 12, 210);
  const scr = pop(t, T.screen, 11, 230);
  const path = prog(t, T.behind, 0.9);
  const srv = pop(t, T.computers - 0.05, 12, 200);
  const el = pop(t, T.electricity - 0.1, 12, 200);
  const flow = (t * 0.7) % 1;
  const pA = 1 - prog(t, T.cost - 0.3, 0.3);
  const pB = prog(t, T.cost - 0.1, 0.3);
  const needle = -50 + 100 * Math.min(1, prog(t, T.electricity, 1.8));
  const sending = t >= T.behind && t < T.cost;
  const cost = pop(t, T.cost + 0.2, 11, 220);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', inset: 0, opacity: pA, display: pA > 0.001 ? 'block' : 'none'}}>
        {/* the phone: ask a question, an answer appears on the screen */}
        <At x={P.x + P.w / 2} y={P.y + P.h / 2} style={{opacity: Math.min(1, phone * 2), transform: `translateY(${(1 - Math.min(1, phone)) * 50}px) scale(${0.9 + 0.1 * Math.min(1.04, phone)})`}}>
          <Phone w={P.w} h={P.h}>
            <div style={{position: 'absolute', left: 22, right: 22, top: 70}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', opacity: Math.min(1, q * 2), transform: `translateX(${(1 - Math.min(1, q)) * 40}px)`}}>
                <div style={{padding: '14px 20px', borderRadius: '22px 6px 22px 22px', border: `4px solid ${C.ink}`, background: C.mintSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>Why is the sky blue?</div>
                <div style={{width: 52, height: 52, flex: '0 0 52px', borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                  <PersonIcon size={32} stroke={2.4} />
                </div>
              </div>
              <div style={{display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: 28, opacity: Math.min(1, a * 2), transform: `translateX(${(1 - Math.min(1, a)) * -40}px)`}}>
                <div style={{width: 52, height: 52, flex: '0 0 52px', borderRadius: '50%', background: C.white, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                  <RobotIcon size={32} stroke={2.2} />
                </div>
                <div style={{flex: 1, padding: '14px 18px', borderRadius: '6px 22px 22px 22px', border: `4px solid ${C.ink}`, background: C.white, display: 'flex', flexDirection: 'column', gap: 12}}>
                  {[100, 86, 94, 58].map((w, i) => (
                    <div key={i} style={{height: 14, width: `${w}%`, borderRadius: 7, background: C.grayLight}} />
                  ))}
                </div>
              </div>
            </div>
            <div style={{position: 'absolute', left: 18, bottom: 26, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 18px', borderRadius: 999, background: C.mint, border: `4px solid ${C.ink}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 25, whiteSpace: 'nowrap', opacity: Math.min(1, scr * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, scr)})`}}>
              <CheckIcon size={32} stroke={4.4} />
              answer on a screen
            </div>
          </Phone>
        </At>

        {/* a request leaves the phone and travels to physical computers */}
        {t < T.behind ? null : (
          <>
            <div style={{position: 'absolute', left: 540, top: 520, width: 170 * path, height: 0, borderTop: `8px dashed ${C.ink}`, opacity: Math.min(1, path * 2)}} />
            <At x={705} y={520} opacity={path}>
              <ArrowIcon size={52} stroke={3.6} />
            </At>
            {sending
              ? [0, 1, 2].map((i) => {
                  const k = (flow + i / 3) % 1;
                  return <div key={i} style={{position: 'absolute', left: 540 + 140 * k, top: 510, width: 18, height: 18, borderRadius: '50%', background: C.mint, border: `3px solid ${C.ink}`, opacity: path}} />;
                })
              : null}
          </>
        )}

        {/* the servers: real, physical */}
        {t < T.computers - 0.05 ? (
          <Slot x={SV.x} y={SV.y} w={SV.w} h={SV.h} at={T.behind + 0.1} />
        ) : (
          <Card x={SV.x} y={SV.y} w={SV.w} h={SV.h} shadow={C.mint} style={{opacity: Math.min(1, srv * 2), transform: `scale(${0.92 + 0.08 * Math.min(1.04, srv)})`}}>
            <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 26px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap'}}>
              <ServerIcon size={44} stroke={2.2} />
              physical computers
            </div>
            <div style={{position: 'absolute', left: 36, right: 36, top: 112, display: 'flex', flexDirection: 'column', gap: 16}}>
              {[0, 1, 2, 3].map((r) => (
                <div key={r} style={{height: 92, borderRadius: 20, border: `5px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 16, padding: '0 22px'}}>
                  <ChipIcon size={44} stroke={2.2} />
                  <div style={{flex: 1, height: 14, borderRadius: 7, background: C.grayLight}} />
                  {[0, 1, 2].map((k) => (
                    <div key={k} style={{width: 18, height: 18, borderRadius: '50%', border: `3px solid ${C.ink}`, background: (Math.floor(t * 4) + r + k) % 3 === 0 ? C.mint : C.white}} />
                  ))}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* electricity use */}
        {t < T.electricity - 0.1 ? (
          <Slot x={EL.x} y={EL.y} w={EL.w} h={EL.h} at={T.behind + 0.3} />
        ) : (
          <Card x={EL.x} y={EL.y} w={EL.w} h={EL.h} shadow={'#FFE98A'} style={{opacity: Math.min(1, el * 2), transform: `scale(${0.92 + 0.08 * Math.min(1.04, el)})`}}>
            <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: '#FFF1B8', display: 'flex', alignItems: 'center', gap: 16, padding: '0 26px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
              <BoltIcon size={48} stroke={2.4} />
              electricity
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 120, display: 'flex', justifyContent: 'center'}}>
              <svg width="300" height="190" viewBox="0 0 300 190">
                <path d="M30 170a120 120 0 0 1 240 0" fill="none" stroke={C.ink} strokeWidth="12" strokeLinecap="round" />
                <path d="M30 170a120 120 0 0 1 240 0" fill="none" stroke={C.mint} strokeWidth="12" strokeLinecap="round" strokeDasharray="190 600" strokeDashoffset="0" opacity="0.6" />
                <g transform={`translate(150 170) rotate(${needle})`}>
                  <path d="M0 0V-104" stroke={C.coral} strokeWidth="10" strokeLinecap="round" />
                </g>
                <circle cx="150" cy="170" r="14" fill={C.ink} />
              </svg>
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 322, display: 'flex', justifyContent: 'center', opacity: Math.min(1, prog(t, T.electricity + 0.3, 0.4))}}>
              <BoltIcon size={100} stroke={2} />
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 26, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 31, whiteSpace: 'nowrap'}}>power in, answer out</div>
          </Card>
        )}
      </div>

      {/* so what does AI actually cost to run? */}
      <div style={{position: 'absolute', inset: 0, opacity: pB, display: pB > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={470} style={{opacity: Math.min(1, cost * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, cost)})`}}>
          <div style={{padding: '14px 70px 18px', background: C.mint, border: `8px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 190, letterSpacing: -3, lineHeight: 1}}>cost?</div>
        </At>
        {[
          {icon: <BoltIcon size={80} stroke={2.2} />, x: 640, label: 'electricity'},
          {icon: <ChipIcon size={80} stroke={2.2} />, x: 960, label: 'chips'},
          {icon: <CalendarIcon size={80} stroke={2.2} />, x: 1280, label: 'time'},
        ].map((it, i) => {
          const v = pop(t, T.cost + 0.5 + i * 0.25, 12, 210);
          return (
            <At key={it.label} x={it.x} y={720} style={{opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.8 + 0.2 * Math.min(1.08, v)})`}}>
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
                <div style={{width: 150, height: 150, borderRadius: 40, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `8px 8px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{it.icon}</div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>{it.label}</div>
              </div>
            </At>
          );
        })}
      </div>
    </div>
  );
};
