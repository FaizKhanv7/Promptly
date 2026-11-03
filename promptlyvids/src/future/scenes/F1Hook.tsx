import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, DocIcon, ImageIcon, SparkIcon, XIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {BookIcon, ChartIcon, ChatIcon, CodeIcon, MusicIcon} from '../icons';
import {Spoken} from '../ui';

const T = {
  tools: cue('AI tools keep changing'),
  changing: cue('keep changing'),
  instead: cue('So instead of trying'),
  memorize: cue('to memorize every new product'),
  product: cueEnd('every new product'),
  helps: cue('it helps to understand'),
  directions: cue('the directions'),
  moving: cue('the technology is moving'),
  questions: cue('and the questions that stay'),
  stay: cue('questions that stay important'),
};

const ICONS = [
  <ChatIcon key="c" size={72} stroke={2.2} />,
  <ImageIcon key="i" size={72} stroke={2.2} />,
  <MusicIcon key="m" size={72} stroke={2.2} />,
  <CodeIcon key="d" size={72} stroke={2.2} />,
  <ChartIcon key="h" size={72} stroke={2.2} />,
  <DocIcon key="o" size={72} stroke={2.2} />,
];

export const F1Hook: React.FC = () => {
  const t = useT();
  const p1 = 1 - prog(t, T.helps - 0.35, 0.3);
  const p2 = Math.min(prog(t, T.helps - 0.05, 0.3), 1 - prog(t, T.questions - 0.4, 0.3));
  const p3 = prog(t, T.questions - 0.15, 0.3);

  // tool tiles: always churning, a new face on each tile every so often
  const tiles = [0, 1, 2, 3, 4, 5];
  const note = pop(t, T.memorize - 0.05, 12, 200);
  const strike = prog(t, T.product - 0.25, 0.4);
  const dir = (k: number) => prog(t, T.directions + 0.35 * k, 0.7);
  const q = (k: number) => pop(t, T.questions + 0.3 * k, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* AI tools keep changing; do not try to memorize every new product */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={205} style={{width: 1700}}>
          <Spoken phrase="AI tools keep changing" size={84} highlight={[3]} />
        </At>
        {tiles.map((i) => {
          const v = pop(t, T.tools + 0.1 + 0.16 * i, 12, 210);
          const slot = Math.floor((t - T.tools) / 0.9 + i * 0.37);
          const face = ((slot % ICONS.length) + ICONS.length) % ICONS.length;
          const phase = ((t - T.tools) / 0.9 + i * 0.37) % 1;
          const flash = phase < 0.22 ? 1 - phase / 0.22 : 0;
          return (
            <div key={i} style={{position: 'absolute', left: 130 + (i % 3) * 330, top: 330 + Math.floor(i / 3) * 250, width: 280, height: 210, borderRadius: 40, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `10px 10px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, v * 2) * (t > T.memorize + 2.2 ? 0.8 : 1), transform: `translateY(${(1 - Math.min(1, v)) * 50}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
              <div style={{transform: `scale(${1 - 0.15 * flash}) rotate(${flash * -6}deg)`}}>{ICONS[face]}</div>
              <div style={{position: 'absolute', right: -14, top: -20, padding: '2px 16px 4px', borderRadius: 999, background: C.mint, border: `4px solid ${C.ink}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 26, opacity: flash, transform: `rotate(6deg) scale(${0.8 + 0.2 * flash})`}}>NEW</div>
            </div>
          );
        })}
        {/* memorizing every new product: a list that never ends */}
        {t >= T.memorize - 0.05 ? (
          <Card x={1130} y={300} w={640} h={470} shadow={C.coral} style={{opacity: Math.min(1, note * 2), transform: `translateX(${(1 - Math.min(1, note)) * 80}px) scale(${0.94 + 0.06 * Math.min(1.04, note)})`}}>
            <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: C.coralSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 26px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 31}}>
              <BookIcon size={42} stroke={2.4} />
              memorize every new product
            </div>
            <div style={{position: 'absolute', left: 30, right: 30, top: 108, display: 'flex', flexDirection: 'column', gap: 18}}>
              {Array.from({length: 8}).map((_, i) => {
                const v = pop(t, T.memorize + 0.12 * i, 12, 220);
                return (
                  <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * 40}px)`}}>
                    <div style={{width: 34, height: 34, borderRadius: 10, border: `4px solid ${C.ink}`, boxSizing: 'border-box'}} />
                    <div style={{height: 18, width: `${[78, 60, 88, 52, 70, 84, 64, 76][i]}%`, borderRadius: 9, background: C.grayLight}} />
                  </div>
                );
              })}
            </div>
            <div style={{position: 'absolute', left: 24, right: 24, top: 205, height: 0, borderTop: `9px solid ${C.coral}`, borderRadius: 5, transformOrigin: 'left', transform: `scaleX(${strike}) rotate(-12deg)`, opacity: strike}} />
            <div style={{position: 'absolute', right: 26, bottom: 22, width: 90, height: 90, borderRadius: '50%', background: C.coral, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, strike * 2), transform: `scale(${Math.min(1.1, strike)})`}}>
              <XIcon size={58} stroke={4.6} />
            </div>
          </Card>
        ) : null}
      </div>

      {/* understand the directions the technology is moving */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={215} style={enter(t, T.helps, {dy: -30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 60, whiteSpace: 'nowrap'}}>understand the directions</div>
        </At>
        <At x={960} y={560} style={{opacity: Math.min(1, pop(t, T.helps + 0.2, 12, 200) * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, pop(t, T.helps + 0.2, 12, 200))})`}}>
          <div style={{width: 230, height: 230, borderRadius: '50%', background: C.mint, border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <SparkIcon size={120} stroke={2} />
          </div>
        </At>
        {[
          {angle: -150, len: 420, label: ''},
          {angle: -90, len: 300, label: ''},
          {angle: -30, len: 420, label: ''},
        ].map((a, k) => {
          const g = dir(k);
          const rad = (a.angle * Math.PI) / 180;
          const x2 = 960 + Math.cos(rad) * a.len * g;
          const y2 = 560 + Math.sin(rad) * a.len * g * 0.78;
          return (
            <React.Fragment key={k}>
              <svg width="1920" height="1080" style={{position: 'absolute', left: 0, top: 0}}>
                <path d={`M${960 + Math.cos(rad) * 125} ${560 + Math.sin(rad) * 125} L${x2} ${y2}`} stroke={C.ink} strokeWidth="9" strokeLinecap="round" strokeDasharray="22 16" fill="none" opacity={Math.min(1, g * 2)} />
              </svg>
              <div style={{position: 'absolute', left: x2 - 38, top: y2 - 38, width: 76, height: 76, borderRadius: '50%', background: C.white, border: `7px solid ${C.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, g * 2), transform: `scale(${Math.min(1.1, g)})`}}>
                <ArrowIcon size={40} stroke={4} style={{transform: `rotate(${a.angle}deg)`}} />
              </div>
            </React.Fragment>
          );
        })}
        <At x={960} y={800} opacity={Math.min(1, prog(t, T.moving, 0.4))}>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 40, color: C.inkSoft, whiteSpace: 'nowrap'}}>where the technology is moving</div>
        </At>
      </div>

      {/* the questions that stay important */}
      <div style={{position: 'absolute', inset: 0, opacity: p3, display: p3 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={215} style={enter(t, T.questions, {dy: -30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 60, whiteSpace: 'nowrap'}}>the questions that stay important</div>
        </At>
        {[0, 1, 2].map((k) => {
          const v = q(k);
          return (
            <div key={k} style={{position: 'absolute', left: 190 + k * 520, top: 330, width: 440, height: 400, borderRadius: 44, border: `7px solid ${C.ink}`, background: k === 1 ? C.mint : C.white, boxShadow: `14px 14px 0 ${k === 1 ? C.ink : C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 60}px) rotate(${(k - 1) * 3}deg) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
              <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 280, lineHeight: 1}}>?</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
