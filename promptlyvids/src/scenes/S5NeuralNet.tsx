import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {easeInOut, map, pop, prog, rand, useT} from '../lib/anim';
import {cue, cueEnd} from '../lib/cues';
import {At, Card, CheckIcon, Display, MailIcon, Sticker, XIcon} from '../lib/ui';

const T = {
  nn: cue('A neural network'),
  nnWord: cue('neural network'),
  oneType: cue('one type of'),
  ml: cue('machine learning model'),
  passes: cue('It passes information'),
  layers: cue('layers of connected units'),
  units: cue('connected units'),
  training: cue('During training'),
  change: cue('connections change'),
  gets: cue('gets feedback'),
  feedback: cue('feedback on its guesses'),
  guesses: cue('guesses'),
  guessesEnd: cueEnd('guesses'),
  noSingle: cue('No single unit'),
  email: cue('email or a picture'),
  patterns: cue('useful patterns emerge'),
  together: cue('working together'),
  togetherEnd: cueEnd('working together'),
};

/* ------------------------------- network geometry ---------------------------- */

const LAYERS = [4, 6, 6, 2];
const LX0 = 560;
const LDX = 280;
const CY = 570;
const NODE_R = 25;

const nodePos = (l: number, i: number) => {
  const n = LAYERS[l];
  const sp = n === 2 ? 190 : 80;
  return {x: LX0 + l * LDX, y: CY + (i - (n - 1) / 2) * sp};
};

type Edge = {l: number; i: number; j: number; w0: number; w1: number};
const EDGES: Edge[] = [];
LAYERS.slice(0, -1).forEach((n, l) => {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < LAYERS[l + 1]; j++) {
      const seed = l * 100 + i * 10 + j;
      EDGES.push({l, i, j, w0: rand(seed + 1), w1: rand(seed + 501)});
    }
});

/** A strong path through the trained network (it ends at "Not spam"). */
const PATH = [1, 3, 2, 1]; // node index per layer
const onPath = (e: Edge) => PATH[e.l] === e.i && PATH[e.l + 1] === e.j;

/* ------------------------------- nested explainer ---------------------------- */

const Nested: React.FC = () => {
  const t = useT();
  const out = map(t, T.passes - 0.2, T.passes + 0.25, 0, 1, easeInOut);
  if (out >= 1) return null;
  const chip = pop(t, T.nnWord - 0.05, 12, 150);
  const box = prog(t, T.oneType - 0.05, 0.6, easeInOut);
  const label = pop(t, T.ml - 0.05, 13, 170);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out, transform: `scale(${1 - out * 0.12}) translateY(${-out * 80}px)`}}>
      {/* outer: "machine learning models" */}
      <div
        style={{
          position: 'absolute',
          left: 960,
          top: 480,
          width: 1560 * box,
          height: 560 * box,
          transform: 'translate(-50%, -50%)',
          border: `6px solid ${C.ink}`,
          borderRadius: 54,
          background: C.white,
          boxShadow: `14px 14px 0 ${C.mint}`,
          opacity: Math.min(1, box * 3),
        }}
      />
      {/* left-aligned inside the outer box (the box spans x 180–1740) */}
      <div style={{position: 'absolute', left: 236, top: 236, transform: `scale(${Math.min(1, label)})`, transformOrigin: 'left center', opacity: Math.min(1, label * 2)}}>
        <Display size={74} style={{whiteSpace: 'nowrap'}}>
          Machine learning models
        </Display>
      </div>
      {/* ghost siblings: other types of models */}
      {[
        {x: 440, y: 560},
        {x: 1480, y: 560},
        {x: 960, y: 700},
      ].map((g, i) => {
        const v = pop(t, T.ml + 0.35 + i * 0.18, 13, 170);
        return (
          <At key={i} x={g.x} y={g.y} scale={Math.min(1, v)} opacity={Math.min(1, v * 2) * 0.9}>
            <div style={{width: 380, height: 108, border: `5px dashed ${C.gray}`, borderRadius: 30, background: C.bg, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12, padding: '0 34px'}}>
              <div style={{height: 14, borderRadius: 7, background: C.grayLight, width: '80%'}} />
              <div style={{height: 14, borderRadius: 7, background: C.grayLight, width: '55%'}} />
            </div>
          </At>
        );
      })}
      <At x={960} y={440 + 40 * (1 - box) + 20 * box} scale={0.6 + 0.4 * Math.min(1.06, chip)} opacity={Math.min(1, chip * 2)}>
        <div style={{padding: '18px 56px', borderRadius: 40, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `10px 10px 0 ${C.ink}`}}>
          <Display size={118} style={{whiteSpace: 'nowrap'}}>
            Neural network
          </Display>
        </div>
      </At>
    </div>
  );
};

