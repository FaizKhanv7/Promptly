import React from 'react';
import {C, FONT_DISPLAY, FONT_MONO, FONT_UI} from '../lib/theme';
import {easeInOut, enter, map, pop, prog, rand, useT} from '../lib/anim';
import {cue, cueEnd, cueWord} from '../lib/cues';
import {ArrowIcon, At, Card, CheckIcon, Display, GearIcon, MailIcon, PencilIcon, ShieldIcon, Scene, Spoken, Sticker, XIcon} from '../lib/ui';

const T = {
  approach: cue('One common approach'),
  ml: cue('machine learning'),
  instead: cue('Instead of writing'),
  rule: cue('separate rule'),
  every: cue('every possible situation'),
  everyEnd: cueEnd('every possible situation'),
  devs: cue('developers give'),
  system: cue('a system examples'),
  examples: cueWord('a system examples', 2),
  adjusts: cue('The system adjusts'),
  find: cue('find patterns'),
  inThose: cue('in those examples'),
  filter: cue('A spam filter'),
  learn: cue('can learn'),
  emails: cueWord('can learn from emails', 3),
  labeled: cue('labeled spam and not spam'),
  spamTag: cueWord('labeled spam and not spam', 1),
  notTag: cueWord('labeled spam and not spam', 3),
};

const END_SCENE = cue('A neural network') - 0.12;

/* ------------------------- the term, then it docks top-left ------------------------- */

const TermReveal: React.FC = () => {
  const t = useT();
  const k = map(t, T.instead - 0.3, T.instead + 0.3, 0, 1, easeInOut);
  const pill = pop(t, T.ml - 0.04, 12, 150);
  // the pill is ~1350px wide at scale 1: dock it so its left edge sits at x≈64 under the logo
  const S_END = 0.3;
  const x = 960 + (64 + (1350 * S_END) / 2 - 960) * k;
  const y = 450 + (152 - 450) * k;
  const s = 1 + (S_END - 1) * k;
  return (
    <>
      <At x={960} y={282} style={{opacity: 1 - k}}>
        <Spoken phrase="One common approach is" size={66} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={x} y={y} scale={s * (0.6 + 0.4 * Math.min(1.06, pill))} opacity={Math.min(1, pill * 2)}>
        <div style={{padding: '14px 58px', borderRadius: 50, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
          <Display size={150} style={{whiteSpace: 'nowrap'}}>Machine learning</Display>
        </div>
      </At>
    </>
  );
};

/* ----------------------------- rules vs. examples ----------------------------- */

const RULES = [
  {s: 'if “free prize” → spam', at: T.rule},
  {s: 'if unknown sender → spam?', at: T.every},
  {s: 'if it has a link → spam?', at: T.every + 0.4},
  {s: 'if ALL CAPS → spam?', at: T.every + 0.8},
  {s: 'if … → spam?', at: T.every + 1.2},
];

const RulesVsExamples: React.FC = () => {
  const t = useT();
  const dim = map(t, T.devs - 0.05, T.devs + 0.3, 0, 1);
  const cross = pop(t, T.devs + 0.05, 11, 200);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* rules */}
      <Card x={60} y={206} w={820} h={640} style={{...enter(t, T.instead, {dx: -120}), filter: dim > 0 ? `grayscale(${dim * 0.8})` : undefined, opacity: 1 - dim * 0.35}}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <PencilIcon size={50} stroke={2.4} />
          One rule per situation
        </div>
        {RULES.map((r, i) => (
          <div
            key={r.s}
            style={{
              position: 'absolute',
              left: 30,
              right: 30,
              top: 118 + i * 84,
              height: 68,
              borderRadius: 18,
              border: `4px solid ${C.ink}`,
              background: C.white,
              display: 'flex',
              alignItems: 'center',
              padding: '0 22px',
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: 33,
              ...enter(t, r.at, {dx: -60, s: 0.92}),
            }}
          >
            {r.s}
          </div>
        ))}
        <div style={{position: 'absolute', left: 30, bottom: 28, ...enter(t, T.every + 1.3, {dy: 30})}}>
          <Sticker size={32} bg={C.coralSoft}>
            a new rule for every situation…
          </Sticker>
        </div>
      </Card>
      {/* drawn outside the card so the card's dimming doesn't muddy it */}
      {cross > 0.02 ? (
        <div style={{position: 'absolute', left: 470 - 90, top: 526 - 90, width: 180, height: 180, borderRadius: '50%', background: C.coral, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${Math.min(1.1, cross)})`}}>
          <XIcon size={110} color={C.white} stroke={3.6} />
        </div>
      ) : null}

      {/* examples → system */}
      <Card x={980} y={206} w={880} h={640} style={enter(t, T.devs - 0.05, {dx: 120})}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <MailIcon size={50} stroke={2.4} />
          Examples
        </div>
        {/* the system */}
        <div
          style={{
            position: 'absolute',
            left: 500,
            top: 170,
            width: 310,
            height: 360,
            borderRadius: 34,
            border: `6px solid ${C.ink}`,
            background: C.mint,
            boxShadow: `10px 10px 0 ${C.ink}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            fontFamily: FONT_UI,
            fontWeight: 800,
            fontSize: 50,
            ...enter(t, T.system - 0.05, {s: 0.7}),
          }}
        >
          <GearIcon size={110} stroke={2} style={{transform: `rotate(${(t - T.system) * 60}deg)`}} />
          System
        </div>
        {/* example emails flying into it */}
        {[0, 1, 2, 3].map((i) => {
          const at = T.examples + i * 0.2;
          const v = prog(t, at, 0.7);
          const x0 = -130, x1 = 36;
          const sink = prog(t, at + 1.0, 0.5, easeInOut);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x0 + (x1 - x0) * v + sink * 330,
                top: 136 + i * 118,
                width: 400,
                height: 100,
                borderRadius: 22,
                border: `4px solid ${C.ink}`,
                background: C.white,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '0 20px',
                opacity: Math.min(1, v * 2) * (1 - sink * 0.0),
                transform: `scale(${1 - sink * 0.15})`,
              }}
            >
              <div style={{width: 52, height: 52, borderRadius: '50%', background: [C.mintSoft, '#EAF0FF', '#FFF3D6', C.coralSoft][i], border: `4px solid ${C.ink}`}} />
              <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{height: 16, borderRadius: 8, background: C.grayLight, width: '88%'}} />
                <div style={{height: 14, borderRadius: 7, background: C.grayLight, width: '62%'}} />
              </div>
            </div>
          );
        })}
        <div style={{position: 'absolute', left: 36, bottom: 30, ...enter(t, T.examples + 0.9, {dy: 30})}}>
          <Sticker size={32} bg={C.mint}>
            <CheckIcon size={32} stroke={4} />
            developers give examples
          </Sticker>
        </div>
      </Card>
    </div>
  );
};

