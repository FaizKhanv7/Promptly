import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, PersonIcon, SparkIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {CellIcon, FlaskIcon} from '../icons';
import {ProteinModel} from '../ProteinModel';
import {Spoken, Typed} from '../ui';

const T = {
  sci: cue('Start with science'),
  proteins: cue('Proteins do important jobs'),
  important: cue('important jobs'),
  living: cue('living things'),
  dim: cue('three-dimensional shapes matter'),
  af: cue('AlphaFold, developed by'),
  google: cue('Google DeepMind'),
  predicts: cue('predicts a protein’s shape'),
  shape: cueWord('protein’s shape from its sequence', 1),
  from: cueWord('protein’s shape from its sequence', 2),
  seqEnd: cueWord('protein’s shape from its sequence', 4),
  work: cue('The work behind it earned'),
  earned: cue('behind it earned'),
  demis: cue('Demis Hassabis'),
  john: cue('John Jumper'),
  half: cue('half of the 2024'),
  year: cue('the 2024 Nobel'),
  nobel: cue('Nobel Prize in Chemistry'),
};

const SEQ = 'MKTAYIAKQRQISFVKSHFSRQLEERLGLI'.split('');

const Dashed: React.FC<{x: number; y: number; w: number; h: number; at: number}> = ({x, y, w, h, at}) => {
  const t = useT();
  const v = pop(t, at, 13, 200);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.6, v), transform: `scale(${0.94 + 0.06 * Math.min(1, v)})`}} />
  );
};

