import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {At, Card, CheckIcon, RobotIcon, Sticker} from '../../lib/ui';
import {cue, cueEnd, cueWord} from '../cues';
import {Bubble, Lines, Paper, Pin} from '../ui';

const T = {
  imagine: cue('Imagine two students'),
  same: cueWord('on the same essay', 2),
  one: cue('One asks AI for feedback'),
  feedback: cueWord('AI for feedback', 2),
  drafted: cue('on a draft they wrote'),
  other: cue('The other asks AI'),
  write: cue('to write the essay'),
  submits: cue('submits it as their own'),
  both: cue('Both used AI'),
  but: cue('but they did very different things'),
  butEnd: cueEnd('very different things'),
};

const OWN = [88, 94, 70, 90, 82, 60, 86, 74]; // student A's own draft
const AI_ESSAY = [92, 88, 95, 84, 90, 78, 93, 86];

const Header: React.FC<{letter: string; name: string; bg: string; usedAt: number}> = ({letter, name, bg, usedAt}) => {
  const t = useT();
  const v = pop(t, usedAt, 12, 220);
  return (
    <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: bg, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontWeight: 800, fontSize: 42, fontFamily: FONT_UI}}>
      <span style={{width: 56, height: 56, borderRadius: '50%', background: C.white, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontSize: 34}}>{letter}</span>
      {name}
      <div style={{marginLeft: 'auto', opacity: Math.min(1, v * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, v)})`, transformOrigin: 'right center'}}>
        <Sticker size={30} bg={C.white}>
          <RobotIcon size={34} stroke={2.4} />
          used AI
        </Sticker>
      </div>
    </div>
  );
};

export const E1Hook: React.FC = () => {
  const t = useT();
  const labelsAt = T.but + 0.2;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={142} style={enter(t, T.same - 0.1, {dy: -20})}>
        <Sticker size={30} bg={C.white}>
          same essay assignment
        </Sticker>
      </At>

      {/* Student A: gets feedback on a draft they wrote */}
      <Card x={60} y={176} w={860} h={672} style={enter(t, T.imagine + 0.05, {dx: -120})}>
        <Header letter="A" name="Student A" bg={C.mintSoft} usedAt={T.both} />
        <div style={{position: 'relative', height: 580}}>
          <Paper x={28} y={22} w={380} h={476} title="My draft">
            <Lines w={OWN} t={t} color={C.mint} />
            <Pin n={1} at={T.feedback + 0.7} x={314} y={96} />
            <Pin n={2} at={T.feedback + 1.5} x={314} y={262} />
          </Paper>
          <Bubble from="user" at={T.one + 0.3} x={436} y={26} w={394}>
            Can you give me feedback on my draft?
          </Bubble>
          <Bubble from="ai" at={T.feedback + 0.6} x={436} y={246} w={394}>
            Your second point could use an example.
          </Bubble>
          <At x={430} y={538} style={enter(t, labelsAt, {dy: 24})}>
            <Sticker size={32} bg={C.mint}>
              feedback on their own draft
            </Sticker>
          </At>
        </div>
      </Card>

      {/* Student B: asks AI to write the essay and submits it */}
      <Card x={1000} y={176} w={860} h={672} style={enter(t, T.imagine + 0.25, {dx: 120})}>
        <Header letter="B" name="Student B" bg={C.coralSoft} usedAt={T.both} />
        <div style={{position: 'relative', height: 580}}>
          <Paper x={28} y={22} w={380} h={476} title="Essay">
            <Lines w={AI_ESSAY} t={t} color="#B7C0BC" writeAt={T.write + 0.2} writeDur={2} />
            {/* byline appears when it is submitted as their own */}
            <div
              style={{
                position: 'absolute',
                left: 24,
                bottom: 20,
                fontWeight: 800,
                fontSize: 30,
                opacity: prog(t, T.submits + 0.4, 0.3),
              }}
            >
              by Student B
            </div>
          </Paper>
          <Bubble from="user" at={T.write - 0.9} x={436} y={26} w={394}>
            Write my essay for me.
          </Bubble>
          <Bubble from="ai" at={T.write + 0.3} x={436} y={190} w={394}>
            Done. Here is a full essay.
          </Bubble>
          {/* submit button gets pressed on "submits it as their own" */}
          <At x={618} y={440} style={{opacity: Math.min(1, prog(t, T.write + 1.4, 0.3) * 2), transform: `scale(${1 - 0.06 * Math.max(0, Math.min(1, 1 - Math.abs((t - T.submits - 0.12) * 8)))})`}}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '16px 28px',
                borderRadius: 20,
                border: `5px solid ${C.ink}`,
                background: t >= T.submits + 0.12 ? C.ink : C.white,
                color: t >= T.submits + 0.12 ? C.white : C.ink,
                fontWeight: 800,
                fontSize: 28,
                fontFamily: FONT_UI,
                whiteSpace: 'nowrap',
              }}
            >
              {t >= T.submits + 0.12 ? <CheckIcon size={34} stroke={4} color={C.mint} /> : null}
              {t >= T.submits + 0.12 ? 'Submitted as my own' : 'Submit as my own'}
            </div>
          </At>
          <At x={430} y={538} style={enter(t, labelsAt, {dy: 24})}>
            <Sticker size={32} bg={C.coralSoft}>
              AI wrote the essay
            </Sticker>
          </At>
        </div>
      </Card>
    </div>
  );
};
