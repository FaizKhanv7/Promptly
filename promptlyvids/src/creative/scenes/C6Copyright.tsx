import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, FlagIcon, PencilIcon, PersonIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {NoisyPicture} from '../art';
import {QuestionIcon} from '../icons';
import {Typed} from '../ui';

const T = {
  separate: cue('There’s also a separate'),
  canYou: cue('can you copyright something'),
  called: cue('That question is called'),
  cr: cueWord('called copyrightability', 1),
  office: cue('the U.S. Copyright Office'),
  promptAlone: cue('a prompt alone generally'),
  enough: cue('enough control'),
  author: cue('make them its author'),
  qualify: cue('A work can qualify'),
  determines: cue('a human determines enough'),
  expression: cue('creative expression'),
  depends: cue('That depends on the actual'),
  contribution: cue('actual human contribution'),
  merely: cue('not merely how long'),
  promptWas: cue('the prompt was'),
};

const MARK = (n: number) => <span style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: n}}>©</span>;

export const C6Copyright: React.FC = () => {
  const t = useT();
  const pA = Math.min(prog(t, T.separate - 0.05, 0.3), 1 - prog(t, T.cr - 0.35, 0.3));
  const pB = Math.min(prog(t, T.cr - 0.3, 0.3), 1 - prog(t, T.office - 0.4, 0.3));
  const pC = prog(t, T.office - 0.15, 0.35);

  // a: two different questions
  const q2 = pop(t, T.separate, 12, 200);
  const qm = pop(t, T.canYou + 0.5, 11, 230);
  // b: the term
  const term = pop(t, T.cr - 0.05, 12, 200);

  // c–e: the comparison
  const banner = pop(t, T.office, 12, 210);
  const leftIn = pop(t, T.promptAlone - 0.2, 12, 200);
  const ctl = pop(t, T.enough, 11, 230);
  const rightIn = pop(t, T.qualify - 0.05, 12, 200);
  const sel = pop(t, T.determines + 0.2, 11, 230);
  const draw = prog(t, T.expression - 0.1, 0.8);
  const longer = prog(t, T.merely - 0.2, 0.9);
  const dep = pop(t, T.depends, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* a. a separate question: the output */}
      <div style={{position: 'absolute', inset: 0, opacity: pA, display: pA > 0.001 ? 'block' : 'none'}}>
        <Card x={150} y={230} w={1620} h={190} shadow={C.grayLight} style={{...enter(t, T.separate - 0.2, {dy: -30, s: 0.96}), opacity: 0.55 * Math.min(1, pop(t, T.separate - 0.2, 14, 200) * 2)}}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 26, padding: '0 40px'}}>
            <Sticker size={32} bg={C.mintSoft}>
              Question 1
            </Sticker>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46}}>training data: is it legal?</div>
          </div>
        </Card>
        <At x={960} y={462} opacity={Math.min(1, q2 * 2)} scale={Math.min(1.05, q2)}>
          <Sticker size={44} bg={C.coralSoft}>
            a separate question
          </Sticker>
        </At>
        <Card x={150} y={520} w={1620} h={300} style={enter(t, T.separate + 0.3, {dy: 40, s: 0.95})}>
          <div style={{position: 'absolute', left: 40, top: 28}}>
            <Sticker size={32} bg={C.mint}>
              Question 2
            </Sticker>
          </div>
          <div style={{position: 'absolute', left: 40, top: 100, width: 820, fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, lineHeight: 1.12}}>
            <Typed phrase="can you copyright something an AI generated" shown={['Can', 'you', 'copyright', 'something', 'an', 'AI', 'generated?']} />
          </div>
          <div style={{position: 'absolute', right: 60, top: 36}}>
            <NoisyPicture w={340} level={0} seed={70} radius={14} />
            <div style={{position: 'absolute', right: -34, top: -30, width: 96, height: 96, borderRadius: '50%', background: C.white, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, qm * 2), transform: `scale(${Math.min(1.12, qm)})`}}>
              {MARK(54)}
            </div>
          </div>
        </Card>
      </div>

      {/* b. the term */}
      <div style={{position: 'absolute', inset: 0, opacity: pB, display: pB > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={290} style={{opacity: Math.min(1, term * 2), transform: `scale(${0.75 + 0.25 * Math.min(1.06, term)})`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 28, padding: '10px 56px 14px 36px', background: C.mint, border: `7px solid ${C.ink}`, borderRadius: 46, boxShadow: `12px 12px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 104, letterSpacing: -2, whiteSpace: 'nowrap'}}>
            {MARK(110)}
            Copyrightability
          </div>
        </At>
        <At x={960} y={560} style={enter(t, T.called + 0.9, {dy: 40, s: 0.9})}>
          <div style={{display: 'flex', alignItems: 'center', gap: 36}}>
            <div style={{padding: 12, background: C.white, border: `6px solid ${C.ink}`, borderRadius: 26, boxShadow: `10px 10px 0 ${C.mint}`}}>
              <NoisyPicture w={300} level={0} seed={71} radius={12} border={false} />
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 54}}>
              <ArrowIcon size={80} stroke={3.4} />
              can it be copyrighted?
            </div>
          </div>
        </At>
      </div>

      {/* c–e. prompt alone versus real human creative choices (the U.S. Copyright Office's view) */}
      <div style={{position: 'absolute', inset: 0, opacity: pC, display: pC > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={205} opacity={Math.min(1, banner * 2)} scale={Math.min(1.05, banner)}>
          <Sticker size={40} bg={C.white}>
            <FlagIcon size={44} stroke={2.4} />
            U.S. Copyright Office view
          </Sticker>
        </At>

        {/* prompt only */}
        <Card x={90} y={245} w={830} h={535} style={{opacity: Math.min(1, leftIn * 2), transform: `translateX(${(1 - Math.min(1, leftIn)) * -80}px) scale(${0.92 + 0.08 * Math.min(1.04, leftIn)})`}}>
          <div style={{position: 'absolute', left: 30, top: 22}}>
            <Sticker size={36} bg={C.grayLight}>
              Prompt only
            </Sticker>
          </div>
          <div style={{position: 'absolute', left: 30, top: 96, width: 770, borderRadius: 22, border: `5px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 12}}>
            {[96, 88, 100, 72, 94, 60].map((w, i) => {
              const extra = i >= 2;
              const v = extra ? prog(t, T.merely + 0.1 * (i - 2), 0.35) : 1;
              return <div key={i} style={{height: extra ? 14 * Math.min(1, v) : 14, marginTop: 0, opacity: extra ? v : 1, width: `${w}%`, borderRadius: 7, background: C.grayLight}} />;
            })}
          </div>
          <div style={{position: 'absolute', left: 30, top: 270 + 40 * longer}} />
          <div style={{position: 'absolute', left: 30, top: 290, display: 'flex', alignItems: 'center', gap: 28}}>
            <div style={{position: 'relative'}}>
              <NoisyPicture w={290} level={0} seed={72} radius={14} />
            </div>
            <div style={{width: 400, fontFamily: FONT_UI, fontWeight: 800, fontSize: 42, lineHeight: 1.15, opacity: Math.min(1, ctl * 2), transform: `translateX(${(1 - Math.min(1, ctl)) * 40}px)`}}>
              <span style={{display: 'inline-flex', verticalAlign: 'middle', marginRight: 10}}>
                <QuestionIcon size={44} stroke={2.6} />
              </span>
              generally not enough human control
            </div>
          </div>
        </Card>

        {/* human creative choices */}
        <Card x={1000} y={245} w={830} h={535} shadow={C.mint} style={{opacity: Math.min(1, rightIn * 2), transform: `translateX(${(1 - Math.min(1, rightIn)) * 80}px) scale(${0.92 + 0.08 * Math.min(1.04, rightIn)})`}}>
          <div style={{position: 'absolute', left: 30, top: 22}}>
            <Sticker size={36} bg={C.mint}>
              <PersonIcon size={40} stroke={2.4} />
              Human creative choices
            </Sticker>
          </div>
          <div style={{position: 'absolute', left: 30, top: 110}}>
            <div style={{position: 'relative'}}>
              <NoisyPicture w={360} level={0} seed={73} radius={14} />
              {/* selected, re-drawn and rearranged by the person */}
              <div style={{position: 'absolute', left: 112, top: 12, width: 104, height: 190, borderRadius: 8, border: `5px dashed ${C.mintDeep}`, boxSizing: 'border-box', opacity: Math.min(1, sel * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, sel)})`}} />
              <svg width="360" height="252" viewBox="0 0 360 252" style={{position: 'absolute', left: 0, top: 0}}>
                <path d="M20 44q16 -22 34 0t34 0t34 0" fill="none" stroke={C.coral} strokeWidth="9" strokeLinecap="round" strokeDasharray="200" strokeDashoffset={200 * (1 - draw)} />
                <path d="M248 210q22 -18 44 0t44 0" fill="none" stroke={C.ink} strokeWidth="8" strokeLinecap="round" strokeDasharray="160" strokeDashoffset={160 * (1 - draw)} />
              </svg>
              <div style={{position: 'absolute', left: -22, bottom: -22, width: 80, height: 80, borderRadius: '50%', background: C.white, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, sel * 2)}}>
                <PencilIcon size={46} stroke={2.4} />
              </div>
            </div>
            <div style={{display: 'flex', gap: 12, marginTop: 34}}>
              {['selected', 'arranged', 'edited'].map((w, i) => {
                const v = pop(t, T.determines + 0.4 + i * 0.35, 12, 230);
                return (
                  <div key={w} style={{opacity: Math.min(1, v * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, v)})`}}>
                    <Sticker size={26} bg={C.white}>
                      {w}
                    </Sticker>
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{position: 'absolute', left: 430, top: 130, width: 370, fontFamily: FONT_UI, fontWeight: 800, fontSize: 42, lineHeight: 1.15}}>
            <span style={{display: 'inline-flex', verticalAlign: 'middle', marginRight: 10}}>
              <CheckIcon size={46} stroke={4.2} />
            </span>
            <Typed phrase="can qualify for protection" shown={['may', 'qualify', 'for', 'protection']} />
            <div style={{fontSize: 32, color: C.inkSoft, marginTop: 18, opacity: Math.min(1, prog(t, T.expression, 0.3))}}>the human-authored expression</div>
          </div>
        </Card>

        {/* it depends on the actual contribution, not the length of the prompt */}
        <At x={960} y={842} opacity={Math.min(1, dep * 2)} scale={Math.min(1.04, dep)}>
          <Sticker size={40} bg={C.mint}>
            depends on the actual human contribution, not prompt length
          </Sticker>
        </At>
      </div>
    </div>
  );
};
