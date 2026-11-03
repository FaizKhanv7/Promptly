import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, DocIcon, ImageIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {NoisyPicture} from '../art';
import {LockIcon, MusicIcon, QuestionIcon, ScaleIcon} from '../icons';
import {Typed} from '../ui';

const T = {
  sys: cue('These systems learn patterns'),
  data: cue('from training data'),
  images: cueWord('existing images music and text', 1),
  music: cueWord('existing images music and text', 2),
  textW: cueWord('existing images music and text', 4),
  some: cue('Some collections include'),
  copyrighted: cue('include copyrighted work'),
  how: cue('How that work was gathered'),
  permission: cueWord('permission payment and fairness', 0),
  payment: cueWord('permission payment and fairness', 1),
  fairness: cueWord('permission payment and fairness', 3),
  generating: cue('Generating a new output'),
  disappear: cue('questions disappear'),
  whether: cue('Whether training on copyrighted'),
  legal: cue('is legal'),
  still: cue('still an actively'),
  contested: cueWord('actively contested question', 1),
};

type Kind = 'image' | 'music' | 'text';
const ITEMS: {kind: Kind; at: () => number; flag: boolean}[] = [
  {kind: 'image', at: () => T.images, flag: true},
  {kind: 'image', at: () => T.images + 0.2, flag: false},
  {kind: 'image', at: () => T.images + 0.4, flag: true},
  {kind: 'music', at: () => T.music, flag: false},
  {kind: 'music', at: () => T.music + 0.2, flag: true},
  {kind: 'music', at: () => T.music + 0.4, flag: true},
  {kind: 'text', at: () => T.textW, flag: true},
  {kind: 'text', at: () => T.textW + 0.2, flag: false},
  {kind: 'text', at: () => T.textW + 0.4, flag: true},
];
const KIND_STYLE: Record<Kind, {bg: string; icon: React.ReactNode}> = {
  image: {bg: C.mintSoft, icon: <ImageIcon size={56} stroke={2.2} />},
  music: {bg: '#FFF1B8', icon: <MusicIcon size={56} stroke={2.2} />},
  text: {bg: C.coralSoft, icon: <DocIcon size={56} stroke={2.2} />},
};

