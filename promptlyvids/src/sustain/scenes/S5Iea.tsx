import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {At, Card, GlobeIcon, XIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {DataCenter} from '../art';
import {BoltIcon, ChartIcon} from '../icons';
import {Slot, SourceNote, TermPill} from '../../future/parts';

const T = {
  iea: cue('The International Energy Agency'),
  abbr: cue('or IEA'),
  studies: cue('studies energy use'),
  report: cue('In a 2025 report'),
  projected: cue('it projected'),
  centers: cue('data centers’ electricity use'),
  double: cue('could more than double'),
  by2030: cue('double by 2030'),
  reaching: cue('reaching around 945'),
  separate: cue('A separate study prepared'),
  share: cue('AI’s share of data-center'),
  fromRoughly: cue('from roughly five'),
  in2023: cue('in 2023'),
  to35: cue('thirty-five to fifty'),
  by2030b: cue('fifty percent by 2030'),
  those: cue('Those are projections'),
  guarantees: cue('not guarantees'),
  fifteen: cueWord('five to fifteen percent', 2),
};

const CARD = {x: 760, y: 206, w: 1070, h: 540};
const AXIS = 410; // baseline of the chart, in card coordinates

/** diagonal hatching marks a projected (not observed) value */
const hatch = (c: string) => `repeating-linear-gradient(135deg, ${c} 0 12px, rgba(255,255,255,0.55) 12px 24px)`;

export const S5Iea: React.FC = () => {
  const t = useT();
  const p1 = Math.min(prog(t, T.iea - 0.05, 0.3), 1 - prog(t, T.report - 0.3, 0.3));
  const p2 = Math.min(prog(t, T.report - 0.05, 0.3), 1 - prog(t, T.those - 0.3, 0.3));
  const pStamp = prog(t, T.those - 0.05, 0.3);

  const globe = pop(t, T.studies - 0.2, 12, 200);
  const dc = pop(t, T.report, 12, 200);
  const card = pop(t, T.projected - 0.1, 12, 200);
  const bar1 = prog(t, T.centers, 0.7);
  const bar2 = prog(t, T.double - 0.1, 1.5);
  const dbl = pop(t, T.double + 0.2, 11, 230);
  const num = pop(t, T.reaching, 11, 230);
  const stamp = pop(t, T.projected + 0.2, 10, 240);
  // chart one hands over to chart two at "AI's share"
  const c1 = 1 - prog(t, T.share - 0.25, 0.3);
  const c2 = prog(t, T.share - 0.1, 0.3);
  const colA = prog(t, T.fromRoughly, 0.8);
  const colB = prog(t, T.to35 - 0.2, 1.0);
  const stampB = pop(t, T.by2030b, 10, 240);
  const estA = pop(t, T.in2023, 11, 230);
  const seal = pop(t, T.those, 10, 240);

  const H1 = 130;
  const H2 = 280;
  const COLH = 280;
  const C2H = 190;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the IEA studies energy use around the world */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={250} at={T.iea} size={96}>
          IEA
        </TermPill>
        <At x={960} y={382} opacity={Math.min(1, pop(t, T.abbr - 0.3, 12, 210) * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 50, whiteSpace: 'nowrap'}}>International Energy Agency</div>
        </At>
        <At x={960} y={600} style={{opacity: Math.min(1, globe * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.06, globe)})`}}>
          <div style={{position: 'relative', width: 300, height: 300, borderRadius: '50%', background: C.mintSoft, border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <GlobeIcon size={200} stroke={1.7} />
          </div>
        </At>
        {[
          {x: 640, y: 560, icon: <BoltIcon size={64} stroke={2.4} />},
          {x: 1280, y: 560, icon: <ChartIcon size={64} stroke={2.4} />},
          {x: 700, y: 700, icon: <ChartIcon size={64} stroke={2.4} />},
          {x: 1220, y: 700, icon: <BoltIcon size={64} stroke={2.4} />},
        ].map((m, i) => {
          const v = pop(t, T.studies + 0.15 * i, 12, 220);
          return (
            <At key={i} x={m.x} y={m.y} opacity={Math.min(1, v * 2)} scale={Math.min(1.1, v)}>
              <div style={{width: 110, height: 110, borderRadius: 30, border: `6px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{m.icon}</div>
            </At>
          );
        })}
        <At x={960} y={835} opacity={Math.min(1, pop(t, T.studies, 12, 210) * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 40, color: C.inkSoft, whiteSpace: 'nowrap'}}>energy use around the world</div>
        </At>
      </div>

      {/* a 2025 report: data centers' electricity use could more than double by 2030 */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        {t < T.report ? <Slot x={90} y={300} w={580} h={440} at={T.iea + 4.6} /> : null}
        <At x={380} y={540} style={{opacity: Math.min(1, dc * 2), transform: `translateY(${(1 - Math.min(1, dc)) * 40}px) scale(${0.9 + 0.1 * Math.min(1.05, dc)})`}}>
          <DataCenter w={580} t={t} />
        </At>
        <At x={380} y={745} opacity={Math.min(1, dc * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>a data center needs electricity</div>
        </At>
        <At x={380} y={290} opacity={Math.min(1, dc * 2)}>
          <div style={{padding: '6px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, whiteSpace: 'nowrap'}}>{t >= T.share - 0.1 ? 'IEA 4E study · 2025' : 'IEA · 2025 report'}</div>
        </At>

        {t < T.projected - 0.1 ? (
          <Slot x={CARD.x} y={CARD.y} w={CARD.w} h={CARD.h} at={T.report + 0.4} />
        ) : (
          <Card x={CARD.x} y={CARD.y} w={CARD.w} h={CARD.h} shadow={C.mint} style={{opacity: Math.min(1, card * 2), transform: `translateX(${(1 - Math.min(1, card)) * 70}px) scale(${0.95 + 0.05 * Math.min(1.04, card)})`}}>
            {/* chart 1: electricity use of data centers, to 2030 */}
            <div style={{position: 'absolute', inset: 0, opacity: c1, display: c1 > 0.001 ? 'block' : 'none'}}>
              <div style={{position: 'absolute', left: 30, top: 22, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>data centers’ electricity use</div>
              <div style={{position: 'absolute', left: 90, top: 100, height: AXIS - 100, width: 0, borderLeft: `6px solid ${C.ink}`}} />
              <div style={{position: 'absolute', left: 90, top: AXIS, width: 590, height: 0, borderTop: `6px solid ${C.ink}`}} />
              {/* baseline */}
              <div style={{position: 'absolute', left: 150, top: AXIS - H1 * bar1, width: 190, height: H1 * bar1, background: C.white, border: `6px solid ${C.ink}`, borderBottom: 'none', boxSizing: 'border-box', borderRadius: '14px 14px 0 0'}} />
              <div style={{position: 'absolute', left: 150, top: AXIS + 12, width: 190, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 700, fontSize: 28, color: C.inkSoft}}>baseline</div>
              {/* 2030 projection */}
              <div style={{position: 'absolute', left: 430, top: AXIS - H2 * bar2, width: 190, height: H2 * bar2, background: hatch(C.mint), border: `6px dashed ${C.ink}`, borderBottom: 'none', boxSizing: 'border-box', borderRadius: '14px 14px 0 0'}} />
              <div style={{position: 'absolute', left: 430, top: AXIS + 12, width: 190, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>2030</div>
              {/* the "double" line */}
              <div style={{position: 'absolute', left: 120, top: AXIS - 2 * H1, width: 520, height: 0, borderTop: `5px dotted ${C.coral}`, opacity: Math.min(1, dbl * 2)}} />
              <div style={{position: 'absolute', left: 130, top: AXIS - 2 * H1 - 40, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, color: C.coral, whiteSpace: 'nowrap', opacity: Math.min(1, dbl * 2)}}>2× baseline</div>
              {/* the number */}
              <div style={{position: 'absolute', left: 720, top: 120, width: 320, opacity: Math.min(1, num * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, num)})`, transformOrigin: 'left top'}}>
                <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 30, color: C.inkSoft}}>around</div>
                <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 112, letterSpacing: -3, lineHeight: 1}}>945</div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>terawatt-hours</div>
                <div style={{marginTop: 10, display: 'inline-block', padding: '2px 18px 4px', borderRadius: 999, border: `4px solid ${C.ink}`, background: C.mintSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>by 2030</div>
              </div>
              {/* clearly a projection */}
              <div style={{position: 'absolute', left: 700, top: 20, transform: `rotate(-4deg) scale(${Math.min(1.1, stamp)})`, opacity: Math.min(1, stamp * 2), transformOrigin: 'left top'}}>
                <div style={{padding: '0 20px 2px', border: `6px solid ${C.coral}`, borderRadius: 14, background: C.white, color: C.coral, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, letterSpacing: 1}}>PROJECTION</div>
              </div>
              <div style={{position: 'absolute', left: 30, bottom: 18, fontFamily: FONT_UI, fontWeight: 700, fontSize: 25, color: C.inkSoft}}>“could more than double” · bar heights are illustrative</div>
            </div>

            {/* chart 2: AI's share of data-center energy use (IEA 4E study) */}
            <div style={{position: 'absolute', inset: 0, opacity: c2, display: c2 > 0.001 ? 'block' : 'none'}}>
              <div style={{position: 'absolute', left: 30, top: 22, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>AI’s share of data-center energy use</div>
              <div style={{position: 'absolute', left: 90, top: 214, height: AXIS - 214, width: 0, borderLeft: `6px solid ${C.ink}`}} />
              <div style={{position: 'absolute', left: 90, top: AXIS, width: 900, height: 0, borderTop: `6px solid ${C.ink}`}} />
              {[
                {x: 230, label: '2023', kind: 'est', lo: 0.05, hi: 0.15, k: colA},
                {x: 640, label: '2030', kind: 'proj', lo: 0.35, hi: 0.5, k: colB},
              ].map((col) => (
                <React.Fragment key={col.label}>
                  <div style={{position: 'absolute', left: col.x, top: AXIS - C2H, width: 200, height: C2H, background: col.k > 0.05 ? C.grayLight : 'transparent', border: `6px ${col.kind === 'proj' ? 'dashed' : 'solid'} ${col.k > 0.05 ? C.ink : C.gray}`, boxSizing: 'border-box', borderRadius: 14, opacity: Math.max(0.45, Math.min(1, col.k * 3))}} />
                  <div style={{position: 'absolute', left: col.x + 6, top: AXIS - 6 - C2H * col.lo * col.k, width: 188, height: C2H * col.lo * col.k, background: C.mint, borderTop: `5px solid ${C.ink}`, boxSizing: 'border-box'}} />
                  <div style={{position: 'absolute', left: col.x + 6, top: AXIS - 6 - C2H * col.hi * col.k, width: 188, height: C2H * (col.hi - col.lo) * col.k, background: hatch(C.mint), borderTop: `5px ${col.kind === 'proj' ? 'dashed' : 'solid'} ${C.ink}`, boxSizing: 'border-box'}} />
                  <div style={{position: 'absolute', left: col.x, top: AXIS + 12, width: 200, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>{col.label}</div>
                </React.Fragment>
              ))}
              {/* labels sit above their own column, centred on it, never over the other column or the card edge */}
              <div style={{position: 'absolute', left: 230 + 100 - 200, top: 86, width: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, opacity: Math.min(1, estA * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.08, estA)})`}}>
                <div style={{padding: '0 18px 2px', border: `5px solid ${C.ink}`, borderRadius: 14, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>estimate</div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>roughly 5–15%</div>
              </div>
              <div style={{position: 'absolute', left: 640 + 100 - 200, top: 86, width: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, opacity: Math.min(1, stampB * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.08, stampB)})`}}>
                <div style={{padding: '0 18px 2px', border: `5px solid ${C.coral}`, borderRadius: 14, background: C.white, color: C.coral, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, letterSpacing: 1}}>PROJECTION</div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>35–50%</div>
              </div>
              <div style={{position: 'absolute', left: 30, bottom: 18, fontFamily: FONT_UI, fontWeight: 700, fontSize: 25, color: C.inkSoft}}>hatched = AI’s share · bar heights are illustrative</div>
            </div>
          </Card>
        )}
        {t >= T.share - 0.1 ? (
          <SourceNote x={1255} y={822} at={T.share - 0.1} w={1150} source="Data Centre Energy Use: Critical Review of Models and Results">
            IEA 4E · Kamiya &amp; Coroamă (2025)
          </SourceNote>
        ) : null}
      </div>

      {/* those are projections, not guarantees */}
      <div style={{position: 'absolute', inset: 0, opacity: pStamp, display: pStamp > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={430} style={{opacity: Math.min(1, seal * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, seal)}) rotate(-4deg)`}}>
          <div style={{padding: '10px 70px 16px', border: `10px solid ${C.coral}`, borderRadius: 30, background: C.white, color: C.coral, fontFamily: FONT_UI, fontWeight: 800, fontSize: 150, letterSpacing: 2, whiteSpace: 'nowrap'}}>PROJECTIONS</div>
        </At>
        <At x={960} y={660} style={enter(t, T.guarantees, {dy: 30, s: 0.85})}>
          <div style={{display: 'flex', alignItems: 'center', gap: 22, fontFamily: FONT_UI, fontWeight: 800, fontSize: 80, whiteSpace: 'nowrap'}}>
            <div style={{width: 96, height: 96, borderRadius: '50%', background: C.coral, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <XIcon size={60} stroke={5} />
            </div>
            not guarantees
          </div>
        </At>
      </div>
    </div>
  );
};
