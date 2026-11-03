import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, GearIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {LatentGrid, NoisyPicture, ScrambledSign, SixFingerHand} from '../art';
import {EyeIcon} from '../icons';

const T = {
  latent: cue('A refinement called latent'),
  efficient: cue('more efficient'),
  compressed: cue('compressed representation'),
  ofImage: cue('representation of an image'),
  text: cue('Text can guide'),
  steps: cue('guide the steps'),
  result: cue('visual result'),
  because: cue('Because image generators learn'),
  patterns: cue('visual patterns'),
  anatomy: cue('anatomy'),
  spelling: cue('spelling rules'),
  struggle: cue('they can struggle'),
  hands: cueWord('hands and text', 0),
  textW: cueWord('hands and text', 2),
};

const ROW_W = 1440;

/** image → compressed representation (where the denoising steps happen) → image */
const Pipeline: React.FC<{t: number; showPrompt: boolean}> = ({t, showPrompt}) => {
  const img1 = pop(t, T.latent + 0.9, 12, 200);
  const arrowA = prog(t, T.compressed - 0.1, 0.5);
  const lat = pop(t, T.compressed, 12, 200);
  const arrowB = prog(t, T.ofImage, 0.5);
  const img2 = pop(t, T.ofImage + 0.1, 12, 200);
  const prompt = pop(t, T.text, 12, 210);
  const guide = prog(t, T.steps - 0.2, 0.6);
  // the denoising steps happen inside the small grid: noisy → clean in four visible steps, then again
  const k = Math.max(0, (t - T.compressed) / 3.2) % 1;
  const level = 1 - Math.floor(k * 4) / 3;
  const done = t > T.result;

  return (
    <div style={{position: 'relative', width: ROW_W, height: 470}}>
      {showPrompt ? (
        <div style={{position: 'absolute', left: 430, top: 0, width: 540, opacity: Math.min(1, prompt * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.05, prompt)})`}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '12px 20px', background: C.white, border: `6px solid ${C.ink}`, borderRadius: 28, boxShadow: `8px 8px 0 ${C.mint}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap'}}>
            <span style={{background: C.mint, padding: '0 12px', borderRadius: 12, fontSize: 28}}>text</span>
            “a lighthouse at sunset”
          </div>
        </div>
      ) : null}
      {showPrompt ? <div style={{position: 'absolute', left: 700, top: 104, width: 0, height: 62 * guide, borderLeft: `7px dashed ${C.mintDeep}`, opacity: guide}} /> : null}

      <div style={{position: 'absolute', left: 0, top: 170, opacity: Math.min(1, img1 * 2), transform: `translateY(${(1 - Math.min(1, img1)) * 40}px)`}}>
        <NoisyPicture w={330} level={0} seed={50} />
      </div>
      {t < T.compressed ? (
        <div style={{position: 'absolute', left: 490, top: 170, width: 460, height: 330, borderRadius: 30, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.latent + 1.3, 13, 190))}} />
      ) : null}
      {t < T.ofImage + 0.1 ? (
        <div style={{position: 'absolute', left: 1120, top: 170, width: 340, height: 244, borderRadius: 26, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.latent + 1.5, 13, 190))}} />
      ) : null}
      <div style={{position: 'absolute', left: 372, top: 255, opacity: arrowA}}>
        <ArrowIcon size={96} stroke={3.4} />
      </div>
      <div style={{position: 'absolute', left: 490, top: 170, opacity: Math.min(1, lat * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.05, lat)})`, transformOrigin: 'center'}}>
        <div style={{padding: 12, background: C.white, border: `6px solid ${C.ink}`, borderRadius: 26, boxShadow: `10px 10px 0 ${C.mint}`}}>
          <LatentGrid cell={34} level={level} seed={2} />
        </div>
        <div style={{textAlign: 'center', marginTop: 24, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>compressed</div>
      </div>
      <div style={{position: 'absolute', left: 1022, top: 255, opacity: arrowB}}>
        <ArrowIcon size={96} stroke={3.4} />
      </div>
      <div style={{position: 'absolute', left: 1120, top: 170, opacity: Math.min(1, img2 * 2), transform: `translateY(${(1 - Math.min(1, img2)) * 40}px)`}}>
        <NoisyPicture w={330 - 10} level={done ? 0 : 0.0} seed={51} />
      </div>
    </div>
  );
};

export const C3Latent: React.FC = () => {
  const t = useT();
  const pAB = Math.min(prog(t, T.latent - 0.05, 0.3), 1 - prog(t, T.because - 0.3, 0.3));
  const pC = prog(t, T.because - 0.1, 0.35);
  const pill = pop(t, T.latent - 0.02, 12, 200);
  const eff = pop(t, T.efficient, 12, 210);
  const chipA = pop(t, T.patterns, 12, 210);
  const chipB = pop(t, T.anatomy - 0.05, 11, 230);
  const chipC = pop(t, T.spelling - 0.05, 11, 230);
  const hands = pop(t, T.hands, 12, 210);
  const textCard = pop(t, T.textW, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the efficient, compressed pipeline at full size */}
      <div style={{position: 'absolute', inset: 0, opacity: pAB, display: pAB > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={190} style={{opacity: Math.min(1, pill * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, pill)})`}}>
          <div style={{padding: '8px 48px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 76, letterSpacing: -1, whiteSpace: 'nowrap'}}>Latent diffusion</div>
        </At>
        <div style={{position: 'absolute', left: 132, top: 255, width: ROW_W, height: 470, transform: 'scale(1.15)', transformOrigin: 'top left'}}>
          <Pipeline t={t} showPrompt />
        </div>
        <At x={1560} y={190} opacity={Math.min(1, eff * 2)} scale={Math.min(1.05, eff)}>
          <Sticker size={46} bg={C.white}>
            <GearIcon size={50} stroke={2.4} />
            more efficient
          </Sticker>
        </At>
      </div>

      {/* hands and text: patterns, not anatomy or spelling rules */}
      <div style={{position: 'absolute', inset: 0, opacity: pC, display: pC > 0.001 ? 'block' : 'none'}}>
        <div style={{position: 'absolute', left: 499, top: 108, width: ROW_W, height: 470, transform: 'scale(0.64)', transformOrigin: 'top left'}}>
          <Pipeline t={t} showPrompt />
        </div>
        <At x={960} y={555}>
          <div style={{display: 'flex', gap: 22, alignItems: 'center'}}>
            <div style={{opacity: Math.min(1, chipA * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, chipA)})`}}>
              <Sticker size={40} bg={C.mint}>
                <EyeIcon size={44} stroke={2.4} />
                visual patterns
              </Sticker>
            </div>
          </div>
        </At>
        <At x={960} y={650} opacity={Math.min(1, chipB * 2)} scale={Math.min(1.05, chipB)}>
          <Sticker size={40} bg={C.grayLight} color={C.inkSoft}>
            <XIcon size={38} stroke={3.4} />
            anatomy
          </Sticker>
        </At>
        <At x={960} y={745} opacity={Math.min(1, chipC * 2)} scale={Math.min(1.05, chipC)}>
          <Sticker size={40} bg={C.grayLight} color={C.inkSoft}>
            <XIcon size={38} stroke={3.4} />
            spelling rules
          </Sticker>
        </At>
        {t < T.hands - 0.05 ? <div style={{position: 'absolute', left: 110, top: 470, width: 560, height: 370, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.because + 0.4, 13, 190))}} /> : null}
        {t < T.textW - 0.05 ? <div style={{position: 'absolute', left: 1250, top: 470, width: 560, height: 370, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.because + 0.5, 13, 190))}} /> : null}
        <Card x={110} y={470} w={560} h={370} style={{opacity: Math.min(1, hands * 2), transform: `translateX(${(1 - Math.min(1, hands)) * -80}px) scale(${0.9 + 0.1 * Math.min(1.05, hands)})`}}>
          <div style={{position: 'absolute', left: 140, top: 40}}>
            <SixFingerHand size={260} />
          </div>
          <div style={{position: 'absolute', left: 18, top: 16}}>
            <Sticker size={24} bg={C.grayLight}>
              illustration of AI hand errors
            </Sticker>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>hands</div>
        </Card>
        <Card x={1250} y={470} w={560} h={370} style={{opacity: Math.min(1, textCard * 2), transform: `translateX(${(1 - Math.min(1, textCard)) * 80}px) scale(${0.9 + 0.1 * Math.min(1.05, textCard)})`}}>
          <div style={{position: 'absolute', left: 120, top: 76}}>
            <ScrambledSign size={310} />
          </div>
          <div style={{position: 'absolute', left: 18, top: 16}}>
            <Sticker size={24} bg={C.grayLight}>
              illustration of AI text errors
            </Sticker>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>text inside an image</div>
        </Card>
        <At x={390} y={450} opacity={Math.min(1, hands * 2)} rotate={-4}>
          <Sticker size={30} bg={C.coralSoft}>
            can struggle
          </Sticker>
        </At>
        <At x={1530} y={450} opacity={Math.min(1, textCard * 2)} rotate={4}>
          <Sticker size={30} bg={C.coralSoft}>
            can struggle
          </Sticker>
        </At>
      </div>
    </div>
  );
};
