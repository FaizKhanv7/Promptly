import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {easeInOut, map, pop, prog, rand, useT} from '../lib/anim';
import {cue, cueWord} from '../lib/cues';
import {ArrowIcon, At, CheckIcon, Display, Sticker} from '../lib/ui';

const T = {
  later: cue('Much later'),
  design: cue('a design called'),
  transformer: cue('transformer'),
  llms: cue('modern LLMs'),
  possible: cueWord('modern LLMs possible', 2), // a bare lookup of that word would land on "every possible situation" at 52s
  year: cue('2017'),
  gave: cue('gave models'),
  effective: cue('effective way'),
  relationships: cue('relationships'),
  different: cue('different parts'),
  sequence: cue('of a sequence'),
  major: cue('major reason'),
  tools: cue('language tools'),
  longPrompts: cue('long, complex prompts'),
};

/* ---------------------------------- timeline --------------------------------- */

const TimelineBeat: React.FC = () => {
  const t = useT();
  const out = map(t, T.gave - 0.3, T.gave + 0.15, 0, 1, easeInOut);
  if (out >= 1) return null;
  const line = prog(t, T.later, 1.1, easeInOut);
  const dot = pop(t, T.later, 13, 170);
  const block = pop(t, T.transformer - 0.05, 11, 150);
  const llm = pop(t, T.llms - 0.05, 12, 170);
  const yr = pop(t, T.year - 0.05, 11, 210);
  const arrow2 = prog(t, T.llms - 0.3, 0.45);
  const Y = 430;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out, transform: `scale(${1 - out * 0.1}) translateY(${-out * 40}px)`}}>
      {/* the long road from 1950 */}
      <div style={{position: 'absolute', left: 250, top: Y - 5, width: 1350 * line, height: 10, borderRadius: 5, background: C.ink}} />
      <div style={{position: 'absolute', left: 250, top: Y + 40, width: 1350 * line, height: 0, borderTop: `8px dotted ${C.gray}`, opacity: 0.0}} />
      <At x={250} y={Y} scale={Math.min(1, dot)}>
        <div style={{width: 64, height: 64, borderRadius: '50%', background: C.white, border: `7px solid ${C.ink}`}} />
      </At>
      <At x={250} y={Y - 92} scale={Math.min(1, dot)} opacity={Math.min(1, dot * 2)}>
        <Display size={84}>1950</Display>
      </At>
      <At x={250} y={Y + 96} opacity={Math.min(1, dot * 2)}>
        <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, color: C.gray, whiteSpace: 'nowrap'}}>Turing Test</div>
      </At>
      {/* placeholder: "a design called..." */}
      {block < 0.05 ? (
        <At x={900} y={Y} opacity={Math.min(1, pop(t, T.design, 12, 170) * 2)} scale={Math.min(1, pop(t, T.design, 12, 170))}>
          <div style={{width: 560, height: 160, border: `6px dashed ${C.gray}`, borderRadius: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 80, color: C.gray}}>
            a design…
          </div>
        </At>
      ) : (
        <At x={900} y={Y} scale={0.55 + 0.45 * Math.min(1.06, block)} opacity={Math.min(1, block * 2)}>
          <div style={{padding: '22px 54px', borderRadius: 44, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`}}>
            <Display size={96} style={{whiteSpace: 'nowrap'}}>Transformer</Display>
          </div>
        </At>
      )}
      <At x={900} y={Y + 150} scale={Math.min(1.05, yr)} opacity={Math.min(1, yr * 2)}>
        <Sticker size={64} bg={C.white} style={{boxShadow: `7px 7px 0 ${C.mint}`}}>
          2017
        </Sticker>
      </At>
      {/* arrow to modern LLMs */}
      <div style={{position: 'absolute', left: 1306, top: Y - 31, opacity: arrow2}}>
        <ArrowIcon size={74} stroke={2.8} />
      </div>
      <At x={1640} y={Y} scale={Math.min(1.05, llm)} opacity={Math.min(1, llm * 2)}>
        <div style={{padding: '16px 30px', borderRadius: 34, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `10px 10px 0 ${C.mint}`, textAlign: 'center'}}>
          <Display size={52} style={{whiteSpace: 'nowrap'}}>Modern LLMs</Display>
        </div>
      </At>
      {t >= T.possible ? (
        <At x={1640} y={Y + 120} scale={Math.min(1.05, pop(t, T.possible, 11, 210))}>
          <Sticker size={34} bg={C.mint}>
            <CheckIcon size={34} stroke={4} />
            made possible
          </Sticker>
        </At>
      ) : null}
    </div>
  );
};

/* ---------------------------------- attention -------------------------------- */

const TOKENS = ['The', 'animal', 'didn’t', 'cross', 'the', 'street', 'because', 'it', 'was', 'tired'];
const TW = TOKENS.map((s) => 40 + s.length * 22);
const GAP = 22;
const TOTAL_W = TW.reduce((a, b) => a + b, 0) + GAP * (TOKENS.length - 1);
const TX0 = 960 - TOTAL_W / 2;
const tokenX = TOKENS.map((_, i) => TX0 + TW.slice(0, i).reduce((a, b) => a + b, 0) + GAP * i + TW[i] / 2);
const ROW_Y = 640;

// how strongly "it" relates to each other token (illustrative)
const IT = 7;
const LINKS = [
  {to: 1, w: 1.0},
  {to: 9, w: 0.55},
  {to: 5, w: 0.3},
  {to: 3, w: 0.28},
  {to: 6, w: 0.22},
  {to: 0, w: 0.12},
];

const arc = (x1: number, x2: number, y: number, lift: number) => {
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y} Q ${mx} ${y - lift} ${x2} ${y}`;
};
// A quadratic curve peaks at half its control-point lift.
const liftFor = (x1: number, x2: number) => Math.abs(x2 - x1) * 0.3 + 34;
const ANIMAL_APEX_Y = ROW_Y - 44 - liftFor(tokenX[IT], tokenX[1]) / 2;

const AttentionBeat: React.FC = () => {
  const t = useT();
  const inV = prog(t, T.gave - 0.1, 0.5);
  const out = map(t, T.major - 0.25, T.major + 0.15, 0, 1, easeInOut);
  if (inV <= 0 || out >= 1) return null;
  const head = pop(t, T.gave, 12, 150);
  const arcT = (k: number) => prog(t, T.relationships + k * 0.16, 0.5);
  const brace = prog(t, T.different, 0.6);
  const seqLab = pop(t, T.sequence, 12, 190);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: (1 - out) * Math.min(1, inV * 2), transform: `scale(${1 - out * 0.1}) translateY(${-out * 50}px)`}}>
      <At x={960} y={216} scale={0.8 + 0.2 * Math.min(1.05, head)} opacity={Math.min(1, head * 2)}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22}}>
          <div style={{padding: '8px 36px', borderRadius: 30, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `9px 9px 0 ${C.ink}`}}>
            <Display size={72}>Transformer</Display>
          </div>
          <ArrowIcon size={64} stroke={2.8} />
          <Display size={60} color={C.inkSoft} style={{fontWeight: 600, whiteSpace: 'nowrap'}}>
            links the parts of a sequence
          </Display>
        </div>
      </At>

      <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0}}>
        {LINKS.map((l, k) => {
          const x1 = tokenX[IT];
          const x2 = tokenX[l.to];
          const a = arcT(k);
          return (
            <path
              key={k}
              d={arc(x1, x2, ROW_Y - 44, liftFor(x1, x2))}
              fill="none"
              stroke={l.w > 0.9 ? C.mintDeep : C.ink}
              strokeWidth={4 + l.w * 16}
              strokeLinecap="round"
              opacity={(l.w > 0.9 ? 1 : 0.22 + l.w * 0.5) * (a > 0 ? 1 : 0)}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - a}
            />
          );
        })}
      </svg>

      {TOKENS.map((s, i) => {
        const v = pop(t, T.effective + i * 0.07 - 0.1, 13, 190);
        const isIt = i === IT;
        const isAnimal = i === 1;
        const glow = arcT(0);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: tokenX[i] - TW[i] / 2,
              top: ROW_Y - 44,
              width: TW[i],
              height: 88,
              borderRadius: 24,
              border: `5px solid ${C.ink}`,
              background: isIt ? C.mint : isAnimal && glow > 0.6 ? C.mintSoft : C.white,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT_UI,
              fontWeight: 800,
              fontSize: 42,
              opacity: Math.min(1, v * 2),
              transform: `translateY(${(1 - Math.min(1, v)) * 50}px) scale(${0.85 + 0.15 * Math.min(1.05, v)})`,
              boxShadow: isIt ? `0 0 0 8px ${C.white}, 0 0 0 13px ${C.ink}` : 'none',
            }}
          >
            {s}
          </div>
        );
      })}

      <At x={(tokenX[1] + tokenX[IT]) / 2} y={ANIMAL_APEX_Y - 56} opacity={Math.min(1, arcT(0) * 2)} scale={0.8 + 0.2 * Math.min(1, arcT(0))}>
        <Sticker size={34} bg={C.white}>
          Example: “it” relates to “animal”
        </Sticker>
      </At>

      {/* bracket: the whole sequence */}
      {brace > 0.02 ? (
        <div style={{position: 'absolute', left: TX0, top: ROW_Y + 74, width: TOTAL_W * brace, height: 26, borderLeft: `6px solid ${C.ink}`, borderRight: brace > 0.98 ? `6px solid ${C.ink}` : 'none', borderBottom: `6px solid ${C.ink}`, borderRadius: '0 0 18px 18px'}} />
      ) : null}
      <At x={960} y={ROW_Y + 156} scale={Math.min(1.05, seqLab)} opacity={Math.min(1, seqLab * 2)}>
        <Sticker size={38} bg={C.mint}>
          one sequence · relationships between its parts
        </Sticker>
      </At>
    </div>
  );
};

