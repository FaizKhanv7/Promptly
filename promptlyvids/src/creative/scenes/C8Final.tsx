import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, Display, PencilIcon, PersonIcon, RobotIcon, SparkIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {NoisyPicture} from '../art';
import {NARRATION_SECONDS} from '../timing';
import {Typed} from '../ui';

const T = {
  useful: cue('The useful question'),
  just: cue('isn’t just'),
  did: cue('Did AI help make this'),
  ask: cue('Ask what did the person'),
  choose: cueWord('choose shape and contribute', 0),
  shape: cueWord('choose shape and contribute', 1),
  contribute: cueWord('choose shape and contribute', 3),
  explore: cue('AI can help you explore'),
  possibilities: cue('explore possibilities'),
  judgment: cue('Your judgment turns'),
  work: cue('into your work'),
};

export const C8Final: React.FC = () => {
  const t = useT();
  const endFrom = NARRATION_SECONDS + 0.2;
  const toEnd = map(t, endFrom - 0.35, endFrom + 0.05, 1, 0);
  const pQ = Math.min(prog(t, T.useful - 0.05, 0.3), 1 - prog(t, T.explore - 0.3, 0.3));
  const pE = prog(t, T.explore - 0.05, 0.3);

  const aIn = pop(t, T.useful, 12, 200);
  const dim = prog(t, T.ask - 0.1, 0.4);
  const bIn = pop(t, T.ask - 0.05, 12, 200);
  const verbs = [
    {label: 'choose', at: T.choose, icon: <CheckIcon size={52} stroke={4.2} />, bg: C.mint},
    {label: 'shape', at: T.shape, icon: <PencilIcon size={52} stroke={2.4} />, bg: C.white},
    {label: 'contribute', at: T.contribute, icon: <SparkIcon size={52} stroke={2.2} />, bg: C.coralSoft},
  ];

  // explore possibilities, then judgment turns them into the person's work
  const opts = [0, 1, 2, 3, 4];
  const pick = prog(t, T.judgment + 0.1, 0.8, easeInOut);
  const personIn = pop(t, T.judgment - 0.1, 12, 200);
  const workIn = pop(t, T.work - 0.2, 12, 200);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {toEnd > 0 ? (
        <div style={{position: 'absolute', inset: 0, opacity: toEnd}}>
          {/* the useful question */}
          <div style={{position: 'absolute', inset: 0, opacity: pQ, display: pQ > 0.001 ? 'block' : 'none'}}>
            <Card x={260} y={200} w={1400} h={170} shadow={C.grayLight} style={{opacity: Math.min(1, aIn * 2) * (1 - 0.45 * dim), transform: `translateY(${(1 - Math.min(1, aIn)) * 40}px) scale(${0.94 + 0.06 * Math.min(1.04, aIn)})`}}>
              <div style={{position: 'absolute', left: 36, top: 20, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, color: C.inkSoft, whiteSpace: 'nowrap'}}>
                <Typed phrase="The useful question isn’t just" shown={['The', 'useful', 'question', 'isn’t', 'just,']} />
              </div>
              <div style={{position: 'absolute', left: 36, right: 36, top: 80, fontFamily: FONT_UI, fontWeight: 800, fontSize: 62, color: C.inkSoft, whiteSpace: 'nowrap'}}>
                <Typed phrase="Did AI help make this" shown={['“Did', 'AI', 'help', 'make', 'this?”']} />
              </div>
            </Card>
            {t < T.ask - 0.05 ? <div style={{position: 'absolute', left: 160, top: 440, width: 1600, height: 380, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.useful + 1.0, 13, 190))}} /> : null}
            <Card x={160} y={440} w={1600} h={380} shadow={C.mint} style={{opacity: Math.min(1, bIn * 2), transform: `translateY(${(1 - Math.min(1, bIn)) * 60}px) scale(${0.94 + 0.06 * Math.min(1.04, bIn)})`}}>
              <div style={{position: 'absolute', left: 40, top: 26}}>
                <Sticker size={34} bg={C.mint}>
                  ask
                </Sticker>
              </div>
              <div style={{position: 'absolute', left: 40, right: 40, top: 92, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 68, lineHeight: 1.08, letterSpacing: -1}}>
                <Typed phrase="What did the person choose, shape, and contribute?" shown={['“What', 'did', 'the', 'person', 'choose,', 'shape,', 'and', 'contribute?”']} />
              </div>
              <div style={{position: 'absolute', left: 40, bottom: 34, display: 'flex', gap: 26}}>
                {verbs.map((v) => {
                  const p = pop(t, v.at - 0.05, 12, 230);
                  return (
                    <div key={v.label} style={{opacity: Math.min(1, p * 2), transform: `translateY(${(1 - Math.min(1, p)) * 24}px) scale(${0.8 + 0.2 * Math.min(1.08, p)})`}}>
                      <Sticker size={44} bg={v.bg}>
                        {v.icon}
                        {v.label}
                      </Sticker>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* explore possibilities; your judgment turns them into your work */}
          <div style={{position: 'absolute', inset: 0, opacity: pE, display: pE > 0.001 ? 'block' : 'none'}}>
            <At x={330} y={205} style={enter(t, T.explore, {dy: -30, s: 0.9})}>
              <Sticker size={40} bg={C.white}>
                <RobotIcon size={46} stroke={2.2} />
                AI explores possibilities
              </Sticker>
            </At>
            <div style={{position: 'absolute', left: 110, top: 270, display: 'flex', flexDirection: 'column', gap: 18}}>
              {opts.map((i) => {
                const v = pop(t, T.explore + 0.2 + 0.36 * i, 12, 210);
                const chosen = i === 2;
                const fade = chosen ? 1 : 1 - 0.55 * pick;
                return (
                  <div key={i} style={{width: 460, height: 92, borderRadius: 26, border: `5px ${chosen && pick > 0.5 ? 'solid' : 'dashed'} ${C.ink}`, background: chosen && pick > 0.5 ? C.mint : C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 18, padding: '0 22px', opacity: Math.min(1, v * 2) * fade, transform: `translateX(${(1 - Math.min(1, v)) * -70}px)`}}>
                    <RobotIcon size={42} stroke={2.2} />
                    <div style={{height: 16, width: [150, 110, 170, 130, 150][i], borderRadius: 8, background: chosen && pick > 0.5 ? C.white : C.grayLight}} />
                    <div style={{marginLeft: 'auto', fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, color: C.inkSoft, whiteSpace: 'nowrap'}}>{`option ${i + 1}`}</div>
                  </div>
                );
              })}
            </div>
            {t < T.judgment - 0.1 ? (
              <At x={1010} y={500} opacity={Math.min(0.5, pop(t, T.explore + 0.6, 13, 190))}>
                <div style={{width: 230, height: 230, borderRadius: '50%', border: `7px dashed ${C.gray}`, boxSizing: 'border-box'}} />
              </At>
            ) : null}
            {t < T.work - 0.2 ? (
              <div style={{position: 'absolute', left: 1360, top: 330, width: 424, height: 300, borderRadius: 30, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.explore + 1.0, 13, 190))}} />
            ) : null}
            <At x={800} y={530} opacity={pick} style={{transform: `scaleX(${0.4 + 0.6 * pick})`}}>
              <ArrowIcon size={90} stroke={3.4} />
            </At>
            <At x={1010} y={500} style={{opacity: Math.min(1, personIn * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, personIn)})`}}>
              <div style={{width: 230, height: 230, borderRadius: '50%', background: C.mint, border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <PersonIcon size={150} stroke={2} />
              </div>
            </At>
            <At x={1010} y={690} opacity={Math.min(1, personIn * 2)}>
              <Sticker size={40} bg={C.white}>
                your judgment
              </Sticker>
            </At>
            <At x={1250} y={520} opacity={prog(t, T.work - 0.4, 0.5)} style={{transform: `scaleX(${0.4 + 0.6 * prog(t, T.work - 0.4, 0.5)})`}}>
              <ArrowIcon size={90} stroke={3.4} />
            </At>
            <div style={{position: 'absolute', left: 1360, top: 330, opacity: Math.min(1, workIn * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.05, workIn)})`}}>
              <div style={{padding: 12, background: C.white, border: `6px solid ${C.ink}`, borderRadius: 30, boxShadow: `12px 12px 0 ${C.mint}`}}>
                <NoisyPicture w={400} level={0} seed={90} border={false} radius={18} />
              </div>
              <div style={{textAlign: 'center', marginTop: 28}}>
                <Sticker size={44} bg={C.mint}>
                  your work
                </Sticker>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* end card */}
      <At x={960} y={420} style={enter(t, endFrom, {s: 0.8, dy: 40})}>
        <div style={{padding: '34px 70px', background: C.white, border: `7px solid ${C.ink}`, borderRadius: 54, boxShadow: `14px 14px 0 ${C.mint}`}}>
          <Img src={staticFile('promptly-logo.png')} style={{height: 150, width: Math.round((150 * 752) / 152), display: 'block'}} />
        </div>
      </At>
      <At x={960} y={650} style={enter(t, endFrom + 0.25, {dy: 30})}>
        <Display size={84} style={{whiteSpace: 'nowrap'}}>AI &amp; Creativity</Display>
      </At>
      <At x={960} y={745} style={enter(t, endFrom + 0.4, {dy: 30})}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 46, color: C.inkSoft, whiteSpace: 'nowrap'}}>Who makes the creative choices?</div>
      </At>
    </div>
  );
};
