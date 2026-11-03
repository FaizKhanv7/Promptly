import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, map, pop, useT} from '../../lib/anim';
import {ArrowIcon, At, CheckIcon, Display, PencilIcon, PersonIcon, RobotIcon, SearchIcon, Sticker} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BulbIcon, ClipboardIcon, LoopIcon} from '../icons';
import {NARRATION_SECONDS} from '../timing';
import {Spoken} from '../ui';

const STEPS = [
  {label: 'Check the AI policy', icon: <ClipboardIcon size={58} stroke={2.4} />, bg: '#E6F0FF', phrase: 'check the AI policy'},
  {label: 'Write a clear prompt', icon: <PencilIcon size={58} stroke={2.4} />, bg: '#FFF1CF', phrase: 'write a clear prompt'},
  {label: 'Refine the response', icon: <LoopIcon size={58} stroke={2.4} />, bg: '#EAE1FF', phrase: 'refine the response'},
  {label: 'Strengthen your own thinking', icon: <BulbIcon size={58} stroke={2.4} />, bg: C.mintSoft, phrase: 'use it to strengthen your own thinking'},
  {label: 'Verify the facts', icon: <SearchIcon size={58} stroke={2.4} />, bg: '#FFE3F1', phrase: 'verify the facts'},
];

const T = {
  routine: cue('So here’s the practical routine'),
  routineEnd: cueEnd('So here’s the practical routine'),
  final: cue('AI is most useful'),
  stay: cue('you stay in charge'),
  work: cue('of the work'),
  workEnd: cueEnd('of the work'),
};

/* ---------------------------------- the five-step routine ---------------------------------- */

export const P10Routine: React.FC = () => {
  const t = useT();
  const ROW_H = 112;
  const TOP = 196;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={168} style={enter(t, T.routine, {dy: 30})}>
        <Display size={72} style={{whiteSpace: 'nowrap'}}>
          The practical routine
        </Display>
      </At>
      {STEPS.map((s, i) => {
        const start = cue(s.phrase);
        const end = cueEnd(s.phrase);
        const v = pop(t, start - 0.05, 13, 200);
        const done = pop(t, end, 11, 240);
        return (
          <div
            key={s.label}
            style={{
              position: 'absolute',
              left: 280,
              top: TOP + 50 + i * (ROW_H + 14),
              width: 1360,
              height: ROW_H,
              borderRadius: 34,
              border: `5px solid ${C.ink}`,
              background: done > 0.2 ? C.mintSoft : C.white,
              boxShadow: `9px 9px 0 ${C.mint}`,
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              padding: '0 28px',
              fontFamily: FONT_UI,
              fontWeight: 800,
              fontSize: 50,
              opacity: Math.min(1, v * 2),
              transform: `translateX(${(1 - Math.min(1, v)) * -140}px) scale(${0.94 + 0.06 * Math.min(1.04, v)})`,
            }}
          >
            <div style={{width: 62, height: 62, flex: '0 0 62px', borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontSize: 38}}>{i + 1}</div>
            <div style={{width: 84, height: 84, flex: '0 0 84px', borderRadius: 24, border: `4px solid ${C.ink}`, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{s.icon}</div>
            <div style={{flex: 1, whiteSpace: 'nowrap'}}>{s.label}</div>
            <div style={{width: 64, height: 64, flex: '0 0 64px', borderRadius: '50%', background: done > 0.2 ? C.mint : 'transparent', border: `4px solid ${done > 0.2 ? C.ink : C.grayLight}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${done > 0.02 ? 0.9 + 0.2 * Math.sin(Math.min(1, done) * Math.PI * 0.5 + 0.4) : 1})`}}>
              {done > 0.2 ? <CheckIcon size={42} stroke={4.2} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ---------------------------- final line + end card ---------------------------- */

export const P11Final: React.FC = () => {
  const t = useT();
  const arrow = pop(t, T.stay + 0.2, 12, 190);
  const bob = Math.sin(t * 2.2) * 6;
  const endFrom = NARRATION_SECONDS + 0.2;
  const toEnd = map(t, endFrom - 0.35, endFrom + 0.05, 1, 0);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {toEnd > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: toEnd}}>
          <At x={960} y={290}>
            <Spoken phrase="AI is most useful when" size={66} color={C.gray} font="ui" weight={700} />
          </At>
          <At x={960} y={470} style={{width: 1760}}>
            <Spoken phrase="you stay in charge of the work" shown={['you', 'stay', 'in', 'charge', 'of', 'the', 'work.']} size={108} highlight={[3]} />
          </At>
          {/* the AI is there from the first word ("AI is most useful"); you take the lead on "you stay in charge" */}
          <At x={1280} y={700} style={enter(t, T.final - 0.05, {dy: 60, s: 0.6})}>
            <div style={{width: 160, height: 160, borderRadius: 44, border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <RobotIcon size={104} stroke={2.2} />
            </div>
          </At>
          <At x={1280} y={832} style={enter(t, T.final + 0.25, {dy: 20})}>
            <Sticker size={32} bg={C.white}>AI assists</Sticker>
          </At>
          <At x={640} y={700 + bob} style={enter(t, T.stay, {dy: 60, s: 0.6})}>
            <div style={{width: 190, height: 190, borderRadius: '50%', border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `10px 10px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <PersonIcon size={124} stroke={2.2} />
            </div>
          </At>
          <At x={960} y={700} opacity={Math.min(1, arrow * 2)} scale={Math.min(1.05, arrow)}>
            <ArrowIcon size={110} stroke={3.2} />
          </At>
          <At x={640} y={832} style={enter(t, T.stay + 0.4, {dy: 20})}>
            <Sticker size={32} bg={C.mint}>you lead</Sticker>
          </At>
        </div>
      ) : null}

      {/* end card */}
      <At x={960} y={420} style={enter(t, endFrom, {s: 0.8, dy: 40})}>
        <div style={{padding: '34px 70px', background: C.white, border: `7px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.mint}`}}>
          <Img src={staticFile('promptly-logo.png')} style={{height: 150, width: Math.round((150 * 752) / 152), display: 'block'}} />
        </div>
      </At>
      <At x={960} y={650} style={enter(t, endFrom + 0.25, {dy: 30})}>
        <Display size={78} style={{whiteSpace: 'nowrap'}}>Practical AI Tools &amp; Techniques</Display>
      </At>
      <At x={960} y={745} style={enter(t, endFrom + 0.4, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 46, color: C.inkSoft, whiteSpace: 'nowrap'}}>Using AI well</div>
      </At>
    </div>
  );
};
