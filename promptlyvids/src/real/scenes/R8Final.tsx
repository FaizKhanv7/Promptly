import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT_UI} from '../../lib/theme';
import {enter, map, pop, prog, useT} from '../../lib/anim';
import {At, Card, CheckIcon, Display, GearIcon, PersonIcon, RobotIcon, SearchIcon, ShieldIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BagIcon, BankIcon, CarIcon, ChartIcon, FlaskIcon, HospitalIcon} from '../icons';
import {NARRATION_SECONDS} from '../timing';
import {Spoken, Typed} from '../ui';

const T = {
  every: cue('Across every industry'),
  industry: cue('every industry'),
  three: cue('ask three questions'),
  q1: cue('What is the AI doing'),
  q2: cue('How do we check its result'),
  q3: cue('And which human is responsible'),
};

const SECTORS = [
  {label: 'science', icon: <FlaskIcon size={64} stroke={2} />},
  {label: 'healthcare', icon: <HospitalIcon size={64} stroke={2} />},
  {label: 'transportation', icon: <CarIcon size={64} stroke={2} />},
  {label: 'everyday apps', icon: <BagIcon size={64} stroke={2} />},
  {label: 'finance', icon: <BankIcon size={64} stroke={2} />},
  {label: 'careers', icon: <ChartIcon size={64} stroke={2} />},
];

const QUESTIONS = [
  {n: 1, at: () => T.q1, end: () => cueEnd('What is the AI doing'), phrase: 'What is the AI doing', shown: ['What', 'is', 'the', 'AI', 'doing?'], icon: <RobotIcon size={110} stroke={1.9} />, tint: C.mintSoft},
  {n: 2, at: () => T.q2, end: () => cueEnd('How do we check its result'), phrase: 'How do we check its result', shown: ['How', 'do', 'we', 'check', 'its', 'result?'], icon: <SearchIcon size={110} stroke={1.9} />, tint: C.mintSoft},
  {n: 3, at: () => T.q3, end: () => cueEnd('responsible for the decision'), phrase: 'And which human is responsible for the decision', shown: ['And', 'which', 'human', 'is', 'responsible', 'for', 'the', 'decision?'], icon: <PersonIcon size={110} stroke={1.9} />, tint: C.coralSoft},
];

export const R8Final: React.FC = () => {
  const t = useT();
  const endFrom = NARRATION_SECONDS + 0.2;
  const toEnd = map(t, endFrom - 0.35, endFrom + 0.05, 1, 0);
  const lead = prog(t, T.three, 0.3);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {toEnd > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: toEnd}}>
          {/* across every industry */}
          <div style={{position: 'absolute', left: 150, top: 170, display: 'flex', gap: 24}}>
            {SECTORS.map((s, i) => {
              const v = pop(t, T.industry + i * 0.16, 12, 210);
              return (
                <div key={s.label} style={{width: 250, height: 150, borderRadius: 30, border: `5px solid ${C.ink}`, background: C.white, boxShadow: `7px 7px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
                  {s.icon}
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, whiteSpace: 'nowrap'}}>{s.label}</div>
                </div>
              );
            })}
          </div>

          <div style={{position: 'absolute', inset: 0, opacity: 1 - prog(t, T.three - 0.4, 0.3), display: t < T.three ? 'block' : 'none'}}>
            <At x={960} y={560} style={{width: 1700}}>
              <Spoken phrase="Across every industry" size={118} highlight={[2]} />
            </At>
          </div>

          {/* three questions */}
          {QUESTIONS.map((q, i) => {
            const x = 110 + i * 590;
            const v = pop(t, q.at() - 0.05, 12, 210);
            const wait = pop(t, T.three + 0.1 + i * 0.12, 13, 200);
            const done = pop(t, q.end(), 11, 230);
            if (t < q.at() - 0.05) {
              return (
                <div key={q.n} style={{position: 'absolute', left: x, top: 380, width: 540, height: 420, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 120, color: C.grayLight, opacity: Math.min(0.9, wait * lead), transform: `scale(${0.94 + 0.06 * Math.min(1, wait)})`}}>
                  {q.n}
                </div>
              );
            }
            return (
              <Card key={q.n} x={x} y={380} w={540} h={420} shadow={q.tint === C.coralSoft ? C.coral : C.mint} style={{opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 60}px) scale(${0.88 + 0.12 * Math.min(1.05, v)})`}}>
                <div style={{position: 'absolute', left: 28, top: 24, width: 64, height: 64, borderRadius: '50%', background: C.ink, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>{q.n}</div>
                <div style={{position: 'absolute', right: 30, top: 22, width: 138, height: 138, borderRadius: 38, background: q.tint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>{q.icon}</div>
                <div style={{position: 'absolute', left: 32, right: 32, top: 190, fontFamily: FONT_UI, fontWeight: 800, fontSize: 48, lineHeight: 1.14}}>
                  <Typed phrase={q.phrase} shown={q.shown} />
                </div>
                <div style={{position: 'absolute', right: 26, bottom: 22, width: 62, height: 62, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, done * 2), transform: `scale(${Math.min(1.1, done)})`}}>
                  {q.n === 1 ? <GearIcon size={36} stroke={2.6} /> : q.n === 2 ? <CheckIcon size={38} stroke={4.4} /> : <ShieldIcon size={38} stroke={2.6} />}
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* end card */}
      <At x={960} y={420} style={enter(t, endFrom, {s: 0.8, dy: 40})}>
        <div style={{padding: '34px 70px', background: C.white, border: `7px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.mint}`}}>
          <Img src={staticFile('promptly-logo.png')} style={{height: 150, width: Math.round((150 * 752) / 152), display: 'block'}} />
        </div>
      </At>
      <At x={960} y={650} style={enter(t, endFrom + 0.25, {dy: 30})}>
        <Display size={84} style={{whiteSpace: 'nowrap'}}>AI in the Real World</Display>
      </At>
      <At x={960} y={745} style={enter(t, endFrom + 0.4, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 46, color: C.inkSoft, whiteSpace: 'nowrap'}}>Where AI shows up</div>
      </At>
    </div>
  );
};
