import React from 'react';
import {LOGO_DATA_URI} from '../future/logoData';
import {C, FONT_UI} from '../lib/theme';
import {useT} from '../lib/anim';
import {CheckIcon} from '../lib/ui';
import {cue} from './cues';

// Terms in the order the narrator introduces them.
export const TERMS = [
  {name: 'Training vs. Inference', t: () => cue('First, separate training')},
  {name: 'Carbon Footprint of AI', t: () => cue('Electricity use also affects')},
  {name: 'Data Center', t: () => cue('Where does this computing')},
  {name: 'IEA', t: () => cue('The International Energy Agency')},
  {name: 'Model Size (Parameters)', t: () => cue('The size of a model')},
  {name: 'Neuromorphic Computing', t: () => cue('Neuromorphic computing designs')},
  {name: 'Energy-Delay Product', t: () => cue('To compare chips, researchers')},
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
  const showAll = t >= cue('Here’s the practical idea');
  // The header is fully visible from the very first frame and never animates: no fade, no slide.

  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 26, height: 64, fontFamily: FONT_UI}}>
      {/* An opaque plate keeps the background texture from ever running through the logo or its label */}
      <div style={{position: 'absolute', left: 40, top: -14, width: 650, height: 88, borderRadius: 26, background: C.bg, border: `3px solid ${C.grayLight}`, boxSizing: 'border-box'}} />
      <div style={{position: 'absolute', left: 64, top: -4, height: LOGO_H, display: 'flex', alignItems: 'center'}}>
        {/* The real Promptly logo (mascot + wordmark), background removed. It already contains the name. */}
        <img src={LOGO_DATA_URI} alt="Promptly" style={{height: LOGO_H, width: LOGO_W, display: 'block'}} />
        <div style={{fontWeight: 700, fontSize: 30, color: '#555C59', marginLeft: 20, whiteSpace: 'nowrap'}}>/ Sustainable &amp; Efficient AI</div>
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
