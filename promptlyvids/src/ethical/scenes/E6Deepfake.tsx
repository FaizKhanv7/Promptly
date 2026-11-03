import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, ImageIcon, MicIcon, PersonIcon, PlayIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {ClipFrame} from '../ClipFrame';
import {PauseIcon, ShareIcon} from '../icons';

const T = {
  false: cue('AI can also make false content'),
  falseWord: cueWord('make false content', 1),
  convincing: cue('look convincing'),
  deepfake: cue('A deepfake is'),
  aiGen: cue('AI-generated image'),
  image: cueWord('image audio clip or video', 0),
  audio: cueWord('image audio clip or video', 1),
  video: cueWord('image audio clip or video', 4),
  falsely: cue('falsely portrays'),
  person: cue('a real person'),
  shocking: cue('If you see a shocking clip'),
  pause: cue('pause before sharing it'),
};

const MediaTile: React.FC<{at: number; label: string; children: React.ReactNode}> = ({at, label, children}) => {
  const t = useT();
  const v = pop(t, at - 0.05, 12, 210);
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.8 + 0.2 * Math.min(1.06, v)})`}}>
      <div style={{width: 210, height: 190, borderRadius: 40, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `8px 8px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>{label}</div>
    </div>
  );
};

export const E6Deepfake: React.FC = () => {
  const t = useT();
  const a = Math.min(prog(t, T.false - 0.05, 0.3), 1 - prog(t, T.deepfake - 0.3, 0.3));
  const b = Math.min(prog(t, T.deepfake - 0.05, 0.3), 1 - prog(t, T.shocking - 0.3, 0.3));
  const c = prog(t, T.shocking - 0.05, 0.3);
  const falseOn = pop(t, T.falseWord - 0.05, 11, 220);
  const convOn = pop(t, T.convincing - 0.05, 11, 220);
  const arrow = prog(t, T.falsely - 0.05, 0.6);
  const personOn = pop(t, T.person - 0.05, 12, 200);
  const paused = t >= T.pause;
  const shock = pop(t, T.shocking + 0.4, 11, 220);
  const pz = pop(t, T.pause, 11, 230);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* a. false content that looks convincing */}
      <div style={{position: 'absolute', inset: 0, opacity: a, display: a > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={470} style={enter(t, T.false - 0.05, {dy: 40, s: 0.9})}>
          <ClipFrame w={760} h={430} />
        </At>
        <At x={1290} y={262} opacity={Math.min(1, falseOn * 2)} scale={Math.min(1.06, falseOn)} rotate={5}>
          <Sticker size={44} bg={C.coralSoft}>false content</Sticker>
        </At>
        <At x={640} y={716} opacity={Math.min(1, convOn * 2)} scale={Math.min(1.06, convOn)} rotate={-4}>
          <Sticker size={44} bg={C.mint}>looks convincing</Sticker>
        </At>
      </div>

      {/* b. what a deepfake is (a diagram: no real person, no real footage) */}
      <div style={{position: 'absolute', inset: 0, opacity: b, display: b > 0.001 ? 'block' : 'none'}}>
        <At x={330} y={206} style={enter(t, T.deepfake, {dy: -30, s: 0.9})}>
          <div style={{padding: '8px 40px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 34, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 76, letterSpacing: -1, lineHeight: 1.06, whiteSpace: 'nowrap'}}>Deepfake</div>
        </At>
        <div style={{position: 'absolute', left: 80, top: 330, width: 980, height: 440, borderRadius: 44, border: `6px dashed ${C.ink}`, background: 'rgba(255,255,255,0.7)', ...enter(t, T.aiGen - 0.1, {s: 0.94})}}>
          <div style={{position: 'absolute', left: 36, top: -30}}>
            <Sticker size={34} bg={C.white}>AI-generated</Sticker>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 96, display: 'flex', justifyContent: 'center', gap: 44}}>
            <MediaTile at={T.image} label="image">
              <ImageIcon size={110} stroke={2.1} />
            </MediaTile>
            <MediaTile at={T.audio} label="audio clip">
              <MicIcon size={110} stroke={2.1} />
            </MediaTile>
            <MediaTile at={T.video} label="video">
              <PlayIcon size={110} stroke={2.1} />
            </MediaTile>
          </div>
        </div>
        {/* "falsely portrays" */}
        <At x={1190} y={512} opacity={Math.min(1, arrow * 2)} style={{transform: `scaleX(${0.4 + 0.6 * arrow})`}}>
          <ArrowIcon size={150} stroke={3.2} color={C.coral} />
        </At>
        <At x={1190} y={420} opacity={Math.min(1, arrow * 2)} rotate={-4}>
          <Sticker size={34} bg={C.coralSoft}>falsely portrays</Sticker>
        </At>
        {/* the real person: shown only as a generic dashed outline */}
        <At x={1560} y={500} opacity={Math.min(1, personOn * 2)} scale={Math.min(1.05, personOn)}>
          <div style={{width: 260, height: 260, borderRadius: '50%', border: `7px dashed ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <PersonIcon size={170} stroke={1.8} color={C.gray} />
          </div>
        </At>
        <At x={1560} y={690} opacity={Math.min(1, personOn * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, whiteSpace: 'nowrap'}}>a real person</div>
        </At>
      </div>

      {/* c. a shocking clip: pause before sharing */}
      <div style={{position: 'absolute', inset: 0, opacity: c, display: c > 0.001 ? 'block' : 'none'}}>
        <Card x={540} y={180} w={840} h={650} style={enter(t, T.shocking - 0.05, {dy: 50, s: 0.92})}>
          <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px'}}>
            <div style={{width: 56, height: 56, borderRadius: '50%', background: C.grayLight, border: `4px solid ${C.ink}`}} />
            <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 10}}>
              <div style={{height: 16, width: 190, borderRadius: 8, background: C.grayLight}} />
              <div style={{height: 12, width: 120, borderRadius: 6, background: C.grayLight}} />
            </div>
          </div>
          <div style={{padding: '24px 30px 0', position: 'relative'}}>
            <ClipFrame w={780} h={330} paused={paused} />
            <div style={{position: 'absolute', right: 52, top: 54, opacity: Math.min(1, shock * 2), transform: `scale(${Math.min(1.08, shock)}) rotate(5deg)`}}>
              <Sticker size={32} bg={C.coralSoft}>shocking clip</Sticker>
            </div>
          </div>
          <div style={{position: 'absolute', left: 30, right: 30, bottom: 28, display: 'flex', alignItems: 'center', gap: 22}}>
            <div style={{position: 'relative'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '14px 34px', borderRadius: 999, border: `5px solid ${C.ink}`, background: paused ? C.grayLight : C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, color: paused ? C.gray : C.ink}}>
                <ShareIcon size={46} stroke={2.4} color={paused ? C.gray : C.ink} />
                Share
              </div>
              <div style={{position: 'absolute', right: -26, top: -30, width: 70, height: 70, borderRadius: '50%', background: C.ink, border: `4px solid ${C.white}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, pz * 2), transform: `scale(${Math.min(1.1, pz)})`}}>
                <PauseIcon size={36} stroke={2} color={C.white} />
              </div>
            </div>
            <div style={{opacity: Math.min(1, pz * 2), transform: `translateX(${(1 - Math.min(1, pz)) * -30}px)`}}>
              <Sticker size={38} bg={C.mint}>pause before sharing</Sticker>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
