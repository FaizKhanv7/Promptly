import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {At, Card, CheckIcon, Display, PersonIcon, RobotIcon, Scene, SearchIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {BanIcon, ClipboardIcon, QuestionIcon} from '../icons';

const T = {
  before: cue('Before you use one'), // first sentence of the policy section
  check: cue('check your teachers'),
  policy: cue('AI policy', 1), // first: "school's AI policy" (the 2nd is in the closing routine)
  rules: cue('The rules can change'),
  byClass: cue('by class'),
  assignment: cueWord('by class and assignment', 3),
  an: cue('An AI tool being available'),
  available: cue('being available'),
  doesNot: cue('does not mean'),
  allows: cue('your teacher allows it'),
  task: cue('for that task'),
};
const B = {
  rules: T.rules - 0.1,
  avail: T.an - 0.1,
  end: cue('Once you know') - 0.12,
};
const OV = 0.3;

/* ---------- the syllabus: a magnifier sweeps the sections, then settles on "AI policy" ---------- */

const SECTIONS = ['Course goals', 'Grading', 'AI policy', 'Late work', 'Office hours'];
const ROW = 112; // vertical pitch of the rows
const ROW_TOP = 120; // first row's top inside the card
const LENS = 66; // the magnifier's lens centre sits ~66px right/down of the icon's top-left corner

const Syllabus: React.FC = () => {
  const t = useT();
  const find = prog(t, T.check, T.policy - T.check + 0.15, easeInOut);
  const focus = pop(t, T.policy - 0.05, 13, 190);
  const hitRow = 2;
  // lens centre (absolute): rows are 96px tall; card top 150 + border 5
  const rowCenter = (i: number) => 150 + 5 + ROW_TOP + i * ROW + 48;
  const lensY = rowCenter(0) + (rowCenter(hitRow) - rowCenter(0)) * find;
  const lensX = 520 + Math.sin(find * Math.PI * 2) * 40;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={60} y={150} w={780} h={690} style={enter(t, T.before - 0.05, {dx: -120})}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <ClipboardIcon size={52} stroke={2.4} />
          Class syllabus
        </div>
        {SECTIONS.map((s, i) => {
          const hit = i === hitRow && focus > 0.15;
          return (
            <div
              key={s}
              style={{
                position: 'absolute',
                left: 28,
                right: 28,
                top: ROW_TOP + i * ROW,
                height: 96,
                borderRadius: 24,
                border: `4px solid ${hit ? C.ink : C.grayLight}`,
                background: hit ? C.mint : C.white,
                boxShadow: hit ? `8px 8px 0 ${C.ink}` : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '0 26px',
                fontFamily: FONT_UI,
                fontWeight: 800,
                fontSize: 44,
                transform: `scale(${hit ? 1 + 0.03 * Math.min(1, focus) : 1})`,
              }}
            >
              <div style={{display: 'flex', flexDirection: 'column', gap: 11, width: 74}}>
                <div style={{height: 10, borderRadius: 5, background: hit ? C.ink : C.grayLight}} />
                <div style={{height: 10, borderRadius: 5, background: hit ? C.ink : C.grayLight, width: '70%'}} />
              </div>
              <span style={{color: hit ? C.ink : C.inkSoft}}>{s}</span>
              {hit ? (
                <span style={{marginLeft: 'auto', transform: `scale(${Math.min(1.1, focus)})`}}>
                  <CheckIcon size={52} stroke={4} />
                </span>
              ) : null}
            </div>
          );
        })}
      </Card>
      <div style={{position: 'absolute', left: lensX - LENS, top: lensY - LENS, width: 150, height: 150, opacity: prog(t, T.check - 0.05, 0.3), transform: `rotate(${-8 + Math.sin(find * 8) * 6}deg)`}}>
        <SearchIcon size={150} stroke={2.2} style={{filter: 'drop-shadow(5px 6px 0 rgba(46,237,180,0.9))'}} />
      </div>
    </div>
  );
};

/* --------------------- the rules change by class and assignment --------------------- */

const CLASSES = [
  {cls: 'English', task: 'Essay draft', state: 'Brainstorming only', icon: <CheckIcon size={50} stroke={4} />, bg: C.mintSoft, at: T.byClass},
  {cls: 'Biology', task: 'Lab report', state: 'No AI', icon: <BanIcon size={50} stroke={3} color={C.coral} />, bg: C.coralSoft, at: T.byClass + 0.35},
  {cls: 'Math', task: 'Homework', state: 'Ask first', icon: <QuestionIcon size={50} stroke={3} />, bg: '#FFF1CF', at: T.assignment},
];

