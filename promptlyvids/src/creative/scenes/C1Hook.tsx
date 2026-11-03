import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, PersonIcon, SparkIcon, Sticker} from '../../lib/ui';
import {cue, cueEnd, cueWord} from '../cues';
import {NoisyPicture} from '../art';
import {QuestionIcon} from '../icons';

const T = {
  type: cue('Type a description'),
  descEnd: cueEnd('a description'),
  generator: cue('an image generator'),
  picture: cue('a picture appears'),
  appears: cueWord('a picture appears', 2),
  magic: cue('feel like magic'),
  how: cue('how does the image form'),
  where: cue('where does the human'),
  creator: cue('human creator'),
};

const TEXT = 'a lighthouse at sunset';

export const C1Hook: React.FC = () => {
  const t = useT();
  const field = pop(t, T.type - 0.05, 12, 200);
  const typed = Math.round(TEXT.length * prog(t, T.type + 0.35, Math.max(0.5, T.descEnd - T.type - 0.2), (n) => n));
  const gen = pop(t, T.generator, 12, 200);
  const arrow1 = prog(t, T.generator - 0.1, 0.5);
  const arrow2 = prog(t, T.picture - 0.1, 0.5);
  const frame = pop(t, T.picture - 0.1, 12, 200);
  // the picture appears out of noise as "appears" is said
  const level = 1 - prog(t, T.appears - 0.1, 0.9);
  const sparks = [
    {x: 1180, y: 280, s: 70, a: 0},
    {x: 1790, y: 330, s: 90, a: 0.1},
    {x: 1250, y: 700, s: 60, a: 0.2},
    {x: 1780, y: 690, s: 76, a: 0.3},
  ];
  const magicTag = pop(t, T.magic, 11, 220);
  const black = t >= T.how - 0.05;
  const q = pop(t, T.how, 11, 230);
  const human = pop(t, T.where, 12, 200);
  const humanQ = pop(t, T.creator, 11, 230);
  const link = prog(t, T.creator + 0.2, 0.6);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* 1. type a description */}
      <Card x={90} y={300} w={640} h={300} style={{opacity: Math.min(1, field * 2), transform: `translateY(${(1 - Math.min(1, field)) * 40}px) scale(${0.9 + 0.1 * Math.min(1.04, field)})`}}>
        <div style={{height: 78, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', padding: '0 26px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>a description</div>
        <div style={{position: 'absolute', left: 30, right: 30, top: 118, minHeight: 140, fontFamily: FONT_UI, fontWeight: 800, fontSize: 50, lineHeight: 1.2}}>
          “{TEXT.slice(0, typed)}
          <span style={{display: 'inline-block', width: 4, height: 50, background: C.ink, verticalAlign: 'middle', marginLeft: 2, opacity: Math.floor(t * 2.5) % 2 === 0 ? 1 : 0.15}} />
          {typed >= TEXT.length ? '”' : ''}
        </div>
      </Card>

      <At x={800} y={450} opacity={arrow1} style={{transform: `scaleX(${0.4 + 0.6 * arrow1})`}}>
        <ArrowIcon size={90} stroke={3.4} />
      </At>

      {/* 2. the image generator */}
      <At x={1010} y={450} style={{opacity: Math.min(1, gen * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.06, gen)})`}}>
        <div style={{width: 280, height: 300, borderRadius: 48, border: `7px solid ${C.ink}`, background: black ? C.ink : C.mint, boxShadow: `14px 14px 0 ${black ? C.mint : C.ink}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, boxSizing: 'border-box'}}>
          {black ? (
            <div style={{transform: `scale(${0.6 + 0.4 * Math.min(1.08, q)})`}}>
              <QuestionIcon size={130} stroke={2.6} color={C.white} />
            </div>
          ) : (
            <SparkIcon size={110} stroke={2} />
          )}
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, textAlign: 'center', lineHeight: 1.1, color: black ? C.white : C.ink}}>
            image
            <br />
            generator
          </div>
        </div>
      </At>

      <At x={1200} y={450} opacity={arrow2} style={{transform: `scaleX(${0.4 + 0.6 * arrow2})`}}>
        <ArrowIcon size={80} stroke={3.4} />
      </At>

      {/* 3. a picture appears */}
      {t < T.picture - 0.1 ? (
        <div style={{position: 'absolute', left: 1290, top: 280, width: 500, height: 350, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: 0.5 * prog(t, T.generator, 0.4)}} />
      ) : (
        <div style={{position: 'absolute', left: 1280, top: 266, opacity: Math.min(1, frame * 2), transform: `scale(${0.9 + 0.1 * Math.min(1.04, frame)})`}}>
          <div style={{padding: 12, background: C.white, border: `6px solid ${C.ink}`, borderRadius: 30, boxShadow: `12px 12px 0 ${C.mint}`}}>
            <NoisyPicture w={470} level={level} seed={80} border={false} radius={18} />
          </div>
        </div>
      )}
      {/* it can feel like magic */}
      {sparks.map((s, i) => {
        const v = pop(t, T.magic + 0.12 * i, 10, 230);
        return (
          <div key={i} style={{position: 'absolute', left: s.x - s.s / 2, top: s.y - s.s / 2, opacity: Math.min(1, v * 2) * (t < T.how ? 1 : 0.0), transform: `scale(${Math.min(1.15, v)}) rotate(${(1 - Math.min(1, v)) * 90}deg)`}}>
            <SparkIcon size={s.s} stroke={2.4} />
          </div>
        );
      })}
      <At x={1535} y={720} opacity={Math.min(1, magicTag * 2) * (t < T.how ? 1 : 0)} scale={Math.min(1.05, magicTag)} rotate={-3}>
        <Sticker size={44} bg={C.mint}>
          feels like magic
        </Sticker>
      </At>

      {/* 4. how does the image form, and where does the human creator fit in? */}
      <At x={1010} y={640} opacity={Math.min(1, q * 2)} scale={Math.min(1.05, q)}>
        <Sticker size={40} bg={C.white}>
          how does the image form?
        </Sticker>
      </At>
      <div style={{position: 'absolute', left: 1010 - 1, top: 660, width: 0, height: 120 * link, borderLeft: `7px dashed ${C.mintDeep}`, opacity: link}} />
      <At x={1010} y={810} style={{opacity: Math.min(1, human * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, human)})`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22}}>
          <div style={{position: 'relative', width: 120, height: 120, borderRadius: '50%', border: `7px dashed ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <PersonIcon size={74} stroke={2} color={C.gray} />
            <div style={{position: 'absolute', right: -16, top: -16, width: 52, height: 52, borderRadius: '50%', background: C.coralSoft, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, humanQ * 2), transform: `scale(${Math.min(1.12, humanQ)})`}}>
              <QuestionIcon size={30} stroke={3.2} />
            </div>
          </div>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>human creator</div>
        </div>
      </At>
    </div>
  );
};
