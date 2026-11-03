import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At} from '../../lib/ui';
import {cue} from '../cues';
import {DataCenter} from '../art';
import {BoltIcon, CloudIcon, PinIcon, QuestionIcon, SnowIcon} from '../icons';
import {Slot, TermPill} from '../../future/parts';

const T = {
  where: cue('Where does this computing'),
  happen: cue('computing happen'),
  often: cue('Often in a data center'),
  data: cue('a data center'),
  real: cue('a real building'),
  servers: cue('filled with servers'),
  power: cue('that need power'),
  cooling: cue('and cooling'),
  cloud: cue('The “cloud” has'),
  physical: cue('a physical address'),
};

export const S4Center: React.FC = () => {
  const t = useT();
  const p0 = 1 - prog(t, T.often - 0.3, 0.3);
  const p1 = Math.min(prog(t, T.often - 0.05, 0.3), 1 - prog(t, T.cloud - 0.3, 0.3));
  const p2 = prog(t, T.cloud - 0.05, 0.3);

  const cl = pop(t, T.where - 0.05, 12, 200);
  const q = (k: number) => pop(t, T.where + 0.3 + 0.2 * k, 11, 230);
  const dc = pop(t, T.data - 0.1, 12, 190);
  const real = pop(t, T.real, 11, 230);
  const srv = pop(t, T.servers, 11, 230);
  const pw = pop(t, T.power, 11, 230);
  const cool = pop(t, T.cooling, 11, 230);

  const cloudIn = pop(t, T.cloud, 12, 200);
  const pin = pop(t, T.physical - 0.3, 10, 220);
  const addr = pop(t, T.physical, 11, 230);
  const drop = prog(t, T.physical - 0.4, 0.5);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* where does this computing happen? */}
      <div style={{position: 'absolute', inset: 0, opacity: p0, display: p0 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={250} style={enter(t, T.where, {dy: -30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 70, whiteSpace: 'nowrap'}}>Where does this computing happen?</div>
        </At>
        <At x={960} y={560} style={{opacity: Math.min(1, cl * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, cl)})`}}>
          <div style={{position: 'relative', width: 420, height: 300}}>
            <div style={{position: 'absolute', left: 0, top: 0, opacity: 0.95}}>
              <CloudIcon size={420} stroke={1.3} />
            </div>
            <div style={{position: 'absolute', left: 150, top: 80, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 130, lineHeight: 1}}>?</div>
          </div>
        </At>
        {[
          {x: 560, y: 470},
          {x: 1360, y: 470},
          {x: 640, y: 700},
          {x: 1280, y: 700},
        ].map((p, i) => (
          <At key={i} x={p.x} y={p.y} opacity={Math.min(1, q(i) * 2)} scale={Math.min(1.1, q(i))}>
            <div style={{width: 96, height: 96, borderRadius: '50%', background: C.white, border: `6px dashed ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <QuestionIcon size={52} stroke={3} />
            </div>
          </At>
        ))}
      </div>

      {/* a data center: a real building, filled with servers that need power and cooling */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.data} size={62}>
          Data center
        </TermPill>
        {t < T.data - 0.1 ? <Slot x={430} y={290} w={1060} h={470} at={T.often} /> : null}
        <At x={960} y={515} style={{opacity: Math.min(1, dc * 2), transform: `translateY(${(1 - Math.min(1, dc)) * 60}px) scale(${0.92 + 0.08 * Math.min(1.05, dc)})`}}>
          <DataCenter w={900} t={t} power={t >= T.power} />
        </At>
        <At x={640} y={310} opacity={Math.min(1, real * 2)} scale={Math.min(1.05, real)} rotate={-3}>
          <div style={{padding: '4px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>a real building</div>
        </At>
        <At x={480} y={850} opacity={Math.min(1, srv * 2)} scale={Math.min(1.05, srv)}>
          <div style={{padding: '4px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mintSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, whiteSpace: 'nowrap'}}>filled with servers</div>
        </At>
        <At x={1210} y={330} opacity={Math.min(1, pw * 2)} scale={Math.min(1.08, pw)}>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '4px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: '#FFF1B8', fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <BoltIcon size={46} stroke={2.4} />
            power
          </div>
        </At>
        <At x={1500} y={750} opacity={Math.min(1, cool * 2)} scale={Math.min(1.08, cool)}>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '4px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mintSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <SnowIcon size={46} stroke={2.4} />
            cooling
          </div>
        </At>
        {/* air moving through to cool the racks */}
        {[0, 1, 2].map((i) => {
          const k = (((t - T.cooling) * 0.8 + i * 0.33) % 1 + 1) % 1;
          return (
            <div key={i} style={{position: 'absolute', left: 1180 + k * 120, top: 655 + i * 36, width: 70, height: 0, borderTop: `6px solid ${C.mintDeep}`, borderRadius: 3, opacity: t < T.cooling ? 0 : 1 - k}} />
          );
        })}
      </div>

      {/* the "cloud" has a physical address */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        <At x={380} y={470} style={{opacity: Math.min(1, cloudIn * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, cloudIn)})`}}>
          <div style={{position: 'relative'}}>
            <div style={{opacity: 1 - 0.45 * drop}}>
              <CloudIcon size={300} stroke={1.5} />
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 128, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 48}}>“cloud”</div>
          </div>
        </At>
        <At x={380} y={700} opacity={Math.min(1, cloudIn * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 34, color: C.inkSoft}}>sounds like it’s nowhere…</div>
        </At>
        <At x={760} y={540} opacity={drop} style={{transform: `scaleX(${0.4 + 0.6 * drop})`}}>
          <ArrowIcon size={86} stroke={3.8} />
        </At>
        <At x={1310} y={600} style={{opacity: Math.min(1, cloudIn * 2)}}>
          <DataCenter w={700} t={t} power />
        </At>
        <At x={1310} y={330 + (1 - Math.min(1, pin)) * -140} style={{opacity: Math.min(1, pin * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, pin)})`}}>
          <PinIcon size={170} stroke={2} />
        </At>
        <At x={1310} y={800} opacity={Math.min(1, addr * 2)} scale={Math.min(1.06, addr)}>
          <div style={{padding: '6px 34px', borderRadius: 999, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `8px 8px 0 ${C.ink}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 48, whiteSpace: 'nowrap'}}>a physical address</div>
        </At>
      </div>
    </div>
  );
};
