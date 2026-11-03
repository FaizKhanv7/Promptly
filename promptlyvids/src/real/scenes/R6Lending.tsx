import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, DocIcon, FlagIcon, GearIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BankIcon, QuestionIcon, ScaleIcon} from '../icons';

const T = {
  finance: cue('In finance'),
  lending: cue('algorithmic lending'),
  models: cue('uses models'),
  evaluate: cue('help evaluate'),
  credit: cue('credit applications'),
  decision: cue('A computer’s decision'),
  fair: cue('automatically fair'),
  selfExp: cue('self-explanatory'),
  us: cue('In the United States'),
  complex: cue('complex AI models'),
  give: cue('have to give'),
  specific: cue('specific, accurate reasons'),
  accurate: cue('accurate reasons'),
  deny: cue('deny credit'),
  denied: cueEnd('deny credit'),
};

const APP_ROWS = ['income', 'debts', 'credit history', 'payments'];

export const R6Lending: React.FC = () => {
  const t = useT();
  const pa = Math.min(prog(t, T.finance - 0.05, 0.3), 1);
  const blackBox = t >= T.decision - 0.05 && t < T.us - 0.1;
  const bb = pop(t, T.decision, 12, 200);
  const evalOn = pop(t, T.evaluate, 12, 200);
  const fair = pop(t, T.fair - 0.05, 11, 220);
  const sx = pop(t, T.selfExp - 0.05, 11, 220);
  const cx = pop(t, T.complex, 11, 220);
  const usOn = pop(t, T.us, 12, 210);
  const denyOn = pop(t, T.deny, 11, 230);
  const r1 = pop(t, T.specific, 12, 210);
  const r2 = pop(t, T.accurate, 12, 210);
  const rl = pop(t, T.give, 12, 210);
  const arrow1 = prog(t, T.credit + 0.3, 0.5);
  const arrow2 = prog(t, T.decision + 0.3, 0.5);
  const notice = t >= T.us - 0.1;
  const slot = pop(t, T.evaluate + 0.2, 13, 190);
  const tilt = Math.sin(Math.min(1, fair) * Math.PI * 1.5) * 12;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: pa}}>
      {/* opener: finance */}
      <At x={960} y={500} style={{...enter(t, T.finance, {dy: 40, s: 0.7}), opacity: Math.min(1, pop(t, T.finance, 12, 200) * 2) * (1 - prog(t, T.lending - 0.25, 0.25))}}>
        <div style={{width: 300, height: 300, borderRadius: 64, border: `8px solid ${C.ink}`, background: C.white, boxShadow: `16px 16px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <BankIcon size={190} stroke={1.8} />
        </div>
      </At>

      {/* title pill */}
      <At x={960} y={205} style={enter(t, T.lending, {dy: -30, s: 0.9})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '8px 44px 12px 30px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 68, letterSpacing: -1, whiteSpace: 'nowrap'}}>
          <BankIcon size={72} stroke={2} />
          Algorithmic lending
        </div>
      </At>
      <At x={400} y={205} style={enter(t, T.finance, {dx: -60, s: 0.8})}>
        <Sticker size={34} bg={C.white}>
          finance
        </Sticker>
      </At>

      {/* the credit application */}
      <Card x={90} y={300} w={470} h={520} style={enter(t, T.credit - 0.05, {dx: -80, s: 0.94})}>
        <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>
          <DocIcon size={48} stroke={2.3} />
          Credit application
        </div>
        {APP_ROWS.map((r, i) => {
          const v = pop(t, T.credit + 0.15 + i * 0.12, 12, 210);
          return (
            <div key={r} style={{position: 'absolute', left: 26, right: 26, top: 116 + i * 98, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * -40}px)`}}>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, color: C.inkSoft, marginBottom: 8}}>{r}</div>
              <div style={{height: 28, borderRadius: 14, background: C.grayLight, width: `${[78, 54, 66, 88][i]}%`}} />
            </div>
          );
        })}
      </Card>

      <At x={610} y={560} opacity={arrow1} style={{transform: `scaleX(${0.4 + 0.6 * arrow1})`}}>
        <ArrowIcon size={84} stroke={3.4} />
      </At>

      {/* the model: a mint worker, then an opaque box, then a complex model again */}
      <At x={810} y={540} style={{...enter(t, T.models, {dy: 40, s: 0.75})}}>
        <div style={{position: 'relative', width: 300, height: 300, borderRadius: 48, border: `7px solid ${C.ink}`, background: blackBox ? C.ink : C.mint, boxShadow: `14px 14px 0 ${blackBox ? C.mint : C.ink}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
          {blackBox ? (
            <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 190, lineHeight: 0.9, color: C.white, transform: `scale(${0.6 + 0.4 * Math.min(1.08, bb)})`}}>?</div>
          ) : (
            <div style={{transform: `rotate(${evalOn > 0 ? (t - T.evaluate) * 90 : 0}deg)`}}>
              <GearIcon size={130} stroke={2} />
            </div>
          )}
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, color: blackBox ? C.white : C.ink}}>model</div>
        </div>
      </At>
      <At x={810} y={744} opacity={Math.min(1, cx * 2)} scale={Math.min(1.05, cx)}>
        <Sticker size={30} bg={C.white}>
          complex AI model
        </Sticker>
      </At>
      {/* not automatically fair / not self-explanatory */}
      <At x={810} y={744} opacity={blackBox ? 1 : 0}>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>
          <div style={{opacity: Math.min(1, fair * 2), transform: `scale(${Math.min(1.05, fair)})`}}>
            <Sticker size={30} bg={C.coralSoft}>
              <div style={{transform: `rotate(${tilt}deg)`, display: 'flex'}}>
                <ScaleIcon size={38} stroke={2.4} />
              </div>
              not automatically fair
            </Sticker>
          </div>
          <div style={{opacity: Math.min(1, sx * 2), transform: `scale(${Math.min(1.05, sx)})`}}>
            <Sticker size={30} bg={C.coralSoft}>
              <QuestionIcon size={38} stroke={2.4} />
              not self-explanatory
            </Sticker>
          </div>
        </div>
      </At>

      <At x={1010} y={560} opacity={arrow2} style={{transform: `scaleX(${0.4 + 0.6 * arrow2})`}}>
        <ArrowIcon size={84} stroke={3.4} />
      </At>

      {/* the decision: empty at first, then a notice that gives reasons */}
      {t < T.decision ? (
        <div style={{position: 'absolute', left: 1070, top: 300, width: 760, height: 520, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.6, slot), transform: `scale(${0.94 + 0.06 * Math.min(1, slot)})`}} />
      ) : (
        <Card x={1070} y={300} w={760} h={520} style={enter(t, T.decision - 0.05, {dx: 80, s: 0.94})}>
          <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: notice ? C.mintSoft : C.grayLight, display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <DocIcon size={48} stroke={2.3} />
            {notice ? 'Decision notice' : 'Decision'}
            {notice ? (
              <div style={{marginLeft: 'auto', opacity: Math.min(1, usOn * 2), transform: `scale(${Math.min(1.05, usOn)})`, transformOrigin: 'right center'}}>
                <Sticker size={28} bg={C.white}>
                  <FlagIcon size={30} stroke={2.4} />
                  United States
                </Sticker>
              </div>
            ) : null}
          </div>
          {/* before the narrator talks about reasons the notice has nothing to say */}
          {!notice ? (
            <div style={{position: 'absolute', left: 0, right: 0, top: 130, textAlign: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 230, lineHeight: 1, color: C.grayLight, opacity: Math.min(1, sx * 2)}}>?</div>
          ) : (
            <>
              {[108, 254, 350].map((y, i) => (
                <div key={y} style={{position: 'absolute', left: 30, right: 30, top: y, height: 84, borderRadius: 26, border: `5px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.55, usOn) * (i === 0 ? 1 : 1)}} />
              ))}
              <div style={{position: 'absolute', left: 30, right: 30, top: 108, height: 84, borderRadius: 26, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.coralSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 22px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42, opacity: Math.min(1, denyOn * 2), transform: `translateY(${(1 - Math.min(1, denyOn)) * 20}px)`}}>
                <div style={{width: 50, height: 50, borderRadius: '50%', background: C.coral, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                  <XIcon size={30} stroke={4.4} />
                </div>
                Credit denied
              </div>
              <div style={{position: 'absolute', left: 34, top: 214, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, color: C.inkSoft, opacity: Math.min(1, rl * 2)}}>Reasons given</div>
              {[
                {label: 'High debt compared with income', v: r1},
                {label: 'Credit history is short', v: r2},
              ].map((r, i) => (
                <div key={r.label} style={{position: 'absolute', left: 30, right: 30, top: 254 + i * 96, height: 84, borderRadius: 26, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, boxShadow: `6px 6px 0 ${C.mint}`, display: 'flex', alignItems: 'center', gap: 18, padding: '0 22px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 33, opacity: Math.min(1, r.v * 2), transform: `translateX(${(1 - Math.min(1, r.v)) * 60}px)`}}>
                  <div style={{width: 46, height: 46, flex: '0 0 46px', borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                    <CheckIcon size={28} stroke={4.4} />
                  </div>
                  {r.label}
                </div>
              ))}
              <div style={{position: 'absolute', right: 26, bottom: 18, opacity: Math.min(1, r2 * 2)}}>
                <Sticker size={24} bg={C.white}>
                  fictional example
                </Sticker>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
};