/* ----------------------------- adjusting to find patterns ----------------------------- */

const PLOT = {x: 760, y: 206, w: 1100, h: 640};
const CLUSTER_A = {x: 280, y: 400};
const CLUSTER_B = {x: 790, y: 230};
const PTS = Array.from({length: 30}, (_, i) => {
  const a = i < 15;
  const c = a ? CLUSTER_A : CLUSTER_B;
  return {x: c.x + (rand(i + 1) - 0.5) * 300, y: c.y + (rand(i + 40) - 0.5) * 250, a};
});

const Patterns: React.FC = () => {
  const t = useT();
  const mid = {x: (CLUSTER_A.x + CLUSTER_B.x) / 2, y: (CLUSTER_A.y + CLUSTER_B.y) / 2};
  const target = Math.atan2(CLUSTER_B.x - CLUSTER_A.x, -(CLUSTER_B.y - CLUSTER_A.y)); // perpendicular to the A→B vector
  const lineT = T.adjusts + 0.9;
  const decay = Math.exp(-3.0 * Math.max(0, t - lineT)) * Math.cos(8 * Math.max(0, t - lineT));
  const theta = target + (-1.0) * decay;
  const lineV = prog(t, lineT - 0.15, 0.3);
  const blob = pop(t, T.find + 0.25, 13, 150);
  const knob = (i: number) => {
    const settle = Math.exp(-1.6 * Math.max(0, t - T.adjusts));
    const base = [0.72, 0.3, 0.55][i];
    return base + settle * Math.sin(6 * (t - T.adjusts) + i * 2.1) * 0.28;
  };
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the system: knobs that adjust themselves */}
      <Card x={60} y={206} w={640} h={640} style={enter(t, T.adjusts - 0.1, {dx: -100})}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <GearIcon size={50} stroke={2.4} style={{transform: `rotate(${(t - T.adjusts) * 140}deg)`}} />
          System adjusts itself
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{position: 'absolute', left: 48, right: 48, top: 160 + i * 140, height: 84}}>
            <div style={{position: 'absolute', left: 0, right: 0, top: 34, height: 16, borderRadius: 8, background: C.grayLight, border: `3px solid ${C.ink}`}} />
            <div style={{position: 'absolute', left: 0, width: `${knob(i) * 100}%`, top: 34, height: 16, borderRadius: 8, background: C.mint, border: `3px solid ${C.ink}`}} />
            <div style={{position: 'absolute', left: `calc(${knob(i) * 100}% - 28px)`, top: 14, width: 56, height: 56, borderRadius: '50%', background: C.white, border: `5px solid ${C.ink}`, boxShadow: `0 5px 0 ${C.ink}`}} />
          </div>
        ))}
      </Card>
      {/* the examples, and the pattern it finds */}
      <Card x={PLOT.x} y={PLOT.y} w={PLOT.w} h={PLOT.h} style={enter(t, T.adjusts - 0.05, {dx: 100})}>
        <svg width={PLOT.w} height={PLOT.h} style={{position: 'absolute', left: -5, top: -5}}>
          {blob > 0.02 ? (
            <>
              <ellipse cx={CLUSTER_A.x} cy={CLUSTER_A.y} rx={210 * Math.min(1, blob)} ry={165 * Math.min(1, blob)} fill={C.mintSoft} stroke={C.mintDeep} strokeWidth={5} strokeDasharray="14 10" />
              <ellipse cx={CLUSTER_B.x} cy={CLUSTER_B.y} rx={210 * Math.min(1, blob)} ry={165 * Math.min(1, blob)} fill="#EEF0F0" stroke={C.gray} strokeWidth={5} strokeDasharray="14 10" />
            </>
          ) : null}
          {lineV > 0 ? (
            <line
              x1={mid.x - Math.cos(theta) * 420 * lineV}
              y1={mid.y - Math.sin(theta) * 420 * lineV}
              x2={mid.x + Math.cos(theta) * 420 * lineV}
              y2={mid.y + Math.sin(theta) * 420 * lineV}
              stroke={C.ink}
              strokeWidth={8}
              strokeLinecap="round"
            />
          ) : null}
          {PTS.map((p, i) => {
            const v = Math.min(1, pop(t, T.adjusts + 0.02 * i, 13, 220));
            return p.a ? (
              <circle key={i} cx={p.x} cy={p.y} r={17 * v} fill={C.mint} stroke={C.ink} strokeWidth={5} />
            ) : (
              <rect key={i} x={p.x - 16 * v} y={p.y - 16 * v} width={32 * v} height={32 * v} rx={7} fill={C.white} stroke={C.ink} strokeWidth={5} />
            );
          })}
        </svg>
        <div style={{position: 'absolute', left: 30, top: 24, ...enter(t, T.inThose - 0.05, {dy: 20})}}>
          <Sticker size={32} bg={C.white}>
            examples
          </Sticker>
        </div>
        <div style={{position: 'absolute', right: 30, bottom: 28, ...enter(t, T.find + 0.35, {dy: 30})}}>
          <Sticker size={34} bg={C.mint}>
            patterns found
          </Sticker>
        </div>
      </Card>
    </div>
  );
};

