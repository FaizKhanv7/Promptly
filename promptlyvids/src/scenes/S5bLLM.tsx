import React from 'react';
import {C, FONT_DISPLAY, FONT_MONO, FONT_UI} from '../lib/theme';
import {easeInOut, enter, map, pop, prog, rand, useT} from '../lib/anim';
import {cue, cueWord} from '../lib/cues';
import {At, Card, CheckIcon, DocIcon, Display, Scene, SparkIcon, Spoken, Sticker} from '../lib/ui';

const T = {
  brings: cue('That brings us'),
  large: cueWord('large language models', 0),
  language: cueWord('large language models', 1),
  model: cueWord('large language models', 2),
  orLLMs: cue('or LLMs'),
  neural: cue('They’re neural networks'),
  trained: cue('trained on'),
  enormous: cue('enormous amounts'),
  ofText: cue('of text'),
  generate: cue('They generate'),
  piece1: cueWord('piece by piece', 0),
  piece2: cueWord('piece by piece', 1),
  piece3: cueWord('piece by piece', 2),
  predicting: cue('predicting what text'),
  likely: cue('likely to come next'),
  next: cueWord('likely to come next', 3),
  thatsWhy: cue('That’s why'),
  expl: cue('explanations'),
  stories: cue('stories'),
  code: cueWord('and code', 1),
  natural: cue('sound remarkably natural'),
};
const SCENE_END = cue('But sounding') - 0.12;
const OV = 0.3;

/* ------------------------------ LLM collapse title ------------------------------ */

const TITLE_WORDS = [
  {w: 'Large', rest: 4, at: T.large},
  {w: 'Language', rest: 7, at: T.language},
  {w: 'Model', rest: 4, at: T.model},
];

const TitleBeat: React.FC = () => {
  const t = useT();
  const SIZE = 124;
  const k = prog(t, T.orLLMs - 0.05, 0.75, easeInOut);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={250} style={{opacity: 1 - k}}>
        <Spoken phrase="That brings us to" size={64} color={C.gray} font="ui" weight={700} />
      </At>
      <At x={960} y={480} scale={1 + 0.45 * k}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 36 * (1 - k) + 6 * k, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: SIZE, letterSpacing: -SIZE * 0.015, whiteSpace: 'nowrap'}}>
          {TITLE_WORDS.map((tw) => (
            <div key={tw.w} style={enter(t, tw.at - 0.04, {dy: 70})}>
              <span style={{background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 34, padding: '0 22px', boxShadow: `8px 8px 0 ${C.ink}`}}>{tw.w[0]}</span>
              <span style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', maxWidth: tw.rest * SIZE * 0.72 * (1 - k), opacity: 1 - Math.min(1, k * 1.6), paddingLeft: 4}}>
                {tw.w.slice(1)}
              </span>
            </div>
          ))}
        </div>
      </At>
      <At x={960} y={730} style={enter(t, T.orLLMs + 0.35, {dy: 30})}>
        <Sticker size={40} bg={C.white}>
          LLM = Large Language Model
        </Sticker>
      </At>
    </div>
  );
};

/* ------------------------------- breadcrumb (beats b–d) ------------------------------- */

const Crumb: React.FC = () => {
  const t = useT();
  const v = prog(t, T.neural - 0.05, 0.5);
  if (v <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 64, top: 122, display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, opacity: v, transform: `translateX(${(1 - v) * -60}px)`}}>
      <span style={{color: C.gray}}>Neural network</span>
      <span style={{color: C.gray}}>›</span>
      <span style={{background: C.mint, border: `4px solid ${C.ink}`, borderRadius: 999, padding: '2px 22px'}}>LLM</span>
    </div>
  );
};

/* ------------------------- network trained on enormous text ------------------------- */

const NET = [3, 5, 5, 3];
const netPos = (l: number, i: number) => ({x: 960 - 345 + l * 230, y: 560 + (i - (NET[l] - 1) / 2) * 88});

const DocCard: React.FC<{x: number; y: number; s: number; o: number; tint: boolean}> = ({x, y, s, o, tint}) => (
  <div
    style={{
      position: 'absolute',
      left: x - 45,
      top: y - 56,
      width: 90,
      height: 112,
      borderRadius: 14,
      border: `4px solid ${C.ink}`,
      background: C.white,
      padding: '14px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: 9,
      opacity: o,
      transform: `scale(${s})`,
    }}
  >
    {[90, 100, 70, 88].map((w, i) => (
      <div key={i} style={{height: 9, borderRadius: 5, width: `${w}%`, background: tint && i === 1 ? C.mint : C.grayLight}} />
    ))}
  </div>
);

