import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, FlagIcon, GearIcon, PersonIcon, RobotIcon, SearchIcon} from '../../lib/ui';
import {cue} from '../cues';
import {ChatIcon, CodeIcon, LoopIcon, WarnIcon} from '../icons';
import {Slot, TermPill} from '../parts';

const T = {
  agent: cue('Another direction is the AI'),
  term: cue('the AI agent'),
  chatbot: cue('A chatbot mainly responds'),
  question: cue('to a question'),
  agentSent: cue('An agent can take'),
  goal: cue('toward a goal'),
  search: cue('Search for information'),
  tool: cue('use a software tool'),
  code: cue('run code'),
  check: cue('check a result'),
  cont: cue('and continue'),
  useful: cue('That can be useful'),
  error: cue('another chance for an error'),
  review: cue('people still need to review'),
  did: cue('what the agent did'),
};

const STEPS = [
  {label: 'search', sub: 'for information', at: () => T.search, icon: <SearchIcon size={64} stroke={2.4} />},
  {label: 'use a tool', sub: 'software', at: () => T.tool, icon: <GearIcon size={64} stroke={2.4} />},
  {label: 'run code', sub: '', at: () => T.code, icon: <CodeIcon size={64} stroke={2.4} />},
  {label: 'check', sub: 'a result', at: () => T.check, icon: <CheckIcon size={64} stroke={3.6} />},
];
const STEP_W = 250;
const STEP_X0 = 340;
const stepX = (i: number) => STEP_X0 + i * (STEP_W + 46);