/* --------------------------------- spam filter example -------------------------------- */

const FY = 550; // vertical centre of the spam-filter beat
const SPAMS = ['FREE PRIZE!!!', 'Click now to claim', 'You’ve won $$$'];
const HAMS = ['Lab notes for Friday', 'Your order shipped', 'Schedule update'];

const EmailChip: React.FC<{x: number; y: number; text: string; tag: string; tagAt: number; at: number; spam: boolean}> = ({x, y, text, tag, tagAt, at, spam}) => {
  const t = useT();
  const tg = Math.min(1, pop(t, tagAt, 11, 220));
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 470,
        height: 112,
        borderRadius: 26,
        border: `5px solid ${C.ink}`,
        background: tg > 0.2 ? (spam ? C.coralSoft : C.mintSoft) : C.white,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '0 22px',
        fontFamily: FONT_UI,
        ...enter(t, at, {dy: -70}),
      }}
    >
      <div style={{width: 56, height: 56, flex: '0 0 56px', borderRadius: '50%', border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <MailIcon size={34} stroke={2.4} />
      </div>
      <div style={{fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap'}}>{text}</div>
      {tg > 0.02 ? (
        <div style={{position: 'absolute', right: -14, top: -22, transform: `scale(${tg}) rotate(${spam ? -6 : 5}deg)`}}>
          <Sticker size={30} bg={spam ? C.coral : C.mint} color={spam ? C.white : C.ink}>
            {tag}
          </Sticker>
        </div>
      ) : null}
    </div>
  );
};

const SpamFilter: React.FC = () => {
  const t = useT();
  const learn = pop(t, T.learn, 12, 180);
  const spin = (t - T.learn) * 220;
  const flow = (t * 1.1) % 1;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* flow arrows into the filter */}
      <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0, opacity: Math.min(1, learn)}}>
        {[0, 1].map((side) => {
          const x1 = side === 0 ? 590 : 1330;
          const x2 = side === 0 ? 760 : 1160;
          return [0, 1, 2].map((k) => {
            const p = (flow + k / 3) % 1;
            return <circle key={`${side}-${k}`} cx={x1 + (x2 - x1) * p} cy={FY} r={9} fill={side === 0 ? C.coral : C.mint} stroke={C.ink} strokeWidth={3} opacity={Math.min(1, t - T.emails + 0.2 > 0 ? 1 : 0)} />;
          });
        })}
        <line x1={590} y1={FY} x2={760} y2={FY} stroke={C.ink} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
        <line x1={1330} y1={FY} x2={1160} y2={FY} stroke={C.ink} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
      </svg>

      {/* the filter */}
      <div
        style={{
          position: 'absolute',
          left: 960 - 200,
          top: FY - 170,
          width: 400,
          height: 340,
          borderRadius: 40,
          border: `7px solid ${C.ink}`,
          background: C.mint,
          boxShadow: `12px 12px 0 ${C.ink}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          fontFamily: FONT_UI,
          ...enter(t, T.filter - 0.05, {s: 0.6}),
        }}
      >
        <ShieldIcon size={118} stroke={2} />
        <Display size={64}>Spam filter</Display>
        {learn > 0.05 ? (
          <div style={{display: 'flex', alignItems: 'center', gap: 12, fontWeight: 800, fontSize: 32, opacity: Math.min(1, learn * 2)}}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="3.2" strokeLinecap="round" style={{transform: `rotate(${spin}deg)`}}>
              <path d="M12 3a9 9 0 1 0 9 9" />
            </svg>
            learning
          </div>
        ) : null}
      </div>

      {/* labeled examples */}
      {SPAMS.map((s, i) => (
        <EmailChip key={s} x={60} y={FY - 206 + i * 150} text={s} tag="spam" tagAt={T.spamTag + i * 0.12} at={T.emails + i * 0.14} spam />
      ))}
      {HAMS.map((s, i) => (
        <EmailChip key={s} x={1390} y={FY - 206 + i * 150} text={s} tag="not spam" tagAt={T.notTag + i * 0.12} at={T.emails + i * 0.14 + 0.07} spam={false} />
      ))}
      <At x={295} y={FY - 270} style={enter(t, T.spamTag, {dy: 20})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, color: C.coral, whiteSpace: 'nowrap'}}>labeled “spam”</div>
      </At>
      <At x={1560} y={FY - 270} style={enter(t, T.notTag, {dy: 20})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, color: C.mintDeep, whiteSpace: 'nowrap'}}>labeled “not spam”</div>
      </At>
      <At x={960} y={FY + 250} style={enter(t, T.notTag + 0.55, {dy: 30})}>
        <Sticker size={36} bg={C.white}>
          learns from labeled examples
        </Sticker>
      </At>
    </div>
  );
};

/* ------------------------------------- scene ------------------------------------- */

export const S4ML: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <TermReveal />
      <Scene from={T.instead - 0.1} to={T.adjusts - 0.1 + 0.3}>
        <RulesVsExamples />
      </Scene>
      <Scene from={T.adjusts - 0.1} to={T.filter - 0.1 + 0.3}>
        <Patterns />
      </Scene>
      <Scene from={T.filter - 0.1} to={END_SCENE + 0.3}>
        <SpamFilter />
      </Scene>
    </div>
  );
};
