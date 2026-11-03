import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, Display, PersonIcon, SearchIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {LOGO_DATA_URI} from '../../future/logoData';
import {BoltIcon, CalcIcon, ChipIcon, QuestionIcon, ServerIcon, ThumbIcon} from '../icons';
import {NARRATION_SECONDS} from '../timing';
import {Slot} from '../../future/parts';
import {Spoken} from '../ui';

const T = {
  practical: cue('Here’s the practical idea'),
  useful: cue('AI can be useful'),
  usefulW: cue('can be useful'),
  real: cue('its resources are real'),
  ask: cue('Ask whether the task'),
  needs: cue('needs AI'),
  needsEnd: cueEnd('needs AI'),
  smaller: cue('a smaller tool'),
  smallerEnd: cueEnd('can do it'),
  worth: cue('worth checking'),
  worthEnd: cueEnd('worth checking'),
  before: cue('before asking for more'),
};

const CARD_Y = 290;
const CARD_H = 470;

export const S8Final: React.FC = () => {
  const t = useT();
  const endFrom = NARRATION_SECONDS + 0.2;
  const toEnd = map(t, endFrom - 0.35, endFrom + 0.05, 1, 0);
  const p1 = 1 - prog(t, T.useful - 0.3, 0.3);
  const p2 = Math.min(prog(t, T.useful - 0.05, 0.3), 1 - prog(t, T.ask - 0.3, 0.3));
  const p3 = prog(t, T.ask - 0.05, 0.3);

  const bulb = pop(t, T.practical + 0.2, 12, 200);
  const us = pop(t, T.usefulW - 0.1, 12, 210);
  const rl = pop(t, T.real - 0.1, 12, 210);

  const c1 = pop(t, T.ask, 12, 200);
  const c2 = pop(t, T.smaller - 0.15, 12, 200);
  const c3 = pop(t, T.worth - 0.15, 12, 200);
  const pick1 = prog(t, T.needsEnd - 0.3, 0.5);
  const pick2 = prog(t, T.smallerEnd - 0.3, 0.5);
  const pick3 = pop(t, T.worthEnd - 0.1, 11, 230);
  const more = pop(t, T.before, 11, 230);
  const loop = prog(t, T.before, 1.4, (n) => n);

  const Option: React.FC<{label: string; icon: React.ReactNode; chosen: boolean; sel: number; w?: number}> = ({label, icon, chosen, sel, w = 190}) => (
    <div style={{width: w, height: 170, borderRadius: 28, border: `${chosen && sel > 0.5 ? 7 : 5}px ${chosen && sel > 0.5 ? 'solid' : 'dashed'} ${C.ink}`, background: chosen && sel > 0.5 ? C.mint : C.white, boxShadow: chosen && sel > 0.5 ? `6px 6px 0 ${C.ink}` : 'none', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: chosen ? 1 : 1 - 0.45 * sel, transform: `scale(${chosen && sel > 0.5 ? 1.05 : 1})`}}>
      {icon}
      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, textAlign: 'center', lineHeight: 1.05}}>{label}</div>
    </div>
  );

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {toEnd > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: toEnd}}>
          {/* here's the practical idea */}
          <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
            <At x={960} y={400} style={{width: 1700}}>
              <Spoken phrase="Here’s the practical idea" size={118} highlight={[3]} />
            </At>
            <At x={960} y={690} style={{opacity: Math.min(1, bulb * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, bulb)})`}}>
              <div style={{width: 190, height: 190, borderRadius: '50%', background: '#FFE98A', border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <SearchIcon size={110} stroke={2.2} />
              </div>
            </At>
          </div>

          {/* AI can be useful, and its resources are real */}
          <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
            {t < T.usefulW - 0.1 ? <Slot x={120} y={290} w={800} h={450} at={T.practical + 0.6} /> : null}
            {t >= T.usefulW - 0.1 ? (
              <Card x={120} y={290} w={800} h={450} shadow={C.mint} style={{opacity: Math.min(1, us * 2), transform: `translateX(${(1 - Math.min(1, us)) * -70}px) scale(${0.94 + 0.06 * Math.min(1.04, us)})`}}>
                <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24}}>
                  <div style={{width: 200, height: 200, borderRadius: '50%', background: C.mint, border: `8px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                    <ThumbIcon size={120} stroke={2.2} />
                  </div>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 64}}>AI can be useful</div>
                </div>
              </Card>
            ) : null}
            {t < T.real - 0.1 ? <Slot x={1000} y={290} w={800} h={450} at={T.practical + 0.8} /> : null}
            {t >= T.real - 0.1 ? (
              <Card x={1000} y={290} w={800} h={450} shadow={'#FFE98A'} style={{opacity: Math.min(1, rl * 2), transform: `translateX(${(1 - Math.min(1, rl)) * 70}px) scale(${0.94 + 0.06 * Math.min(1.04, rl)})`}}>
                <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24}}>
                  <div style={{display: 'flex', gap: 26}}>
                    {[<ServerIcon key="s" size={96} stroke={2} />, <BoltIcon key="b" size={96} stroke={2} />, <ChipIcon key="c" size={96} stroke={2} />].map((ic, i) => (
                      <div key={i} style={{width: 150, height: 150, borderRadius: 38, border: `6px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                        {ic}
                      </div>
                    ))}
                  </div>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 60}}>its resources are real</div>
                </div>
              </Card>
            ) : null}
          </div>

          {/* ask: does it need AI? can a smaller tool do it? is the answer worth checking? */}
          <div style={{position: 'absolute', inset: 0, opacity: p3, display: p3 > 0.001 ? 'block' : 'none'}}>
            <At x={960} y={205} style={enter(t, T.ask, {dy: -30, s: 0.9})}>
              <div style={{display: 'flex', alignItems: 'center', gap: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, whiteSpace: 'nowrap'}}>
                <div style={{width: 76, height: 76, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                  <PersonIcon size={48} stroke={2.4} />
                </div>
                before you ask, choose
              </div>
            </At>
            {/* 1: does the task need AI? */}
            {t < T.ask ? <Slot x={90} y={CARD_Y} w={560} h={CARD_H} at={T.ask - 0.3} /> : (
              <Card x={90} y={CARD_Y} w={560} h={CARD_H} shadow={C.mint} style={{opacity: Math.min(1, c1 * 2), transform: `translateY(${(1 - Math.min(1, c1)) * 50}px) scale(${0.94 + 0.06 * Math.min(1.04, c1)})`}}>
                <div style={{position: 'absolute', left: 24, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>does the task need AI?</div>
                <div style={{position: 'absolute', left: 24, top: 82, fontFamily: FONT_UI, fontWeight: 700, fontSize: 28, color: C.inkSoft}}>example: adding two numbers</div>
                <div style={{position: 'absolute', left: 36, top: 150, display: 'flex', gap: 24}}>
                  <Option label="an AI tool" icon={<ChipIcon size={64} stroke={2.2} />} chosen={false} sel={pick1} w={230} />
                  <Option label="a calculator" icon={<CalcIcon size={64} stroke={2.2} />} chosen sel={pick1} w={230} />
                </div>
                <div style={{position: 'absolute', left: 0, right: 0, bottom: 28, display: 'flex', justifyContent: 'center', opacity: Math.min(1, pick1 * 2)}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '4px 24px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
                    <CheckIcon size={36} stroke={4.4} />
                    not every task needs AI
                  </div>
                </div>
              </Card>
            )}
            {/* 2: can a smaller tool do it? */}
            {t < T.smaller - 0.15 ? <Slot x={680} y={CARD_Y} w={560} h={CARD_H} at={T.ask - 0.1} /> : (
              <Card x={680} y={CARD_Y} w={560} h={CARD_H} shadow={C.mint} style={{opacity: Math.min(1, c2 * 2), transform: `translateY(${(1 - Math.min(1, c2)) * 50}px) scale(${0.94 + 0.06 * Math.min(1.04, c2)})`}}>
                <div style={{position: 'absolute', left: 24, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>can a smaller tool do it?</div>
                <div style={{position: 'absolute', left: 36, top: 120, display: 'flex', gap: 24}}>
                  <Option label="smaller tool" icon={<ChipIcon size={64} stroke={2.2} />} chosen sel={pick2} w={230} />
                  <Option label="larger system" icon={<ServerIcon size={64} stroke={2.2} />} chosen={false} sel={pick2} w={230} />
                </div>
                <div style={{position: 'absolute', left: 0, right: 0, bottom: 28, display: 'flex', justifyContent: 'center', opacity: Math.min(1, pick2 * 2)}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '4px 24px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
                    <CheckIcon size={36} stroke={4.4} />
                    choose the one that fits
                  </div>
                </div>
              </Card>
            )}
            {/* 3: is the answer worth checking before asking for more? */}
            {t < T.worth - 0.15 ? <Slot x={1270} y={CARD_Y} w={560} h={CARD_H} at={T.ask + 0.1} /> : (
              <Card x={1270} y={CARD_Y} w={560} h={CARD_H} shadow={C.mint} style={{opacity: Math.min(1, c3 * 2), transform: `translateY(${(1 - Math.min(1, c3)) * 50}px) scale(${0.94 + 0.06 * Math.min(1.04, c3)})`}}>
                <div style={{position: 'absolute', left: 24, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, whiteSpace: 'nowrap'}}>worth checking?</div>
                <div style={{position: 'absolute', left: 0, right: 0, top: 100, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22}}>
                  <div style={{width: 150, height: 150, borderRadius: 34, border: `6px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <QuestionIcon size={84} stroke={2.4} />
                  </div>
                  <ArrowIcon size={52} stroke={3.8} />
                  <div style={{width: 150, height: 150, borderRadius: 34, border: `6px solid ${C.ink}`, background: pick3 > 0.3 ? C.mint : C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <SearchIcon size={84} stroke={2.4} />
                  </div>
                </div>
                <div style={{position: 'absolute', left: 36, right: 36, top: 290}}>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, marginBottom: 8, opacity: Math.min(1, more * 2)}}>before asking for more</div>
                  <div style={{display: 'flex', gap: 8, opacity: Math.min(1, more * 2)}}>
                    {Array.from({length: 7}).map((_, i) => (
                      <div key={i} style={{flex: 1, height: 40, borderRadius: 10, border: `4px solid ${C.ink}`, boxSizing: 'border-box', background: i < Math.floor(loop * 3) + 1 ? C.mint : C.white}} />
                    ))}
                  </div>
                </div>
                <div style={{position: 'absolute', left: 0, right: 0, bottom: 26, display: 'flex', justifyContent: 'center', opacity: Math.min(1, pick3 * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, pick3)})`}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '4px 24px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
                    <CheckIcon size={36} stroke={4.4} />
                    check, then ask
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      ) : null}

      {/* end card */}
      <At x={960} y={420} style={enter(t, endFrom, {s: 0.8, dy: 40})}>
        <div style={{padding: '34px 70px', background: C.white, border: `7px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.mint}`}}>
          <img src={LOGO_DATA_URI} alt="Promptly" style={{height: 150, width: Math.round((150 * 752) / 152), display: 'block'}} />
        </div>
      </At>
      <At x={960} y={650} style={enter(t, endFrom + 0.25, {dy: 30})}>
        <Display size={80} style={{whiteSpace: 'nowrap'}}>Sustainable &amp; Efficient AI</Display>
      </At>
      <At x={960} y={745} style={enter(t, endFrom + 0.4, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 46, color: C.inkSoft, whiteSpace: 'nowrap'}}>The Cost Behind Every Response</div>
      </At>
    </div>
  );
};