/* ----------------------------------- network --------------------------------- */

const Network: React.FC = () => {
  const t = useT();
  const enter = prog(t, T.passes - 0.1, 0.6);
  if (enter <= 0) return null;

  // forward wave sweeping layer 0 → 3, looping while the network is "thinking"
  const waveLen = 4.4;
  const u = t >= T.passes ? ((t - T.passes) * 1.25) % waveLen : -1;
  // training: weights morph from w0 → w1
  const train = prog(t, T.change, 2.6, easeInOut);
  // feedback sweeps backwards
  const fbStart = T.gets + 0.35;
  const fbU = t >= fbStart && t < fbStart + 3.2 ? 3 - ((t - fbStart) * 1.4) % 3.4 : -9;
  // the whole network lights up as "patterns emerge"
  const emerge = prog(t, T.patterns, T.togetherEnd - T.patterns, easeInOut);

  const nodeAct = (l: number) => {
    const wave = u >= 0 ? Math.exp(-Math.pow(u - l, 2) / 0.22) : 0;
    const fb = fbU > -5 ? Math.exp(-Math.pow(fbU - l, 2) / 0.22) : 0;
    const em = map(emerge, l / 4, l / 4 + 0.45, 0, 1);
    return {wave, fb, em};
  };

  const spot = pop(t, T.noSingle, 12, 170);
  const spotOut = map(t, T.patterns - 0.15, T.patterns + 0.2, 1, 0);

  return (
    <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, enter * 1.5)}}>
      <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0}}>
        {EDGES.map((e, k) => {
          const a = nodePos(e.l, e.i);
          const b = nodePos(e.l + 1, e.j);
          const w = e.w0 + (e.w1 - e.w0) * train;
          const strong = onPath(e) && emerge > 0.3;
          const sw = (1.6 + 5.5 * w) * (1 + (strong ? 0.6 * emerge : 0));
          const op = 0.18 + 0.5 * w;
          // pulses: forward (ink-mint) and feedback (coral)
          // per-edge jitter so pulses ripple through instead of marching in a vertical column
          const jit = rand(k * 3.7) * 0.45;
          const pfRaw = u - e.l - jit;
          const pf = u >= 0 && pfRaw >= 0 && pfRaw <= 1 && w > 0.3 ? pfRaw : -1;
          const pbRaw = e.l + 1 - fbU - jit;
          const pb = fbU > -5 && pbRaw >= 0 && pbRaw <= 1 && w > 0.3 ? 1 - pbRaw : -1;
          return (
            <g key={k}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={strong ? C.mintDeep : C.ink}
                strokeWidth={sw}
                strokeLinecap="round"
                opacity={strong ? 0.95 : op}
              />
              {pf >= 0 ? <circle cx={a.x + (b.x - a.x) * pf} cy={a.y + (b.y - a.y) * pf} r={8} fill={C.mint} stroke={C.ink} strokeWidth={3} /> : null}
              {pb >= 0 ? <circle cx={a.x + (b.x - a.x) * pb} cy={a.y + (b.y - a.y) * pb} r={8} fill={C.coral} stroke={C.ink} strokeWidth={3} /> : null}
            </g>
          );
        })}
        {LAYERS.map((n, l) =>
          Array.from({length: n}).map((_, i) => {
            const p = nodePos(l, i);
            const act = nodeAct(l);
            const isPath = PATH[l] === i;
            const fill = act.em > 0.5 ? (isPath ? C.mint : C.mintSoft) : act.fb > 0.4 ? C.coralSoft : act.wave > 0.4 ? C.mint : C.white;
            const s = 1 + 0.18 * Math.max(act.wave, act.fb) + 0.12 * act.em;
            return (
              <circle
                key={`${l}-${i}`}
                cx={p.x}
                cy={p.y}
                r={NODE_R * s}
                fill={fill}
                stroke={C.ink}
                strokeWidth={5}
              />
            );
          }),
        )}
        {/* spotlight on a single unit */}
        {spot > 0 && spotOut > 0 ? (
          <g opacity={spotOut}>
            <circle cx={nodePos(2, 2).x} cy={nodePos(2, 2).y} r={NODE_R + 14 + 10 * Math.sin(t * 6)} fill="none" stroke={C.coral} strokeWidth={6} strokeDasharray="10 8" />
          </g>
        ) : null}
      </svg>

      {/* layer captions */}
      {[
        {l: 0, s: 'input'},
        {l: 1, s: 'layers of units'},
        {l: 3, s: 'output'},
      ].map((lab) => {
        const v = lab.l === 1 ? pop(t, T.layers, 13, 170) : pop(t, T.passes + 0.3, 13, 170);
        const fade = lab.l === 1 ? map(t, T.patterns - 0.15, T.patterns + 0.15, 1, 0) : 1;
        return (
          <At
            key={lab.s}
            x={lab.l === 1 ? LX0 + LDX * 1.5 : nodePos(lab.l, 0).x}
            y={lab.l === 1 ? CY + 262 : nodePos(lab.l, 0).y - 62}
            scale={Math.min(1, v)}
            opacity={Math.min(1, v * 2) * fade}
          >
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, color: C.inkSoft, whiteSpace: 'nowrap', background: C.bg, padding: '2px 14px', borderRadius: 999}}>
              {lab.s}
            </div>
          </At>
        );
      })}

      {/* input card */}
      <Card x={60} y={CY - 100} w={330} h={200} style={{opacity: Math.min(1, enter * 2), transform: `translateX(${(1 - enter) * -120}px)`}}>
        <div style={{padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 14, fontWeight: 800, fontSize: 36}}>
          <MailIcon size={54} stroke={2.4} />
          New email
        </div>
        <div style={{padding: '0 24px', display: 'flex', flexDirection: 'column', gap: 12}}>
          <div style={{height: 16, borderRadius: 8, background: C.grayLight, width: '90%'}} />
          <div style={{height: 16, borderRadius: 8, background: C.grayLight, width: '70%'}} />
          <div style={{height: 16, borderRadius: 8, background: C.grayLight, width: '80%'}} />
        </div>
      </Card>

      {/* output chips */}
      {['Spam', 'Not spam'].map((s, i) => {
        const p = nodePos(3, i);
        const v = pop(t, T.passes + 0.4 + i * 0.12, 13, 170);
        const guess = i === 0 && t >= T.gets && t < T.patterns;
        const right = i === 1 && emerge > 0.85;
        const wrong = i === 0 && t >= T.feedback && t < T.patterns;
        return (
          <div
            key={s}
            style={{
              position: 'absolute',
              left: p.x + 70,
              top: p.y - 46,
              width: 330,
              height: 92,
              borderRadius: 28,
              border: `5px solid ${C.ink}`,
              background: right ? C.mint : wrong ? C.coralSoft : guess ? C.coralSoft : C.white,
              boxShadow: right ? `8px 8px 0 ${C.ink}` : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              fontWeight: 800,
              fontSize: 46,
              opacity: Math.min(1, v * 2),
              transform: `scale(${0.85 + 0.15 * Math.min(1.05, v)})`,
              fontFamily: FONT_UI,
            }}
          >
            {right ? <CheckIcon size={50} stroke={4} /> : null}
            {wrong ? <XIcon size={44} color={C.coral} stroke={4} /> : null}
            {s}
          </div>
        );
      })}
      {/* guess and feedback bubbles */}
      {(() => {
        const g = pop(t, T.gets, 12, 190);
        const f = pop(t, T.feedback, 12, 190);
        const out = map(t, T.patterns - 0.1, T.patterns + 0.25, 1, 0);
        return (
          <>
            <div style={{position: 'absolute', left: 1530, top: 170, width: 350, opacity: Math.min(1, g * 2) * out, transform: `scale(${Math.min(1.04, g)})`, transformOrigin: 'left bottom'}}>
              <div style={{background: C.white, border: `5px solid ${C.ink}`, borderRadius: '26px 26px 26px 6px', padding: '8px 20px', fontWeight: 800, fontSize: 30, fontFamily: FONT_UI, lineHeight: 1.2}}>
                <span style={{color: C.gray}}>Model’s guess:</span> Spam
              </div>
            </div>
            <div style={{position: 'absolute', left: 1530, top: 292, width: 350, opacity: Math.min(1, f * 2) * out, transform: `scale(${Math.min(1.04, f)})`, transformOrigin: 'left top'}}>
              <div style={{background: C.coralSoft, border: `5px solid ${C.ink}`, borderRadius: '6px 26px 26px 26px', padding: '8px 20px', fontWeight: 800, fontSize: 30, fontFamily: FONT_UI, lineHeight: 1.2}}>
                <span style={{color: C.coral}}>Feedback:</span> not spam
              </div>
            </div>
          </>
        );
      })()}

      {/* "one unit" callout */}
      {spot > 0 && spotOut > 0 ? (
        <At x={nodePos(2, 2).x - 40} y={196} scale={Math.min(1.04, spot)} opacity={Math.min(1, spot * 2) * spotOut}>
          <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '14px 30px', background: C.white, border: `5px solid ${C.ink}`, borderRadius: 30, boxShadow: `9px 9px 0 ${C.coral}`, whiteSpace: 'nowrap'}}>
            <MailIcon size={52} stroke={2.4} />
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <circle cx="9" cy="10" r="2" />
              <path d="M3.5 17l5-5 4 4 3-3 5 5" />
            </svg>
            <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 56, color: C.coral}}>?</div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>One unit doesn’t get it</div>
          </div>
        </At>
      ) : null}

      {/* emergence label */}
      {(() => {
        const v = pop(t, T.patterns + 0.1, 12, 170);
        return (
          <At x={960} y={832} scale={Math.min(1, v)} opacity={Math.min(1, v * 2)}>
            <Sticker size={38} bg={C.mint}>
              Patterns emerge from the whole network
            </Sticker>
          </At>
        );
      })()}
    </div>
  );
};

/* -------------------------------- breadcrumb ---------------------------------- */

const Crumb: React.FC = () => {
  const t = useT();
  const v = prog(t, T.passes - 0.05, 0.5);
  if (v <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 64,
        top: 122,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        fontFamily: FONT_UI,
        fontWeight: 800,
        fontSize: 34,
        opacity: v,
        transform: `translateX(${(1 - v) * -60}px)`,
      }}
    >
      <span style={{color: C.gray}}>Machine learning</span>
      <span style={{color: C.gray}}>›</span>
      <span style={{background: C.mint, border: `4px solid ${C.ink}`, borderRadius: 999, padding: '2px 22px'}}>Neural network</span>
    </div>
  );
};

export const S5NeuralNet: React.FC = () => (
  <div style={{position: 'absolute', inset: 0}}>
    <Nested />
    <Crumb />
    <Network />
  </div>
);
