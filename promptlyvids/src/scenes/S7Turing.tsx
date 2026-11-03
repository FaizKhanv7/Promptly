import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../lib/anim';
import {cue, cueWord} from '../lib/cues';
import {At, Card, CheckIcon, ClockIcon, Display, GlobeIcon, PersonIcon, RobotIcon, Scene, Sticker} from '../lib/ui';

const T = {
  whether: cueWord('whether machines can think', 0),
  machines: cueWord('whether machines can think', 1),
  think: cueWord('whether machines can think', 3),
  long: cue('for a long time'),
  year: cue('In 1950'),
  name: cue('Alan Turing'),
  proposed: cue('proposed'),
  test: cue('conversation-based test'),
  person: cue('could a person'),
  tell: cue('tell whether'),
  machine: cue('talking to a machine'),
  human: cue('or another human'),
  title: cue('The Turing Test'),
  powerful: cue('powerful question'),
  passing: cue('passing a conversation test'),
  wouldNot: cue('would not'),
  byItself: cue('by itself'),
  prove: cue('prove a machine'),
  understands: cue('understands the world'),
};
const BEATS = {
  b: cue('In 1950') - 0.12,
  c: cue('could a person') - 0.12,
  d: cue('The Turing Test') - 0.12,
  end: cue('Much later') - 0.12,
};
const OV = 0.3;

/* --------------------------------- can machines think? --------------------------------- */

const ThinkBeat: React.FC = () => {
  const t = useT();
  const q = pop(t, T.think + 0.02, 10, 140);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={330}>
        <div style={{display: 'flex', gap: 38, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 148, letterSpacing: -3, whiteSpace: 'nowrap'}}>
          <span style={enter(t, T.whether - 0.03, {dy: 80})}>Can</span>
          <span style={enter(t, T.machines - 0.03, {dy: 80})}>machines</span>
          <span style={{...enter(t, T.think - 0.03, {dy: 80}), background: C.mint, borderRadius: 40, padding: '0 28px', border: `7px solid ${C.ink}`}}>think?</span>
        </div>
      </At>
      <At x={620} y={680} style={enter(t, T.machines + 0.15, {dy: 60})}>
        <div style={{width: 250, height: 250, borderRadius: 56, border: `7px solid ${C.ink}`, background: C.white, boxShadow: `12px 12px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${Math.sin(t * 2) * 3}deg)`}}>
          <RobotIcon size={170} stroke={2} />
        </div>
      </At>
      <At x={790} y={540} scale={Math.min(1.1, q)} opacity={Math.min(1, q * 2)}>
        <div style={{width: 110, height: 110, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 80}}>?</div>
      </At>
      <At x={1280} y={680} style={enter(t, T.long - 0.05, {dy: 60})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 34}}>
          <ClockIcon size={210} stroke={1.8} hand={(t - T.long) * 540} />
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 76, lineHeight: 1.02, whiteSpace: 'nowrap'}}>
            for a<br />long time
          </div>
        </div>
      </At>
    </div>
  );
};

/* ------------------------------------- 1950 ------------------------------------- */

