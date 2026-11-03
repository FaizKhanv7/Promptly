import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, CheckIcon, Display, PencilIcon, SearchIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BookIcon, QuestionIcon} from '../icons';
import {LOGO_DATA_URI} from '../logoData';
import {NARRATION_SECONDS} from '../timing';
import {Spoken} from '../ui';

const T = {
  future: cue('The future is uncertain'),
  uncertain: cue('is uncertain'),
  staying: cue('Staying AI-literate means'),
  ready: cue('being ready to'),
  learn: cue('to learn'),
  check: cue('check, and update'),
  update: cue('and update'),
  know: cueEnd('you know'),
};

const STEPS = [
  {label: 'learn', at: () => T.learn, icon: <BookIcon size={78} stroke={2.1} />, x: 360},
  {label: 'check', at: () => T.check, icon: <SearchIcon size={78} stroke={2.2} />, x: 960},
  {label: 'update', at: () => T.update, icon: <PencilIcon size={78} stroke={2.2} />, x: 1560},
];

export const F9Final: React.FC = () => {
  const t = useT();
  const endFrom = NARRATION_SECONDS + 0.2;
  const toEnd = map(t, endFrom - 0.35, endFrom + 0.05, 1, 0);
  const p1 = Math.min(prog(t, T.future - 0.05, 0.3), 1 - prog(t, T.staying - 0.35, 0.3));
  const p2 = prog(t, T.staying - 0.1, 0.3);
  const fog = prog(t, T.uncertain - 0.2, 1.2);
  const badge = pop(t, T.staying + 0.1, 12, 200);
  const loopBack = prog(t, T.know - 1.2, 1.0);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {toEnd > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: toEnd}}>
          {/* the future is uncertain */}
          <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
            <At x={960} y={290} style={{width: 1700}}>
              <Spoken phrase="The future is uncertain" size={112} highlight={[3]} />
            </At>
            {/* a path that fades into mist */}
            <svg width="1920" height="1080" style={{position: 'absolute', left: 0, top: 0}}>
              <path d="M180 700 C 420 560, 620 780, 900 640 S 1380 520, 1760 640" stroke={C.ink} strokeWidth="12" strokeLinecap="round" strokeDasharray="30 22" fill="none" opacity={0.9} />
            </svg>
            <div style={{position: 'absolute', left: 900, top: 470, width: 1000, height: 340, background: `linear-gradient(90deg, rgba(251,251,248,0) 0%, rgba(251,251,248,${0.95 * fog}) 55%)`}} />
            <At x={1520} y={620} opacity={fog} scale={0.7 + 0.3 * fog}>
              <QuestionIcon size={150} stroke={2} />
            </At>
          </div>

          {/* staying AI-literate: learn, check, update */}
          <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
            <At x={960} y={250} style={{opacity: Math.min(1, badge * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, badge)})`}}>
              <div style={{padding: '8px 52px 12px', background: C.mint, border: `7px solid ${C.ink}`, borderRadius: 42, boxShadow: `12px 12px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 92, letterSpacing: -2, whiteSpace: 'nowrap'}}>AI-literate</div>
            </At>
            {STEPS.map((s, i) => {
              const v = pop(t, s.at() - 0.05, 12, 210);
              const on = t >= s.at() - 0.05;
              if (!on) {
                const w = pop(t, T.staying + 0.4 + 0.15 * i, 13, 190);
                return <div key={s.label} style={{position: 'absolute', left: s.x - 115, top: 445, width: 230, height: 230, borderRadius: 58, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, w)}} />;
              }
              return (
                <React.Fragment key={s.label}>
                  {i > 0 ? (
                    <At x={(STEPS[i - 1].x + s.x) / 2} y={560} opacity={Math.min(1, v * 2)}>
                      <ArrowIcon size={90} stroke={3.8} />
                    </At>
                  ) : null}
                  <At x={s.x} y={560} style={{opacity: Math.min(1, v * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, v)})`}}>
                    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
                      <div style={{width: 230, height: 230, borderRadius: 58, border: `7px solid ${C.ink}`, background: on ? C.white : C.grayLight, boxShadow: `12px 12px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{s.icon}</div>
                      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 60}}>{s.label}</div>
                    </div>
                  </At>
                </React.Fragment>
              );
            })}
            <At x={960} y={800} opacity={loopBack} style={{transform: `scaleX(${0.4 + 0.6 * loopBack})`}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>
                <CheckIcon size={48} stroke={4.2} />
                what you think you know
              </div>
            </At>
          </div>
        </div>
      ) : null}

      {/* end card */}
      <At x={960} y={420} style={enter(t, endFrom, {s: 0.8, dy: 40})}>
        <div style={{padding: '34px 70px', background: C.white, border: `7px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.mint}`}}>
          <img src={LOGO_DATA_URI} alt="Promptly" style={{height: 150, width: Math.round((150 * 752) / 152), display: 'block'}} />
        </div>
      </At>
      <At x={960} y={650} style={enter(t, endFrom + 0.25, {dy: 30})}>
        <Display size={84} style={{whiteSpace: 'nowrap'}}>The Future of AI</Display>
      </At>
      <At x={960} y={745} style={enter(t, endFrom + 0.4, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 46, color: C.inkSoft, whiteSpace: 'nowrap'}}>How to Stay AI-Literate</div>
      </At>
    </div>
  );
};
