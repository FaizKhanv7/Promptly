import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, GlobeIcon, SearchIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {NoisyPicture} from '../art';
import {Spoken, Typed} from '../ui';

const T = {
  many: cue('Many image generators use'),
  diffusion: cueWord('use a diffusion model', 2),
  training: cue('During training'),
  model: cue('the model learns'),
  process: cue('a process that adds'),
  adds: cue('adds noise'),
  reverse: cue('learns to reverse'),
  gen: cue('When generating'),
  random: cue('random noise'),
  changes: cue('changes it step'),
  stepBy: cue('step by step'),
  prompt: cue('guided by the prompt'),
  emerges: cue('an image emerges'),
  notSimply: cue('It isn’t simply'),
  search: cue('searching the internet'),
  paste: cue('pasting together pieces'),
};

const FW = 300; // frame width
const FH = (FW * 280) / 400;
const GAP = 66;
const X0 = 78;
const fx = (i: number) => X0 + i * (FW + GAP);

export const C2Diffusion: React.FC = () => {
  const t = useT();
  const p0 = Math.min(prog(t, T.many - 0.05, 0.3), 1 - prog(t, T.training - 0.3, 0.3));
  const p1 = Math.min(prog(t, T.training - 0.05, 0.3), 1 - prog(t, T.gen - 0.3, 0.3));
  const p2 = Math.min(prog(t, T.gen - 0.05, 0.3), 1 - prog(t, T.notSimply + 0.12, 0.3));
  const p3 = prog(t, T.notSimply + 0.02, 0.3);

  // p0: the model's own noisy-to-clean cycle
  const cyc = (t - T.many) / 3.2;
  const lv0 = 0.5 - 0.5 * Math.cos(Math.max(0, cyc) * Math.PI * 2);
  const pill = pop(t, T.diffusion - 0.1, 12, 200);

  // p1: noise is added step by step, and the model learns to run it backwards
  const fwdLevels = [0, 0.25, 0.5, 0.75, 1];
  const fwdAtList = [T.training + 0.15, T.model + 0.1, T.reverse + 0.15, T.process + 0.1, T.adds + 0.1];
  const fwdAt = (i: number) => fwdAtList[i];
  const addsArrow = prog(t, T.adds - 0.1, 0.6);
  const revArrow = prog(t, T.reverse - 0.1, 0.8);

  // p2: generating from noise, guided by the prompt
  const genLevels = [1, 0.72, 0.42, 0.18, 0];
  const genAt = [T.random - 0.05, T.changes, T.changes + 0.55, T.stepBy + 0.6, T.emerges];
  const promptOn = pop(t, T.prompt - 0.1, 12, 210);

  // p3: not a search, not a collage
  const x1 = pop(t, T.search + 0.9, 11, 240);
  const x2 = pop(t, T.paste + 1.1, 11, 240);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* a diffusion model */}
      <div style={{position: 'absolute', inset: 0, opacity: p0, display: p0 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={215} style={{opacity: Math.min(1, pill * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, pill)})`}}>
          <div style={{padding: '8px 48px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 80, letterSpacing: -1, whiteSpace: 'nowrap'}}>Diffusion model</div>
        </At>
        <At x={960} y={560} style={enter(t, T.many, {dy: 40, s: 0.9})}>
          <div style={{padding: 14, background: C.white, border: `6px solid ${C.ink}`, borderRadius: 34, boxShadow: `12px 12px 0 ${C.mint}`}}>
            <NoisyPicture w={560} level={lv0} seed={4} border={false} radius={20} />
          </div>
        </At>
      </div>

      {/* training: noise is added, the model learns to reverse it */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <At x={330} y={200} style={enter(t, T.training, {dy: -30, s: 0.9})}>
          <Sticker size={44} bg={C.white}>
            During training
          </Sticker>
        </At>
        {fwdLevels.map((lv, i) => {
          const v = pop(t, fwdAt(i), 12, 200);
          return (
            <div key={i} style={{position: 'absolute', left: fx(i), top: 330, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.85 + 0.15 * Math.min(1.05, v)})`}}>
              <NoisyPicture w={FW} level={lv} seed={10 + i} />
            </div>
          );
        })}
        {/* adds noise → */}
        <div style={{position: 'absolute', left: X0, top: 262, width: 5 * FW + 4 * GAP, display: 'flex', alignItems: 'center', gap: 22, opacity: addsArrow}}>
          <div style={{flex: 1, height: 0, borderTop: `7px solid ${C.ink}`, transformOrigin: 'left', transform: `scaleX(${addsArrow})`}} />
          <ArrowIcon size={70} stroke={3.4} />
        </div>
        <At x={X0 + 410} y={236} opacity={addsArrow}>
          <Sticker size={38} bg={C.coralSoft}>
            adds noise
          </Sticker>
        </At>
        {/* ← learns to reverse */}
        <div style={{position: 'absolute', left: X0, top: 640, width: 5 * FW + 4 * GAP, display: 'flex', alignItems: 'center', gap: 22, opacity: revArrow}}>
          <ArrowIcon size={70} stroke={3.4} style={{transform: 'rotate(180deg)'}} />
          <div style={{flex: 1, height: 0, borderTop: `7px solid ${C.mintDeep}`, transformOrigin: 'right', transform: `scaleX(${revArrow})`}} />
        </div>
        <At x={X0 + 5 * FW + 4 * GAP - 400} y={706} opacity={revArrow}>
          <Sticker size={42} bg={C.mint}>
            learns to reverse it
          </Sticker>
        </At>
      </div>

      {/* generating: from random noise toward a picture, guided by the prompt */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={262} style={{opacity: Math.min(1, promptOn * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.05, promptOn)})`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '14px 40px', background: C.white, border: `6px solid ${C.ink}`, borderRadius: 30, boxShadow: `10px 10px 0 ${C.mint}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 52, whiteSpace: 'nowrap'}}>
            <span style={{background: C.mint, padding: '2px 16px', borderRadius: 14, fontSize: 36}}>prompt</span>
            “a lighthouse at sunset”
          </div>
        </At>
        <At x={960} y={262} opacity={Math.min(1, pop(t, T.gen, 12, 200) * 2) * (1 - Math.min(1, promptOn * 2))}>
          <Sticker size={56} bg={C.white}>
            When generating…
          </Sticker>
        </At>
        {/* the prompt guides every step */}
        {genLevels.map((lv, i) => {
          const v = pop(t, genAt[i], 12, 200);
          const slot = Math.min(0.5, pop(t, T.gen + 0.15 + 0.08 * i, 13, 190));
          const guide = prog(t, T.prompt + 0.1 + 0.12 * i, 0.4);
          return (
            <React.Fragment key={i}>
              {t < genAt[i] - 0.05 ? <div style={{position: 'absolute', left: fx(i), top: 406, width: FW + 10, height: FH + 10, borderRadius: 24, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: slot}} /> : null}
              <div style={{position: 'absolute', left: fx(i) + FW / 2, top: 346, width: 0, height: 52 * guide, borderLeft: `6px dashed ${C.mintDeep}`, opacity: guide}} />
              <div style={{position: 'absolute', left: fx(i), top: 406, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.85 + 0.15 * Math.min(1.05, v)})`}}>
                <NoisyPicture w={FW} level={lv} seed={30 + i} />
              </div>
            </React.Fragment>
          );
        })}
        {/* the steps between the frames */}
        {[0, 1, 2, 3].map((i) => (
          <At key={i} x={fx(i) + FW + GAP / 2 + 8} y={406 + FH / 2} opacity={prog(t, genAt[i + 1] - 0.1, 0.3)}>
            <ArrowIcon size={54} stroke={4} />
          </At>
        ))}
        <At x={fx(0) + FW / 2} y={700} opacity={prog(t, T.random, 0.3)}>
          <Sticker size={36} bg={C.grayLight}>
            random noise
          </Sticker>
        </At>
        <At x={fx(2) + FW / 2} y={700} opacity={prog(t, T.stepBy, 0.3)}>
          <Sticker size={36} bg={C.white}>
            step by step
          </Sticker>
        </At>
        <At x={fx(4) + FW / 2} y={700} opacity={prog(t, T.emerges + 0.3, 0.3)}>
          <Sticker size={36} bg={C.mint}>
            image emerges
          </Sticker>
        </At>
      </div>

      {/* not a search, not a collage */}
      <div style={{position: 'absolute', inset: 0, opacity: p3, display: p3 > 0.001 ? 'block' : 'none'}}>
        <Card x={110} y={240} w={780} h={470} style={enter(t, T.search - 0.15, {dx: -80, s: 0.94})}>
          <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 18, padding: '0 26px'}}>
            <GlobeIcon size={46} stroke={2.4} />
            <div style={{flex: 1, height: 44, borderRadius: 22, background: C.white, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', padding: '0 18px', gap: 12}}>
              <SearchIcon size={30} stroke={2.6} />
              <div style={{height: 14, width: 200, borderRadius: 7, background: C.grayLight}} />
            </div>
          </div>
          <div style={{position: 'absolute', left: 40, top: 130, display: 'flex', gap: 22, opacity: 0.55}}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{width: 200, height: 150, borderRadius: 18, border: `4px solid ${C.ink}`, background: C.white, overflow: 'hidden'}}>
                <div style={{width: 200, height: 142, background: [C.mintSoft, C.grayLight, '#FFE98A'][i]}} />
              </div>
            ))}
          </div>
          <div style={{position: 'absolute', left: 40, right: 40, bottom: 28, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <Typed phrase="searching the internet for a matching picture" shown={['searching', 'the', 'internet', 'for', 'a', 'matching', 'picture']} />
          </div>
          <div style={{position: 'absolute', right: 30, top: 140, width: 130, height: 130, borderRadius: '50%', background: C.coral, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, x1 * 2), transform: `scale(${Math.min(1.1, x1)})`}}>
            <XIcon size={80} stroke={5} />
          </div>
        </Card>
        {t < T.paste - 0.15 ? <div style={{position: 'absolute', left: 1030, top: 240, width: 780, height: 470, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.notSimply + 0.5, 13, 190))}} /> : null}
        <Card x={1030} y={240} w={780} h={470} style={enter(t, T.paste - 0.15, {dx: 80, s: 0.94})}>
          <div style={{position: 'absolute', left: 90, top: 50, width: 600, height: 300}}>
            {[
              {x: 0, y: 10, r: -8, bg: C.mintSoft},
              {x: 190, y: 0, r: 5, bg: '#FFE98A'},
              {x: 380, y: 20, r: -4, bg: C.grayLight},
              {x: 90, y: 150, r: 6, bg: C.coralSoft},
              {x: 290, y: 140, r: -6, bg: C.mint},
            ].map((p, i) => (
              <div key={i} style={{position: 'absolute', left: p.x, top: p.y, width: 200, height: 140, borderRadius: 14, border: `4px solid ${C.ink}`, background: p.bg, transform: `rotate(${p.r}deg)`, boxShadow: `5px 5px 0 ${C.ink}`, opacity: 0.6}} />
            ))}
          </div>
          <div style={{position: 'absolute', left: 40, right: 40, bottom: 28, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <Typed phrase="pasting together pieces of photos" shown={['pasting', 'together', 'pieces', 'of', 'photos']} />
          </div>
          <div style={{position: 'absolute', right: 30, top: 24, width: 130, height: 130, borderRadius: '50%', background: C.coral, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, x2 * 2), transform: `scale(${Math.min(1.1, x2)})`}}>
            <XIcon size={80} stroke={5} />
          </div>
        </Card>
        <At x={960} y={790} opacity={Math.min(1, x2 * 2)} scale={Math.min(1.05, x2)}>
          <Sticker size={46} bg={C.mint}>
            it starts from random noise instead
          </Sticker>
        </At>
      </div>
    </div>
  );
};
