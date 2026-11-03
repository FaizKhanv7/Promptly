import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, ClockIcon, XIcon} from '../../lib/ui';
import {cue} from '../cues';
import {ChipNet, Neuron} from '../art';
import {BoltIcon, ChipIcon, QuestionIcon} from '../icons';
import {Slot, TermPill} from '../../future/parts';

const T = {
  more: cue('Researchers are also exploring'),
  hw: cue('more efficient hardware'),
  neuro: cue('Neuromorphic computing designs'),
  neurons: cue('biological neurons'),
  synapses: cue('and synapses'),
  intel: cue('Intel’s experimental Loihi'),
  example: cue('is one example'),
  compare: cue('To compare chips, researchers'),
  edp: cue('the energy-delay product'),
  energy: cue('energy used multiplied'),
  time: cue('the time needed'),
  same: cue('the same task'),
  lower: cue('A lower result'),
  better: cue('a better combination'),
  adv: cue('A chip’s advantage'),
  oneTest: cue('on one test'),
  notMean: cue('does not mean'),
  every: cue('every AI task'),
};

const hatch = (c: string) => `repeating-linear-gradient(135deg, ${c} 0 12px, rgba(255,255,255,0.55) 12px 24px)`;
const LEFT = {x: 70, y: 270, w: 650, h: 520};
const RIGHT = {x: 780, y: 250, w: 1050, h: 560};