const YearBeat: React.FC = () => {
  const t = useT();
  // the counter lands on 1950 just as the narrator says "1950"
  const n = Math.round(1900 + 50 * prog(t, T.year - 0.1, 0.55, easeInOut));
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={520} y={470} style={enter(t, T.year - 0.04, {dx: -80, s: 0.8})}>
        <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 330, letterSpacing: -8, lineHeight: 1, padding: '0 46px', border: `8px solid ${C.ink}`, borderRadius: 60, background: C.white, boxShadow: `16px 16px 0 ${C.mint}`}}>
          {n}
        </div>
      </At>
      <Card x={1000} y={226} w={860} h={200} style={enter(t, T.name - 0.04, {dx: 100})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 28, height: '100%', padding: '0 36px'}}>
          <div style={{width: 120, height: 120, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <PersonIcon size={84} stroke={2.2} />
          </div>
          <Display size={92} style={{whiteSpace: 'nowrap'}}>Alan Turing</Display>
        </div>
      </Card>
      <Card x={1000} y={470} w={860} h={340} style={enter(t, T.proposed - 0.04, {dx: 100})}>
        <div style={{padding: '24px 36px', fontFamily: FONT_UI}}>
          <div style={{fontWeight: 800, fontSize: 36, color: C.gray, ...enter(t, T.proposed, {dy: 20})}}>proposed</div>
          <div style={{marginTop: 16, display: 'flex', flexDirection: 'column', gap: 18}}>
            <div style={{alignSelf: 'flex-start', background: C.grayLight, border: `4px solid ${C.ink}`, borderRadius: '24px 24px 24px 6px', padding: '8px 24px', fontWeight: 700, fontSize: 36, ...enter(t, T.test - 0.1, {dx: -40})}}>Hello, who are you?</div>
            <div style={{alignSelf: 'flex-end', background: C.mint, border: `4px solid ${C.ink}`, borderRadius: '24px 24px 6px 24px', padding: '8px 24px', fontWeight: 700, fontSize: 36, ...enter(t, T.test + 0.25, {dx: 40})}}>Hi! Ask me anything.</div>
          </div>
          <div style={{marginTop: 22, ...enter(t, T.test + 0.3, {dy: 20})}}>
            <Sticker size={34} bg={C.mint}>a conversation-based test</Sticker>
          </div>
        </div>
      </Card>
    </div>
  );
};

/* ------------------------------ machine or human? ------------------------------ */

