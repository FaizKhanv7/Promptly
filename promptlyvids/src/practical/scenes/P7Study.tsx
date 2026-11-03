import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, Display, PencilIcon, PersonIcon, RobotIcon, Scene, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {BulbIcon, ChatIcon, ClipboardIcon, QuestionIcon} from '../icons';
import {Spoken} from '../ui';

const T = {
  forSchool: cue('For school one of'),
  approaches: cue('approaches'),
  studyUse: cue('study partner use'),
  ask: cue('Ask AI to quiz you'),
  quiz: cueWord('Ask AI to quiz you', 3),
  another: cue('explain something another way'),
  brainstorm: cue('brainstorm possible essay angles'),
  critique: cue('critique a draft you wrote'),
  thenDo: cue('Then do the thinking yourself'),
  thinking: cueWord('Then do the thinking yourself', 3),
  ifYou: cue('If you couldn’t explain'),
  teacher: cue('to your teacher'),
  ownWords: cue('in your own words'),
  probably: cue('you probably need to work'),
  throughMore: cue('work through it more'),
  using: cue('before using it'),
};
const B = {
  uses: T.ask - 0.1,
  think: T.thenDo - 0.1,
  end: cue('There’s one more habit') - 0.12,
};
const OV = 0.3;

/* ----------------------------------- a: the term ----------------------------------- */

