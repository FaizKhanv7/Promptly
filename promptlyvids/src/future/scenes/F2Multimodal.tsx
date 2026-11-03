import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, DocIcon, MicIcon, PlayIcon, SparkIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {Picture} from '../../creative/art';
import {Slot, TermPill} from '../parts';

const T = {
  mm: cue('One direction is multimodal'),
  term: cue('multimodal AI'),
  system: cue('A multimodal system'),
  text: cueWord('across text images audio and video', 1),
  images: cueWord('across text images audio and video', 2),
  audio: cueWord('across text images audio and video', 3),
  video: cueWord('across text images audio and video', 5),
  imagine: cue('Imagine asking about'),
  photo: cue('about a photograph'),
  voice: cue('by voice'),
  doc: cue('reads a document'),
  goal: cue('The goal is to connect'),
  kinds: cue('different kinds of information'),
  task: cue('in one task'),
};

const TILE = {w: 400, h: 230};
const POS = {
  text: {x: 110, y: 300},
  image: {x: 1410, y: 300},
  audio: {x: 110, y: 580},
  video: {x: 1410, y: 580},
};
const NODE = {x: 785, y: 360, w: 350, h: 300};

const Wave: React.FC<{t: number; bars?: number}> = ({t, bars = 15}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 7, height: 110}}>
    {Array.from({length: bars}).map((_, i) => {
      const h = 22 + 70 * Math.abs(Math.sin(i * 0.9 + t * 3.2)) * (0.5 + 0.5 * Math.sin(i * 0.4 + 1));
      return <div key={i} style={{width: 11, height: h, borderRadius: 6, background: i % 3 === 0 ? C.mint : C.ink}} />;
    })}
  </div>
);

