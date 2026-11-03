import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, pop, prog, useT} from '../../lib/anim';
import {At, Card, CheckIcon, FlagIcon, PencilIcon, PersonIcon, RobotIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BankIcon, CapIcon, ClipboardIcon, NoteIcon} from '../icons';

const T = {
  connects: cue('This connects to the human'),
  law: cue('law requires a human author'),
  req: cue('human authorship requirement'),
  author: cue('a human author'),
  court: cue('A federal appeals court'),
  affirmed: cue('affirmed that requirement'),
  y2025: cue('in 2025'),
  so: cue('So if you use AI'),
  school: cue('school or competition project'),
  check: cue('check the rules'),
  checkEnd: cueEnd('check the rules'),
  explain: cue('explain your use when'),
  explainEnd: cueEnd('explain your use when required'),
  make: cue('make the meaningful creative'),
  makeEnd: cueEnd('decisions yourself'),
};

const MARK = (n: number) => <span style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: n}}>©</span>;

export const C7Authorship: React.FC = () => {
  const t = useT();
  const pHead = Math.min(prog(t, T.connects - 0.05, 0.3), 1 - prog(t, T.so - 0.3, 0.3));
  const pList = prog(t, T.so - 0.05, 0.3);
  const pill = pop(t, T.connects, 12, 200);

  // the authorship document slides left to make room for the court
  const slide = prog(t, T.court - 0.1, 0.7, easeInOut);
  const docX = 580 - 470 * slide;
  const person = pop(t, T.author - 0.1, 12, 220);
  const robot = pop(t, T.author + 0.3, 11, 230);
  const us = pop(t, T.req, 12, 200);
  const courtIn = pop(t, T.court - 0.05, 12, 200);
  const affirmed = pop(t, T.affirmed + 0.1, 11, 230);
  const year = pop(t, T.y2025, 10, 240);

  const rows = [
    {at: T.check, end: T.checkEnd, label: 'check the rules', icon: <ClipboardIcon size={70} stroke={2.1} />},
    {at: T.explain, end: T.explainEnd, label: 'explain your use when required', icon: <NoteIcon size={70} stroke={2.1} />},
    {at: T.make, end: T.makeEnd, label: 'make the meaningful creative decisions yourself', icon: <PencilIcon size={70} stroke={2.1} />},
  ];
  const head = pop(t, T.so + 0.3, 12, 200);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', inset: 0, opacity: pHead, display: pHead > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={208} style={{opacity: Math.min(1, pill * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, pill)})`}}>
          <div style={{padding: '8px 46px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 64, letterSpacing: -1, whiteSpace: 'nowrap'}}>Human authorship requirement</div>
        </At>

        {/* U.S. law requires a human author */}
        <div style={{position: 'absolute', left: docX, top: 300, opacity: Math.min(1, us * 2), transform: `translateY(${(1 - Math.min(1, us)) * 40}px)`}}>
          <Card x={0} y={0} w={760} h={500} style={{}}>
            <div style={{height: 96, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 20, padding: '0 28px'}}>
              {MARK(56)}
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>U.S. copyright law</div>
            </div>
            <div style={{position: 'absolute', left: 36, top: 132, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, color: C.inkSoft}}>author</div>
            <div style={{position: 'absolute', left: 36, right: 36, top: 186, display: 'flex', alignItems: 'center', gap: 22, height: 120, borderRadius: 28, border: `5px solid ${C.ink}`, boxSizing: 'border-box', padding: '0 24px', background: person > 0.2 ? C.mintSoft : C.white, opacity: Math.min(1, person * 2), transform: `translateX(${(1 - Math.min(1, person)) * -50}px)`}}>
              <div style={{width: 80, height: 80, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <PersonIcon size={52} stroke={2.2} />
              </div>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, flex: 1}}>a human author</div>
              <CheckIcon size={56} stroke={4.4} />
            </div>
            <div style={{position: 'absolute', left: 36, right: 36, top: 330, display: 'flex', alignItems: 'center', gap: 22, height: 110, borderRadius: 28, border: `5px dashed ${C.gray}`, boxSizing: 'border-box', padding: '0 24px', opacity: Math.min(1, robot * 2) * 0.9, transform: `translateX(${(1 - Math.min(1, robot)) * -50}px)`}}>
              <div style={{width: 76, height: 76, borderRadius: '50%', background: C.grayLight, border: `5px solid ${C.gray}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <RobotIcon size={46} stroke={2.2} color={C.gray} />
              </div>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, flex: 1, color: C.gray, textDecoration: 'line-through'}}>an AI system</div>
              <XIcon size={50} stroke={4.4} color={C.coral} />
            </div>
          </Card>
        </div>
        <At x={docX + 380} y={845 - 8} opacity={Math.min(1, us * 2) * (1 - slide)} scale={Math.min(1.05, us)}>
          <Sticker size={36} bg={C.white}>
            <FlagIcon size={40} stroke={2.4} />
            this is the U.S. rule
          </Sticker>
        </At>

        {/* a federal appeals court affirmed it in 2025 */}
        <Card x={1000} y={300} w={820} h={500} style={{opacity: Math.min(1, courtIn * 2), transform: `translateX(${(1 - Math.min(1, courtIn)) * 90}px) scale(${0.92 + 0.08 * Math.min(1.04, courtIn)})`}}>
          <div style={{height: 96, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 20, padding: '0 28px'}}>
            <BankIcon size={58} stroke={2.2} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>federal appeals court</div>
          </div>
          <div style={{position: 'absolute', left: 36, top: 140, display: 'flex', alignItems: 'center', gap: 22, opacity: Math.min(1, affirmed * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, affirmed)})`, transformOrigin: 'left center'}}>
            <div style={{width: 84, height: 84, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <CheckIcon size={54} stroke={4.6} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 60}}>affirmed</div>
          </div>
          <div style={{position: 'absolute', left: 36, top: 252, width: 740, fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, lineHeight: 1.15, opacity: Math.min(1, pop(t, T.affirmed + 0.35, 12, 210) * 2)}}>
            the human authorship requirement
          </div>
          <div style={{position: 'absolute', right: 36, bottom: 30, opacity: Math.min(1, year * 2), transform: `scale(${0.6 + 0.4 * Math.min(1.1, year)}) rotate(-4deg)`, transformOrigin: 'right bottom'}}>
            <div style={{padding: '0 34px 6px', border: `8px solid ${C.ink}`, borderRadius: 24, background: C.white, boxShadow: `8px 8px 0 ${C.mint}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 112, letterSpacing: -2}}>2025</div>
          </div>
        </Card>
      </div>

      {/* what to do in a school or competition project */}
      <div style={{position: 'absolute', inset: 0, opacity: pList, display: pList > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={205} style={{opacity: Math.min(1, head * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, head)})`}}>
          <Sticker size={50} bg={C.white}>
            <CapIcon size={58} stroke={2.2} />
            a school or competition project
          </Sticker>
        </At>
        {rows.map((r, i) => {
          const v = pop(t, r.at - 0.05, 12, 210);
          const c = pop(t, r.end - 0.05, 11, 230);
          const lit = t >= r.end - 0.05;
          if (t < r.at - 0.05) {
            return <div key={r.label} style={{position: 'absolute', left: 170, right: 170, top: 300 + i * 175, height: 140, borderRadius: 38, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.so + 0.35 + 0.12 * i, 13, 190))}} />;
          }
          return (
            <div key={r.label} style={{position: 'absolute', left: 170, right: 170, top: 300 + i * 175, height: 140, display: 'flex', alignItems: 'center', gap: 28, padding: '0 36px', borderRadius: 38, border: `6px solid ${C.ink}`, boxSizing: 'border-box', background: lit ? C.mintSoft : C.white, boxShadow: `10px 10px 0 ${lit ? C.mint : C.grayLight}`, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * 100}px)`}}>
              <div style={{width: 92, height: 92, flex: '0 0 92px', borderRadius: 26, border: `5px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>{r.icon}</div>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, flex: 1, whiteSpace: 'nowrap'}}>{r.label}</div>
              <div style={{width: 76, height: 76, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, c * 2), transform: `scale(${Math.min(1.12, c)})`}}>
                <CheckIcon size={48} stroke={4.6} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
