import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, GearIcon, PersonIcon, PlayIcon, SparkIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {BagIcon, EyeIcon, MusicIcon, ThumbIcon} from '../icons';
import {Spoken, Typed} from '../ui';

const T = {
  shapes: cue('AI also shapes'),
  online: cue('what you see online'),
  rec: cue('A recommendation system'),
  patterns: cue('uses patterns in activity'),
  activity: cue('in activity'),
  predict: cue('to predict which'),
  video: cueWord('which video song or product', 1),
  song: cueWord('which video song or product', 2),
  product: cueWord('which video song or product', 4),
  next: cue('want next'),
  those: cue('Those suggestions can'),
  useful: cue('can be useful'),
  but: cue('but they also influence'),
  attention: cue('gets your attention'),
};

const TILES = [
  {kind: 'video', at: () => T.video, icon: <PlayIcon size={72} stroke={2.2} />},
  {kind: 'song', at: () => T.song, icon: <MusicIcon size={72} stroke={2.2} />},
  {kind: 'product', at: () => T.product, icon: <BagIcon size={72} stroke={2.2} />},
];
const SELECTED = 0;

export const R5Recs: React.FC = () => {
  const t = useT();
  const intro = Math.min(prog(t, T.shapes - 0.05, 0.3), 1 - prog(t, T.rec - 0.3, 0.3));
  const engineOn = prog(t, T.rec - 0.05, 0.3);
  const pickPhase = 1 - prog(t, T.those - 0.2, 0.35); // activity + engine hand over to "useful / attention"
  const reflect = prog(t, T.those - 0.05, 0.35);

  const sel = pop(t, T.next, 11, 220);
  const picked = t >= T.next;
  const arrow1 = prog(t, T.activity, 0.5);
  const arrow2 = prog(t, T.predict, 0.5);
  const usefulOn = pop(t, T.useful - 0.05, 12, 210);
  const attOn = pop(t, T.attention - 0.6, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* what you see online */}
      <div style={{position: 'absolute', inset: 0, opacity: intro, display: intro > 0.001 ? 'block' : 'none'}}>
        <At x={560} y={470} style={{width: 920}}>
          <Spoken phrase="AI also shapes what you see online" size={92} align="left" highlight={[5]} />
        </At>
      </div>

      {/* the feed (the user's side), on screen the whole scene */}
      <Card x={1190} y={180} w={640} h={660} style={enter(t, T.shapes, {dx: 100, s: 0.94})}>
        <div style={{height: 86, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>
          <PersonIcon size={50} stroke={2.4} />
          Your feed
        </div>
        {TILES.map((tile, i) => {
          const filled = t >= tile.at() - 0.03;
          const v = pop(t, tile.at(), 12, 210);
          const isSel = picked && i === SELECTED;
          const dim = picked && i !== SELECTED ? 0.5 : 1;
          const skel = pop(t, T.online + 0.12 * i, 12, 200);
          return (
            <div
              key={tile.kind}
              style={{
                position: 'absolute',
                left: 26,
                right: 26,
                top: 110 + i * 182,
                height: 170,
                borderRadius: 30,
                border: `5px solid ${C.ink}`,
                boxSizing: 'border-box',
                background: isSel ? C.mint : C.white,
                boxShadow: isSel ? `0 0 0 8px ${C.mintSoft}, 8px 8px 0 ${C.ink}` : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '0 22px',
                opacity: Math.min(1, skel * 2) * dim,
                transform: `translateY(${(1 - Math.min(1, skel)) * 40}px) scale(${isSel ? 1 + 0.03 * Math.min(1.2, sel) : 1})`,
              }}
            >
              <div style={{width: 124, height: 124, flex: '0 0 124px', borderRadius: 26, border: `4px solid ${C.ink}`, background: filled ? C.white : C.grayLight, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                {filled ? <div style={{opacity: Math.min(1, v * 2), transform: `scale(${0.6 + 0.4 * Math.min(1.1, v)})`}}>{tile.icon}</div> : null}
              </div>
              <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 14}}>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, height: 48, opacity: filled ? Math.min(1, v * 2) : 0}}>{tile.kind}</div>
                <div style={{height: 14, width: '90%', borderRadius: 7, background: isSel ? C.white : C.grayLight}} />
                <div style={{height: 14, width: '60%', borderRadius: 7, background: isSel ? C.white : C.grayLight}} />
              </div>
              {isSel ? (
                <div style={{position: 'absolute', right: 16, top: -26, transform: `scale(${Math.min(1.06, sel)}) rotate(4deg)`, opacity: Math.min(1, sel * 2)}}>
                  <Sticker size={30} bg={C.ink} color={C.white}>
                    up next
                  </Sticker>
                </div>
              ) : null}
            </div>
          );
        })}
      </Card>

      {/* activity -> recommendation system -> next pick */}
      <div style={{position: 'absolute', inset: 0, opacity: engineOn * pickPhase, display: engineOn * pickPhase > 0.001 ? 'block' : 'none'}}>
        <Card x={80} y={220} w={480} h={600} style={enter(t, T.patterns, {dx: -80, s: 0.94})}>
          <div style={{height: 86, borderBottom: `5px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>Your activity</div>
          {[
            {label: 'watched', icon: <PlayIcon size={54} stroke={2.4} />},
            {label: 'listened', icon: <MusicIcon size={54} stroke={2.4} />},
            {label: 'browsed', icon: <BagIcon size={54} stroke={2.4} />},
          ].map((r, i) => {
            const v = pop(t, T.patterns + 0.2 + i * 0.28, 12, 210);
            return (
              <div key={r.label} style={{position: 'absolute', left: 26, right: 26, top: 112 + i * 156, height: 136, borderRadius: 28, border: `5px solid ${C.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 20, padding: '0 22px', background: C.white, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * -50}px)`}}>
                <div style={{width: 84, height: 84, flex: '0 0 84px', borderRadius: 22, background: C.mintSoft, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>{r.icon}</div>
                <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 12}}>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>{r.label}</div>
                  <div style={{display: 'flex', gap: 8}}>
                    {[70, 40, 56, 30].map((w, k) => (
                      <div key={k} style={{height: 12, width: w * 0.9, borderRadius: 6, background: k % 2 ? C.grayLight : C.mint}} />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </Card>
        <At x={618} y={520} opacity={arrow1} style={{transform: `scaleX(${0.4 + 0.6 * arrow1})`}}>
          <ArrowIcon size={64} stroke={3.4} />
        </At>
        <At x={880} y={520} style={{...enter(t, T.rec, {dy: 40, s: 0.8})}}>
          <div style={{width: 420, height: 400, borderRadius: 46, border: `7px solid ${C.ink}`, background: C.mint, boxShadow: `14px 14px 0 ${C.ink}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '0 20px', boxSizing: 'border-box'}}>
            <SparkIcon size={104} stroke={2} />
            <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 40, lineHeight: 1.05, letterSpacing: -1, textAlign: 'center'}}>
              <Typed phrase="recommendation system" shown={['Recommendation', 'system']} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 28, color: C.inkSoft, opacity: prog(t, T.predict, 0.3), whiteSpace: 'nowrap'}}>predicts what&rsquo;s next</div>
          </div>
        </At>
        <At x={1140} y={520} opacity={arrow2} style={{transform: `scaleX(${0.4 + 0.6 * arrow2})`}}>
          <ArrowIcon size={64} stroke={3.4} />
        </At>
      </div>

      {/* useful, but it also steers attention */}
      <div style={{position: 'absolute', inset: 0, opacity: reflect, display: reflect > 0.001 ? 'block' : 'none'}}>
        <Card x={120} y={250} w={620} h={250} style={enter(t, T.useful - 0.05, {dx: -80, s: 0.92})}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 30, padding: '0 36px'}}>
            <div style={{width: 128, height: 128, flex: '0 0 128px', borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', transform: `scale(${Math.min(1.1, usefulOn)})`}}>
              <ThumbIcon size={74} stroke={2.4} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 56}}>can be useful</div>
          </div>
        </Card>
        {t < T.attention - 0.6 ? (
          <div style={{position: 'absolute', left: 120, top: 560, width: 620, height: 250, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.6, pop(t, T.but - 0.1, 13, 190))}} />
        ) : null}
        <Card x={120} y={560} w={620} h={250} shadow={C.coralSoft} style={enter(t, T.attention - 0.6, {dx: -80, s: 0.92})}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 30, padding: '0 36px'}}>
            <div style={{width: 128, height: 128, flex: '0 0 128px', borderRadius: '50%', background: C.coralSoft, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', transform: `scale(${Math.min(1.1, attOn)})`}}>
              <EyeIcon size={74} stroke={2.4} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 48, lineHeight: 1.1}}>
              <Typed phrase="influence what gets your attention" shown={['influences', 'what', 'gets', 'your', 'attention']} />
            </div>
          </div>
        </Card>
        <At x={965} y={520} opacity={prog(t, T.attention, 0.4)} style={{transform: `scaleX(${0.4 + 0.6 * prog(t, T.attention, 0.4)})`}}>
          <ArrowIcon size={90} stroke={3.4} />
        </At>
      </div>
    </div>
  );
};