const RulesBeat: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={1380} y={190} style={enter(t, T.rules, {dy: 30})}>
        <Display size={64} style={{whiteSpace: 'nowrap'}}>
          Rules change
        </Display>
      </At>
      {CLASSES.map((c, i) => {
        const v = pop(t, c.at - 0.05, 13, 190);
        const stamp = pop(t, c.at + 0.25, 11, 230);
        return (
          <div
            key={c.cls}
            style={{
              position: 'absolute',
              left: 900,
              top: 250 + i * 192,
              width: 960,
              height: 168,
              borderRadius: 32,
              border: `5px solid ${C.ink}`,
              background: C.white,
              boxShadow: `10px 10px 0 ${C.mint}`,
              display: 'flex',
              alignItems: 'center',
              gap: 26,
              padding: '0 30px',
              fontFamily: FONT_UI,
              opacity: Math.min(1, v * 2),
              transform: `translateX(${(1 - Math.min(1, v)) * 140}px) scale(${0.94 + 0.06 * Math.min(1.04, v)})`,
            }}
          >
            <div style={{flex: '0 0 300px'}}>
              <div style={{fontWeight: 800, fontSize: 54, lineHeight: 1}}>{c.cls}</div>
              <div style={{fontWeight: 700, fontSize: 34, color: C.inkSoft, marginTop: 8}}>{c.task}</div>
            </div>
            <div
              style={{
                flex: 1,
                height: 104,
                borderRadius: 26,
                border: `4px solid ${C.ink}`,
                background: stamp > 0.15 ? c.bg : C.grayLight,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 16,
                fontWeight: 800,
                fontSize: 44,
                transform: `scale(${0.9 + 0.1 * Math.min(1.1, stamp)})`,
              }}
            >
              {stamp > 0.15 ? (
                <>
                  {c.icon}
                  {c.state}
                </>
              ) : (
                <span style={{color: C.gray}}>policy?</span>
              )}
            </div>
          </div>
        );
      })}
      <At x={1380} y={846} style={enter(t, T.assignment + 0.5, {dy: 20})}>
        <Sticker size={30} bg={C.white}>
          example policies · yours will differ
        </Sticker>
      </At>
    </div>
  );
};

/* ---------------------------- available ≠ allowed ---------------------------- */

const AvailBeat: React.FC = () => {
  const t = useT();
  const neq = pop(t, T.doesNot, 9, 150);
  const q = pop(t, T.allows - 0.05, 12, 190);
  const stop = pop(t, T.task - 0.05, 10, 220);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={110} y={250} w={720} h={500} style={enter(t, T.available - 0.05, {dx: -120})}>
        <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, fontFamily: FONT_UI}}>
          <div style={{width: 190, height: 190, borderRadius: 48, border: `6px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <RobotIcon size={124} stroke={2.2} />
          </div>
          <div style={{fontWeight: 800, fontSize: 54}}>AI tool</div>
          <Sticker size={38} bg={C.mint}>
            <CheckIcon size={38} stroke={4} />
            available
          </Sticker>
        </div>
      </Card>

      <At x={960} y={500} scale={0.3 + 0.7 * Math.min(1.12, neq)} opacity={Math.min(1, neq * 2)} rotate={(1 - Math.min(1, neq)) * -30}>
        <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 250, lineHeight: 0.8, color: C.coral, WebkitTextStroke: `7px ${C.ink}`}}>≠</div>
      </At>

      <Card x={1090} y={250} w={720} h={500} style={enter(t, T.allows - 0.2, {dx: 120})}>
        <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, fontFamily: FONT_UI}}>
          <div style={{width: 190, height: 190, borderRadius: 48, border: `6px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <PersonIcon size={124} stroke={2.2} />
          </div>
          <div style={{fontWeight: 800, fontSize: 54, textAlign: 'center', lineHeight: 1.05}}>Teacher allows it</div>
          <div style={{transform: `scale(${Math.min(1.05, q)})`, opacity: Math.min(1, q * 2)}}>
            <Sticker size={38} bg={stop > 0.2 ? C.coralSoft : '#FFF1CF'}>
              {stop > 0.2 ? <BanIcon size={38} stroke={3} color={C.coral} /> : <QuestionIcon size={38} stroke={3} />}
              {stop > 0.2 ? 'for that task? check' : 'for this task?'}
            </Sticker>
          </div>
        </div>
      </Card>
    </div>
  );
};

/* ------------------------------------ scene ------------------------------------ */

export const P2Policy: React.FC = () => {
  const t = useT();
  // the syllabus (with the magnifier resting on "AI policy") stays up beside the class cards, then makes room for ≠
  const syllabusOut = map(t, B.avail - 0.05, B.avail + 0.25, 1, 0);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {syllabusOut > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: syllabusOut}}>
          <Syllabus />
        </div>
      ) : null}
      <Scene from={B.rules} to={B.avail + OV}>
        <RulesBeat />
      </Scene>
      <Scene from={B.avail} to={B.end + OV}>
        <AvailBeat />
      </Scene>
    </div>
  );
};
