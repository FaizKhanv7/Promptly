import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {easeInOut, map, pop, prog, useT} from '../lib/anim';
import {cue} from '../lib/cues';
import {ArrowIcon, At, Card, CheckIcon, Display, MailIcon, MicIcon, PersonIcon, PlayIcon, ShieldIcon, Spoken, Sticker} from '../lib/ui';

const T = {
  start: cue('Let’s start'),
  distinction: cue('distinction'),
  almost: cue('Almost all AI'),
  narrow: cue('narrow AI'),
  speech: cue('recognizing speech'),
  videos: cue('recommending videos'),
  spam: cue('spotting spam'),
  impressive: cue('impressive'),
  everything: cue('everything around it'),
  general: cue('General AI'),
  agi: cue('or AGI'),
  reason: cue('reason broadly'),
  tasks: cue('many kinds of tasks'),
  human: cue('human level'),
  hypo: cue('still hypothetical'),
  nobody: cue('Nobody has built it'),
  experts: cue('experts disagree'),
  whether: cue('whether'),
  when: cue('or when'),
  happen: cue('might happen'),
};

const CARD_Y = 134;
const CARD_H = 722;
const CARD_W = 880;
const LX = 60;
const RX = 980;

/* --------------------------------- intro beat -------------------------------- */

const Intro: React.FC = () => {
  const t = useT();
  const out = map(t, T.almost - 0.25, T.almost + 0.15, 0, 1, easeInOut);
  if (out >= 1) return null;
  const line = prog(t, T.distinction + 0.1, 0.5);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out, transform: `scale(${1 - out * 0.08})`}}>
      <At x={960} y={330}>
        <Spoken phrase="Let’s start with" size={62} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={960} y={470}>
        <Spoken phrase="a useful distinction" shown={['A', 'useful', 'distinction']} size={150} highlight={[2]} />
      </At>
      {/* a divider draws down the middle: the distinction we are about to make */}
      {/* a line splits the screen in two: the distinction about to be drawn */}
      <div style={{position: 'absolute', left: 955, top: 610, width: 10, height: 250 * line, background: C.ink, borderRadius: 6}} />
      <div style={{position: 'absolute', left: 940, top: 590, width: 40, height: 40, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, transform: `scale(${line})`}} />
    </div>
  );
};

/* -------------------------------- narrow AI card ------------------------------ */

const lanes = [
  {icon: <MicIcon size={64} stroke={2.2} />, task: 'Recognize speech', at: T.speech, bg: '#E6F0FF'},
  {icon: <PlayIcon size={64} stroke={2.2} />, task: 'Recommend videos', at: T.videos, bg: '#FFF1CF'},
  {icon: <ShieldIcon size={64} stroke={2.2} />, task: 'Spot spam', at: T.spam, bg: C.coralSoft},
];

