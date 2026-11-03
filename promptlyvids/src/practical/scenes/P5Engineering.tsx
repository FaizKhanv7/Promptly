import React from 'react';
import {C, FONT_DISPLAY, FONT_MONO, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {At, Card, CheckIcon, Display, Scene, Sticker, XIcon} from '../../lib/ui';
import {cue, cueEnd, cueWord} from '../cues';
import {BookIcon, ChatIcon, RulerIcon} from '../icons';
import {Spoken} from '../ui';

const CALLED = 'Writing prompts this way is called prompt engineering';
const T = {
  wp: cue('Writing prompts this way'),
  eng: cueWord(CALLED, 6), // the "prompt" of "prompt engineering" (words: Writing·prompts·this·way·is·called·prompt·engineering)
  engEnd: cueEnd(CALLED),
  no: cue('You don’t need a complicated formula'),
  formula: cue('complicated formula'),
  give: cue('Give the tool the context'),
  context: cue('the context it needs'),
  say: cue('say what you want'),
  limits: cue('set useful limits'),
  limitsEnd: cueEnd('set useful limits'),
};
const B = {no: T.no - 0.1, give: T.give - 0.1};
const END = cue('And your first prompt') - 0.12;
const OV = 0.3;

const CHIPS = [
  {key: 'Task', bg: '#CFF7E8', x: 340},
  {key: 'Audience', bg: '#D9E8FF', x: 690},
  {key: 'Focus', bg: '#FFE7AE', x: 1060},
  {key: 'Format', bg: '#E8DEFF', x: 1400},
];

/* --------- a: the four ingredients from the last example merge into "prompt engineering" --------- */

const NameBeat: React.FC = () => {
  const t = useT();
  const merge = prog(t, T.eng - 0.25, 0.55, easeInOut);
  const pill = pop(t, T.eng, 12, 150);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={290}>
        <Spoken phrase="Writing prompts this way is called" shown={['Writing', 'prompts', 'this', 'way', 'is', 'called']} size={62} color={C.gray} font="ui" weight={700} />
      </At>
      {CHIPS.map((c, i) => {
        const v = pop(t, T.wp + 0.1 + i * 0.12, 13, 190);
        const x = c.x + (960 - c.x) * merge;
        const y = 560 + Math.sin(t * 2 + i) * 8 * (1 - merge);
        return (
          <At key={c.key} x={x} y={y} scale={(0.8 + 0.2 * Math.min(1.08, v)) * (1 - 0.6 * merge)} opacity={Math.min(1, v * 2) * (1 - merge)}>
            <div style={{padding: '18px 40px', borderRadius: 30, border: `5px solid ${C.ink}`, background: c.bg, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT_UI, fontWeight: 800, fontSize: 46}}>
              <CheckIcon size={40} stroke={4} />
              {c.key}
            </div>
          </At>
        );
      })}
      <At x={960} y={560} scale={0.55 + 0.45 * Math.min(1.06, pill)} opacity={Math.min(1, pill * 2)}>
        <div style={{padding: '18px 66px', borderRadius: 56, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={132} style={{whiteSpace: 'nowrap'}}>Prompt engineering</Display>
        </div>
      </At>
      <At x={960} y={760} style={enter(t, T.engEnd - 0.1, {dy: 30})}>
        <Sticker size={36} bg={C.white}>
          writing prompts clearly, on purpose
        </Sticker>
      </At>
    </div>
  );
};

/* -------------------------------- b: no complicated formula -------------------------------- */

const FormulaBeat: React.FC = () => {
  const t = useT();
  const x = pop(t, T.formula + 0.35, 10, 230);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={310} y={260} w={1300} h={400} style={enter(t, B.no, {dy: 70})}>
        <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, fontFamily: FONT_MONO, fontWeight: 700, color: C.inkSoft}}>
          <div style={{fontSize: 70, letterSpacing: 2}}>Σ( task × λ ) ÷ √context²</div>
          <div style={{fontSize: 52, color: C.gray}}>f(x) = ∫ prompt · limits dx</div>
        </div>
      </Card>
      {x > 0.02 ? (
        <At x={960} y={460} scale={Math.min(1.1, x)} opacity={Math.min(1, x * 2)}>
          <div style={{width: 260, height: 260, borderRadius: '50%', background: C.coral, border: `9px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <XIcon size={170} color={C.white} stroke={3.6} />
          </div>
        </At>
      ) : null}
      <At x={960} y={760} style={enter(t, T.formula, {dy: 30})}>
        <Sticker size={44} bg={C.mint} style={{boxShadow: `7px 7px 0 ${C.ink}`}}>
          no complicated formula needed
        </Sticker>
      </At>
    </div>
  );
};

/* ------------------------------ c: context, what you want, limits ------------------------------ */

const STEPS = [
  {n: 1, title: 'Context', sub: 'what the tool needs to know', icon: <BookIcon size={96} stroke={2.2} />, at: T.context, bg: '#E6F0FF'},
  {n: 2, title: 'What you want', sub: 'say it plainly', icon: <ChatIcon size={96} stroke={2.2} />, at: T.say, bg: C.mintSoft},
  {n: 3, title: 'Useful limits', sub: 'length, level, format', icon: <RulerIcon size={96} stroke={2.2} />, at: T.limits, bg: '#FFF1CF'},
];

const GiveBeat: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={200} style={enter(t, T.give, {dy: 30})}>
        <Display size={80} style={{whiteSpace: 'nowrap'}}>Give the tool…</Display>
      </At>
      {STEPS.map((s, i) => {
        const v = pop(t, s.at - 0.08, 12, 200);
        return (
          <div
            key={s.title}
            style={{
              position: 'absolute',
              left: 90 + i * 590,
              top: 300,
              width: 560,
              height: 470,
              borderRadius: 38,
              border: `6px solid ${C.ink}`,
              background: C.white,
              boxShadow: `12px 12px 0 ${C.mint}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
              fontFamily: FONT_UI,
              opacity: Math.min(1, v * 2),
              transform: `translateY(${(1 - Math.min(1, v)) * 90}px) scale(${0.88 + 0.12 * Math.min(1.05, v)})`,
            }}
          >
            <div style={{width: 76, height: 76, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 46}}>{s.n}</div>
            <div style={{width: 170, height: 170, borderRadius: 44, border: `5px solid ${C.ink}`, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{s.icon}</div>
            <div style={{fontWeight: 800, fontSize: 56, lineHeight: 1}}>{s.title}</div>
            <div style={{fontWeight: 700, fontSize: 34, color: C.inkSoft, textAlign: 'center', padding: '0 24px', lineHeight: 1.15}}>{s.sub}</div>
          </div>
        );
      })}
    </div>
  );
};

export const P5Engineering: React.FC = () => {
  const t = useT();
  const aOut = map(t, B.no - 0.3, B.no + 0.05, 1, 0, easeInOut);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {aOut > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: aOut, transform: `translateY(${(1 - aOut) * -40}px)`}}>
          <NameBeat />
        </div>
      ) : null}
      <Scene from={B.no} to={B.give + OV}>
        <FormulaBeat />
      </Scene>
      <Scene from={B.give} to={END + OV}>
        <GiveBeat />
      </Scene>
    </div>
  );
};
