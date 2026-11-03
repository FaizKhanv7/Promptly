import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, XIcon} from '../../lib/ui';
import {cue} from '../cues';
import {DialBlock, MiniCar} from '../art';
import {BoltIcon, ChipIcon, CloudIcon, QuestionIcon} from '../icons';
import {Slot, Tag, TermPill} from '../../future/parts';

const T = {
  elec: cue('Electricity use also affects'),
  carbon: cue('carbon footprint'),
  gas: cue('greenhouse gas emissions'),
  power: cue('with the power used'),
  trainRun: cue('to train and run it'),
  study: cue('In a 2019 study'),
  researchers: cue('researchers estimated'),
  trans: cue('a large Transformer'),
  search: cue('an extensive search'),
  best: cue('for the best design'),
  produced: cue('produced emissions'),
  five: cue('roughly five average cars'),
  lifetimes: cue('over their lifetimes'),
  that: cue('That was one particularly'),
  demanding: cue('particularly demanding experiment'),
  notFoot: cue('not the footprint of every'),
  every: cue('every AI model'),
};

const Puffs: React.FC<{t: number; x: number; y: number; at: number}> = ({t, x, y, at}) => (
  <>
    {[0, 1, 2, 3, 4].map((i) => {
      const k = (((t - at) * 0.45 + i * 0.2) % 1 + 1) % 1;
      return (
        <div key={i} style={{position: 'absolute', left: x + (i - 2) * 46 + Math.sin(k * 6 + i) * 10, top: y - k * 100, width: 52 + k * 30, height: 52 + k * 30, marginLeft: -(26 + k * 15), borderRadius: '50%', background: C.grayLight, border: `4px solid ${C.ink}`, opacity: t < at ? 0 : 1 - k * 0.85, boxSizing: 'border-box'}} />
      );
    })}
  </>
);