const NarrowCard: React.FC = () => {
  const t = useT();
  const enter = prog(t, T.almost - 0.05, 0.6);
  const term = pop(t, T.narrow, 13, 170);
  const imp = pop(t, T.impressive, 13, 190);
  const ev = pop(t, T.everything - 0.05, 13, 190);
  return (
    <Card
      x={LX}
      y={CARD_Y}
      w={CARD_W}
      h={CARD_H}
      style={{opacity: Math.min(1, enter * 2), transform: `translateX(${(1 - enter) * -140}px)`}}
    >
      <div style={{position: 'absolute', left: 36, top: 20}}>
        <div style={{opacity: Math.min(1, pop(t, T.almost) * 2), transform: `scale(${Math.min(1, pop(t, T.almost))})`, transformOrigin: 'left center'}}>
          <Sticker size={28} bg={C.grayLight}>
            almost all AI today
          </Sticker>
        </div>
      </div>
      <div style={{position: 'absolute', left: 36, top: 88, opacity: Math.min(1, term * 2), transform: `translateY(${(1 - Math.min(1, term)) * 24}px) scale(${0.9 + 0.1 * Math.min(1.05, term)})`, transformOrigin: 'left center'}}>
        <Display size={92}>
          <span style={{background: C.mint, padding: '0 22px', borderRadius: 28, border: `5px solid ${C.ink}`}}>Narrow AI</span>
        </Display>
      </div>
      {/* empty slots wait (marching dashes) until the task they are for is spoken, then the real lane replaces them */}
      {lanes.map((l, i) => {
        const start = T.almost + 0.3 + i * 0.14;
        if (t < start || t >= l.at - 0.05) return null;
        const ph = Math.min(1, pop(t, start, 14, 190));
        return (
          <div key={`slot-${l.task}`} style={{position: 'absolute', left: 36, top: 214 + i * 108, width: 798, height: 96, opacity: 0.7 * ph, transform: `scale(${0.96 + 0.04 * ph})`}}>
            <svg width={798} height={96} style={{position: 'absolute', left: 0, top: 0}}>
              <rect x={3} y={3} width={792} height={90} rx={26} fill="none" stroke={C.ink} strokeWidth={4} strokeDasharray="16 12" strokeDashoffset={-t * 60} />
            </svg>
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, color: C.gray}}>
              one task…
            </div>
          </div>
        );
      })}
      {lanes.map((l, i) => {
        const v = pop(t, l.at - 0.05, 14, 190);
        const dim = t >= T.impressive ? 1 : 0;
        const ok = pop(t, T.impressive + 0.15 + i * 0.22, 12, 220);
        return (
          <div
            key={l.task}
            style={{
              position: 'absolute',
              left: 36,
              right: 36,
              top: 214 + i * 108,
              height: 96,
              borderRadius: 26,
              border: `4px solid ${C.ink}`,
              background: C.white,
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              padding: '0 18px',
              opacity: Math.min(1, v * 2) * (1 - dim * 0.0),
              transform: `translateX(${(1 - Math.min(1, v)) * -60}px) scale(${0.94 + 0.06 * Math.min(1.05, v)})`,
            }}
          >
            <div style={{width: 76, height: 76, borderRadius: 20, border: `4px solid ${C.ink}`, background: l.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              {l.icon}
            </div>
            <ArrowIcon size={44} stroke={2.8} />
            <div style={{fontWeight: 800, fontSize: 46, color: C.ink, letterSpacing: -0.6}}>{l.task}</div>
            <div style={{marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 26, color: C.ink, background: ok > 0.2 ? C.mint : C.mintSoft, border: `3px solid ${C.ink}`, borderRadius: 999, padding: '2px 16px', whiteSpace: 'nowrap', transform: `scale(${1 + 0.18 * Math.sin(Math.min(1, ok) * Math.PI)})`}}>
              {ok > 0.2 ? <CheckIcon size={26} stroke={4} /> : null}1 job
            </div>
          </div>
        );
      })}
      {/* after "impressive": a light sweep keeps passing over the lanes */}
      {t >= T.impressive ? (
        <div style={{position: 'absolute', left: 36, top: 214, width: 798, height: 324, overflow: 'hidden', borderRadius: 26, pointerEvents: 'none'}}>
          <div
            style={{
              position: 'absolute',
              top: -20,
              height: 400,
              width: 170,
              left: (((t - T.impressive) * 520) % 1500) - 300,
              background: 'linear-gradient(90deg, rgba(46,237,180,0), rgba(46,237,180,0.42), rgba(46,237,180,0))',
              transform: 'skewX(-18deg)',
            }}
          />
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 36, top: 546, transform: `scale(${Math.min(1, imp)})`, transformOrigin: 'left center', opacity: Math.min(1, imp * 2)}}>
        <Sticker size={34} bg={C.mint}>
          <CheckIcon size={34} stroke={4} />
          Impressive at that job
        </Sticker>
      </div>
      <div style={{position: 'absolute', left: 36, top: 620, transform: `scale(${Math.min(1, ev)})`, transformOrigin: 'left center', opacity: Math.min(1, ev * 2)}}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 24px',
            border: `4px dashed ${C.ink}`,
            borderRadius: 999,
            fontWeight: 800,
            fontSize: 34,
            color: C.inkSoft,
            background: C.white,
          }}
        >
          <span style={{fontFamily: FONT_DISPLAY, fontSize: 40, lineHeight: 1}}>?</span>
          Everything around it
        </div>
      </div>
    </Card>
  );
};

/* ------------------------------------ AGI card -------------------------------- */

