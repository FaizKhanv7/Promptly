import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT_UI} from '../lib/theme';
import {pop, useT} from '../lib/anim';
import {CheckIcon} from '../lib/ui';
import {cue} from './cues';

// Terms in the order the narrator introduces them.
export const TERMS = [
  {name: 'AI Policy', t: () => cue('Before you use one')},
  {name: 'Prompt', t: () => cue('A prompt is')},
  {name: 'Prompt Engineering', t: () => cue('Writing prompts this way')},
  {name: 'Iterating', t: () => cue('And your first prompt')},
  {name: 'Study Partner Use', t: () => cue('For school one of')},
  {name: 'Verification Habit', t: () => cue('There’s one more habit')},
  {name: 'Fabricated Citation', t: () => cue('Be especially careful')},
];

// promptly-logo.png is the trimmed, transparent, 4x-upscaled logo (752×152). Keep that exact ratio.
const LOGO_H = 60;
const LOGO_W = Math.round((LOGO_H * 752) / 152);

/** Promptly logo (left) + a stepper that tracks the seven terms (right). */
export const Header: React.FC = () => {
  const t = useT();
  const starts = TERMS.map((x) => x.t());
  let active = -1;
  starts.forEach((s, i) => {
    if (t >= s) active = i;
  });
  const showAll = t >= cue('So here’s the practical routine');
  const enter = pop(t, 0.5);

  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 26, height: 64, fontFamily: FONT_UI, opacity: Math.min(1, enter)}}>
      <div style={{position: 'absolute', left: 64, top: -4, height: LOGO_H, display: 'flex', alignItems: 'center'}}>
        {/* The real Promptly logo (mascot + wordmark), background removed. It already contains the name. */}
        <Img src={staticFile('promptly-logo.png')} style={{height: LOGO_H, width: LOGO_W, display: 'block'}} />
        <div style={{fontWeight: 600, fontSize: 30, color: C.gray, marginLeft: 20, whiteSpace: 'nowrap'}}>/ Practical AI Tools</div>
      </div>
      <div style={{position: 'absolute', right: 64, top: 0, display: 'flex', alignItems: 'center', gap: 10}}>
        {TERMS.map((term, i) => {
          const isActive = i === active && !showAll;
          const done = showAll || i < active;
          return (
            <div
              key={term.name}
              style={{
                height: 52,
                minWidth: 52,
                padding: isActive ? '0 22px 0 8px' : 0,
                borderRadius: 999,
                border: `4px solid ${done || isActive ? C.ink : C.grayLight}`,
                background: isActive ? C.ink : done ? C.mint : C.white,
                color: isActive ? C.white : C.ink,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                fontWeight: 800,
                fontSize: 26,
                whiteSpace: 'nowrap',
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: isActive ? C.mint : 'transparent',
                  color: C.ink,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 24,
                }}
              >
                {done ? <CheckIcon size={26} stroke={3.5} /> : i + 1}
              </div>
              {isActive ? term.name : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