export const S3Carbon: React.FC = () => {
  const t = useT();
  const pA = 1 - prog(t, T.study - 0.32, 0.3);
  const pB = Math.min(prog(t, T.study - 0.05, 0.3), 1 - prog(t, T.that - 0.32, 0.3));
  const pC = prog(t, T.that - 0.05, 0.3);

  /* ---- A: electricity -> training and running -> greenhouse gas emissions ---- */
  const el = pop(t, T.elec, 12, 200);
  const em = pop(t, T.gas - 0.05, 12, 200);
  const pw = pop(t, T.power - 0.05, 12, 200);
  const tr = pop(t, T.trainRun - 0.05, 12, 200);
  const a1 = prog(t, T.trainRun, 0.5);
  const a2 = prog(t, T.trainRun + 0.4, 0.5);

  /* ---- B: the 2019 study ---- */
  const sd = pop(t, T.study - 0.05, 12, 200);
  const trf = pop(t, T.trans - 0.05, 12, 200);
  const srch = pop(t, T.search - 0.05, 12, 200);
  const prod = pop(t, T.produced - 0.05, 12, 200);
  const est = pop(t, T.five + 0.4, 11, 230);
  const carN = (i: number) => pop(t, T.five + 0.14 * i, 12, 230);
  const life = prog(t, T.lifetimes - 0.1, 1.2);
  const scan = Math.floor(((t - T.search) * 5) % 12);

  /* ---- C: one demanding experiment, not every model ---- */
  const one = pop(t, T.demanding - 0.1, 12, 210);
  const many = pop(t, T.notFoot - 0.1, 12, 210);
  const neq = pop(t, T.every - 0.5, 10, 240);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* A */}
      <div style={{position: 'absolute', inset: 0, opacity: pA, display: pA > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.carbon} size={62}>
          Carbon footprint
        </TermPill>
        <Card x={90} y={290} w={460} h={450} shadow={'#FFE98A'} style={{opacity: Math.min(1, el * 2), transform: `translateX(${(1 - Math.min(1, el)) * -70}px) scale(${0.94 + 0.06 * Math.min(1.04, el)})`}}>
          <div style={{position: 'absolute', left: 28, top: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>electricity use</div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 110, display: 'flex', justifyContent: 'center'}}>
            <div style={{width: 210, height: 210, borderRadius: '50%', background: '#FFF1B8', border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <BoltIcon size={130} stroke={2} />
            </div>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 28, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 700, fontSize: 30, color: C.inkSoft, opacity: Math.min(1, pw * 2)}}>the power used</div>
        </Card>
        <At x={612} y={515} opacity={a1} style={{transform: `scaleX(${0.4 + 0.6 * a1})`}}>
          <ArrowIcon size={70} stroke={3.8} />
        </At>
        {t < T.trainRun - 0.05 ? (
          <Slot x={670} y={290} w={470} h={450} at={T.elec + 0.4} />
        ) : (
          <Card x={670} y={290} w={470} h={450} style={{opacity: Math.min(1, tr * 2), transform: `scale(${0.92 + 0.08 * Math.min(1.04, tr)})`}}>
            <div style={{position: 'absolute', left: 28, top: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>train and run</div>
            <div style={{position: 'absolute', left: 38, top: 110, display: 'grid', gridTemplateColumns: 'repeat(3, 120px)', gap: 16}}>
              {Array.from({length: 6}).map((_, i) => (
                <div key={i} style={{height: 104, borderRadius: 22, border: `5px solid ${C.ink}`, background: (Math.floor(t * 3) + i) % 3 === 0 ? C.mint : C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <ChipIcon size={58} stroke={2.2} />
                </div>
              ))}
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 28, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 700, fontSize: 30, color: C.inkSoft}}>using electricity</div>
          </Card>
        )}
        <At x={1195} y={515} opacity={a2} style={{transform: `scaleX(${0.4 + 0.6 * a2})`}}>
          <ArrowIcon size={70} stroke={3.8} />
        </At>
        {t < T.gas - 0.05 ? (
          <Slot x={1250} y={290} w={580} h={450} at={T.elec + 0.6} />
        ) : (
          <Card x={1250} y={290} w={580} h={450} shadow={C.coral} style={{opacity: Math.min(1, em * 2), transform: `translateX(${(1 - Math.min(1, em)) * 70}px) scale(${0.94 + 0.06 * Math.min(1.04, em)})`}}>
            <div style={{position: 'absolute', left: 28, top: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, whiteSpace: 'nowrap'}}>greenhouse gas emissions</div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', justifyContent: 'center'}}>
              <CloudIcon size={230} stroke={1.5} />
            </div>
            <Puffs t={t} x={290} y={215} at={T.gas} />
          </Card>
        )}
        <Tag at={T.carbon + 0.2} x={960} y={820} size={36} bg={C.mintSoft}>
          the emissions associated with the power used
        </Tag>
      </div>

      {/* B: the 2019 estimate: one demanding experiment */}
      <div style={{position: 'absolute', inset: 0, opacity: pB, display: pB > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={205} style={{opacity: Math.min(1, sd * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.05, sd)})`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
            <div style={{padding: '8px 40px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 62, letterSpacing: -1}}>A 2019 study</div>
            <div style={{padding: '4px 24px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>researchers’ estimate</div>
          </div>
        </At>
        {t < T.trans - 0.05 ? (
          <Slot x={90} y={280} w={800} h={470} at={T.study + 0.3} />
        ) : (
          <Card x={90} y={280} w={800} h={470} style={{opacity: Math.min(1, trf * 2), transform: `translateX(${(1 - Math.min(1, trf)) * -70}px) scale(${0.94 + 0.06 * Math.min(1.04, trf)})`}}>
            <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>training a large Transformer</div>
            {/* the search across designs */}
            <div style={{position: 'absolute', left: 36, top: 92, display: 'grid', gridTemplateColumns: 'repeat(4, 118px)', gap: 14, opacity: Math.min(1, srch * 2)}}>
              {Array.from({length: 12}).map((_, i) => (
                <div key={i} style={{height: 92, borderRadius: 18, border: `5px solid ${C.ink}`, background: i === scan && t < T.best + 1.6 ? C.mint : C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
                  <DialBlock w={86} h={56} cols={3} rows={2} t={t + i} spin={false} fill={C.mintSoft} />
                </div>
              ))}
            </div>
            <div style={{position: 'absolute', left: 36, bottom: 24, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, opacity: Math.min(1, srch * 2)}}>
              <QuestionIcon size={44} stroke={2.6} />
              an extensive search for the best design
            </div>
          </Card>
        )}
        <At x={965} y={515} opacity={Math.min(1, prod * 2)}>
          <ArrowIcon size={70} stroke={3.8} />
        </At>
        {t < T.produced - 0.05 ? (
          <Slot x={1030} y={280} w={800} h={470} at={T.study + 0.5} />
        ) : (
          <Card x={1030} y={280} w={800} h={470} shadow={C.coral} style={{opacity: Math.min(1, prod * 2), transform: `translateX(${(1 - Math.min(1, prod)) * 70}px) scale(${0.94 + 0.06 * Math.min(1.04, prod)})`}}>
            <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>emissions comparable to roughly</div>
            <div style={{position: 'absolute', left: 30, top: 100, display: 'flex', gap: 8}}>
              {[0, 1, 2, 3, 4].map((i) => {
                const v = carN(i);
                return (
                  <div key={i} style={{opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.8 + 0.2 * Math.min(1.08, v)})`}}>
                    <MiniCar w={142} />
                  </div>
                );
              })}
            </div>
            <div style={{position: 'absolute', left: 36, top: 250, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 118, lineHeight: 1, letterSpacing: -3, opacity: Math.min(1, carN(0) * 2)}}>5</div>
            <div style={{position: 'absolute', left: 150, top: 268, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, lineHeight: 1.12, opacity: Math.min(1, carN(0) * 2)}}>
              average cars
            </div>
            {/* over their lifetimes */}
            <div style={{position: 'absolute', left: 36, right: 36, top: 384}}>
              <div style={{height: 22, borderRadius: 11, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, overflow: 'hidden'}}>
                <div style={{width: `${life * 100}%`, height: '100%', background: C.mint}} />
              </div>
              <div style={{marginTop: 4, fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, opacity: Math.min(1, life * 2)}}>over their lifetimes</div>
            </div>
            <div style={{position: 'absolute', right: 26, top: 252, opacity: Math.min(1, est * 2), transform: `rotate(-4deg) scale(${Math.min(1.1, est)})`, transformOrigin: 'right top'}}>
              <div style={{padding: '0 22px 2px', border: `6px solid ${C.ink}`, borderRadius: 14, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>estimate</div>
            </div>
          </Card>
        )}
      </div>

      {/* C: one particularly demanding experiment, not the footprint of every model */}
      <div style={{position: 'absolute', inset: 0, opacity: pC, display: pC > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={215} style={enter(t, T.that, {dy: -30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 56, whiteSpace: 'nowrap'}}>one particularly demanding experiment</div>
        </At>
        <Card x={90} y={290} w={620} h={480} shadow={C.coral} style={{opacity: Math.min(1, one * 2), transform: `translateX(${(1 - Math.min(1, one)) * -70}px) scale(${0.94 + 0.06 * Math.min(1.04, one)})`}}>
          <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>this experiment</div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 110, display: 'flex', justifyContent: 'center'}}>
            <div style={{width: 200, height: 200, borderRadius: 44, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `10px 10px 0 ${C.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <ChipIcon size={120} stroke={1.9} />
            </div>
          </div>
          <div style={{position: 'absolute', left: 30, bottom: 26, display: 'flex', gap: 4}}>
            {[0, 1, 2, 3, 4].map((i) => (
              <MiniCar key={i} w={104} />
            ))}
          </div>
        </Card>
        <At x={810} y={530} opacity={Math.min(1, neq * 2)} scale={Math.min(1.1, neq)}>
          <div style={{width: 100, height: 100, borderRadius: '50%', background: C.white, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 70, lineHeight: 1}}>≠</div>
        </At>
        {t < T.notFoot - 0.1 ? (
          <Slot x={910} y={290} w={920} h={480} at={T.that + 0.5} />
        ) : (
          <Card x={910} y={290} w={920} h={480} shadow={C.grayLight} style={{opacity: Math.min(1, many * 2), transform: `translateX(${(1 - Math.min(1, many)) * 70}px) scale(${0.94 + 0.06 * Math.min(1.04, many)})`}}>
            <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>the footprint of every AI model</div>
            <div style={{position: 'absolute', left: 40, top: 100, display: 'grid', gridTemplateColumns: 'repeat(6, 124px)', gap: 16}}>
              {Array.from({length: 12}).map((_, i) => (
                <div key={i} style={{height: 110, borderRadius: 24, border: `5px dashed ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, many * 2)}}>
                  <QuestionIcon size={58} stroke={2.6} color={C.gray} />
                </div>
              ))}
            </div>
            <div style={{position: 'absolute', left: 30, bottom: 26, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>
              <div style={{width: 64, height: 64, borderRadius: '50%', background: C.coral, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <XIcon size={38} stroke={4.6} />
              </div>
              not every model has this footprint
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
