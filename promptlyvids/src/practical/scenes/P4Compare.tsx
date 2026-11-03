import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, map, pop, prog, useT} from '../../lib/anim';
import {At, Card, CheckIcon, Sticker} from '../../lib/ui';
import {cue, cueEnd, cueWord, idxOf, words} from '../cues';
import {BulbIcon} from '../icons';
import {Typed} from '../ui';

const WEAK = 'Write about photosynthesis';
const STRONG = 'Explain photosynthesis to a ninth grader in three short paragraphs Focus on sunlight and chlorophyll and include one everyday analogy';
const LIST = 'a clear task audience focus and format';

const T = {
  compare: cue('Compare these two prompts'),
  weakEnd: cueEnd(WEAK),
  strongStart: cue(STRONG),
  strongEnd: cueEnd('everyday analogy'),
  second: cue('The second one gives'),
  task: cueWord(LIST, 2),
  audience: cueWord(LIST, 3),
  focus: cueWord(LIST, 4),
  format: cueWord(LIST, 6),
};
const strongIdx = idxOf(STRONG);

// word offsets of the strong prompt that belong to each ingredient
const PARTS = [
  {key: 'Task', from: 0, to: 1, at: T.task, bg: '#CFF7E8', ink: C.mintDeep},
  {key: 'Audience', from: 2, to: 5, at: T.audience, bg: '#D9E8FF', ink: '#3B6FE0'},
  {key: 'Format', from: 6, to: 9, at: T.format, bg: '#E8DEFF', ink: '#7A4FE0'},
  {key: 'Focus', from: 10, to: 19, at: T.focus, bg: '#FFE7AE', ink: '#C98A00'},
];
// (the narrator says task → audience → focus → format; "Focus" owns the last two clauses, "Format" the paragraphs clause)
const ORDER = [PARTS[0], PARTS[1], PARTS[3], PARTS[2]];

/** Placeholder text lines. With `writeAt`, each line "writes itself" left→right in turn, so the answer visibly fills in. */
const Skeleton: React.FC<{w: number[]; color?: string; wavy?: boolean; t: number; writeAt?: number; writeDur?: number}> = ({w, color = C.grayLight, wavy, t, writeAt, writeDur = 2.6}) => (
  <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
    {w.map((x, i) => {
      const k = writeAt === undefined ? 1 : Math.min(1, Math.max(0, (t - writeAt - (i * writeDur) / (w.length + 1)) / (writeDur / (w.length + 1) + 0.5)));
      return <div key={i} style={{height: 18, borderRadius: 9, background: color, width: `${x * k}%`, transform: wavy ? `translateX(${Math.sin(t * 2 + i) * 6}px)` : undefined}} />;
    })}
  </div>
);

export const P4Compare: React.FC = () => {
  const t = useT();
  const weakShown = prog(t, T.weakEnd + 0.2, 0.5);
  const strongShown = prog(t, T.strongEnd + 0.15, 0.5);

  const partOf = (k: number) => PARTS.find((p) => k >= p.from && k <= p.to);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* A: the weak prompt */}
      <Card x={60} y={150} w={640} h={690} style={enter(t, T.compare - 0.05, {dx: -120})}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <span style={{width: 52, height: 52, borderRadius: '50%', background: C.white, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontSize: 32}}>A</span>
          Weak prompt
        </div>
        <div style={{padding: '26px 30px', fontFamily: FONT_UI}}>
          <div style={{minHeight: 150, background: C.bg, border: `4px solid ${C.ink}`, borderRadius: 24, padding: '20px 24px', fontWeight: 700, fontSize: 46, lineHeight: 1.3}}>
            <Typed phrase={WEAK} />
          </div>
          <div style={{marginTop: 34, opacity: weakShown, transform: `translateY(${(1 - weakShown) * 30}px)`}}>
            <div style={{fontWeight: 800, fontSize: 32, color: C.inkSoft, marginBottom: 18}}>The answer</div>
            <Skeleton w={[92, 70, 85, 60, 78]} wavy t={t} />
            <div style={{marginTop: 34}}>
              <Sticker size={36} bg={C.coralSoft}>vague</Sticker>
            </div>
          </div>
        </div>
      </Card>

      {/* B: the specific prompt */}
      <Card x={740} y={150} w={1120} h={690} style={enter(t, T.strongStart - 0.35, {dx: 120})}>
        <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <span style={{width: 52, height: 52, borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontSize: 32}}>B</span>
          Specific prompt
          <div style={{marginLeft: 'auto', opacity: strongShown, transform: `scale(${0.8 + 0.2 * strongShown})`, transformOrigin: 'right center'}}>
            <Sticker size={30} bg={C.mint}>focused answer</Sticker>
          </div>
        </div>
        <div style={{padding: '24px 30px', fontFamily: FONT_UI}}>
          <div style={{background: C.bg, border: `4px solid ${C.ink}`, borderRadius: 24, padding: '14px 24px', fontWeight: 700, fontSize: 40, lineHeight: 1.5, minHeight: 208}}>
            <Typed
              phrase={STRONG}
              shown={words.slice(strongIdx, strongIdx + 20).map((w, k) => (k === 9 ? 'paragraphs.' : k === 14 ? 'chlorophyll,' : k === 19 ? 'analogy.' : w.text.replace(/[“”,.]/g, '')))}
              wordStyle={(k) => {
                const p = partOf(k);
                const on = p && t >= p.at;
                return on ? {background: p!.bg, borderRadius: 8, boxShadow: `0 0 0 3px ${p!.bg}`} : {};
              }}
            />
          </div>

          {/* the four ingredients, each lights up on its own word */}
          <div style={{marginTop: 22, display: 'flex', gap: 16}}>
            {ORDER.map((p) => {
              const v = pop(t, p.at - 0.05, 12, 220);
              return (
                <div
                  key={p.key}
                  style={{
                    flex: 1,
                    height: 76,
                    borderRadius: 22,
                    border: `4px solid ${C.ink}`,
                    background: p.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    fontWeight: 800,
                    fontSize: 38,
                    opacity: Math.min(1, v * 2),
                    transform: `translateY(${(1 - Math.min(1, v)) * 30}px) scale(${0.8 + 0.2 * Math.min(1.08, v)})`,
                  }}
                >
                  <CheckIcon size={34} stroke={4} />
                  {p.key}
                </div>
              );
            })}
          </div>

          {/* the focused answer */}
          <div style={{marginTop: 22, display: 'flex', gap: 22, opacity: strongShown, transform: `translateY(${(1 - strongShown) * 30}px)`}}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{flex: 1, height: 176, borderRadius: 22, border: `4px solid ${C.ink}`, background: C.white, padding: '18px 20px', position: 'relative'}}>
                <div style={{fontWeight: 800, fontSize: 28, color: C.inkSoft, marginBottom: 12}}>¶ {i + 1}</div>
                <Skeleton w={[95, 80, 62]} color={i === 2 ? C.mint : C.grayLight} t={t} writeAt={T.strongEnd + 0.3 + i * 0.7} writeDur={1.9} />
                {i === 2 ? (
                  <div style={{position: 'absolute', right: 14, top: 10, width: 54, height: 54, borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <BulbIcon size={34} stroke={2.4} />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};
