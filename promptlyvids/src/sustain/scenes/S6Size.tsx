import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, PencilIcon} from '../../lib/ui';
import {cue} from '../cues';
import {DialBlock} from '../art';
import {BoltIcon, ChipIcon, ServerIcon} from '../icons';
import {Slot, TermPill} from '../../future/parts';

const T = {
  size: cue('The size of a model'),
  params: cue('Parameters are adjustable'),
  values: cue('adjustable values'),
  learns: cue('the model learns during'),
  larger: cue('A larger model generally'),
  compute: cue('more computation'),
  trainRun: cue('to train and run', 2),
  design: cue('on its design'),
  hardware: cue('hardware, and task'),
  simple: cue('For a simple job'),
  small: cue('a smaller model'),
  enough: cue('may be enough'),
};

const SM = {x: 520, y: 270, w: 540, h: 470};
const LG = {x: 1100, y: 270, w: 730, h: 470};

export const S6Size: React.FC = () => {
  const t = useT();
  const pP = Math.min(prog(t, T.size - 0.05, 0.3), 1 - prog(t, T.larger - 0.3, 0.3));
  const pL = prog(t, T.larger - 0.05, 0.3);

  /* parameters */
  const blk = pop(t, T.params - 0.05, 12, 200);
  const adj = pop(t, T.values, 11, 230);
  const lrn = pop(t, T.learns - 0.1, 11, 230);

  /* small vs large */
  const sm = pop(t, T.larger + 0.1, 12, 200);
  const lg = pop(t, T.larger - 0.05, 12, 200);
  const barL = prog(t, T.compute - 0.2, 1.4);
  const barS = prog(t, T.compute + 0.3, 0.9);
  const tr = pop(t, T.trainRun, 11, 230);
  const f1 = pop(t, T.design - 0.3, 11, 230);
  const f2 = pop(t, T.hardware - 0.3, 11, 230);
  const f3 = pop(t, T.hardware + 0.3, 11, 230);

  /* a simple job: the smaller model is enough */
  const task = pop(t, T.simple - 0.05, 12, 210);
  const arrow = prog(t, T.small - 0.1, 0.6);
  const ok = pop(t, T.enough - 0.1, 11, 230);
  const dim = prog(t, T.small, 0.6);
  const sel = t >= T.small;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* parameters: adjustable values learned during training */}
      <div style={{position: 'absolute', inset: 0, opacity: pP, display: pP > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.size} size={64}>
          Model size
        </TermPill>
        {t < T.params - 0.05 ? (
          <Slot x={380} y={290} w={1160} h={470} at={T.size + 0.4} />
        ) : (
          <Card x={380} y={290} w={1160} h={470} shadow={C.mint} style={{opacity: Math.min(1, blk * 2), transform: `scale(${0.94 + 0.06 * Math.min(1.04, blk)})`}}>
            <div style={{position: 'absolute', left: 30, top: 20, fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>parameters</div>
            <div style={{position: 'absolute', left: 60, top: 100}}>
              <DialBlock w={1030} h={290} cols={9} rows={3} t={t} spin={t >= T.values} />
            </div>
            <div style={{position: 'absolute', left: 36, right: 36, bottom: 24, display: 'flex', gap: 24, justifyContent: 'center'}}>
              <div style={{padding: '4px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, opacity: Math.min(1, adj * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.08, adj)})`}}>adjustable values</div>
              <div style={{padding: '4px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, opacity: Math.min(1, lrn * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.08, lrn)})`}}>learned during training</div>
            </div>
          </Card>
        )}
      </div>

      {/* a larger model: more computation, depending on design, hardware and task; a simple job needs less */}
      <div style={{position: 'absolute', inset: 0, opacity: pL, display: pL > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.larger} size={64}>
          Model size
        </TermPill>

        {/* the simple task */}
        {t < T.simple - 0.05 ? (
          <Slot x={90} y={300} w={390} h={380} at={T.larger + 0.6} />
        ) : (
          <Card x={90} y={300} w={390} h={380} shadow={C.mint} style={{opacity: Math.min(1, task * 2), transform: `translateX(${(1 - Math.min(1, task)) * -70}px) scale(${0.94 + 0.06 * Math.min(1.04, task)})`}}>
            <div style={{position: 'absolute', left: 26, top: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>a simple job</div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 96, display: 'flex', justifyContent: 'center'}}>
              <div style={{width: 130, height: 130, borderRadius: 36, background: C.mintSoft, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <PencilIcon size={78} stroke={2.1} />
              </div>
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, lineHeight: 1.1}}>
              fix a typo
              <div style={{fontSize: 27, fontWeight: 700, color: C.inkSoft, marginTop: 8}}>an example</div>
            </div>
          </Card>
        )}
        <At x={500} y={510} opacity={arrow} style={{transform: `scaleX(${0.4 + 0.6 * arrow})`}}>
          <ArrowIcon size={60} stroke={3.8} />
        </At>

        {/* the smaller model */}
        {t < T.larger + 0.1 ? (
          <Slot x={SM.x + 40} y={SM.y + 30} w={SM.w - 70} h={SM.h - 30} at={T.larger} />
        ) : (
          <Card x={SM.x + 40} y={SM.y + 30} w={SM.w - 70} h={SM.h - 30} shadow={sel ? C.mint : C.grayLight} style={{opacity: Math.min(1, sm * 2), transform: `scale(${0.92 + 0.08 * Math.min(1.04, sm)})`}}>
            <div style={{position: 'absolute', left: 26, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>smaller model</div>
            <div style={{position: 'absolute', left: 36, top: 76}}>
              <DialBlock w={390} h={150} cols={4} rows={2} t={t} spin={false} fill={C.mintSoft} />
            </div>
            <div style={{position: 'absolute', left: 30, right: 30, top: 262}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, marginBottom: 6}}>
                <ChipIcon size={34} stroke={2.2} />
                computation
              </div>
              <div style={{height: 34, borderRadius: 17, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, overflow: 'hidden'}}>
                <div style={{width: `${30 * barS}%`, height: '100%', background: C.mint}} />
              </div>
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 20, display: 'flex', justifyContent: 'center', opacity: Math.min(1, ok * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, ok)})`}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '6px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>
                <CheckIcon size={40} stroke={4.4} />
                may be enough
              </div>
            </div>
          </Card>
        )}

        {/* the larger model */}
        {t < T.larger - 0.05 ? null : (
          <Card x={LG.x + 30} y={LG.y + 30} w={LG.w - 30} h={LG.h - 30} shadow={C.grayLight} style={{opacity: Math.min(1, lg * 2) * (1 - 0.5 * dim), transform: `scale(${0.92 + 0.08 * Math.min(1.04, lg)})`}}>
            <div style={{position: 'absolute', left: 26, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>larger model</div>
            <div style={{position: 'absolute', left: 36, top: 76}}>
              <DialBlock w={620} h={150} cols={10} rows={3} t={t} spin={false} fill={C.mintSoft} />
            </div>
            <div style={{position: 'absolute', left: 30, right: 30, top: 262}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, marginBottom: 6, whiteSpace: 'nowrap'}}>
                <BoltIcon size={34} stroke={2.4} />
                more computation to
                <span style={{background: C.mint, borderRadius: 10, padding: '0 10px', opacity: Math.min(1, tr * 2 + 0.3)}}>train and run</span>
              </div>
              <div style={{height: 34, borderRadius: 17, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, overflow: 'hidden'}}>
                <div style={{width: `${92 * barL}%`, height: '100%', background: C.coral}} />
              </div>
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 20, display: 'flex', justifyContent: 'center', opacity: Math.min(1, dim * 2)}}>
              <div style={{padding: '4px 24px', borderRadius: 999, border: `4px dashed ${C.gray}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, color: C.inkSoft}}>more than this job needs</div>
            </div>
          </Card>
        )}

        {/* the exact cost also depends on... */}
        <div style={{position: 'absolute', left: 520, right: 90, top: 770, display: 'flex', gap: 18, justifyContent: 'center', alignItems: 'center'}}>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 30, color: C.inkSoft, opacity: Math.min(1, f1 * 2)}}>exact cost also depends on</div>
          {[
            {label: 'design', v: f1, icon: <ChipIcon size={34} stroke={2.2} />},
            {label: 'hardware', v: f2, icon: <ServerIcon size={34} stroke={2.2} />},
            {label: 'task', v: f3, icon: <PencilIcon size={34} stroke={2.2} />},
          ].map((x) => (
            <div key={x.label} style={{opacity: Math.min(1, x.v * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, x.v)})`}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '4px 22px', borderRadius: 999, border: `4px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
                {x.icon}
                {x.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