export const F3Agent: React.FC = () => {
  const t = useT();
  const bot = pop(t, T.chatbot - 0.05, 12, 200);
  const q = pop(t, T.chatbot + 0.3, 12, 220);
  const a = pop(t, T.question, 12, 220);
  const lane = pop(t, T.agentSent - 0.05, 12, 200);
  const goal = pop(t, T.goal - 0.3, 12, 210);
  const loop = pop(t, T.cont, 11, 220);
  const warnAt = (i: number) => pop(t, T.error + 0.18 * i, 11, 240);
  const rev = pop(t, T.review - 0.05, 12, 200);
  const tick = pop(t, T.did, 11, 230);
  const flow = prog(t, T.goal, 0.4);

  // lead-in: an agent with its tools appears as soon as the narrator says "Another direction is the AI agent"
  const lead = 1 - prog(t, T.term + 0.05, 0.3);
  const botIn = pop(t, T.agent - 0.05, 12, 200);
  const tool = (k: number) => pop(t, T.agent + 0.35 + 0.28 * k, 12, 220);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', inset: 0, opacity: lead, display: lead > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={250} style={enter(t, T.agent, {dy: -30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 70, whiteSpace: 'nowrap'}}>another direction</div>
        </At>
        {[
          {x: 560, y: 600, icon: <SearchIcon size={74} stroke={2.4} />, label: 'search'},
          {x: 960, y: 760, icon: <CodeIcon size={74} stroke={2.4} />, label: 'run code'},
          {x: 1360, y: 600, icon: <GearIcon size={74} stroke={2.4} />, label: 'use tools'},
        ].map((k, i) => (
          <React.Fragment key={k.label}>
            <svg width="1920" height="1080" style={{position: 'absolute', left: 0, top: 0}}>
              <path d={`M960 540L${k.x} ${k.y}`} stroke={C.ink} strokeWidth="7" strokeLinecap="round" strokeDasharray="16 14" fill="none" opacity={Math.min(1, tool(i) * 2)} />
            </svg>
            <At x={k.x} y={k.y} style={{opacity: Math.min(1, tool(i) * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, tool(i))})`}}>
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8}}>
                <div style={{width: 130, height: 130, borderRadius: 34, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `8px 8px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{k.icon}</div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>{k.label}</div>
              </div>
            </At>
          </React.Fragment>
        ))}
        <At x={960} y={500} style={{opacity: Math.min(1, botIn * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, botIn)})`}}>
          <div style={{width: 250, height: 250, borderRadius: '50%', background: C.mint, border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <RobotIcon size={160} stroke={2} />
          </div>
        </At>
      </div>
      <TermPill x={960} y={200} at={T.term} size={64}>
        AI agent
      </TermPill>

      {/* a chatbot: one response */}
      {t < T.chatbot - 0.05 ? (
        <Slot x={90} y={262} w={1740} h={110} at={T.term} />
      ) : (
        <Card x={90} y={262} w={1740} h={110} shadow={C.grayLight} radius={30} style={{opacity: Math.min(1, bot * 2), transform: `translateY(${(1 - Math.min(1, bot)) * 40}px)`}}>
          <div style={{position: 'absolute', left: 28, top: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <ChatIcon size={52} stroke={2.2} />
            chatbot
          </div>
          <div style={{position: 'absolute', left: 520, top: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: 26}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '10px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mintSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, opacity: Math.min(1, q * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, q)})`}}>
              <PersonIcon size={40} stroke={2.4} />a question
            </div>
            <div style={{opacity: Math.min(1, a * 2)}}>
              <ArrowIcon size={64} stroke={3.4} />
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '10px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, opacity: Math.min(1, a * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, a)})`}}>
              <RobotIcon size={40} stroke={2.2} />
              one response
            </div>
          </div>
        </Card>
      )}

      {/* an agent: a series of steps toward a goal */}
      {t < T.agentSent - 0.05 ? (
        <Slot x={90} y={412} w={1740} h={300} at={T.term + 0.1} />
      ) : (
        <Card x={90} y={412} w={1740} h={300} shadow={C.mint} style={{opacity: Math.min(1, lane * 2), transform: `translateY(${(1 - Math.min(1, lane)) * 40}px)`}}>
          <div style={{position: 'absolute', left: 28, top: 22, display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <RobotIcon size={52} stroke={2.2} />
            agent
          </div>
          {/* the goal */}
          <div style={{position: 'absolute', left: 28, top: 118, width: 170, height: 140, borderRadius: 30, border: `5px solid ${C.ink}`, background: C.mintSoft, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: Math.min(1, goal * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, goal)})`}}>
            <FlagIcon size={60} stroke={2.4} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>goal</div>
          </div>
        </Card>
      )}
      {t >= T.agentSent - 0.05
        ? STEPS.map((s, i) => {
            const v = pop(t, s.at() - 0.05, 12, 210);
            const w = warnAt(i);
            const x = stepX(i) - 90 - 5;
            return (
              <React.Fragment key={s.label}>
                {i > 0 ? (
                  <div style={{position: 'absolute', left: stepX(i) - 46, top: 412 + 172, opacity: Math.min(1, v * 2)}}>
                    <ArrowIcon size={42} stroke={3.6} />
                  </div>
                ) : (
                  <div style={{position: 'absolute', left: 296, top: 412 + 172, opacity: flow}}>
                    <ArrowIcon size={44} stroke={3.6} />
                  </div>
                )}
                <div style={{position: 'absolute', left: stepX(i), top: 412 + 112, width: STEP_W, height: 150, borderRadius: 30, border: `5px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px', opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 30}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
                  {s.icon}
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, lineHeight: 1.08}}>
                    {s.label}
                    {s.sub ? <div style={{fontSize: 25, color: C.inkSoft, fontWeight: 700}}>{s.sub}</div> : null}
                  </div>
                  <div style={{position: 'absolute', right: -16, top: -22, width: 54, height: 54, borderRadius: '50%', background: '#FFE98A', border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, w * 2), transform: `scale(${Math.min(1.12, w)})`}}>
                    <WarnIcon size={32} stroke={2.6} />
                  </div>
                </div>
                <div style={{display: 'none'}}>{x}</div>
              </React.Fragment>
            );
          })
        : null}
      {/* and continue: the loop */}
      {t >= T.agentSent - 0.05 ? (
        <div style={{position: 'absolute', left: stepX(4) - 6, top: 412 + 96, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 260, opacity: Math.min(1, loop * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, loop)})`}}>
          <div style={{width: 130, height: 130, borderRadius: '50%', border: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', transform: `rotate(${(t - T.cont) * 120}deg)`}}>
            <LoopIcon size={80} stroke={2.4} />
          </div>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>and continue</div>
        </div>
      ) : null}

      {/* people review what the agent did */}
      {t < T.review - 0.05 ? (
        <Slot x={90} y={742} w={1740} h={112} at={T.term + 0.2} radius={30} />
      ) : (
        <Card x={90} y={742} w={1740} h={112} shadow={C.coral} radius={30} style={{opacity: Math.min(1, rev * 2), transform: `translateY(${(1 - Math.min(1, rev)) * 40}px)`}}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 24, padding: '0 34px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>
            <div style={{width: 72, height: 72, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <PersonIcon size={46} stroke={2.2} />
            </div>
            <SearchIcon size={56} stroke={2.4} />
            people still review what the agent did
            <div style={{marginLeft: 'auto', width: 70, height: 70, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, tick * 2), transform: `scale(${Math.min(1.12, tick)})`}}>
              <CheckIcon size={44} stroke={4.4} />
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
