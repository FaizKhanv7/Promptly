import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, map, pop, prog, rand, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, PersonIcon, RobotIcon, SearchIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {ScaleIcon, WarnIcon} from '../icons';
import {Spoken} from '../ui';

const T = {
  resp: cue('Responsible use also means'),
  asking: cue('asking who an AI system'),
  bias: cue('Algorithmic bias happens'),
  repro: cue('reproduces or amplifies'),
  unfair: cue('unfair patterns'),
  data: cue('in its data'),
  imagine: cue('Imagine a tool trained'),
  oneGroup: cue('from one group of people'),
  perform: cue('It may perform worse'),
  worse: cueWord('perform worse for', 2),
  left: cue('whose experiences were left out'),
  thats: cue('That’s why AI output'),
  checked: cue('should be checked carefully'),
  stakes: cue('when the stakes are high'),
};

// 5×5 grid of training examples: most are group A (circles), only a few are group B (squares)
const COLS = 5;
const TOKENS = Array.from({length: 25}, (_, i) => ({i, b: [3, 11, 17, 23].includes(i), order: rand(i * 3.1)}));
const ORDER = [...TOKENS].sort((p, q) => p.order - q.order).map((x) => x.i);

const Token: React.FC<{b: boolean; at: number; left?: number}> = ({b, at, left = 0}) => {
  const t = useT();
  const v = pop(t, at, 12, 240);
  const size = 56;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: b ? 14 : '50%',
        background: b ? C.white : C.mint,
        border: `5px ${left > 0.5 ? 'dashed' : 'solid'} ${C.ink}`,
        boxShadow: left > 0.5 ? `0 0 0 6px ${C.coralSoft}` : 'none',
        opacity: Math.min(1, v * 2),
        transform: `scale(${Math.min(1.08, v)})`,
        boxSizing: 'border-box',
      }}
    />
  );
};

const Bar: React.FC<{b: boolean; label: string; fill: number; at: number; color: string; note: string; icon: React.ReactNode}> = ({b, label, fill, at, color, note, icon}) => {
  const t = useT();
  const v = prog(t, at, 0.9);
  const show = 0.45 + 0.55 * Math.min(1, prog(t, at - 0.2, 0.3));
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 22, opacity: show}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, width: 210}}>
        <div style={{width: 50, height: 50, flex: '0 0 50px', borderRadius: b ? 12 : '50%', background: b ? C.white : C.mint, border: `5px solid ${C.ink}`, boxSizing: 'border-box'}} />
        <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>{label}</div>
      </div>
      <div style={{flex: 1}}>
        <div style={{height: 50, borderRadius: 25, border: `5px solid ${C.ink}`, background: C.white, overflow: 'hidden', boxSizing: 'border-box'}}>
          <div style={{height: '100%', width: `${fill * v * 100}%`, background: color}} />
        </div>
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 10, width: 300, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap', opacity: v > 0.55 ? 1 : 0}}>
        {icon}
        {note}
      </div>
    </div>
  );
};