const HUB = {x: 440, y: 392};
const SPOKES = [
  {label: 'Math', dx: -290, dy: -140},
  {label: 'Writing', dx: 0, dy: -190},
  {label: 'Science', dx: 290, dy: -140},
  {label: 'Planning', dx: -290, dy: 92},
  {label: 'Art', dx: 0, dy: 168},
  {label: 'Coding', dx: 290, dy: 92},
];

const AgiCard: React.FC = () => {
  const t = useT();
  const enter = prog(t, T.almost - 0.05, 0.6);
  const titleV = pop(t, T.general, 13, 170);
  const agiV = pop(t, T.agi + 0.05, 12, 190);
  const hubV = pop(t, T.reason, 12, 150);
  const ghost = prog(t, T.hypo, 0.5);
  const stamp = pop(t, T.hypo + 0.1, 10, 210);
  const notBuilt = pop(t, T.nobody, 12, 200);
  const humanV = pop(t, T.human, 12, 190);
  const spokeBase = T.tasks;
  // the empty slot (with radiating rings) waits until the hub is spoken ("reason broadly")
  const placeholder = t < T.general ? 1 : t < T.reason ? 0.55 : Math.max(0, 0.55 - (t - T.reason) / 0.4);
  const ringsOn = t >= T.almost + 0.3 && t < T.reason + 0.3;
  return (
    <Card
      x={RX}
      y={CARD_Y}
      w={CARD_W}
      h={CARD_H}
      dashed={t < T.hypo ? false : true}
      shadow={t < T.hypo ? C.mint : null}
      style={{opacity: Math.min(1, enter * 2) * (1 - ghost * 0.12), transform: `translateX(${(1 - enter) * 140}px)`, borderStyle: t < T.general ? 'dashed' : t < T.hypo ? 'solid' : 'dashed'}}
    >
      {ringsOn ? (
        <svg width={CARD_W} height={CARD_H} style={{position: 'absolute', left: -5, top: -5, opacity: Math.min(1, map(t, T.almost + 0.3, T.almost + 0.8, 0, 1)) * (t < T.reason ? 1 : map(t, T.reason, T.reason + 0.3, 1, 0))}}>
          {[0, 1, 2].map((k) => {
            const p = (((t - T.almost) * 0.55 + k / 3) % 1 + 1) % 1;
            return <circle key={k} cx={HUB.x} cy={HUB.y} r={50 + p * 300} fill="none" stroke={C.mintDeep} strokeWidth={6} opacity={(1 - p) * 0.55} />;
          })}
        </svg>
      ) : null}
      {placeholder > 0 ? (
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: placeholder * 0.5}}>
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 380, color: C.grayLight, transform: `translateY(${Math.sin(t * 2) * 8}px) rotate(-6deg)`}}>?</div>
        </div>
      ) : null}

      <div style={{position: 'absolute', left: 36, top: 26, opacity: Math.min(1, titleV * 2), transform: `translateY(${(1 - Math.min(1, titleV)) * 24}px) scale(${0.9 + 0.1 * Math.min(1.05, titleV)})`, transformOrigin: 'left center'}}>
        <Display size={92} style={{whiteSpace: 'nowrap'}}>
          General AI
        </Display>
      </div>
      <div style={{position: 'absolute', right: 34, top: 40, transform: `scale(${Math.min(1.05, agiV)}) rotate(${(1 - Math.min(1, agiV)) * 10}deg)`, opacity: Math.min(1, agiV * 2)}}>
        <Sticker size={44} bg={C.mint}>
          AGI
        </Sticker>
      </div>

      {/* hub and spokes */}
      <svg width={CARD_W} height={CARD_H} style={{position: 'absolute', left: -5, top: -5, opacity: 1 - ghost * 0.5}}>
        {SPOKES.map((s, i) => {
          const a = prog(t, spokeBase + i * 0.2, 0.4);
          const x2 = HUB.x + s.dx * a;
          const y2 = HUB.y + s.dy * a;
          return (
            <line
              key={s.label}
              x1={HUB.x}
              y1={HUB.y}
              x2={x2}
              y2={y2}
              stroke={C.ink}
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={ghost > 0.5 ? '4 14' : undefined}
              opacity={a > 0 ? 1 : 0}
            />
          );
        })}
      </svg>
      {SPOKES.map((s, i) => {
        const v = pop(t, spokeBase + i * 0.2 + 0.18, 13, 190);
        return (
          <div
            key={s.label}
            style={{
              position: 'absolute',
              left: HUB.x + s.dx - 5,
              top: HUB.y + s.dy - 5,
              transform: `translate(-50%, -50%) scale(${Math.min(1.05, v)})`,
              opacity: Math.min(1, v * 2) * (1 - ghost * 0.4),
              padding: '8px 26px',
              borderRadius: 999,
              border: `4px ${ghost > 0.5 ? 'dashed' : 'solid'} ${C.ink}`,
              background: C.white,
              fontWeight: 800,
              fontSize: 36,
              color: C.ink,
              whiteSpace: 'nowrap',
            }}
          >
            {s.label}
          </div>
        );
      })}
      <div
        style={{
          position: 'absolute',
          left: HUB.x - 5,
          top: HUB.y - 5,
          width: 168,
          height: 168,
          borderRadius: '50%',
          background: C.mint,
          border: `5px ${ghost > 0.5 ? 'dashed' : 'solid'} ${C.ink}`,
          transform: `translate(-50%, -50%) scale(${Math.min(1.06, hubV)})`,
          opacity: Math.min(1, hubV * 2) * (1 - ghost * 0.45),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT_DISPLAY,
          fontWeight: 800,
          fontSize: 62,
        }}
      >
        AGI
      </div>
      <div style={{position: 'absolute', left: 36, top: 148, transform: `scale(${Math.min(1, humanV)})`, transformOrigin: 'left center', opacity: Math.min(1, humanV * 2) * (1 - ghost * 0.3)}}>
        <Sticker size={30} bg={C.white}>
          <PersonIcon size={32} stroke={2.6} />
          human level
        </Sticker>
      </div>

      {/* hypothetical stamp */}
      {stamp > 0.02 ? (
        <div
          style={{
            position: 'absolute',
            left: HUB.x - 5,
            top: HUB.y - 5,
            transform: `translate(-50%, -50%) rotate(-9deg) scale(${Math.min(1.15, 2.4 - 1.4 * Math.min(1, stamp))})`,
            opacity: Math.min(1, stamp * 2),
            padding: '8px 34px',
            border: `9px solid ${C.coral}`,
            borderRadius: 22,
            color: C.coral,
            fontFamily: FONT_DISPLAY,
            fontWeight: 800,
            fontSize: 74,
            letterSpacing: 1,
            background: 'rgba(255,255,255,0.94)',
            whiteSpace: 'nowrap',
          }}
        >
          HYPOTHETICAL
        </div>
      ) : null}
      <div style={{position: 'absolute', right: 36, top: 148, transform: `scale(${Math.min(1, notBuilt)})`, transformOrigin: 'right center', opacity: Math.min(1, notBuilt * 2)}}>
        <Sticker size={30} bg={C.coralSoft}>
          not built yet
        </Sticker>
      </div>

      {/* experts disagree */}
      <div style={{position: 'absolute', left: 36, right: 36, top: 636, display: 'flex', alignItems: 'center', gap: 16}}>
        <div style={{fontWeight: 800, fontSize: 32, color: C.inkSoft, opacity: Math.min(1, pop(t, T.experts) * 2), transform: `translateX(${(1 - Math.min(1, pop(t, T.experts))) * -30}px)`, whiteSpace: 'nowrap'}}>
          Experts disagree:
        </div>
        {[
          {s: 'Ever?', at: T.whether},
          {s: 'Soon?', at: T.when},
          {s: 'Someday?', at: T.happen},
        ].map((b) => {
          const v = pop(t, b.at, 11, 200);
          return (
            <div
              key={b.s}
              style={{
                padding: '8px 22px',
                background: C.white,
                border: `4px solid ${C.ink}`,
                borderRadius: '22px 22px 22px 6px',
                fontWeight: 800,
                fontSize: 34,
                transform: `scale(${Math.min(1.08, v)}) rotate(${(1 - Math.min(1, v)) * -8}deg)`,
                opacity: Math.min(1, v * 2),
                transformOrigin: 'left bottom',
              }}
            >
              {b.s}
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export const S2NarrowAGI: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Intro />
      {t >= T.almost - 0.1 ? (
        <>
          <NarrowCard />
          <AgiCard />
        </>
      ) : null}
    </div>
  );
};
