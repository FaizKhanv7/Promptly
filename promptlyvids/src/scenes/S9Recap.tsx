import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../lib/anim';
import {cue, cueEnd, cueWord} from '../lib/cues';
import {ArrowIcon, At, Card, CheckIcon, Display, DocIcon, PersonIcon, Scene, SparkIcon, Spoken, Sticker, XIcon} from '../lib/ui';
import {NARRATION_SECONDS} from '../lib/timing';

const T = {
  big: cue('Here’s the big picture'),
  today: cue('today’s AI', 2), // 2nd occurrence: "today's AI learns patterns" (the 1st is in the "how does…" question)
  patterns: cue('learns patterns'),
  data: cue('from data'),
  useful: cue('incredibly useful'),
  mistakes: cue('make mistakes'),
  itCan: cue('It can also'),
  notSame: cue('isn’t the same'),
  human: cue('human understanding'),
  best: cue('The best question'),
  canAI: cue('Can AI do this'),
  also: cue('It’s also'),
  how: cue('How does it work'),
  check: cue('when should I check'),
  answerEnd: cueEnd('its answer'),
};
const FLOW_END = T.itCan - 0.1;
const MIST_END = T.best - 0.1;
const Q1_END = T.also - 0.1;
const OV = 0.3;

const SHORT = ['Narrow AI', 'AGI', 'Machine learning', 'Neural network', 'LLM', 'Hallucination', 'Turing Test', 'Transformer'];

/* ------------------------------- data → patterns → useful ------------------------------- */

const FlowBeat: React.FC = () => {
  const t = useT();
  const step = (x: number, label: string, icon: React.ReactNode, bg: string, at: number, key: string) => (
    <div
      key={key}
      style={{
        position: 'absolute',
        left: x,
        top: 380,
        width: 480,
        height: 350,
        borderRadius: 38,
        border: `6px solid ${C.ink}`,
        background: bg,
        boxShadow: `12px 12px 0 ${C.ink}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 22,
        fontFamily: FONT_UI,
        fontWeight: 800,
        fontSize: 64,
        ...enter(t, at - 0.05, {dy: 90, s: 0.7}),
      }}
    >
      {icon}
      {label}
    </div>
  );
  const arrow = (x: number, at: number, k: string) => (
    <div key={k} style={{position: 'absolute', left: x, top: 520, ...enter(t, at, {dx: -30})}}>
      <ArrowIcon size={90} stroke={3} />
    </div>
  );
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={324} style={enter(t, T.today, {dy: 30})}>
        <Sticker size={38} bg={C.white}>
          today’s AI
        </Sticker>
      </At>
      {step(100, 'Data', <DocIcon size={120} stroke={2} />, C.white, T.data, 'data')}
      {arrow(600, T.data + 0.3, 'a1')}
      {step(720, 'Patterns', <SparkIcon size={120} stroke={2} />, C.mint, T.patterns, 'patterns')}
      {arrow(1220, T.useful - 0.2, 'a2')}
      {step(1340, 'Useful', <CheckIcon size={120} stroke={3} />, C.mintSoft, T.useful, 'useful')}
    </div>
  );
};

/* ----------------------------- mistakes, and not human understanding ----------------------------- */

const MistakesBeat: React.FC = () => {
  const t = useT();
  const neq = pop(t, T.notSame, 9, 150);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={90} y={300} w={780} h={470} style={enter(t, T.itCan - 0.05, {dx: -100})}>
        <div style={{padding: '30px 38px', fontFamily: FONT_UI}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 20, fontWeight: 800, fontSize: 56, ...enter(t, T.mistakes - 0.05, {dy: 30})}}>
            <div style={{width: 84, height: 84, borderRadius: '50%', background: C.coral, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <XIcon size={50} color={C.white} stroke={4.2} />
            </div>
            Makes mistakes
          </div>
          <div style={{marginTop: 34, background: C.coralSoft, border: `5px solid ${C.ink}`, borderRadius: '28px 28px 28px 6px', padding: '16px 28px', fontWeight: 700, fontSize: 40, lineHeight: 1.3, ...enter(t, T.mistakes + 0.1, {dy: 40})}}>
            The tallest mountain on Earth is Mount Kilimanjaro.
          </div>
          <div style={{marginTop: 24, ...enter(t, T.mistakes + 0.5, {dy: 20})}}>
            <Sticker size={32} bg={C.white}>
              illustrative example
            </Sticker>
          </div>
        </div>
      </Card>

      <Card x={990} y={300} w={840} h={470} style={enter(t, T.notSame - 0.05, {dx: 100})}>
        <div style={{height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '0 24px', fontFamily: FONT_UI}}>
          <div style={{...enter(t, T.notSame, {dy: 40}), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, fontWeight: 800, fontSize: 44}}>
            <div style={{width: 160, height: 160, borderRadius: 40, border: `6px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontSize: 86}}>AI</div>
            <span style={{whiteSpace: 'nowrap'}}>Today’s AI</span>
          </div>
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 190, lineHeight: 0.8, color: C.coral, WebkitTextStroke: `6px ${C.ink}`, transform: `scale(${0.3 + 0.7 * Math.min(1.12, neq)})`, opacity: Math.min(1, neq * 2)}}>≠</div>
          <div style={{...enter(t, T.human - 0.05, {dy: 40}), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, fontWeight: 800, fontSize: 44, textAlign: 'center', lineHeight: 1.05}}>
            <div style={{width: 160, height: 160, borderRadius: 40, border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <PersonIcon size={110} stroke={2.2} />
            </div>
            Human<br />understanding
          </div>
        </div>
      </Card>
    </div>
  );
};

