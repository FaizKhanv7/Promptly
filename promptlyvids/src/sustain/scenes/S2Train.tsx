import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, DocIcon, ImageIcon, RobotIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {DialBlock, Phone} from '../art';
import {BoltIcon, CalendarIcon, ChipIcon, LockIcon, MusicIcon} from '../icons';
import {Slot, Tag, TermPill} from '../../future/parts';

const T = {
  first: cue('First, separate training'),
  training: cueWord('separate training from inference', 1),
  inference: cueWord('separate training from inference', 3),
  builds: cue('Training builds a model'),
  adjusting: cue('by adjusting it'),
  data: cue('huge amounts of data'),
  chips: cue('many specialized chips'),
  days: cue('days or weeks'),
  happens: cue('Inference happens later'),
  answers: cue('answers your request'),
  one: cue('One response usually costs'),
  far: cue('far less than training'),
  millions: cue('millions of responses'),
  addUp: cue('responses add up'),
};

const DATA_ICONS = [
  <DocIcon key="d" size={50} stroke={2.2} />,
  <ImageIcon key="i" size={50} stroke={2.2} />,
  <MusicIcon key="m" size={50} stroke={2.2} />,
];

export const S2Train: React.FC = () => {
  const t = useT();
  const pHead = Math.min(prog(t, T.first - 0.05, 0.3), 1 - prog(t, T.builds - 0.3, 0.3));
  const pTrain = Math.min(prog(t, T.builds - 0.05, 0.3), 1 - prog(t, T.happens - 0.3, 0.3));
  const pInf = prog(t, T.happens - 0.05, 0.3);

  /* ---- the two words ---- */
  const wTrain = pop(t, T.training - 0.1, 12, 210);
  const wInf = pop(t, T.inference - 0.1, 12, 210);

  /* ---- training: data flows into a model, which is adjusted ---- */
  const model = pop(t, T.builds, 12, 200);
  const adjust = prog(t, T.adjusting, 2.6, (n) => n);
  const chipsOn = pop(t, T.chips - 0.05, 12, 210);
  const days = pop(t, T.days - 0.1, 11, 230);
  const dayN = Math.floor(prog(t, T.days, 2.2, (n) => n) * 6);
  const stream = (t * 0.55) % 1;

  /* ---- inference: the built model answers request after request ---- */
  const built = pop(t, T.happens, 12, 200);
  const req = (t * 1.1) % 1;
  const count = Math.floor(prog(t, T.millions - 0.2, T.addUp - T.millions + 1.3, (n) => n) * 54);
  const one = pop(t, T.one, 11, 230);
  const far = pop(t, T.far, 11, 230);
  const sum = pop(t, T.addUp, 11, 230);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* training versus inference */}
      <div style={{position: 'absolute', inset: 0, opacity: pHead, display: pHead > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={250} style={enter(t, T.first, {dy: -30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, color: C.inkSoft, whiteSpace: 'nowrap'}}>First, separate</div>
        </At>
        <At x={560} y={520} style={{opacity: Math.min(1, wTrain * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, wTrain)})`}}>
          <div style={{padding: '14px 60px 18px', background: C.mint, border: `8px solid ${C.ink}`, borderRadius: 50, boxShadow: `14px 14px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 120, letterSpacing: -2, lineHeight: 1}}>Training</div>
        </At>
        <At x={960} y={528} opacity={Math.min(1, wInf * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 64}}>vs.</div>
        </At>
        <At x={1380} y={520} style={{opacity: Math.min(1, wInf * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, wInf)})`}}>
          <div style={{padding: '14px 60px 18px', background: C.white, border: `8px solid ${C.ink}`, borderRadius: 50, boxShadow: `14px 14px 0 ${C.mint}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 120, letterSpacing: -2, lineHeight: 1}}>Inference</div>
        </At>
        <At x={560} y={690} opacity={Math.min(1, wTrain * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 40, color: C.inkSoft}}>building the model</div>
        </At>
        <At x={1380} y={690} opacity={Math.min(1, wInf * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 40, color: C.inkSoft}}>using the model</div>
        </At>
      </div>

      {/* training builds a model by adjusting it using huge amounts of data */}
      <div style={{position: 'absolute', inset: 0, opacity: pTrain, display: pTrain > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.builds} size={62}>
          Training
        </TermPill>
        {/* data tiles stream in */}
        <div style={{position: 'absolute', left: 90, top: 290, width: 560, height: 360, borderRadius: 34, border: `6px dashed ${C.ink}`, background: 'rgba(255,255,255,0.8)', boxSizing: 'border-box', overflow: 'hidden', opacity: Math.min(1, pop(t, T.builds, 12, 200) * 2)}}>
          <div style={{position: 'absolute', left: 24, top: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>huge amounts of data</div>
          {Array.from({length: 18}).map((_, i) => {
            const row = i % 3;
            const k = (stream + i * 0.083) % 1;
            const x = -60 + k * 640;
            const on = t >= T.builds + 0.2 + i * 0.04;
            return (
              <div key={i} style={{position: 'absolute', left: x, top: 70 + row * 90, width: 72, height: 72, borderRadius: 18, border: `4px solid ${C.ink}`, background: i % 4 === 0 ? C.mint : C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0}}>
                {DATA_ICONS[i % 3]}
              </div>
            );
          })}
        </div>
        <At x={715} y={470} opacity={Math.min(1, model * 2)}>
          <ArrowIcon size={80} stroke={3.8} />
        </At>
        {/* the model, adjusted while the data flows through it */}
        {t < T.builds ? null : (
          <Card x={780} y={290} w={460} h={360} shadow={C.mint} style={{opacity: Math.min(1, model * 2), transform: `scale(${0.9 + 0.1 * Math.min(1.05, model)})`}}>
            <div style={{position: 'absolute', left: 26, top: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>a model</div>
            <div style={{position: 'absolute', left: 44, top: 70}}>
              <DialBlock w={370} h={170} cols={5} rows={2} t={t} spin={t >= T.adjusting} />
            </div>
            <div style={{position: 'absolute', left: 36, right: 36, bottom: 38}}>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, marginBottom: 8}}>adjusting it</div>
              <div style={{height: 30, borderRadius: 15, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, overflow: 'hidden'}}>
                <div style={{width: `${adjust * 100}%`, height: '100%', background: C.mint}} />
              </div>
            </div>
          </Card>
        )}
        {/* many specialized chips, working for days or weeks */}
        {t < T.chips - 0.05 ? (
          <Slot x={1290} y={290} w={540} h={360} at={T.builds + 0.5} />
        ) : (
          <Card x={1290} y={290} w={540} h={360} style={{opacity: Math.min(1, chipsOn * 2), transform: `scale(${0.92 + 0.08 * Math.min(1.04, chipsOn)})`}}>
            <div style={{position: 'absolute', left: 26, top: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>many specialized chips</div>
            <div style={{position: 'absolute', left: 36, top: 80, display: 'grid', gridTemplateColumns: 'repeat(4, 112px)', gap: 16}}>
              {Array.from({length: 8}).map((_, i) => {
                const hot = (Math.floor(t * 3) + i) % 4 === 0;
                return (
                  <div key={i} style={{height: 96, borderRadius: 20, border: `5px solid ${C.ink}`, background: hot ? C.mint : C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <ChipIcon size={54} stroke={2.2} />
                  </div>
                );
              })}
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, opacity: Math.min(1, days * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, days)})`}}>
              <CalendarIcon size={44} stroke={2.2} />
              <div style={{display: 'flex', gap: 6}}>
                {Array.from({length: 6}).map((_, i) => (
                  <div key={i} style={{width: 26, height: 26, borderRadius: 7, border: `4px solid ${C.ink}`, background: i < dayN ? C.mint : C.white, boxSizing: 'border-box'}} />
                ))}
              </div>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, whiteSpace: 'nowrap'}}>days or weeks</div>
            </div>
          </Card>
        )}
        <Tag at={T.data} x={370} y={720} size={34} bg={C.mintSoft}>
          the model learns from it
        </Tag>
      </div>

      {/* inference: built once, used again and again */}
      <div style={{position: 'absolute', inset: 0, opacity: pInf, display: pInf > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.happens} size={62}>
          Inference
        </TermPill>
        {/* training: done, built once */}
        <Card x={90} y={290} w={430} h={400} shadow={C.grayLight} style={{opacity: Math.min(1, built * 2) * 0.95, transform: `translateX(${(1 - Math.min(1, built)) * -60}px)`}}>
          <div style={{position: 'absolute', left: 26, top: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>training</div>
          <div style={{position: 'absolute', left: 38, top: 78}}>
            <DialBlock w={354} h={130} cols={5} rows={2} t={t} spin={false} fill={C.mintSoft} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 244, display: 'flex', justifyContent: 'center'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>
              <LockIcon size={38} stroke={2.4} />
              trained
            </div>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 24, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 700, fontSize: 28, color: C.inkSoft, whiteSpace: 'nowrap'}}>built earlier from data</div>
        </Card>
        <At x={560} y={490} opacity={Math.min(1, built * 2)}>
          <ArrowIcon size={70} stroke={3.8} />
        </At>
        {/* inference: request after request */}
        <Card x={620} y={290} w={1210} h={400} shadow={C.mint} style={{opacity: Math.min(1, built * 2), transform: `translateX(${(1 - Math.min(1, built)) * 60}px)`}}>
          <div style={{position: 'absolute', left: 26, top: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>the trained model answers your request</div>
          <div style={{position: 'absolute', left: 40, top: 100, width: 160, height: 250}}>
            <Phone w={160} h={250}>
              <div style={{position: 'absolute', left: 14, right: 14, top: 44, display: 'flex', flexDirection: 'column', gap: 12}}>
                {[100, 70].map((w, i) => (
                  <div key={i} style={{height: 12, width: `${w}%`, borderRadius: 6, background: C.grayLight}} />
                ))}
              </div>
            </Phone>
          </div>
          <div style={{position: 'absolute', left: 235, top: 200, width: 330, height: 0, borderTop: `7px dashed ${C.ink}`}} />
          {[0, 1, 2, 3].map((i) => {
            const k = (req + i / 4) % 1;
            return <div key={i} style={{position: 'absolute', left: 235 + 300 * k, top: 192, width: 18, height: 18, borderRadius: '50%', background: C.mint, border: `3px solid ${C.ink}`}} />;
          })}
          <div style={{position: 'absolute', left: 575, top: 108, width: 230, height: 190, borderRadius: 34, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `8px 8px 0 ${C.ink}`, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6}}>
            <RobotIcon size={78} stroke={2} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>model</div>
          </div>
          <div style={{position: 'absolute', left: 810, top: 206, width: 40, height: 0, borderTop: `7px solid ${C.ink}`}} />
          <div style={{position: 'absolute', left: 840, top: 100, width: 330, height: 250}}>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, marginBottom: 10, opacity: Math.min(1, sum * 2 + 0.4)}}>responses add up</div>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(9, 30px)', gap: 7}}>
              {Array.from({length: 54}).map((_, i) => (
                <div key={i} style={{width: 30, height: 30, borderRadius: 7, border: `3px solid ${C.ink}`, boxSizing: 'border-box', background: i < count ? C.mint : C.white, opacity: i < count ? 1 : 0.35}} />
              ))}
            </div>
          </div>
        </Card>
        {/* one response costs far less than training, but millions add up */}
        <At x={560} y={790} opacity={Math.min(1, one * 2)} scale={Math.min(1.05, one)}>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, whiteSpace: 'nowrap'}}>
            <div style={{width: 26, height: 26, borderRadius: 7, border: `4px solid ${C.ink}`, background: C.mint, boxSizing: 'border-box'}} />
            one response
            <span style={{opacity: Math.min(1, far * 2)}}>usually far less than training</span>
          </div>
        </At>
        <At x={1480} y={790} opacity={Math.min(1, sum * 2)} scale={Math.min(1.05, sum)}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '6px 28px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, whiteSpace: 'nowrap'}}>
            <BoltIcon size={44} stroke={2.4} />
            but millions add up
          </div>
        </At>
      </div>
    </div>
  );
};