const TermBeat: React.FC = () => {
  const t = useT();
  const k = map(t, B.uses - 0.35, B.uses + 0.05, 0, 1, easeInOut);
  if (k >= 1) return null;
  const pill = pop(t, T.studyUse - 0.05, 12, 150);
  const link = prog(t, T.studyUse, 0.7, easeInOut);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - k, transform: `translateY(${-k * 40}px)`}}>
      <At x={960} y={290}>
        <Spoken phrase="For school one of the best approaches is" shown={['For', 'school,', 'one', 'of', 'the', 'best', 'approaches', 'is']} size={58} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={960} y={480} scale={0.6 + 0.4 * Math.min(1.06, pill)} opacity={Math.min(1, pill * 2)}>
        <div style={{padding: '16px 62px', borderRadius: 54, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={132} style={{whiteSpace: 'nowrap'}}>Study partner use</Display>
        </div>
      </At>
      {/* student (on "For school") and AI (on "approaches") are already there when the term lands */}
      <At x={760} y={680} style={enter(t, T.forSchool + 0.15, {dy: 50, s: 0.7})}>
        <div style={{width: 150, height: 150, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <PersonIcon size={100} stroke={2.2} />
        </div>
      </At>
      <At x={1160} y={680} style={enter(t, T.approaches, {dy: 50, s: 0.7})}>
        <div style={{width: 150, height: 150, borderRadius: 40, border: `6px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <RobotIcon size={100} stroke={2.2} />
        </div>
      </At>
      <div style={{position: 'absolute', left: 860, top: 676, width: 200 * link, height: 10, background: C.ink, borderRadius: 5, opacity: link}} />
      <At x={960} y={800} style={{opacity: link}}>
        <Sticker size={34} bg={C.white}>you + AI, working together</Sticker>
      </At>
    </div>
  );
};

/* -------------------------------- b: four ways to use it -------------------------------- */

const UseCard: React.FC<{x: number; y: number; at: number; icon: React.ReactNode; title: string; bg: string; children: React.ReactNode}> = ({x, y, at, icon, title, bg, children}) => {
  const t = useT();
  return (
    <Card x={x} y={y} w={880} h={322} style={enter(t, at - 0.08, {dy: 80, s: 0.9})}>
      <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: bg, display: 'flex', alignItems: 'center', gap: 16, padding: '0 26px', fontWeight: 800, fontSize: 42, fontFamily: FONT_UI}}>
        {icon}
        {title}
      </div>
      <div style={{padding: '18px 26px', fontFamily: FONT_UI}}>{children}</div>
    </Card>
  );
};

const UsesBeat: React.FC = () => {
  const t = useT();
  const pick = prog(t, T.quiz + 0.9, 0.3);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* quiz me */}
      <UseCard x={60} y={150} at={T.quiz} icon={<QuestionIcon size={50} stroke={2.4} />} title="Quiz me" bg="#E6F0FF">
        <div style={{fontWeight: 800, fontSize: 36, marginBottom: 16}}>Which gas do plants use in photosynthesis?</div>
        <div style={{display: 'flex', gap: 14}}>
          {['Oxygen', 'Carbon dioxide', 'Helium'].map((o, i) => {
            const sel = i === 1 && pick > 0.5;
            return (
              <div key={o} style={{flex: 1, height: 84, borderRadius: 22, border: `4px solid ${C.ink}`, background: sel ? C.mint : C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 30, textAlign: 'center', lineHeight: 1.05, transform: `scale(${sel ? 1.05 : 1})`}}>
                {sel ? <CheckIcon size={30} stroke={4} /> : null}
                {o}
              </div>
            );
          })}
        </div>
      </UseCard>

      {/* explain it another way */}
      <UseCard x={980} y={150} at={T.another} icon={<ChatIcon size={50} stroke={2.4} />} title="Explain it another way" bg="#FFF1CF">
        <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 8}}>
          <div style={{flex: 1, background: C.grayLight, border: `4px solid ${C.ink}`, borderRadius: '22px 22px 22px 6px', padding: '14px 18px', fontWeight: 700, fontSize: 30, lineHeight: 1.2}}>
            Still confusing…
          </div>
          <ArrowIcon size={56} stroke={3} />
          <div style={{flex: 1.15, background: C.mint, border: `4px solid ${C.ink}`, borderRadius: '22px 22px 6px 22px', padding: '14px 18px', fontWeight: 700, fontSize: 30, lineHeight: 1.2, ...enter(t, T.another + 0.7, {dx: 40})}}>
            Think of it like a recipe.
          </div>
        </div>
        <div style={{marginTop: 22, ...enter(t, T.another + 1.0, {dy: 20})}}>
          <Sticker size={30} bg={C.white}>same idea, new angle</Sticker>
        </div>
      </UseCard>

      {/* brainstorm essay angles */}
      <UseCard x={60} y={500} at={T.brainstorm} icon={<BulbIcon size={50} stroke={2.4} />} title="Brainstorm essay angles" bg={C.mintSoft}>
        <div style={{display: 'flex', gap: 16, marginTop: 14}}>
          {['Angle 1', 'Angle 2', 'Angle 3'].map((a, i) => (
            <div key={a} style={{flex: 1, height: 150, borderRadius: 26, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 800, fontSize: 34, ...enter(t, T.brainstorm + 0.3 + i * 0.22, {dy: 40, s: 0.7})}}>
              <BulbIcon size={52} stroke={2.4} />
              {a}
            </div>
          ))}
        </div>
      </UseCard>

      {/* critique a draft */}
      <UseCard x={980} y={500} at={T.critique} icon={<PencilIcon size={50} stroke={2.4} />} title="Critique my draft" bg="#FFE3F1">
        <div style={{display: 'flex', gap: 22, marginTop: 8}}>
          <div style={{flex: 1.2, height: 164, borderRadius: 20, border: `4px solid ${C.ink}`, background: C.white, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14}}>
            {[96, 88, 70, 92].map((w, i) => (
              <div key={i} style={{height: 14, borderRadius: 7, width: `${w}%`, background: i === 2 ? '#FFE7AE' : C.grayLight}} />
            ))}
          </div>
          <div style={{flex: 1, height: 164, borderRadius: '8px 24px 24px 24px', border: `4px solid ${C.ink}`, background: '#FFF1CF', padding: '14px 18px', fontWeight: 800, fontSize: 30, lineHeight: 1.15, ...enter(t, T.critique + 0.55, {dx: 50})}}>
            Add evidence here.
          </div>
        </div>
      </UseCard>
    </div>
  );
};

/* ------------------------------ c: you do the thinking ------------------------------ */

const ANSWER = 'Photosynthesis happens in the chloroplasts. The chlorophyll inside them captures sunlight, and the plant uses that energy to make food.';

const ThinkBeat: React.FC = () => {
  const t = useT();
  const typed = Math.floor(Math.max(0, t - (T.thenDo + 0.2)) * 30);
  const done = typed >= ANSWER.length;
  const own = pop(t, T.ownWords, 12, 220);
  const more = pop(t, T.throughMore - 0.1, 12, 220);
  const bulb = 1 + 0.06 * Math.sin(t * 5);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the AI partner: asks, then steps back */}
      <Card x={60} y={150} w={640} h={330} style={enter(t, B.think + 0.05, {dx: -100})}>
        <div style={{height: 78, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', fontWeight: 800, fontSize: 36, fontFamily: FONT_UI}}>
          <RobotIcon size={46} stroke={2.4} />
          AI study partner
        </div>
        <div style={{padding: '22px 26px', fontFamily: FONT_UI}}>
          <div style={{background: C.grayLight, border: `4px solid ${C.ink}`, borderRadius: '24px 24px 24px 6px', padding: '16px 22px', fontWeight: 700, fontSize: 36, lineHeight: 1.22}}>
            Where in a plant cell does photosynthesis happen?
          </div>
        </div>
      </Card>

      <At x={380} y={640} scale={bulb} style={enter(t, T.thinking - 0.05, {s: 0.4})}>
        <div style={{width: 250, height: 250, borderRadius: '50%', border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <BulbIcon size={150} stroke={2} />
        </div>
      </At>
      <At x={380} y={812} style={enter(t, T.thinking + 0.1, {dy: 30})}>
        <Sticker size={40} bg={C.mint} style={{boxShadow: `7px 7px 0 ${C.ink}`}}>you do the thinking</Sticker>
      </At>

      {/* the student, in their own words */}
      <Card x={740} y={150} w={1120} h={440} style={enter(t, B.think, {dx: 100})}>
        <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: '#FFF1CF', display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <PersonIcon size={52} stroke={2.4} />
          Your answer
        </div>
        <div style={{padding: '24px 32px', fontFamily: FONT_UI, fontWeight: 600, fontSize: 44, lineHeight: 1.32, minHeight: 280}}>
          {ANSWER.slice(0, typed)}
          {!done ? <span style={{opacity: Math.floor(t * 3) % 2 ? 0 : 1}}>▌</span> : null}
        </div>
      </Card>

      {/* the teacher test */}
      <div style={{position: 'absolute', left: 740, top: 626, width: 1120, display: 'flex', alignItems: 'center', gap: 22, ...enter(t, T.teacher - 0.1, {dy: 50})}}>
        <div style={{width: 110, height: 110, flex: '0 0 110px', borderRadius: '50%', border: `5px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <PersonIcon size={74} stroke={2.2} />
        </div>
        <div style={{flex: 1, background: C.white, border: `5px solid ${C.ink}`, borderRadius: '30px 30px 30px 6px', padding: '14px 26px', fontWeight: 800, fontSize: 42, lineHeight: 1.12, fontFamily: FONT_UI}}>
          Teacher: “Can you explain it?”
        </div>
      </div>
      <div style={{position: 'absolute', left: 740, top: 770, display: 'flex', gap: 18}}>
        <div style={{transform: `scale(${Math.min(1.05, own)})`, opacity: Math.min(1, own * 2), transformOrigin: 'left center'}}>
          <Sticker size={36} bg={C.mint}>
            <CheckIcon size={36} stroke={4} />
            in your own words
          </Sticker>
        </div>
        <div style={{transform: `scale(${Math.min(1.05, more)})`, opacity: Math.min(1, more * 2), transformOrigin: 'left center'}}>
          <Sticker size={36} bg="#FFF1CF">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{transform: `rotate(${(t - T.throughMore) * 200}deg)`}}>
              <path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5" />
            </svg>
            if not, work through it more
          </Sticker>
        </div>
      </div>
    </div>
  );
};

export const P7Study: React.FC = () => (
  <div style={{position: 'absolute', inset: 0}}>
    <TermBeat />
    <Scene from={B.uses} to={B.think + OV}>
      <UsesBeat />
    </Scene>
    <Scene from={B.think} to={B.end + OV}>
      <ThinkBeat />
    </Scene>
  </div>
);
