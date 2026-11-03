import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, Display, RobotIcon, Scene, SearchIcon, ShieldIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {BookIcon, QuoteIcon, QuestionIcon} from '../icons';
import {Spoken} from '../ui';

const WRONG = 'getting a name date statistic or quote wrong';
const T = {
  more: cue('There’s one more habit'),
  verification: cue('verification'),
  sound: cue('AI can sound certain'),
  name: cueWord(WRONG, 2),
  date: cueWord(WRONG, 3),
  stat: cueWord(WRONG, 4),
  quote: cueWord(WRONG, 6),
  wrong: cueWord(WRONG, 7),
  before: cue('Before relying on a factual claim'),
  claim: cue('a factual claim'),
  checkIt: cue('check it against'),
  trust: cue('a source you trust'),
};
const B = {sound: T.sound - 0.1, before: T.before - 0.1};
const END = cue('Be especially careful') - 0.12;
const OV = 0.3;

/* ------------------------------------ a: the habit ------------------------------------ */

const HabitBeat: React.FC = () => {
  const t = useT();
  const pill = pop(t, T.verification - 0.04, 12, 150);
  const ring = (t - T.verification) * 0.6;
  // the habits so far are already checked off; the new one is an empty slot until it is named
  const rowOut = map(t, T.verification - 0.25, T.verification - 0.02, 1, 0);
  const HABITS = ['AI policy', 'Prompt', 'Iterating', 'Study partner'];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {rowOut > 0 ? (
        <div style={{position: 'absolute', left: 0, top: 470, width: 1920, display: 'flex', justifyContent: 'center', gap: 22, opacity: rowOut}}>
          {HABITS.map((h, i) => (
            <div key={h} style={enter(t, T.more + 0.1 + i * 0.16, {dy: 40, s: 0.7})}>
              <Sticker size={38} bg={C.mint}>
                <CheckIcon size={38} stroke={4} />
                {h}
              </Sticker>
            </div>
          ))}
          <div style={{...enter(t, T.more + 0.8, {dy: 40, s: 0.7}), padding: '9px 38px', borderRadius: 999, border: `4px dashed ${C.gray}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, color: C.gray, display: 'flex', alignItems: 'center'}}>
            one more…
          </div>
        </div>
      ) : null}
      <At x={960} y={300}>
        <Spoken phrase="There’s one more habit that matters" shown={['There’s', 'one', 'more', 'habit', 'that', 'matters:']} size={64} color={C.gray} font="ui" weight={700} />
      </At>
      {/* rings radiate from the shield while the term is on screen */}
      <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0, opacity: pill > 0.1 ? 1 : 0}}>
        {[0, 1, 2].map((k) => {
          const p = (((ring + k / 3) % 1) + 1) % 1;
          return <circle key={k} cx={960} cy={650} r={70 + p * 220} fill="none" stroke={C.mintDeep} strokeWidth={6} opacity={(1 - p) * 0.5} />;
        })}
      </svg>
      <At x={960} y={520} scale={0.6 + 0.4 * Math.min(1.06, pill)} opacity={Math.min(1, pill * 2)}>
        <div style={{padding: '18px 70px', borderRadius: 58, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={150}>Verification</Display>
        </div>
      </At>
      <At x={960} y={690} style={enter(t, T.verification + 0.25, {s: 0.5})}>
        <div style={{width: 150, height: 150, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <ShieldIcon size={96} stroke={2.2} />
        </div>
      </At>
    </div>
  );
};

/* -------------------------- b: sounds certain, details can be wrong -------------------------- */

const DETAILS = [
  {label: 'Name', at: T.name, w: 52},
  {label: 'Date', at: T.date, w: 34},
  {label: 'Statistic', at: T.stat, w: 40},
  {label: 'Quote', at: T.quote, w: 76},
];

const CertainBeat: React.FC = () => {
  const t = useT();
  const wrong = pop(t, T.wrong - 0.05, 10, 230);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the AI, confident */}
      <div style={{position: 'absolute', left: 90, top: 210, display: 'flex', alignItems: 'center', gap: 26, ...enter(t, B.sound, {dx: -80})}}>
        <div style={{width: 140, height: 140, flex: '0 0 140px', borderRadius: 38, border: `6px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <RobotIcon size={92} stroke={2.2} />
        </div>
        <div style={{background: C.white, border: `6px solid ${C.ink}`, borderRadius: '34px 34px 34px 8px', padding: '18px 38px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 56, lineHeight: 1.1}}>
          “Here are the facts. I’m certain.”
        </div>
      </div>

      {/* the details that might be wrong */}
      <Card x={90} y={400} w={1740} h={440} style={enter(t, B.sound + 0.2, {dy: 70})}>
        <div style={{height: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 30px', padding: '28px 36px', alignContent: 'center'}}>
          {DETAILS.map((d) => {
            const v = pop(t, d.at - 0.05, 12, 220);
            const flagged = wrong > 0.15;
            if (t < d.at - 0.05) {
              // an empty slot waits (marching dashes) until its word is spoken
              return (
                <div key={d.label} style={{height: 150, position: 'relative'}}>
                  {/* grid: card 1740 − 2×36 padding − 30 gap, split in two = 819px per column */}
                  <svg width={819} height={150} style={{position: 'absolute', left: 0, top: 0}}>
                    <rect x={3} y={3} width={813} height={144} rx={28} fill="none" stroke={C.gray} strokeWidth={4} strokeDasharray="14 11" strokeDashoffset={-t * 40} />
                  </svg>
                  <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, color: C.gray}}>a fact…</div>
                </div>
              );
            }
            return (
              <div
                key={d.label}
                style={{
                  height: 150,
                  borderRadius: 28,
                  border: `5px solid ${flagged ? C.coral : C.ink}`,
                  background: flagged ? C.coralSoft : C.white,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  padding: '0 26px',
                  fontFamily: FONT_UI,
                  opacity: Math.min(1, v * 2),
                  transform: `translateY(${(1 - Math.min(1, v)) * 50}px) scale(${0.9 + 0.1 * Math.min(1.05, v)})`,
                }}
              >
                <div style={{width: 84, height: 84, flex: '0 0 84px', borderRadius: '50%', border: `5px solid ${C.ink}`, background: flagged ? C.coral : '#FFE7AE', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${flagged ? 1 + 0.12 * Math.sin(Math.min(1, wrong) * Math.PI) : 1})`}}>
                  {flagged ? <XIcon size={50} color={C.white} stroke={4.2} /> : <QuestionIcon size={52} stroke={3} />}
                </div>
                <div style={{flex: 1}}>
                  <div style={{fontWeight: 800, fontSize: 48, lineHeight: 1}}>{d.label}</div>
                  <div style={{marginTop: 16, height: 18, borderRadius: 9, width: `${d.w}%`, background: C.grayLight}} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      <At x={960} y={860} style={enter(t, T.wrong, {dy: 20})}>
        <Sticker size={32} bg={C.white}>sounds certain ≠ is correct</Sticker>
      </At>
    </div>
  );
};

/* ------------------------------ c: check the claim against a trusted source ------------------------------ */

const CheckBeat: React.FC = () => {
  const t = useT();
  const sweep = prog(t, T.checkIt - 0.05, 0.9, easeInOut);
  const ok = pop(t, T.trust + 0.3, 10, 230);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={80} y={260} w={720} h={430} style={enter(t, B.before + 0.1, {dx: -100})}>
        <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: '#FFF1CF', display: 'flex', alignItems: 'center', gap: 14, padding: '0 26px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <QuoteIcon size={46} stroke={2.4} />
          A factual claim
        </div>
        <div style={{padding: '30px 30px', display: 'flex', flexDirection: 'column', gap: 24}}>
          {[96, 88, 64].map((w, i) => (
            <div key={i} style={{height: 22, borderRadius: 11, width: `${w}%`, background: i === 1 && t >= T.claim ? '#FFE7AE' : C.grayLight}} />
          ))}
          <div style={{marginTop: 14, ...enter(t, T.claim + 0.15, {dy: 20, s: 0.7}), transformOrigin: 'left center'}}>
            <Sticker size={32} bg={C.white}>
              <QuestionIcon size={32} stroke={3} />
              true? check it
            </Sticker>
          </div>
        </div>
      </Card>

      {/* the check travels to the trusted source */}
      <At x={960} y={470} style={{opacity: Math.min(1, prog(t, T.checkIt - 0.1, 0.3))}}>
        <div style={{transform: `translateX(${(sweep - 0.5) * 36}px)`}}>
          <SearchIcon size={150} stroke={2.2} style={{filter: 'drop-shadow(5px 6px 0 rgba(46,237,180,0.9))'}} />
        </div>
      </At>
      <div style={{position: 'absolute', left: 880, top: 560, opacity: prog(t, T.checkIt, 0.4)}}>
        <ArrowIcon size={160} stroke={3} />
      </div>

      <Card x={1120} y={260} w={720} h={430} style={enter(t, T.trust - 0.3, {dx: 100})}>
        <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 14, padding: '0 26px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <BookIcon size={46} stroke={2.4} />
          A source you trust
        </div>
        <div style={{padding: '30px 30px', display: 'flex', flexDirection: 'column', gap: 24}}>
          {[92, 100, 72].map((w, i) => (
            <div key={i} style={{height: 22, borderRadius: 11, width: `${w}%`, background: i === 1 ? C.mint : C.grayLight}} />
          ))}
          <div style={{marginTop: 14, transform: `scale(${Math.min(1.05, ok)})`, opacity: Math.min(1, ok * 2), transformOrigin: 'left center'}}>
            <Sticker size={32} bg={C.mint}>
              <CheckIcon size={32} stroke={4} />
              claim matches
            </Sticker>
          </div>
        </div>
      </Card>
      <At x={960} y={800} style={enter(t, T.claim + 0.4, {dy: 30})}>
        <Sticker size={38} bg={C.white} style={{borderWidth: 4}}>
          before you rely on it, check it
        </Sticker>
      </At>
    </div>
  );
};

export const P8Verify: React.FC = () => {
  const t = useT();
  const aOut = map(t, B.sound - 0.3, B.sound + 0.05, 1, 0, easeInOut);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {aOut > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: aOut, transform: `translateY(${(1 - aOut) * -40}px)`}}>
          <HabitBeat />
        </div>
      ) : null}
      <Scene from={B.sound} to={B.before + OV}>
        <CertainBeat />
      </Scene>
      <Scene from={B.before} to={END + OV}>
        <CheckBeat />
      </Scene>
    </div>
  );
};
