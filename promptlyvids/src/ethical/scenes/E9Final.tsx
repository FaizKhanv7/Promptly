import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT_UI} from '../../lib/theme';
import {enter, map, pop, prog, useT} from '../../lib/anim';
import {At, CheckIcon, Display, PersonIcon, SearchIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BulbIcon, ClipboardIcon, LockIcon, NoteIcon} from '../icons';
import {NARRATION_SECONDS} from '../timing';
import {Spoken} from '../ui';

/* ------------------------------ the five habits ------------------------------ */

const HABITS = [
  {phrase: 'know the rules', label: 'Know the rules', icon: <ClipboardIcon size={54} stroke={2.3} />},
  {phrase: 'do your own thinking', label: 'Do your own thinking', icon: <BulbIcon size={54} stroke={2.3} />},
  {phrase: 'explain your AI use', label: 'Explain your AI use', icon: <NoteIcon size={54} stroke={2.3} />},
  {phrase: 'protect private information', label: 'Protect private information', icon: <LockIcon size={54} stroke={2.3} />},
  {phrase: 'check what you see before you trust or share it', label: 'Check before you trust or share', icon: <SearchIcon size={54} stroke={2.3} />},
];

export const E9Habits: React.FC = () => {
  const t = useT();
  const first = cue('Here’s the habit');
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={360} y={420} style={{width: 580}}>
        <Spoken phrase="the habit to take with you" size={92} align="left" highlight={[1]} />
      </At>
      <At x={360} y={650} style={enter(t, first + 1.2, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 40, color: C.inkSoft, width: 560}}>five habits, one list</div>
      </At>
      <div style={{position: 'absolute', left: 700, top: 184, width: 1150, display: 'flex', flexDirection: 'column', gap: 18}}>
        {HABITS.map((h, i) => {
          const at = cue(h.phrase);
          const done = cueEnd(h.phrase);
          const v = pop(t, at - 0.05, 12, 210);
          const c = pop(t, done - 0.05, 11, 230);
          const lit = t >= done - 0.05;
          return (
            <div
              key={h.phrase}
              style={{
                height: 118,
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                padding: '0 28px',
                borderRadius: 34,
                border: `5px solid ${C.ink}`,
                background: lit ? C.mintSoft : C.white,
                boxShadow: `8px 8px 0 ${lit ? C.mint : C.grayLight}`,
                opacity: Math.min(1, v * 2),
                transform: `translateX(${(1 - Math.min(1, v)) * 90}px)`,
                boxSizing: 'border-box',
              }}
            >
              <div style={{width: 64, height: 64, flex: '0 0 64px', borderRadius: '50%', background: C.ink, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>{i + 1}</div>
              <div style={{width: 84, height: 84, flex: '0 0 84px', borderRadius: 24, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{h.icon}</div>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, whiteSpace: 'nowrap'}}>{h.label}</div>
              <div style={{marginLeft: 'auto', width: 64, height: 64, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, c * 2), transform: `scale(${Math.min(1.12, c)})`}}>
                <CheckIcon size={40} stroke={4.6} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------- staying in control + end card ------------------------- */

const Toggle: React.FC<{on: boolean}> = ({on}) => (
  <div style={{width: 96, height: 54, borderRadius: 999, border: `5px solid ${C.ink}`, background: on ? C.mint : C.grayLight, position: 'relative', boxSizing: 'border-box', flex: '0 0 auto'}}>
    <div style={{position: 'absolute', top: 4, left: on ? 46 : 4, width: 34, height: 34, borderRadius: '50%', background: C.white, border: `4px solid ${C.ink}`, boxSizing: 'border-box'}} />
  </div>
);

const CHOICES = ['Do my own thinking', 'Explain my AI use', 'Check before I share'];

export const E10Final: React.FC = () => {
  const t = useT();
  const lead = cue('Using AI responsibly means');
  const control = cue('in control');
  const choices = cue('of your choices');
  const bob = Math.sin(t * 2.2) * 6;
  const endFrom = NARRATION_SECONDS + 0.2;
  const toEnd = map(t, endFrom - 0.35, endFrom + 0.05, 1, 0);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {toEnd > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: toEnd}}>
          <At x={960} y={262}>
            <Spoken phrase="Using AI responsibly means" size={64} color={C.gray} font="ui" weight={700} />
          </At>
          <At x={960} y={450} style={{width: 1700}}>
            <Spoken phrase="staying in control of your choices" shown={['staying', 'in', 'control', 'of', 'your', 'choices.']} size={112} highlight={[2]} />
          </At>
          <At x={250} y={722 + bob} style={enter(t, lead + 0.5, {dy: 50, s: 0.6})}>
            <div style={{width: 170, height: 170, borderRadius: '50%', border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `10px 10px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <PersonIcon size={112} stroke={2.2} />
            </div>
          </At>
          <div style={{position: 'absolute', left: 430, top: 668, display: 'flex', gap: 22}}>
            {CHOICES.map((c, i) => {
              const at = control + i * ((choices + 0.5 - control) / 3);
              const v = pop(t, lead + 0.8 + i * 0.2, 12, 200);
              return (
                <div key={c} style={{display: 'flex', alignItems: 'center', gap: 16, padding: '0 22px', height: 108, borderRadius: 30, border: `5px solid ${C.ink}`, background: t >= at ? C.mintSoft : C.white, boxShadow: `8px 8px 0 ${t >= at ? C.mint : C.grayLight}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 31, whiteSpace: 'nowrap', opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 30}px)`}}>
                  {c}
                  <Toggle on={t >= at} />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* end card */}
      <At x={960} y={420} style={enter(t, endFrom, {s: 0.8, dy: 40})}>
        <div style={{padding: '34px 70px', background: C.white, border: `7px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.mint}`}}>
          <Img src={staticFile('promptly-logo.png')} style={{height: 150, width: Math.round((150 * 752) / 152), display: 'block'}} />
        </div>
      </At>
      <At x={960} y={650} style={enter(t, endFrom + 0.25, {dy: 30})}>
        <Display size={84} style={{whiteSpace: 'nowrap'}}>Ethical AI Usage</Display>
      </At>
      <At x={960} y={745} style={enter(t, endFrom + 0.4, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 46, color: C.inkSoft, whiteSpace: 'nowrap'}}>Using AI responsibly</div>
      </At>
    </div>
  );
};
