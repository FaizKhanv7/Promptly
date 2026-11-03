import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, CheckIcon, Display, PersonIcon, RobotIcon, Scene, Sticker} from '../../lib/ui';
import {cue} from '../cues';
import {ChatIcon} from '../icons';
import {Spoken} from '../ui';

const T = {
  once: cue('Once you know'),
  allowed: cue('what’s allowed'),
  asking: cue('asking well'),
  prompt: cue('A prompt is'),
  instruction: cue('the instruction'),
  give: cue('you give an AI tool'),
};
const END = cue('Compare these two prompts') - 0.12;
const OV = 0.3;

/* ------------------------------------ a: asking well ------------------------------------ */

const AskBeat: React.FC = () => {
  const t = useT();
  const pill = pop(t, T.asking - 0.04, 12, 150);
  const bounce = Math.sin((t - T.asking) * 5) * 8;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the previous step, now done */}
      <At x={330} y={196} style={enter(t, T.allowed, {dx: -60})}>
        <Sticker size={34} bg={C.mint}>
          <CheckIcon size={34} stroke={4} />
          AI policy checked
        </Sticker>
      </At>
      <At x={960} y={330}>
        <Spoken phrase="Once you know what’s allowed" shown={['Once', 'you', 'know', 'what’s', 'allowed,']} size={60} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={960} y={510} scale={0.6 + 0.4 * Math.min(1.06, pill)} opacity={Math.min(1, pill * 2)}>
        <div style={{padding: '16px 66px', borderRadius: 56, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={150} style={{whiteSpace: 'nowrap'}}>Asking well</Display>
        </div>
      </At>
      {/* a person asks, the assistant listens */}
      <At x={560} y={720 + bounce} style={enter(t, T.asking + 0.15, {dy: 50, s: 0.7})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
          <div style={{width: 130, height: 130, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <PersonIcon size={86} stroke={2.2} />
          </div>
          <div style={{width: 120, height: 100, borderRadius: '28px 28px 28px 6px', border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 72, lineHeight: 1}}>?</div>
        </div>
      </At>
      <At x={1360} y={720} style={enter(t, T.asking + 0.3, {dy: 50, s: 0.7})}>
        <div style={{width: 130, height: 130, borderRadius: 36, border: `6px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <RobotIcon size={86} stroke={2.2} />
        </div>
      </At>
      <div style={{position: 'absolute', left: 840, top: 706, opacity: prog(t, T.asking + 0.4, 0.4)}}>
        <ArrowIcon size={84} stroke={3} />
      </div>
    </div>
  );
};

/* -------------------------------- b: a prompt is an instruction -------------------------------- */

const PromptBeat: React.FC = () => {
  const t = useT();
  const pill = pop(t, T.prompt + 0.05, 12, 150);
  const full = 'Your instruction goes here';
  const typed = Math.floor(Math.max(0, t - (T.instruction - 0.05)) * 22);
  const send = pop(t, T.give - 0.1, 11, 230);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={270}>
        <Spoken phrase="A prompt is the instruction you give an AI tool" shown={['A', 'prompt', 'is', 'the', 'instruction', 'you', 'give', 'an', 'AI', 'tool.']} size={62} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={960} y={440} scale={0.6 + 0.4 * Math.min(1.06, pill)} opacity={Math.min(1, pill * 2)}>
        <div style={{padding: '14px 66px', borderRadius: 56, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={150}>Prompt</Display>
        </div>
      </At>

      {/* the instruction box and the AI tool it is sent to */}
      <div
        style={{
          position: 'absolute',
          left: 170,
          top: 600,
          width: 1000,
          height: 130,
          borderRadius: 34,
          border: `6px solid ${C.ink}`,
          background: C.white,
          boxShadow: `10px 10px 0 ${C.mint}`,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          padding: '0 28px',
          fontFamily: FONT_UI,
          fontWeight: 700,
          fontSize: 44,
          ...enter(t, T.instruction - 0.2, {dy: 60}),
        }}
      >
        <ChatIcon size={56} stroke={2.4} />
        <span>
          {full.slice(0, typed)}
          {typed < full.length ? <span style={{opacity: Math.floor(t * 3) % 2 ? 0 : 1}}>▌</span> : null}
        </span>
        <div style={{marginLeft: 'auto', width: 84, height: 84, flex: '0 0 84px', borderRadius: 24, border: `5px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.85 + 0.15 * Math.min(1.1, send)})`}}>
          <ArrowIcon size={52} stroke={3.2} />
        </div>
      </div>
      <At x={380} y={790} style={enter(t, T.instruction, {dy: 30})}>
        <Sticker size={32} bg={C.white}>instruction</Sticker>
      </At>
      <At x={1450} y={665} style={enter(t, T.give, {dx: 70, s: 0.7})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22}}>
          <ArrowIcon size={84} stroke={3} />
          <div style={{width: 170, height: 170, borderRadius: 44, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `9px 9px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <RobotIcon size={112} stroke={2.2} />
          </div>
        </div>
      </At>
      <At x={1640} y={810} style={enter(t, T.give + 0.2, {dy: 30})}>
        <Sticker size={32} bg={C.white}>AI tool</Sticker>
      </At>
    </div>
  );
};

export const P3Ask: React.FC = () => {
  const t = useT();
  const aOut = map(t, T.prompt - 0.35, T.prompt - 0.05, 1, 0, easeInOut);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {aOut > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: aOut, transform: `translateY(${(1 - aOut) * -40}px)`}}>
          <AskBeat />
        </div>
      ) : null}
      <Scene from={T.prompt - 0.12} to={END + OV}>
        <PromptBeat />
      </Scene>
    </div>
  );
};