export const E4Bias: React.FC = () => {
  const t = useT();
  // beat a: the question
  const qa = Math.min(prog(t, T.resp - 0.05, 0.3), 1 - prog(t, T.bias - 0.3, 0.3));
  // beat b/c: the diagram
  const flow = pop(t, T.repro - 0.1, 12, 200);
  const left = prog(t, T.left, 0.3);
  const checkOn = pop(t, T.checked - 0.1, 12, 210);
  const stakesOn = pop(t, T.stakes - 0.1, 11, 220);
  const unfairOn = pop(t, T.unfair - 0.05, 11, 220);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* a: "who might it get wrong?" */}
      <div style={{position: 'absolute', inset: 0, opacity: qa, display: qa > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={236} style={{width: 1500}}>
          <Spoken phrase="Responsible use also means" shown={['Responsible', 'use', 'also', 'means']} size={84} color={C.inkSoft} />
        </At>
        <At x={960} y={440} style={{width: 1500}}>
          <Spoken phrase="asking who an AI system might get wrong" shown={['asking', 'who', 'an', 'AI', 'system', 'might', 'get', 'wrong?']} size={96} highlight={[1, 7]} />
        </At>
        <div style={{position: 'absolute', left: 0, right: 0, top: 612, display: 'flex', justifyContent: 'center', gap: 34}}>
          {[C.mint, C.white, C.mintSoft, C.white, C.mint, C.mintSoft].map((bg, k) => {
            const v = pop(t, T.asking + 0.7 + k * 0.25, 12, 210);
            return (
              <div key={k} style={{width: 132, height: 132, borderRadius: k % 2 ? 30 : '50%', background: bg, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.8 + 0.2 * Math.min(1.06, v)})`}}>
                <PersonIcon size={78} stroke={2.2} />
              </div>
            );
          })}
        </div>
      </div>

      {/* b: the definition banner */}
      <At x={365} y={206} style={enter(t, T.bias - 0.05, {dy: -30, s: 0.9})}>
        <div style={{padding: '10px 36px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 34, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 64, lineHeight: 1.06, whiteSpace: 'nowrap', letterSpacing: -1}}>
          Algorithmic bias
        </div>
      </At>
      <At x={1305} y={206} style={{width: 1090}}>
        <Spoken
          phrase="happens when an AI system reproduces or amplifies unfair patterns in its data"
          shown={['happens', 'when', 'an', 'AI', 'system', 'reproduces', 'or', 'amplifies', 'unfair', 'patterns', 'in', 'its', 'data.']}
          size={46}
          font="ui"
          weight={700}
          align="left"
          highlight={[8, 9]}
        />
      </At>

      {/* training examples */}
      <Card x={60} y={336} w={600} h={504} style={enter(t, T.bias + 0.55, {dx: -90})}>
        <div style={{height: 76, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', padding: '0 26px', fontWeight: 800, fontSize: 36, fontFamily: FONT_UI}}>Training examples</div>
        <div style={{position: 'relative', height: 420}}>
          {TOKENS.map((tk) => {
            const k = ORDER.indexOf(tk.i);
            const at = T.imagine + 0.2 + (k / 24) * (T.oneGroup + 0.5 - T.imagine - 0.2);
            const slot = (
              <div style={{position: 'absolute', left: 44 + (tk.i % COLS) * 108, top: 16 + Math.floor(tk.i / COLS) * 70, width: 56, height: 56}}>
                <div style={{position: 'absolute', inset: 19, borderRadius: '50%', background: C.grayLight}} />
                <Token b={tk.b} at={at} left={tk.b ? left : 0} />
              </div>
            );
            return <React.Fragment key={tk.i}>{slot}</React.Fragment>;
          })}
          <At x={300} y={384} opacity={left} scale={0.9 + 0.1 * left}>
            <Sticker size={28} bg={C.coralSoft}>
              few examples · left out
            </Sticker>
          </At>
        </div>
      </Card>

      {/* the AI tool */}
      <At x={780} y={586} style={enter(t, T.repro - 0.1, {s: 0.6})}>
        <div style={{width: 138, height: 138, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.white, boxShadow: `8px 8px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <RobotIcon size={86} stroke={2.2} />
        </div>
      </At>
      <At x={780} y={690} opacity={Math.min(1, flow * 2)}>
        <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>AI tool</div>
      </At>
      <At x={716} y={464} opacity={Math.min(1, flow * 2)}>
        <ArrowIcon size={44} stroke={3.4} />
      </At>
      <At x={860} y={464} opacity={Math.min(1, flow * 2)}>
        <ArrowIcon size={44} stroke={3.4} />
      </At>
      <At x={780} y={752} opacity={Math.min(1, unfairOn * 2)} scale={Math.min(1.05, unfairOn)} rotate={-4}>
        <Sticker size={26} bg={C.coralSoft}>
          unfair pattern
        </Sticker>
      </At>

      {/* results */}
      <Card x={900} y={336} w={960} h={504} style={enter(t, T.repro + 0.6, {dx: 90})}>
        <div style={{height: 76, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 14, padding: '0 26px', fontWeight: 800, fontSize: 36, fontFamily: FONT_UI}}>
          Results
          <div style={{marginLeft: 'auto'}}>
            <Sticker size={26} bg={C.white}>
              imagined example · not real data
            </Sticker>
          </div>
        </div>
        <div style={{padding: '36px 30px 0', display: 'flex', flexDirection: 'column', gap: 30}}>
          <Bar b={false} label="Group A" fill={0.94} at={T.perform + 0.1} color={C.mint} note="works well" icon={<CheckIcon size={38} stroke={4} />} />
          <Bar b label="Group B" fill={0.36} at={T.worse} color={C.coral} note="works worse" icon={<WarnIcon size={38} stroke={2.6} />} />
        </div>
        {/* the human check */}
        <div style={{position: 'absolute', left: 30, right: 30, bottom: 30, display: 'flex', alignItems: 'center', gap: 22, opacity: Math.min(1, map(t, T.thats - 0.1, T.thats + 0.3, 0, 1))}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '12px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mintSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, transform: `scale(${Math.min(1.05, 0.9 + 0.1 * checkOn)})`, opacity: Math.min(1, checkOn * 2)}}>
            <SearchIcon size={42} stroke={2.6} />
            check carefully
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '12px 26px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.coralSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, opacity: Math.min(1, stakesOn * 2), transform: `scale(${Math.min(1.05, 0.9 + 0.1 * stakesOn)})`}}>
            <ScaleIcon size={40} stroke={2.4} />
            high stakes
          </div>
        </div>
      </Card>
    </div>
  );
};