/* -------------------------------- long prompts -------------------------------- */

const N_LONG = 19;
const LONG_W = 74;
const LONG_GAP = 16;
const LONG_TOTAL = N_LONG * LONG_W + (N_LONG - 1) * LONG_GAP;
const LX_0 = 960 - LONG_TOTAL / 2;
const longX = (i: number) => LX_0 + i * (LONG_W + LONG_GAP) + LONG_W / 2;
const LONG_Y = 610;
const LONG_LINKS = [
  [0, 18],
  [2, 15],
  [4, 11],
  [6, 17],
  [1, 8],
  [9, 16],
  [3, 13],
  [5, 12],
  [10, 18],
  [7, 14],
];

const LongBeat: React.FC = () => {
  const t = useT();
  const inV = prog(t, T.major - 0.05, 0.6);
  if (inV <= 0) return null;
  const lab = pop(t, T.longPrompts, 12, 170);
  const labOk = pop(t, T.tools, 12, 190);
  const scrollX = ((t - T.major) * 14) % 1;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, inV * 2), transform: `translateY(${(1 - inV) * 50}px)`}}>
      <At x={960} y={250} scale={0.85 + 0.15 * Math.min(1.05, pop(t, T.major, 12, 170))} opacity={Math.min(1, pop(t, T.major, 12, 170) * 2)}>
        <Display size={96} style={{whiteSpace: 'nowrap'}}>
          A very <span style={{background: C.mint, padding: '0 22px', borderRadius: 28, border: `5px solid ${C.ink}`}}>long</span> prompt
        </Display>
      </At>
      <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0}}>
        {LONG_LINKS.map(([a, b], k) => {
          const p = prog(t, T.major + 0.5 + k * 0.17, 0.55);
          const w = 0.3 + rand(k + 4) * 0.7;
          return (
            <path
              key={k}
              d={arc(longX(a), longX(b), LONG_Y - 40, Math.abs(longX(b) - longX(a)) * 0.26 + 16)}
              fill="none"
              stroke={w > 0.75 ? C.mintDeep : C.ink}
              strokeWidth={3 + w * 9}
              strokeLinecap="round"
              opacity={(0.25 + w * 0.5) * (p > 0 ? 1 : 0)}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - p}
            />
          );
        })}
      </svg>
      {Array.from({length: N_LONG}).map((_, i) => {
        const v = pop(t, T.major + 0.1 + i * 0.03, 14, 200);
        const hot = LONG_LINKS.some(([a, b]) => (a === i || b === i) && t > T.major + 0.5);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: longX(i) - LONG_W / 2,
              top: LONG_Y - 36,
              width: LONG_W,
              height: 72,
              borderRadius: 20,
              border: `5px solid ${C.ink}`,
              background: hot ? C.mintSoft : C.white,
              opacity: Math.min(1, v * 2),
              transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.85 + 0.15 * Math.min(1.05, v)})`,
            }}
          >
            <div style={{margin: '18px 12px 0', height: 10, borderRadius: 5, background: C.grayLight}} />
            <div style={{margin: '8px 12px 0', height: 10, borderRadius: 5, background: C.grayLight, width: `${40 + rand(i) * 40}%`}} />
          </div>
        );
      })}
      <At x={960} y={742} scale={Math.min(1.05, lab)} opacity={Math.min(1, lab * 2)}>
        <Sticker size={40} bg={C.white}>
          long, complex prompts
        </Sticker>
      </At>
      <At x={960} y={810} scale={Math.min(1.05, labOk)} opacity={Math.min(1, labOk * 2)}>
        <Sticker size={34} bg={C.mint}>
          <CheckIcon size={34} stroke={4} />
          today’s language tools can work with them
        </Sticker>
      </At>
    </div>
  );
};

export const S8Transformer: React.FC = () => (
  <div style={{position: 'absolute', inset: 0}}>
    <TimelineBeat />
    <AttentionBeat />
    <LongBeat />
  </div>
);