const TrainBeat: React.FC = () => {
  const t = useT();
  const glow = (l: number) => Math.max(0, Math.sin((t - T.trained) * 5 - l * 1.4));
  const docs = Array.from({length: 32}, (_, i) => i);
  const fromRight = (i: number) => i % 2 === 1;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={236}>
        <Spoken phrase="trained on enormous amounts of text" shown={['trained', 'on', 'enormous', 'amounts', 'of', 'text']} size={72} highlight={[2, 5]} />
      </At>
      {/* streams of text */}
      {docs.map((i) => {
        const start = fromRight(i) ? T.ofText - 0.5 + (i * 0.045) : T.trained + i * 0.06;
        if (t < start) return null;
        const p = (((t - start) * 0.5 + rand(i + 3)) % 1 + 1) % 1;
        const lane = 340 + ((i * 5) % 7) * 78;
        const from = fromRight(i) ? 2020 : -110;
        const to = fromRight(i) ? 1330 : 590;
        const x = from + (to - from) * p;
        const near = map(p, 0.8, 1, 1, 0);
        return <DocCard key={i} x={x} y={lane} s={0.7 + 0.3 * near} o={Math.min(1, p * 6) * near} tint={i % 3 === 0} />;
      })}
      {/* the network */}
      <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0}}>
        {NET.slice(0, -1).flatMap((n, l) =>
          Array.from({length: n}).flatMap((_, i) =>
            Array.from({length: NET[l + 1]}).map((__, j) => {
              const a = netPos(l, i);
              const b = netPos(l + 1, j);
              return <line key={`${l}${i}${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.ink} strokeWidth={3} opacity={0.35} />;
            }),
          ),
        )}
        {NET.map((n, l) =>
          Array.from({length: n}).map((_, i) => {
            const p = netPos(l, i);
            const g = glow(l);
            return <circle key={`${l}-${i}`} cx={p.x} cy={p.y} r={19 + g * 4} fill={g > 0.5 ? C.mint : C.white} stroke={C.ink} strokeWidth={5} />;
          }),
        )}
      </svg>
      <At x={960} y={800} style={enter(t, T.enormous, {dy: 30})}>
        <Sticker size={34} bg={C.white}>
          the network learns from all of it
        </Sticker>
      </At>
    </div>
  );
};

/* -------------------------------- piece-by-piece prediction -------------------------------- */

const CAND = [
  {w: 'blue', f: 0.82},
  {w: 'clear', f: 0.42},
  {w: 'cloudy', f: 0.24},
];
const TOK = [
  {s: 'The', w: 150, at: T.piece1},
  {s: 'sky', w: 140, at: T.piece2},
  {s: 'is', w: 104, at: T.piece3},
];

const PredictBeat: React.FC = () => {
  const t = useT();
  const CX = 260, CY = 206, CW = 1400, CH = 640;
  const slotX = 48 + TOK.reduce((a, k) => a + k.w + 18, 0);
  const fly = prog(t, T.next - 0.08, 0.55, easeInOut);
  const chosen = t >= T.likely;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={CX} y={CY} w={CW} h={CH} style={enter(t, T.generate - 0.1, {dy: 70})}>
        <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 38, fontFamily: FONT_UI}}>
          <SparkIcon size={50} stroke={2.4} />
          AI assistant
          <div style={{marginLeft: 'auto', fontSize: 24, color: C.inkSoft, fontWeight: 700}}>illustrative example</div>
        </div>
        <div style={{position: 'absolute', right: 32, top: 112, background: C.ink, color: C.white, borderRadius: '28px 28px 6px 28px', padding: '12px 26px', fontFamily: FONT_UI, fontWeight: 700, fontSize: 36, ...enter(t, T.generate, {dy: 20})}}>
          Describe the sky.
        </div>
        {/* generated pieces */}
        <div style={{position: 'absolute', left: 0, top: 218, width: CW, height: 84}}>
          {TOK.map((k, i) => {
            const left = 48 + TOK.slice(0, i).reduce((a, x) => a + x.w + 18, 0);
            return (
              <div
                key={k.s}
                style={{
                  position: 'absolute',
                  left,
                  top: 0,
                  width: k.w,
                  height: 84,
                  borderRadius: 24,
                  border: `5px solid ${C.ink}`,
                  background: C.white,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: FONT_UI,
                  fontWeight: 800,
                  fontSize: 58,
                  ...enter(t, k.at - 0.05, {dy: 40}),
                }}
              >
                {k.s}
              </div>
            );
          })}
          {/* the slot for the next piece */}
          <div
            style={{
              position: 'absolute',
              left: slotX,
              top: 0,
              width: 190,
              height: 84,
              borderRadius: 24,
              border: `5px ${fly > 0.95 ? 'solid' : 'dashed'} ${C.ink}`,
              background: fly > 0.95 ? C.mint : C.bg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT_UI,
              fontWeight: 800,
              fontSize: 58,
              ...enter(t, T.piece3 + 0.1, {dy: 30}),
            }}
          >
            {fly > 0.95 ? 'blue' : <span style={{opacity: Math.floor(t * 2.4) % 2 ? 0.1 : 0.7}}>▌</span>}
          </div>
          {fly > 0.95 ? (
            <div style={{position: 'absolute', left: slotX + 205, top: 8, fontFamily: FONT_UI, fontWeight: 800, fontSize: 58, ...enter(t, T.next + 0.5, {dx: -20})}}>.</div>
          ) : null}
        </div>
        {/* candidates */}
        <div style={{position: 'absolute', left: 48, top: 336, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, color: C.inkSoft, ...enter(t, T.predicting, {dy: 20})}}>
          what is likely to come next?
        </div>
        {CAND.map((c, i) => {
          const top = 392 + i * 74;
          const bar = prog(t, T.predicting + 0.25 + i * 0.16, 0.8);
          const win = i === 0 && chosen;
          const lose = i !== 0 && chosen;
          const flying = i === 0 && fly > 0 && fly < 1;
          const x0 = 48, y0 = top;
          const x1 = slotX + 0, y1 = 218;
          return (
            <React.Fragment key={c.w}>
              <div style={{position: 'absolute', left: 48, top, height: 62, width: 1300, opacity: lose ? 0.35 : 1, ...enter(t, T.predicting + i * 0.12, {dx: -50})}}>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: 190,
                    height: 62,
                    borderRadius: 18,
                    border: `4px solid ${C.ink}`,
                    background: win ? C.mint : C.white,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    fontFamily: FONT_UI,
                    fontWeight: 800,
                    fontSize: 38,
                    opacity: fly > 0.02 && i === 0 ? 0.12 : 1,
                  }}
                >
                  {win && fly < 0.5 ? <CheckIcon size={34} stroke={4} /> : null}
                  {c.w}
                </div>
                <div style={{position: 'absolute', left: 215, top: 14, height: 34, width: 1000, borderRadius: 999, border: `4px solid ${C.ink}`, background: C.white, overflow: 'hidden'}}>
                  <div style={{width: `${c.f * bar * 100}%`, height: '100%', background: win ? C.mint : C.grayLight}} />
                </div>
              </div>
              {flying ? (
                <div
                  style={{
                    position: 'absolute',
                    left: x0 + (x1 - x0) * fly,
                    top: y0 + (y1 - y0) * fly,
                    width: 190,
                    height: i === 0 ? 62 + 22 * fly : 62,
                    borderRadius: 18,
                    border: `4px solid ${C.ink}`,
                    background: C.mint,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: FONT_UI,
                    fontWeight: 800,
                    fontSize: 38 + 20 * fly,
                    zIndex: 5,
                  }}
                >
                  blue
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
        <div style={{position: 'absolute', right: 32, top: 326, ...enter(t, T.likely, {dy: 20})}}>
          <Sticker size={30} bg={C.white}>
            the most likely piece wins
          </Sticker>
        </div>
      </Card>
    </div>
  );
};

/* ------------------------------ explanations, stories, code ------------------------------ */

const OUTPUTS = [
  {title: 'Explanation', at: T.expl, text: 'Plants use sunlight to make their own food.', mono: false, bg: '#E6F0FF'},
  {title: 'Story', at: T.stories, text: 'Once upon a time, a small robot learned to bake bread for the whole town.', mono: false, bg: '#FFF1CF'},
  {title: 'Code', at: T.code, text: 'def greet(name):\n    return "Hi, " + name', mono: true, bg: C.mintSoft},
];

const OutputsBeat: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {OUTPUTS.map((o, i) => {
        const typed = Math.floor(Math.max(0, t - o.at - 0.15) * 34);
        const txt = o.text.slice(0, typed);
        return (
          <Card key={o.title} x={60 + i * 620} y={200} w={560} h={500} style={enter(t, o.at - 0.05, {dy: 80})}>
            <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: o.bg, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 42, fontFamily: FONT_UI}}>
              <DocIcon size={50} stroke={2.4} />
              {o.title}
            </div>
            <div style={{padding: '28px 30px', fontFamily: o.mono ? FONT_MONO : FONT_UI, fontWeight: o.mono ? 700 : 600, fontSize: o.mono ? 31 : 46, lineHeight: 1.36, whiteSpace: 'pre-wrap', color: C.ink}}>
              {txt}
              {typed < o.text.length ? <span style={{opacity: Math.floor(t * 3) % 2 ? 0 : 1}}>▌</span> : null}
            </div>
          </Card>
        );
      })}
      <At x={960} y={790} style={enter(t, T.natural - 0.05, {dy: 40})}>
        <Sticker size={46} bg={C.mint} style={{boxShadow: `8px 8px 0 ${C.ink}`}}>
          <SparkIcon size={46} stroke={2.6} />
          sounds remarkably natural
        </Sticker>
      </At>
    </div>
  );
};

/* ------------------------------------- scene ------------------------------------- */

export const S5bLLM: React.FC = () => {
  const t = useT();
  const titleOut = map(t, T.neural - 0.25, T.neural + 0.1, 1, 0);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {titleOut > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: titleOut, transform: `scale(${0.94 + 0.06 * titleOut})`}}>
          <TitleBeat />
        </div>
      ) : null}
      <Crumb />
      <Scene from={T.neural - 0.1} to={T.generate - 0.1 + OV}>
        <TrainBeat />
      </Scene>
      <Scene from={T.generate - 0.1} to={T.thatsWhy - 0.1 + OV}>
        <PredictBeat />
      </Scene>
      <Scene from={T.thatsWhy - 0.1} to={SCENE_END + OV}>
        <OutputsBeat />
      </Scene>
    </div>
  );
};