/* ------------------------------------ the best question ------------------------------------ */

const QuestionBeat: React.FC = () => {
  const t = useT();
  const strike = prog(t, T.also - 0.4, 0.4);
  const q = pop(t, T.best, 9, 80);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* a big soft "?" grows behind the text and keeps drifting while the lead-in is spoken */}
      <At x={1440} y={520} scale={0.5 + 0.5 * Math.min(1.04, q)} rotate={Math.sin(t * 1.4) * 7 + 8} opacity={Math.min(1, q * 2) * (1 - 0.6 * strike)}>
        <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 760, lineHeight: 0.9, color: C.mintSoft, transform: `translateY(${Math.sin(t * 2) * 12}px)`}}>?</div>
      </At>
      <At x={960} y={330}>
        <Spoken phrase="The best question to ask isn’t just" size={72} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={960} y={540} style={{opacity: 1 - 0.55 * strike}}>
        <div style={{position: 'relative', padding: '0 20px'}}>
          <Spoken phrase="Can AI do this" shown={['“Can', 'AI', 'do', 'this?”']} size={170} />
          {/* only mounted once it has width: a 0-width box with a border still paints a visible dot */}
          {strike > 0.02 ? (
            <div style={{position: 'absolute', left: 0, top: '52%', height: 12, width: `${strike * 100}%`, background: C.coral, borderRadius: 6, border: `3px solid ${C.ink}`, boxSizing: 'border-box'}} />
          ) : null}
        </div>
      </At>
    </div>
  );
};

const FinalQuestion: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={218} style={enter(t, T.also - 0.04, {dy: 30})}>
        <Sticker size={50} bg={C.mint} style={{boxShadow: `8px 8px 0 ${C.ink}`}}>
          <SparkIcon size={50} stroke={2.6} />
          It’s also…
        </Sticker>
      </At>
      <At x={960} y={540} style={{width: 1620}}>
        <Spoken
          phrase="How does it work, and when should I check its answer"
          shown={['“How', 'does', 'it', 'work,', 'and', 'when', 'should', 'I', 'check', 'its', 'answer?”']}
          size={124}
          highlight={[3, 8]}
        />
      </At>
    </div>
  );
};

/* ------------------------------------------ end card ------------------------------------------ */

const EndCard: React.FC = () => {
  const t = useT();
  const from = NARRATION_SECONDS + 0.2;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={420} style={enter(t, from, {s: 0.8, dy: 40})}>
        <div style={{padding: '34px 70px', background: C.white, border: `7px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.mint}`}}>
          <Img src={staticFile('promptly-logo.png')} style={{height: 150, width: Math.round((150 * 752) / 152), display: 'block'}} />
        </div>
      </At>
      <At x={960} y={650} style={enter(t, from + 0.25, {dy: 30})}>
        <Display size={84} style={{whiteSpace: 'nowrap'}}>AI Fundamentals</Display>
      </At>
      <At x={960} y={745} style={enter(t, from + 0.4, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 44, color: C.inkSoft, whiteSpace: 'nowrap'}}>What AI actually is</div>
      </At>
    </div>
  );
};

export const S9Recap: React.FC = () => {
  const t = useT();
  const bpOut = map(t, T.today - 0.3, T.today + 0.1, 1, 0);
  const endFrom = cue('its answer') + 0.9;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Scene from={T.big - 0.1} to={FLOW_END + OV}>
        {/* the big-picture heading stays up; the term row yields to the flow */}
        <div style={{position: 'absolute', inset: 0}}>
          <At x={960} y={196} style={{width: 1500}}>
            <Spoken phrase="Here’s the big picture" shown={['Here’s', 'the', 'big', 'picture:']} size={92} highlight={[3]} />
          </At>
          <div style={{position: 'absolute', inset: 0, opacity: bpOut}}>
            <BigPictureTerms />
          </div>
          <FlowBeat />
        </div>
      </Scene>
      <Scene from={FLOW_END} to={MIST_END + OV}>
        <MistakesBeat />
      </Scene>
      <Scene from={MIST_END} to={Q1_END + OV}>
        <QuestionBeat />
      </Scene>
      <Scene from={Q1_END} to={endFrom + OV}>
        <FinalQuestion />
      </Scene>
      <Scene from={endFrom} to={NARRATION_SECONDS + 2.6} outDur={0.01}>
        <EndCard />
      </Scene>
    </div>
  );
};

const BigPictureTerms: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 400, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '18px 18px'}}>
      {SHORT.map((s, i) => (
        <div key={s} style={{...enter(t, T.big + 0.95 + i * 0.1, {dy: 30, s: 0.7})}}>
          <Sticker size={38} bg={i % 2 ? C.white : C.mintSoft}>
            <span style={{fontFamily: FONT_UI}}>{i + 1}</span>
            {s}
          </Sticker>
        </div>
      ))}
    </div>
  );
};