const SetupBeat: React.FC = () => {
  const t = useT();
  const blink = t > T.human ? (Math.floor((t - T.human) * 2.2) % 2) : -1;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={60} y={206} w={900} h={640} style={enter(t, T.person - 0.05, {dx: -100})}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <PersonIcon size={52} stroke={2.4} />
          A person, chatting
        </div>
        <div style={{padding: '30px 34px', display: 'flex', flexDirection: 'column', gap: 26, fontFamily: FONT_UI, fontWeight: 700, fontSize: 40}}>
          <div style={{alignSelf: 'flex-end', background: C.ink, color: C.white, borderRadius: '28px 28px 6px 28px', padding: '12px 28px', ...enter(t, T.person + 0.2, {dx: 50})}}>
            What did you have for lunch?
          </div>
          <div style={{alignSelf: 'flex-start', background: C.grayLight, border: `5px solid ${C.ink}`, borderRadius: '28px 28px 28px 6px', padding: '12px 28px', ...enter(t, T.tell + 0.15, {dx: -50})}}>
            A sandwich. You?
          </div>
          <div style={{alignSelf: 'flex-end', background: C.ink, color: C.white, borderRadius: '28px 28px 6px 28px', padding: '12px 28px', ...enter(t, T.machine - 0.1, {dx: 50})}}>
            Same! Was it good?
          </div>
          <div style={{alignSelf: 'flex-start', background: C.grayLight, border: `5px solid ${C.ink}`, borderRadius: '28px 28px 28px 6px', padding: '12px 28px', ...enter(t, T.human - 0.4, {dx: -50})}}>
            {t < T.human + 0.3 ? <span style={{letterSpacing: 6}}>● ● ●</span> : 'It was!'}
          </div>
        </div>
      </Card>

      <Card x={1020} y={206} w={840} h={640} style={enter(t, T.tell - 0.05, {dx: 100})}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          Who is behind the screen?
        </div>
        <div style={{position: 'absolute', left: 150, top: 130, width: 540, height: 250, borderRadius: 30, border: `6px solid ${C.ink}`, background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 210, color: C.gray, transform: `translateY(${Math.sin(t * 2.2) * 8}px)`}}>?</div>
        </div>
        <div style={{position: 'absolute', left: 40, right: 40, top: 430, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div style={{...enter(t, T.machine - 0.04, {dy: 50}), width: 300, height: 150, borderRadius: 30, border: `6px solid ${C.ink}`, background: blink === 0 ? C.mint : C.white, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 42, fontFamily: FONT_UI}}>
            <RobotIcon size={74} stroke={2.2} />
            machine
          </div>
          <div style={{...enter(t, T.human - 0.2, {s: 0.5}), fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 64}}>or</div>
          <div style={{...enter(t, T.human - 0.04, {dy: 50}), width: 300, height: 150, borderRadius: 30, border: `6px solid ${C.ink}`, background: blink === 1 ? C.mint : C.white, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 42, fontFamily: FONT_UI}}>
            <PersonIcon size={74} stroke={2.2} />
            human
          </div>
        </div>
      </Card>
    </div>
  );
};

/* --------------------------- passing the test ≠ understanding --------------------------- */

const VerdictBeat: React.FC = () => {
  const t = useT();
  const neq = pop(t, T.wouldNot, 9, 150);
  const ghost = t < T.understands - 0.05;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={820} y={250} style={enter(t, T.title - 0.04, {dy: 60, s: 0.7})}>
        <div style={{padding: '12px 56px', borderRadius: 46, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={128} style={{whiteSpace: 'nowrap'}}>Turing Test</Display>
        </div>
      </At>
      <At x={1450} y={250} style={enter(t, T.powerful, {s: 0.3})}>
        <div style={{width: 170, height: 170, borderRadius: '50%', border: `7px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 130, transform: `rotate(${Math.sin(t * 3) * 5}deg)`}}>?</div>
      </At>

      <Card x={110} y={440} w={700} h={330} style={enter(t, T.passing - 0.05, {dx: -100})}>
        <div style={{height: '100%', padding: '0 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24, fontFamily: FONT_UI}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 24}}>
            <svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5h16v11H10l-5 4v-4H4z" />
            </svg>
            <div style={{fontWeight: 800, fontSize: 54, lineHeight: 1.04}}>Passes a conversation test</div>
          </div>
          <Sticker size={34} bg={C.mint}>
            <CheckIcon size={34} stroke={4} />
            a convincing chat
          </Sticker>
        </div>
      </Card>

      <At x={960} y={605} scale={0.3 + 0.7 * Math.min(1.12, neq)} opacity={Math.min(1, neq * 2)} rotate={(1 - Math.min(1, neq)) * -30}>
        <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 260, lineHeight: 0.8, color: C.coral, WebkitTextStroke: `7px ${C.ink}`}}>≠</div>
      </At>
      <At x={960} y={742} style={enter(t, T.byItself, {dy: 30})}>
        <Sticker size={34} bg={C.white}>
          by itself
        </Sticker>
      </At>

      <Card x={1110} y={440} w={700} h={330} dashed={ghost} shadow={ghost ? null : C.mint} style={enter(t, T.prove - 0.05, {dx: 100})}>
        <div style={{height: '100%', padding: '0 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24, fontFamily: FONT_UI}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 24, opacity: ghost ? 0.35 : 1}}>
            <GlobeIcon size={100} stroke={2.2} />
            <div style={{fontWeight: 800, fontSize: 54, lineHeight: 1.04}}>Understands the world</div>
          </div>
          <div style={enter(t, T.understands + 0.25, {dy: 20})}>
            <Sticker size={34} bg={C.coralSoft}>
              not proven by the test alone
            </Sticker>
          </div>
        </div>
      </Card>
    </div>
  );
};

export const S7Turing: React.FC = () => (
  <div style={{position: 'absolute', inset: 0}}>
    <Scene from={0} to={BEATS.b + OV}>
      <ThinkBeat />
    </Scene>
    <Scene from={BEATS.b} to={BEATS.c + OV}>
      <YearBeat />
    </Scene>
    <Scene from={BEATS.c} to={BEATS.d + OV}>
      <SetupBeat />
    </Scene>
    <Scene from={BEATS.d} to={BEATS.end + OV}>
      <VerdictBeat />
    </Scene>
  </div>
);