const InputTile: React.FC<{x: number; y: number; at: number; label: string; children: React.ReactNode}> = ({x, y, at, label, children}) => {
  const t = useT();
  const v = pop(t, at - 0.05, 12, 210);
  if (t < at - 0.05) return <Slot x={x} y={y} w={TILE.w} h={TILE.h} at={T.mm + 0.1} />;
  return (
    <Card x={x} y={y} w={TILE.w} h={TILE.h} style={{opacity: Math.min(1, v * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 18, display: 'flex', justifyContent: 'center'}}>{children}</div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>{label}</div>
    </Card>
  );
};

export const F2Multimodal: React.FC = () => {
  const t = useT();
  const pA = Math.min(prog(t, T.mm - 0.05, 0.3), 1 - prog(t, T.imagine - 0.3, 0.3));
  const pB = prog(t, T.imagine - 0.05, 0.3);
  const node = pop(t, T.system - 0.05, 12, 200);
  const link = (at: number) => prog(t, at, 0.5);

  // phase B
  const photo = pop(t, T.photo - 0.1, 12, 210);
  const voice = pop(t, T.voice - 0.2, 12, 210);
  const doc = pop(t, T.doc - 0.2, 12, 210);
  const arrows = prog(t, T.goal, 0.7);
  const bar = pop(t, T.task - 0.2, 12, 200);

  const nodeCx = NODE.x + NODE.w / 2;
  const nodeCy = NODE.y + NODE.h / 2;
  const lines = [
    {from: [POS.text.x + TILE.w, POS.text.y + TILE.h / 2], at: T.text},
    {from: [POS.image.x, POS.image.y + TILE.h / 2], at: T.images},
    {from: [POS.audio.x + TILE.w, POS.audio.y + TILE.h / 2], at: T.audio},
    {from: [POS.video.x, POS.video.y + TILE.h / 2], at: T.video},
  ];

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', inset: 0, opacity: pA, display: pA > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={215} at={T.term}>
          Multimodal AI
        </TermPill>

        <svg width="1920" height="1080" style={{position: 'absolute', left: 0, top: 0}}>
          {lines.map((l, i) => {
            const k = link(l.at);
            const x2 = l.from[0] < nodeCx ? NODE.x : NODE.x + NODE.w;
            return <path key={i} d={`M${l.from[0]} ${l.from[1]} L${x2} ${nodeCy + (i < 2 ? -40 : 40)}`} stroke={C.mintDeep} strokeWidth="8" strokeLinecap="round" strokeDasharray="14 14" fill="none" opacity={k} />;
          })}
        </svg>

        {/* the one system */}
        {t < T.system - 0.05 ? (
          <Slot x={NODE.x} y={NODE.y} w={NODE.w} h={NODE.h} at={T.mm} radius={48} />
        ) : (
          <div style={{position: 'absolute', left: NODE.x, top: NODE.y, width: NODE.w, height: NODE.h, borderRadius: 48, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `14px 14px 0 ${C.ink}`, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: Math.min(1, node * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, node)})`}}>
            <SparkIcon size={112} stroke={2} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, textAlign: 'center', lineHeight: 1.05}}>
              one AI
              <br />
              system
            </div>
          </div>
        )}

        <InputTile x={POS.text.x} y={POS.text.y} at={T.text} label="text">
          <div style={{width: 300, display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 10}}>
            {[100, 86, 94, 60].map((w, i) => (
              <div key={i} style={{height: 15, width: `${w}%`, borderRadius: 8, background: i === 3 ? C.mint : C.ink, opacity: i === 3 ? 1 : 0.8}} />
            ))}
          </div>
        </InputTile>
        <InputTile x={POS.image.x} y={POS.image.y} at={T.images} label="images">
          <div style={{borderRadius: 12, overflow: 'hidden', border: `4px solid ${C.ink}`, marginTop: 2}}>
            <Picture w={166} />
          </div>
        </InputTile>
        <InputTile x={POS.audio.x} y={POS.audio.y} at={T.audio} label="audio">
          <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 8}}>
            <MicIcon size={64} stroke={2.2} />
            <Wave t={t} bars={12} />
          </div>
        </InputTile>
        <InputTile x={POS.video.x} y={POS.video.y} at={T.video} label="video">
          <div style={{position: 'relative', width: 270, height: 126, borderRadius: 14, border: `5px solid ${C.ink}`, background: C.mintSoft, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 4}}>
            <PlayIcon size={72} stroke={2.2} />
            {[0, 1, 2, 3, 4].map((i) => (
              <React.Fragment key={i}>
                <div style={{position: 'absolute', left: 10 + i * 52, top: 6, width: 14, height: 9, borderRadius: 3, background: C.ink}} />
                <div style={{position: 'absolute', left: 10 + i * 52, bottom: 6, width: 14, height: 9, borderRadius: 3, background: C.ink}} />
              </React.Fragment>
            ))}
          </div>
        </InputTile>
      </div>

      {/* imagine asking about a photograph, discussing it by voice, with a document too */}
      <div style={{position: 'absolute', inset: 0, opacity: pB, display: pB > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={205} style={enter(t, T.imagine, {dy: -30, s: 0.9})}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, whiteSpace: 'nowrap'}}>one task, three kinds of information</div>
        </At>
        {[
          {x: 110, at: photo, label: 'a photograph'},
          {x: 700, at: voice, label: 'by voice'},
          {x: 1290, at: doc, label: 'a document'},
        ].map((c, i) => (
          <Card key={c.label} x={c.x} y={270} w={520} h={290} style={{opacity: Math.min(1, c.at * 2), transform: `translateY(${(1 - Math.min(1, c.at)) * 50}px) scale(${0.88 + 0.12 * Math.min(1.05, c.at)})`}}>
            <div style={{position: 'absolute', left: 0, right: 0, top: 24, display: 'flex', justifyContent: 'center'}}>
              {i === 0 ? (
                <div style={{borderRadius: 12, overflow: 'hidden', border: `4px solid ${C.ink}`}}>
                  <Picture w={260} />
                </div>
              ) : i === 1 ? (
                <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 24}}>
                  <MicIcon size={90} stroke={2.1} />
                  <Wave t={t} />
                </div>
              ) : (
                <div style={{display: 'flex', gap: 24, alignItems: 'center', marginTop: 8}}>
                  <DocIcon size={110} stroke={2} />
                  <div style={{display: 'flex', flexDirection: 'column', gap: 14, width: 230}}>
                    {[100, 82, 92, 66, 88].map((w, k) => (
                      <div key={k} style={{height: 14, width: `${w}%`, borderRadius: 7, background: C.grayLight}} />
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>{c.label}</div>
          </Card>
        ))}
        {[370, 960, 1550].map((x) => (
          <At key={x} x={x} y={610} opacity={arrows} style={{transform: `scaleY(${0.4 + 0.6 * arrows}) rotate(90deg)`}}>
            <ArrowIcon size={80} stroke={3.6} />
          </At>
        ))}
        <div style={{position: 'absolute', left: 110, top: 665, width: 1700, height: 150, borderRadius: 40, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `12px 12px 0 ${C.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, opacity: Math.min(1, 0.45 + bar), transform: `scale(${0.96 + 0.04 * Math.min(1, bar)})`}}>
          <SparkIcon size={90} stroke={2} />
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 62}}>
            connected in <span style={{background: C.white, borderRadius: 16, padding: '0 20px'}}>one task</span>
          </div>
        </div>
      </div>
    </div>
  );
};