export const C5Training: React.FC = () => {
  const t = useT();
  const crate = pop(t, T.sys, 12, 200);
  const label = pop(t, T.data - 0.05, 12, 210);
  const out = Math.min(prog(t, T.generating - 0.05, 0.3), 1 - prog(t, T.whether - 0.3, 0.3));
  const legal = prog(t, T.whether - 0.05, 0.3);
  const stamp = pop(t, T.contested, 10, 240);
  const chips = [
    {label: 'permission', at: T.permission, icon: <LockIcon size={44} stroke={2.4} />},
    {label: 'payment', at: T.payment, icon: <span style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>$</span>},
    {label: 'fairness', at: T.fairness, icon: <ScaleIcon size={44} stroke={2.4} />},
  ];
  const openQ = pop(t, T.how, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the collection of existing work */}
      <Card x={90} y={230} w={790} h={590} style={{opacity: Math.min(1, crate * 2), transform: `scale(${0.9 + 0.1 * Math.min(1.04, crate)})`}}>
        <div style={{height: 96, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 48, opacity: Math.min(1, label * 2 + 0.3)}}>
          <span style={{opacity: Math.min(1, label * 2)}}>Training data</span>
        </div>
        {ITEMS.map((it, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const v = pop(t, it.at(), 12, 190);
          const k = prog(t, it.at(), 0.7, easeInOut);
          const flag = pop(t, T.copyrighted + 0.12 * i, 11, 240);
          if (t < it.at() - 0.05) {
            return <div key={i} style={{position: 'absolute', left: 28 + col * 250, top: 120 + row * 150, width: 226, height: 128, borderRadius: 24, border: `5px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.sys + 0.2 + 0.07 * i, 13, 190))}} />;
          }
          return (
            <div key={i} style={{position: 'absolute', left: 28 + col * 250, top: 120 + row * 150, width: 226, height: 128, opacity: Math.min(1, v * 2), transform: `translate(${(1 - k) * -520}px, ${(1 - k) * -90}px) scale(${0.8 + 0.2 * k})`}}>
              <div style={{width: 226, height: 128, borderRadius: 24, border: `5px solid ${C.ink}`, background: KIND_STYLE[it.kind].bg, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14}}>
                {KIND_STYLE[it.kind].icon}
                <div style={{display: 'flex', flexDirection: 'column', gap: 9}}>
                  <div style={{height: 12, width: 62, borderRadius: 6, background: C.ink, opacity: 0.55}} />
                  <div style={{height: 12, width: 44, borderRadius: 6, background: C.ink, opacity: 0.3}} />
                </div>
              </div>
              {it.flag ? (
                <div style={{position: 'absolute', right: -14, top: -16, width: 50, height: 50, borderRadius: '50%', background: C.coral, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, boxSizing: 'border-box', opacity: Math.min(1, flag * 2), transform: `scale(${Math.min(1.12, flag)})`}}>
                  ©
                </div>
              ) : null}
            </div>
          );
        })}
      </Card>
      <At x={690} y={282} opacity={Math.min(1, prog(t, T.some, 0.3))} rotate={-3}>
        <Sticker size={30} bg={C.coralSoft}>
          © some copyrighted work
        </Sticker>
      </At>

      {/* the questions: permission, payment, fairness */}
      <div style={{position: 'absolute', left: 960, top: 236, width: 870, display: 'flex', gap: 16, justifyContent: 'center'}}>
        {chips.map((c) => {
          const v = pop(t, c.at, 12, 220);
          return (
            <div key={c.label} style={{opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 30}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
              <Sticker size={38} bg={C.white}>
                {c.icon}
                {c.label}?
              </Sticker>
            </div>
          );
        })}
      </div>
      <At x={1395} y={330} opacity={Math.min(1, openQ * 2)}>
        <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, color: C.inkSoft, whiteSpace: 'nowrap'}}>how the work was gathered and used</div>
      </At>

      {/* a new output does not make the questions disappear */}
      <div style={{position: 'absolute', inset: 0, opacity: out, display: out > 0.001 ? 'block' : 'none'}}>
        <At x={920} y={560} opacity={prog(t, T.generating, 0.5)} style={{transform: `scaleX(${0.4 + 0.6 * prog(t, T.generating, 0.5)})`}}>
          <ArrowIcon size={80} stroke={3.4} />
        </At>
        <At x={1395} y={600} style={enter(t, T.generating + 0.3, {dy: 40, s: 0.85})}>
          <div style={{position: 'relative', padding: 12, background: C.white, border: `6px solid ${C.ink}`, borderRadius: 28, boxShadow: `10px 10px 0 ${C.mint}`}}>
            <NoisyPicture w={400} level={0} seed={60} border={false} radius={16} />
            <div style={{position: 'absolute', left: -20, top: -30, transform: 'rotate(-5deg)'}}>
              <Sticker size={30} bg={C.mint}>
                new output
              </Sticker>
            </div>
            {[
              {x: 390, y: -26},
              {x: 360, y: 250},
              {x: -26, y: 230},
            ].map((p, i) => {
              const v = pop(t, T.disappear - 0.5 + i * 0.18, 11, 240);
              return (
                <div key={i} style={{position: 'absolute', left: p.x, top: p.y, width: 62, height: 62, borderRadius: '50%', background: C.coralSoft, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, v * 2), transform: `scale(${Math.min(1.12, v)})`}}>
                  <QuestionIcon size={36} stroke={3} />
                </div>
              );
            })}
          </div>
        </At>
      </div>

      {/* the unresolved legal question */}
      <div style={{position: 'absolute', inset: 0, opacity: legal, display: legal > 0.001 ? 'block' : 'none'}}>
        <Card x={960} y={380} w={870} h={430} shadow={C.coral} style={enter(t, T.whether - 0.05, {dx: 80, s: 0.94})}>
          <div style={{position: 'absolute', left: 36, top: 26}}>
            <Sticker size={32} bg={C.mintSoft}>
              Question 1 · the training data
            </Sticker>
          </div>
          <div style={{position: 'absolute', left: 36, top: 98, width: 590, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 52, lineHeight: 1.08, letterSpacing: -1}}>
            <Typed phrase="Whether training on copyrighted work is legal" />
          </div>
          <div style={{position: 'absolute', right: 40, top: 96, transform: `rotate(${(1 - Math.min(1, stamp)) * 0 - 8 * Math.min(1, stamp) + 4}deg)`}}>
            <ScaleIcon size={170} stroke={1.8} />
          </div>
          <div style={{position: 'absolute', left: 36, bottom: 28, opacity: Math.min(1, stamp * 2), transform: `rotate(-3deg) scale(${0.7 + 0.3 * Math.min(1.1, stamp)})`, transformOrigin: 'left center'}}>
            <div style={{display: 'inline-block', padding: '6px 28px 8px', border: `7px solid ${C.coral}`, borderRadius: 18, color: C.coral, fontFamily: FONT_UI, fontWeight: 800, fontSize: 50, letterSpacing: 1, background: C.white}}>STILL CONTESTED</div>
          </div>
        </Card>
      </div>
    </div>
  );
};