export const S7Neuro: React.FC = () => {
  const t = useT();
  const pH = 1 - prog(t, T.neuro - 0.32, 0.3);
  const pN = Math.min(prog(t, T.neuro - 0.05, 0.3), 1 - prog(t, T.compare - 0.3, 0.3));
  const pE = Math.min(prog(t, T.compare - 0.05, 0.3), 1 - prog(t, T.adv - 0.3, 0.3));
  const pT = prog(t, T.adv - 0.05, 0.3);

  /* hardware */
  const hw = pop(t, T.more + 0.1, 12, 200);
  const bolt = pop(t, T.hw, 11, 230);

  /* neuromorphic: neurons and synapses inspire the chip */
  const neu = pop(t, T.neurons - 0.15, 12, 200);
  const pulse = ((t - T.neurons) * 0.5) % 1;
  const arrow = prog(t, T.neurons + 0.4, 0.6);
  const chip = pop(t, T.neuro + 0.6, 12, 200);
  const links = prog(t, T.synapses - 0.3, 1.4);
  const syn = pop(t, T.synapses, 11, 230);
  const nd = pop(t, T.neuro + 0.9, 11, 230);
  const loihi = pop(t, T.intel, 11, 230);

  /* energy-delay product */
  const leftIn = pop(t, T.compare - 0.05, 12, 200);
  const card = pop(t, T.edp - 0.1, 12, 200);
  const eBar = prog(t, T.energy, 0.7);
  const tBar = prog(t, T.time, 0.7);
  const rectA = prog(t, T.same - 0.1, 0.8);
  const rectB = prog(t, T.same + 0.2, 0.8);
  const lw = pop(t, T.lower, 11, 230);
  const bt = pop(t, T.better, 11, 230);

  /* one test is not every test */
  const test1 = pop(t, T.oneTest - 0.2, 11, 230);
  const others = (k: number) => pop(t, T.notMean + 0.25 * k, 11, 230);
  const eq = pop(t, T.every - 0.2, 10, 240);

  const EH = 190; // axis height for the product rectangles
  const AX0 = 90;
  const AY = 430;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* more efficient hardware */}
      <div style={{position: 'absolute', inset: 0, opacity: pH, display: pH > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={430} style={{opacity: Math.min(1, hw * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, hw)})`}}>
          <div style={{position: 'relative', width: 330, height: 330, borderRadius: 70, border: `9px solid ${C.ink}`, background: C.white, boxShadow: `16px 16px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <ChipIcon size={220} stroke={1.7} />
            <div style={{position: 'absolute', right: -34, top: -34, width: 110, height: 110, borderRadius: '50%', background: C.mint, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, bolt * 2), transform: `scale(${Math.min(1.1, bolt)})`}}>
              <BoltIcon size={66} stroke={2.4} />
            </div>
          </div>
        </At>
        <At x={960} y={700} style={enter(t, T.hw - 0.3, {dy: 30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 72, whiteSpace: 'nowrap'}}>more efficient hardware</div>
        </At>
      </div>

      {/* neuromorphic computing: chips inspired by biological neurons and synapses */}
      <div style={{position: 'absolute', inset: 0, opacity: pN, display: pN > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.neuro} size={62}>
          Neuromorphic computing
        </TermPill>
        {t < T.neurons - 0.15 ? <Slot x={90} y={290} w={700} h={470} at={T.neuro + 0.2} /> : null}
        <Card x={90} y={290} w={700} h={470} style={{opacity: Math.min(1, neu * 2), transform: `translateX(${(1 - Math.min(1, neu)) * -70}px)`, display: t < T.neurons - 0.15 ? 'none' : 'block'}}>
          <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>biological neurons</div>
          <div style={{position: 'absolute', left: 50, top: 96}}>
            <Neuron w={600} pulse={pulse} />
          </div>
          <div style={{position: 'absolute', right: 24, top: 250, opacity: Math.min(1, syn * 2), transform: `scale(${Math.min(1.08, syn)})`, transformOrigin: 'right center'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '4px 20px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>synapses</div>
          </div>
        </Card>
        <At x={858} y={525} opacity={arrow} style={{transform: `scaleX(${0.4 + 0.6 * arrow})`}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <ArrowIcon size={74} stroke={3.8} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, marginTop: -4}}>inspired</div>
          </div>
        </At>
        {t < T.neuro + 0.6 ? <Slot x={930} y={290} w={900} h={470} at={T.neuro + 0.3} /> : null}
        <Card x={930} y={290} w={900} h={470} shadow={C.mint} style={{opacity: Math.min(1, chip * 2), transform: `translateX(${(1 - Math.min(1, chip)) * 70}px)`, display: t < T.neuro + 0.6 ? 'none' : 'block'}}>
          <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap'}}>a chip with neuron-like nodes</div>
          <div style={{position: 'absolute', left: 230, top: 84}}>
            <ChipNet w={440} t={t} links={links} />
          </div>
          <div style={{position: 'absolute', left: 34, bottom: 22, display: 'flex', gap: 14}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 10, opacity: Math.min(1, nd * 2)}}>
              <div style={{width: 28, height: 28, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, boxSizing: 'border-box'}} />
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>nodes like neurons</div>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 10, opacity: Math.min(1, syn * 2)}}>
              <div style={{width: 44, height: 0, borderTop: `6px solid ${C.ink}`}} />
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>links like synapses</div>
            </div>
          </div>
          <div style={{position: 'absolute', right: 26, bottom: 20, opacity: Math.min(1, loihi * 2), transform: `scale(${Math.min(1.08, loihi)})`, transformOrigin: 'right bottom'}}>
            <div style={{padding: '4px 22px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 26}}>Intel Loihi · experimental</div>
          </div>
        </Card>
      </div>

      {/* the energy-delay product: energy used multiplied by the time to finish the same task */}
      <div style={{position: 'absolute', inset: 0, opacity: pE, display: pE > 0.001 ? 'block' : 'none'}}>
        <Card x={LEFT.x} y={LEFT.y} w={LEFT.w} h={LEFT.h} shadow={C.mint} style={{opacity: Math.min(1, leftIn * 2), transform: `translateX(${(1 - Math.min(1, leftIn)) * -50}px)`}}>
          <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>neuromorphic chip</div>
          <div style={{position: 'absolute', left: 90, top: 96}}>
            <ChipNet w={470} t={t} links={1} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 14, display: 'flex', justifyContent: 'center'}}>
            <div style={{padding: '0 20px 2px', borderRadius: 999, border: `4px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 27}}>Intel Loihi · experimental</div>
          </div>
        </Card>
        {t < T.edp - 0.1 ? (
          <Slot x={RIGHT.x} y={RIGHT.y} w={RIGHT.w} h={RIGHT.h} at={T.compare + 0.1} />
        ) : (
          <Card x={RIGHT.x} y={RIGHT.y} w={RIGHT.w} h={RIGHT.h} style={{opacity: Math.min(1, card * 2), transform: `translateX(${(1 - Math.min(1, card)) * 70}px) scale(${0.96 + 0.04 * Math.min(1.04, card)})`}}>
            <div style={{position: 'absolute', left: 30, top: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>energy-delay product</div>
            {/* energy × time */}
            <div style={{position: 'absolute', left: 30, top: 92, display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '2px 18px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, opacity: Math.min(1, eBar * 2)}}>
                <BoltIcon size={36} stroke={2.4} />
                energy used
              </div>
              <span style={{fontFamily: FONT_DISPLAY, fontSize: 52, lineHeight: 1, opacity: Math.min(1, tBar * 2)}}>×</span>
              <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '2px 18px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, opacity: Math.min(1, tBar * 2)}}>
                <ClockIcon size={36} stroke={2.4} />
                time to finish
              </div>
              <span style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 28, color: C.inkSoft, opacity: Math.min(1, rectA * 2)}}>the same task</span>
            </div>
            {/* the two products drawn as rectangles: width = time, height = energy */}
            <div style={{position: 'absolute', left: AX0, top: 168, height: AY - 168, width: 0, borderLeft: `6px solid ${C.ink}`}} />
            <div style={{position: 'absolute', left: AX0, top: AY, width: 560, height: 0, borderTop: `6px solid ${C.ink}`}} />
            <div style={{position: 'absolute', left: 26, top: 290, transform: 'rotate(-90deg)', transformOrigin: 'left top', fontFamily: FONT_UI, fontWeight: 700, fontSize: 26, color: C.inkSoft, whiteSpace: 'nowrap'}}>energy</div>
            <div style={{position: 'absolute', left: AX0 + 230, top: AY + 10, fontFamily: FONT_UI, fontWeight: 700, fontSize: 26, color: C.inkSoft}}>time</div>
            <div style={{position: 'absolute', left: AX0 + 6, top: AY - 6 - 300 * 0.62 * rectB, width: 400 * rectB, height: 300 * 0.62 * rectB, background: hatch(C.grayLight), border: `5px dashed ${C.gray}`, boxSizing: 'border-box', borderRadius: 10}} />
            <div style={{position: 'absolute', left: AX0 + 6, top: AY - 6 - 130 * 0.62 * rectA, width: 200 * rectA, height: 130 * 0.62 * rectA, background: C.mint, border: `5px solid ${C.ink}`, boxSizing: 'border-box', borderRadius: 10}} />
            <div style={{position: 'absolute', left: AX0 + 6, top: AY - 6 - 130 * 0.62 + 18, width: 200, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, opacity: Math.min(1, lw * 2)}}>lower</div>
            <div style={{position: 'absolute', left: AX0 + 6, top: AY - 6 - 300 * 0.62 + 24, width: 400, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, color: C.inkSoft, opacity: Math.min(1, rectB * 2)}}>higher</div>
            {/* a lower result is a better combination of energy use and speed */}
            <div style={{position: 'absolute', left: 700, top: 190, width: 310, display: 'flex', flexDirection: 'column', gap: 18}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', borderRadius: 26, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, lineHeight: 1.1, opacity: Math.min(1, lw * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, lw)})`}}>
                <CheckIcon size={44} stroke={4.4} />
                a lower result
              </div>
              <div style={{padding: '10px 20px', borderRadius: 26, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, lineHeight: 1.12, opacity: Math.min(1, bt * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, bt)})`}}>
                a better combination of energy use and speed
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* an advantage on one test is not an advantage on every AI task */}
      <div style={{position: 'absolute', inset: 0, opacity: pT, display: pT > 0.001 ? 'block' : 'none'}}>
        <Card x={LEFT.x} y={LEFT.y} w={LEFT.w} h={LEFT.h} shadow={C.mint}>
          <div style={{position: 'absolute', left: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>neuromorphic chip</div>
          <div style={{position: 'absolute', left: 90, top: 96}}>
            <ChipNet w={470} t={t} links={1} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 14, display: 'flex', justifyContent: 'center'}}>
            <div style={{padding: '0 20px 2px', borderRadius: 999, border: `4px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 27}}>Intel Loihi · experimental</div>
          </div>
        </Card>
        <Card x={RIGHT.x} y={RIGHT.y} w={RIGHT.w} h={RIGHT.h} shadow={C.coral}>
          <div style={{position: 'absolute', left: 30, top: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>one test, or every AI task?</div>
          <div style={{position: 'absolute', left: 40, top: 110, display: 'flex', gap: 22}}>
            {[0, 1, 2, 3].map((k) => {
              const v = k === 0 ? test1 : others(k);
              const win = k === 0;
              return (
                <div key={k} style={{width: 214, height: 250, borderRadius: 30, border: `6px ${win ? 'solid' : 'dashed'} ${C.ink}`, background: win ? C.mintSoft : C.white, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>{win ? 'this test' : `task ${k + 1}`}</div>
                  <div style={{width: 96, height: 96, borderRadius: '50%', border: `6px solid ${C.ink}`, background: win ? C.mint : C.grayLight, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                    {win ? <CheckIcon size={60} stroke={4.6} /> : <QuestionIcon size={58} stroke={3} />}
                  </div>
                  <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 26, color: C.inkSoft}}>{win ? 'chip ahead' : 'not shown'}</div>
                </div>
              );
            })}
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 400, display: 'flex', justifyContent: 'center', opacity: Math.min(1, eq * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, eq)})`}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT_UI, fontWeight: 800, fontSize: 31, whiteSpace: 'nowrap'}}>
              <span style={{padding: '4px 18px', border: `5px solid ${C.ink}`, borderRadius: 999, background: C.white}}>an advantage on one test</span>
              <span style={{fontFamily: FONT_DISPLAY, fontSize: 56, lineHeight: 1}}>≠</span>
              <span style={{padding: '4px 18px', border: `5px dashed ${C.ink}`, borderRadius: 999, background: C.white}}>better at every task</span>
            </div>
          </div>
          <div style={{position: 'absolute', left: 30, bottom: 22, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT_UI, fontWeight: 700, fontSize: 28, color: C.inkSoft}}>
            <XIcon size={34} stroke={3.4} />
            results depend on the task that was tested
          </div>
        </Card>
      </div>
    </div>
  );
};
