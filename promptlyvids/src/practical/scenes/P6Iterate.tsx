import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, CheckIcon, Display, PersonIcon, RobotIcon, Scene, Sticker, XIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BulbIcon, LoopIcon} from '../icons';
import {Spoken} from '../ui';

const T = {
  first: cue('And your first prompt'),
  perfect: cue('to be perfect'),
  iterating: cue('Iterating means'),
  followUp: cue('follow-up instructions'),
  tryIt: cue('Try'),
  simpler: cue('Make that simpler'),
  example: cue('Give me an example'),
  shorten: cue('Shorten it to four sentences'),
  shortenEnd: cueEnd('Shorten it to four sentences'),
  guide: cue('You can guide the answer'),
  instead: cue('instead of starting over'),
};
const B = {
  term: T.iterating - 0.1,
  chat: T.tryIt - 0.1,
  guide: T.guide - 0.1,
};
const END = cue('For school one of') - 0.12;
const OV = 0.3;

const Bubble: React.FC<{side: 'user' | 'ai'; children: React.ReactNode; style?: React.CSSProperties}> = ({side, children, style}) => (
  <div
    style={{
      alignSelf: side === 'user' ? 'flex-end' : 'flex-start',
      background: side === 'user' ? C.ink : C.white,
      color: side === 'user' ? C.white : C.ink,
      border: `5px solid ${C.ink}`,
      borderRadius: side === 'user' ? '28px 28px 6px 28px' : '28px 28px 28px 6px',
      padding: '12px 26px',
      fontFamily: FONT_UI,
      fontWeight: 700,
      fontSize: 40,
      lineHeight: 1.15,
      ...style,
    }}
  >
    {children}
  </div>
);

/* --------------------- a: the first prompt does not have to be perfect --------------------- */

const FirstBeat: React.FC = () => {
  const t = useT();
  const wob = Math.sin(t * 3) * 1.5;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={300}>
        <Spoken phrase="And your first prompt doesn’t have to be perfect" shown={['And', 'your', 'first', 'prompt', 'doesn’t', 'have', 'to', 'be', 'perfect.']} size={70} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={960} y={560} rotate={wob} style={enter(t, T.first + 0.3, {dy: 60, s: 0.8})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 30}}>
          <div style={{width: 120, height: 120, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <PersonIcon size={80} stroke={2.2} />
          </div>
          <Bubble side="user" style={{fontSize: 56, padding: '20px 40px'}}>Explain photosynthesis.</Bubble>
        </div>
      </At>
      <At x={960} y={760} style={enter(t, T.perfect, {dy: 30, s: 0.7})}>
        <Sticker size={44} bg={C.mint} style={{boxShadow: `7px 7px 0 ${C.ink}`}}>
          <CheckIcon size={44} stroke={4} />
          good enough to start
        </Sticker>
      </At>
    </div>
  );
};

/* ---------------------------------- b: the term ---------------------------------- */

const TermBeat: React.FC = () => {
  const t = useT();
  const pill = pop(t, T.iterating - 0.02, 12, 150);
  const spin = (t - T.iterating) * 120;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={470} scale={0.6 + 0.4 * Math.min(1.06, pill)} opacity={Math.min(1, pill * 2)}>
        <div style={{padding: '16px 66px', borderRadius: 56, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={150}>Iterating</Display>
        </div>
      </At>
      <At x={960} y={690} style={enter(t, T.followUp - 0.4, {dy: 50, s: 0.8})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 26}}>
          <Bubble side="user">Your prompt</Bubble>
          <ArrowIcon size={70} stroke={3} />
          <Bubble side="ai">Answer</Bubble>
          <LoopIcon size={96} stroke={2.6} style={{transform: `rotate(${spin}deg)`}} />
          <Bubble side="user" style={{background: C.mint, color: C.ink}}>Follow-up</Bubble>
        </div>
      </At>
    </div>
  );
};

/* ------------------------- c: three follow-ups reshape the answer ------------------------- */

const Lines: React.FC<{n: number; widths: number[]; h?: number; gap?: number; color?: string}> = ({n, widths, h = 16, gap = 16, color = C.grayLight}) => (
  <div style={{display: 'flex', flexDirection: 'column', gap}}>
    {Array.from({length: n}).map((_, i) => (
      <div key={i} style={{height: h, borderRadius: h / 2, width: `${widths[i % widths.length]}%`, background: color}} />
    ))}
  </div>
);