export const R2Science: React.FC = () => {
  const t = useT();
  const p0 = Math.min(prog(t, T.sci - 0.05, 0.3), 1 - prog(t, T.proteins - 0.3, 0.25));
  const pA = Math.min(prog(t, T.proteins - 0.05, 0.3), 1 - prog(t, T.af - 0.3, 0.3));
  const pB = prog(t, T.af - 0.05, 0.3);
  // the AlphaFold diagram hands over to the Nobel Prize facts, but the 3D shape stays on screen
  const diagram = 1 - prog(t, T.work - 0.2, 0.35);
  const nobel = prog(t, T.work - 0.05, 0.35);

  const fold = prog(t, T.from, 0.95, (n) => n);
  const modelIn = pop(t, T.shape - 0.05, 12, 210);
  const gap = (T.seqEnd - T.from) / SEQ.length;

  const cell = pop(t, T.living, 12, 210);
  const dimTag = pop(t, T.dim + 0.2, 12, 210);
  const jobs = pop(t, T.important, 12, 210);

  const nodeIn = pop(t, T.af - 0.05, 12, 200);
  const dm = pop(t, T.google, 12, 220);
  const arrowL = prog(t, T.from, 0.5);
  const arrowR = prog(t, T.from + 0.3, 0.5);
  const predTag = pop(t, T.shape, 11, 230);

  const medal = pop(t, T.earned - 0.05, 12, 200);
  const half = pop(t, T.half, 11, 220);
  const yr = pop(t, T.year, 11, 220);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* 0. Start with science */}
      <div style={{position: 'absolute', inset: 0, opacity: p0, display: p0 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={410} style={{width: 1600}}>
          <Spoken phrase="Start with science" size={150} highlight={[2]} />
        </At>
        <At x={960} y={620} style={enter(t, T.sci + 0.4, {dy: 40, s: 0.7})}>
          <div style={{width: 190, height: 190, borderRadius: 48, border: `7px solid ${C.ink}`, background: C.white, boxShadow: `12px 12px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <FlaskIcon size={120} stroke={1.9} />
          </div>
        </At>
      </div>

      {/* A. proteins and their shapes */}
      <div style={{position: 'absolute', inset: 0, opacity: pA, display: pA > 0.001 ? 'block' : 'none'}}>
        <At x={530} y={330} style={{width: 820}}>
          <Spoken phrase="Proteins do important jobs in living things" size={70} align="left" highlight={[3]} />
        </At>
        <At x={530} y={600} style={{width: 820}}>
          <Spoken phrase="and their three-dimensional shapes matter" shown={['and', 'their', '3D', 'shapes', 'matter']} size={70} align="left" highlight={[2, 3]} />
        </At>
        <Card x={1010} y={190} w={800} h={650} style={enter(t, T.proteins, {dx: 90, s: 0.92})}>
          <div style={{position: 'absolute', left: 30, top: -10}}>
            <ProteinModel size={720} fold={1} t={t} />
          </div>
          <div style={{position: 'absolute', left: 30, top: 28, opacity: Math.min(1, cell * 2), transform: `scale(${Math.min(1.06, cell)})`, transformOrigin: 'left top'}}>
            <Sticker size={34} bg={C.white}>
              <CellIcon size={42} stroke={2} />
              living things
            </Sticker>
          </div>
          <div style={{position: 'absolute', right: 30, top: 28, opacity: Math.min(1, jobs * 2), transform: `scale(${Math.min(1.06, jobs)})`, transformOrigin: 'right top'}}>
            <Sticker size={34} bg={C.mintSoft}>important jobs</Sticker>
          </div>
          <div style={{position: 'absolute', left: 30, bottom: 28, opacity: Math.min(1, dimTag * 2), transform: `scale(${Math.min(1.06, dimTag)})`, transformOrigin: 'left bottom'}}>
            <Sticker size={38} bg={C.mint}>3D shape matters</Sticker>
          </div>
        </Card>
      </div>

      {/* B. AlphaFold: sequence in, three-dimensional shape out (stays for the Nobel facts) */}
      <div style={{position: 'absolute', inset: 0, opacity: pB, display: pB > 0.001 ? 'block' : 'none'}}>
        <div style={{position: 'absolute', inset: 0, opacity: diagram, display: diagram > 0.001 ? 'block' : 'none'}}>
          {/* input slot (fills with the sequence) */}
          {t < T.from ? <Dashed x={90} y={240} w={520} h={460} at={T.af + 0.35} /> : null}
          {t >= T.from ? (
            <Card x={90} y={240} w={520} h={460} style={enter(t, T.from - 0.05, {dx: -80, s: 0.94})}>
              <div style={{position: 'absolute', left: 56, top: 34, width: 408, display: 'flex', flexWrap: 'wrap', gap: 8}}>
                {SEQ.map((a, i) => {
                  const v = pop(t, T.from + i * gap, 12, 230);
                  return (
                    <div key={i} style={{width: 58, height: 58, borderRadius: 15, border: `4px solid ${C.ink}`, background: i % 3 === 0 ? C.mint : C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, boxSizing: 'border-box', opacity: Math.min(1, v * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, v)})`}}>
                      {a}
                    </div>
                  );
                })}
              </div>
              <div style={{position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, opacity: prog(t, T.seqEnd - 0.25, 0.25)}}>sequence</div>
            </Card>
          ) : null}

          {/* the AlphaFold node */}
          <At x={960} y={450} style={{...enter(t, T.af, {dy: 40, s: 0.7}), opacity: Math.min(1, nodeIn * 2)}}>
            <div style={{width: 380, height: 290, borderRadius: 48, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `14px 14px 0 ${C.ink}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12}}>
              <SparkIcon size={96} stroke={2} />
              <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 56, letterSpacing: -1}}>AlphaFold</div>
            </div>
          </At>
          <At x={960} y={660} opacity={Math.min(1, dm * 2)} scale={Math.min(1.05, dm)}>
            <Sticker size={36} bg={C.white}>Google DeepMind</Sticker>
          </At>
          <At x={676} y={450} opacity={arrowL} style={{transform: `scaleX(${0.4 + 0.6 * arrowL})`}}>
            <ArrowIcon size={104} stroke={3.4} />
          </At>
          <At x={1244} y={450} opacity={arrowR} style={{transform: `scaleX(${0.4 + 0.6 * arrowR})`}}>
            <ArrowIcon size={104} stroke={3.4} />
          </At>
        </div>

        {/* output slot (the three-dimensional shape) */}
        {t < T.shape - 0.05 ? <Dashed x={1310} y={240} w={520} h={460} at={T.predicts} /> : null}
        {t >= T.shape - 0.05 ? (
          <Card x={1310} y={240} w={520} h={460} style={{opacity: Math.min(1, modelIn * 2), transform: `scale(${0.9 + 0.1 * Math.min(1.04, modelIn)})`}}>
            <div style={{position: 'absolute', left: 40, top: 10}}>
              <ProteinModel size={430} fold={fold} t={t} spin={1} />
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 22, display: 'flex', justifyContent: 'center', opacity: Math.min(1, predTag * 2), transform: `scale(${Math.min(1.05, predTag)})`}}>
              <Sticker size={34} bg={C.mintSoft}>predicted 3D shape</Sticker>
            </div>
          </Card>
        ) : null}

        {/* the Nobel Prize facts */}
        <div style={{position: 'absolute', inset: 0, opacity: nobel, display: nobel > 0.001 ? 'block' : 'none'}}>
          <At x={380} y={440} opacity={Math.min(1, medal * 2)} scale={0.8 + 0.2 * Math.min(1.05, medal)}>
            <div style={{position: 'relative', width: 300, height: 360}}>
              {/* ribbon */}
              <svg width="300" height="360" viewBox="0 0 300 360" style={{position: 'absolute', left: 0, top: 0}}>
                <path d="M92 10 L150 120 L208 10 L252 10 L170 150 L130 150 L48 10 Z" fill={C.ink} />
              </svg>
              <div style={{position: 'absolute', left: 10, top: 110, width: 280, height: 280, borderRadius: '50%', overflow: 'hidden', border: `7px solid ${C.ink}`, background: C.white, boxSizing: 'border-box'}}>
                <div style={{position: 'absolute', left: 0, top: 0, width: 137, height: 266, background: C.mint, opacity: Math.min(1, half * 2), transform: `scaleX(${Math.min(1, half)})`, transformOrigin: 'left'}} />
                <div style={{position: 'absolute', left: 0, right: 0, top: 78, textAlign: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 70, letterSpacing: -1, opacity: Math.min(1, yr * 2), transform: `translateY(${(1 - Math.min(1, yr)) * 20}px)`}}>2024</div>
                <div style={{position: 'absolute', left: 0, right: 0, top: 170, display: 'flex', justifyContent: 'center', opacity: prog(t, T.nobel, 0.3)}}>
                  <FlaskIcon size={66} stroke={2.2} />
                </div>
              </div>
              <div style={{position: 'absolute', left: 150, top: 380, opacity: Math.min(1, half * 2), transform: `scale(${Math.min(1.06, half)}) rotate(-6deg)`}} />
            </div>
          </At>
          <At x={380} y={740} opacity={Math.min(1, half * 2)} scale={Math.min(1.05, half)}>
            <Sticker size={44} bg={C.mint}>half of the prize</Sticker>
          </At>
          {[
            {name: 'Demis Hassabis', at: T.demis, y: 300},
            {name: 'John Jumper', at: T.john, y: 460},
          ].map((n) => (
            <Card key={n.name} x={750} y={n.y} w={530} h={124} style={enter(t, n.at, {dx: 70, s: 0.92})}>
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px'}}>
                <div style={{width: 76, height: 76, flex: '0 0 76px', borderRadius: '50%', background: C.mintSoft, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <PersonIcon size={50} stroke={2.2} />
                </div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 42, whiteSpace: 'nowrap'}}>{n.name}</div>
              </div>
            </Card>
          ))}
          <At x={1010} y={660} style={{width: 560}}>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, lineHeight: 1.15, textAlign: 'center'}}>
              <Typed phrase="Nobel Prize in Chemistry" />
            </div>
          </At>
        </div>
      </div>
    </div>
  );
};