const ChatBeat: React.FC = () => {
  const t = useT();
  // the answer's state follows the follow-ups: 0 original, 1 simpler, 2 + example, 3 four sentences
  const state = t >= T.shorten ? 3 : t >= T.example ? 2 : t >= T.simpler ? 1 : 0;
  const swap = (at: number) => prog(t, at, 0.4, easeInOut);
  const labels = ['original answer', 'simpler', 'with an example', 'four sentences'];
  const flash = [T.simpler, T.example, T.shorten].map((a) => Math.max(0, 1 - (t - a) * 2));
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the conversation */}
      <div style={{position: 'absolute', left: 60, top: 150, width: 800, height: 700, display: 'flex', flexDirection: 'column', gap: 22, fontFamily: FONT_UI}}>
        <Bubble side="user" style={enter(t, B.chat, {dx: 60})}>Explain photosynthesis.</Bubble>
        <Bubble side="ai" style={{...enter(t, B.chat + 0.15, {dx: -60}), minWidth: 320}}>
          <Lines n={3} widths={[100, 90, 60]} h={14} gap={12} />
        </Bubble>
        <Bubble side="user" style={{...enter(t, T.simpler - 0.05, {dx: 60}), background: C.mint, color: C.ink, transform: `scale(${1 + 0.08 * flash[0]})`, transformOrigin: 'right center'}}>
          Make that simpler.
        </Bubble>
        <Bubble side="user" style={{...enter(t, T.example - 0.05, {dx: 60}), background: C.mint, color: C.ink, transform: `scale(${1 + 0.08 * flash[1]})`, transformOrigin: 'right center'}}>
          Give me an example.
        </Bubble>
        <Bubble side="user" style={{...enter(t, T.shorten - 0.05, {dx: 60}), background: C.mint, color: C.ink, transform: `scale(${1 + 0.08 * flash[2]})`, transformOrigin: 'right center'}}>
          Shorten it to four sentences.
        </Bubble>
      </div>

      {/* the answer, as it changes */}
      <div style={{position: 'absolute', left: 940, top: 150, width: 920, height: 700, borderRadius: 34, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `12px 12px 0 ${C.mint}`, fontFamily: FONT_UI, overflow: 'hidden', ...enter(t, B.chat + 0.2, {dx: 100, s: 0.94})}}>
        <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40}}>
          <RobotIcon size={50} stroke={2.4} />
          The answer
          <div key={state} style={{marginLeft: 'auto', transform: `scale(${0.9 + 0.1 * swap([0, T.simpler, T.example, T.shorten][state])})`}}>
            <Sticker size={28} bg={state === 0 ? C.grayLight : C.mint}>{labels[state]}</Sticker>
          </div>
        </div>
        <div style={{padding: '30px 36px', position: 'relative', height: 580}}>
          {state === 0 && <Lines n={9} widths={[100, 94, 98, 86, 100, 92, 96, 70, 55]} h={16} gap={20} />}
          {state === 1 && (
            <div style={{opacity: swap(T.simpler)}}>
              <Lines n={5} widths={[90, 76, 84, 66, 45]} h={26} gap={34} color={C.mint} />
            </div>
          )}
          {state === 2 && (
            <div style={{opacity: swap(T.example)}}>
              <Lines n={3} widths={[90, 76, 60]} h={26} gap={30} />
              <div style={{marginTop: 36, borderRadius: 26, border: `5px solid ${C.ink}`, background: '#FFF1CF', padding: '22px 26px', display: 'flex', gap: 22, alignItems: 'center'}}>
                <div style={{width: 84, height: 84, flex: '0 0 84px', borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <BulbIcon size={54} stroke={2.4} />
                </div>
                <div style={{flex: 1}}>
                  <div style={{fontWeight: 800, fontSize: 36, marginBottom: 14}}>Example</div>
                  <Lines n={2} widths={[95, 70]} h={20} gap={16} />
                </div>
              </div>
            </div>
          )}
          {state === 3 && (
            <div style={{display: 'flex', flexDirection: 'column', gap: 26, opacity: swap(T.shorten)}}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, ...enter(t, T.shorten + 0.15 + i * 0.28, {dx: 60, s: 0.9})}}>
                  <div style={{width: 70, height: 70, flex: '0 0 70px', borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 42}}>{i + 1}</div>
                  <div style={{flex: 1}}>
                    <Lines n={1} widths={[[96, 84, 92, 70][i]]} h={26} gap={0} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------ d: guide, don't restart ------------------------------ */

const GuideBeat: React.FC = () => {
  const t = useT();
  const no = pop(t, T.instead - 0.05, 10, 230);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={560} y={470} style={enter(t, T.guide, {dx: -80, s: 0.8})}>
        <div style={{width: 640, padding: '34px 30px', borderRadius: 38, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`, textAlign: 'center', fontFamily: FONT_UI}}>
          <ArrowIcon size={120} stroke={3} />
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 86, lineHeight: 1}}>Guide it</div>
          <div style={{fontWeight: 700, fontSize: 38, marginTop: 10}}>reply and steer</div>
        </div>
      </At>
      <At x={1360} y={470} style={{...enter(t, T.instead - 0.1, {dx: 80, s: 0.8}), opacity: Math.min(1, pop(t, T.instead - 0.1, 12, 200) * 2) * 0.9}}>
        <div style={{position: 'relative', width: 640, padding: '34px 30px', borderRadius: 38, border: `6px dashed ${C.gray}`, background: C.white, textAlign: 'center', fontFamily: FONT_UI}}>
          <LoopIcon size={120} stroke={2.6} color={C.gray} style={{transform: `rotate(${-(t - T.instead) * 160}deg)`}} />
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 86, lineHeight: 1, color: C.gray}}>Start over</div>
          <div style={{fontWeight: 700, fontSize: 38, marginTop: 10, color: C.gray}}>from a blank page</div>
          {no > 0.02 ? (
            <div style={{position: 'absolute', right: -40, top: -50, width: 120, height: 120, borderRadius: '50%', background: C.coral, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${Math.min(1.1, no)})`}}>
              <XIcon size={76} color={C.white} stroke={4} />
            </div>
          ) : null}
        </div>
      </At>
    </div>
  );
};

export const P6Iterate: React.FC = () => {
  const t = useT();
  const aOut = map(t, B.term - 0.3, B.term + 0.05, 1, 0, easeInOut);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {aOut > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: aOut, transform: `translateY(${(1 - aOut) * -40}px)`}}>
          <FirstBeat />
        </div>
      ) : null}
      <Scene from={B.term} to={B.chat + OV}>
        <TermBeat />
      </Scene>
      <Scene from={B.chat} to={B.guide + OV}>
        <ChatBeat />
      </Scene>
      <Scene from={B.guide} to={END + OV}>
        <GuideBeat />
      </Scene>
    </div>
  );
};
