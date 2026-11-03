import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, DocIcon, GlobeIcon, RobotIcon, SearchIcon} from '../../lib/ui';
import {cue} from '../cues';
import {ChartIcon, ChatIcon, ClipboardIcon, LoopIcon} from '../icons';
import {Slot, SourceNote, TermPill} from '../parts';
import {Spoken} from '../ui';

const T = {
  rules: cue('Rules are changing too'),
  act: cue('The European Union’s AI'),
  actW: cue('AI Act uses'),
  risk: cue('a risk-based approach'),
  different: cue('with different requirements'),
  kinds: cue('different kinds of AI'),
  stages: cue('Its provisions take effect'),
  stagesEnd: cue('in stages'),
  details: cue('The details will keep'),
  check: cue('check a current official'),
  matters: cue('when a rule matters'),
};

const TIERS = [
  {label: 'higher risk', y: 300, bg: C.coralSoft, w: 560},
  {label: '', y: 420, bg: '#FFF1B8', w: 460},
  {label: 'lower risk', y: 540, bg: C.mintSoft, w: 360},
];

export const F7Eu: React.FC = () => {
  const t = useT();
  const p0 = 1 - prog(t, T.act - 0.35, 0.3);
  const p1 = Math.min(prog(t, T.act - 0.05, 0.3), 1 - prog(t, T.stages - 0.35, 0.3));
  const p2 = Math.min(prog(t, T.stages - 0.05, 0.3), 1 - prog(t, T.details - 0.12, 0.3));
  const p3 = prog(t, T.details - 0.05, 0.3);
  const loop = (t - T.rules) * 160;
  const systems = [
    {icon: <RobotIcon size={64} stroke={2.2} />, at: () => T.kinds},
    {icon: <ChatIcon size={64} stroke={2.2} />, at: () => T.kinds + 0.35},
    {icon: <ChartIcon size={64} stroke={2.2} />, at: () => T.kinds + 0.7},
  ];
  const ladder = prog(t, T.risk - 0.1, 0.9);
  const stage = (k: number) => pop(t, T.stages + 0.25 + 0.38 * k, 12, 220);
  const official = pop(t, T.check, 12, 210);
  const note = t >= T.stages - 0.1;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* rules are changing too */}
      <div style={{position: 'absolute', inset: 0, opacity: p0, display: p0 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={380} style={{width: 1700}}>
          <Spoken phrase="Rules are changing too" size={118} highlight={[2]} />
        </At>
        <div style={{position: 'absolute', left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center', gap: 50}}>
          {[0, 1, 2].map((i) => {
            const v = pop(t, T.rules + 0.4 + i * 0.25, 12, 210);
            return (
              <div key={i} style={{width: 190, height: 230, borderRadius: 34, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `10px 10px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 50}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
                <DocIcon size={100} stroke={2} />
                <div style={{position: 'absolute', right: -22, bottom: -22, width: 76, height: 76, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', transform: `rotate(${loop + i * 60}deg)`}}>
                  <LoopIcon size={46} stroke={2.6} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* a risk-based approach, with different requirements for different kinds of AI systems */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.act} size={64}>
          EU AI Act
        </TermPill>
        <At x={420} y={205} style={{opacity: Math.min(1, pop(t, T.act, 12, 200) * 2)}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '6px 22px', border: `4px solid ${C.ink}`, borderRadius: 999, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, whiteSpace: 'nowrap'}}>
            <GlobeIcon size={38} stroke={2.4} />
            European Union
          </div>
        </At>

        {/* different kinds of AI systems */}
        {systems.map((s, i) => {
          const v = pop(t, s.at() - 0.05, 12, 210);
          const y = TIERS[i].y;
          if (t < s.at() - 0.05) return <Slot key={i} x={110} y={y} w={230} h={100} at={T.actW + 0.2} radius={28} />;
          return (
            <div key={i} style={{position: 'absolute', left: 110, top: y, width: 230, height: 100, borderRadius: 28, border: `6px solid ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * -60}px)`}}>
              {s.icon}
            </div>
          );
        })}
        <At x={225} y={690} opacity={Math.min(1, pop(t, T.kinds, 12, 210) * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, textAlign: 'center', lineHeight: 1.1}}>
            different kinds
            <br />
            of AI systems
          </div>
        </At>

        {/* the risk tiers */}
        {TIERS.map((tier, i) => (
          <div key={i} style={{position: 'absolute', left: 720 - tier.w / 2 + 130, top: tier.y, width: tier.w, height: 100, borderRadius: 28, border: `6px solid ${C.ink}`, background: tier.bg, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, opacity: Math.min(1, ladder * 2 - i * 0.3 + 0.3) * Math.min(1, ladder * 2), transform: `scaleX(${0.4 + 0.6 * Math.min(1, ladder * 1.4)})`}}>
            {tier.label}
          </div>
        ))}
        <At x={850} y={690} opacity={Math.min(1, ladder * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, whiteSpace: 'nowrap'}}>a risk-based approach</div>
        </At>
        {[0, 1, 2].map((i) => {
          const v = pop(t, T.different + 0.15 * i, 12, 210);
          return (
            <React.Fragment key={i}>
              <At x={1180} y={TIERS[i].y + 50} opacity={Math.min(1, v * 2)}>
                <ArrowIcon size={64} stroke={3.6} />
              </At>
              <div style={{position: 'absolute', left: 1260, top: TIERS[i].y - 6, width: 560, height: 112, borderRadius: 28, border: `6px dashed ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 18, padding: '0 26px', opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * 60}px)`}}>
                <ClipboardIcon size={58} stroke={2.2} />
                <div style={{display: 'flex', flexDirection: 'column', gap: 10, flex: 1}}>
                  {[[88, 60, 74], [60, 90, 44], [76, 52, 84]][i].map((w, k) => (
                    <div key={k} style={{height: 14, width: `${w}%`, borderRadius: 7, background: k === 0 ? C.ink : C.grayLight, opacity: k === 0 ? 0.75 : 1}} />
                  ))}
                </div>
              </div>
            </React.Fragment>
          );
        })}
        <At x={1540} y={690} opacity={Math.min(1, pop(t, T.different, 12, 210) * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, whiteSpace: 'nowrap'}}>different requirements</div>
        </At>
      </div>

      {/* its provisions take effect in stages */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.stages - 0.2} size={64}>
          EU AI Act
        </TermPill>
        <div style={{position: 'absolute', left: 190, top: 495, width: 1540, height: 0, borderTop: `9px solid ${C.ink}`, borderRadius: 5}} />
        {[0, 1, 2].map((k) => {
          const v = stage(k);
          return (
            <div key={k} style={{position: 'absolute', left: 190 + k * 620 - 20, top: 340, width: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.85 + 0.15 * Math.min(1.08, v)})`}}>
              <div style={{padding: '8px 30px', borderRadius: 999, border: `5px solid ${C.ink}`, background: k === 0 ? C.mint : C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>stage {k + 1}</div>
              <div style={{width: 0, height: 56, borderLeft: `6px dashed ${C.ink}`}} />
              <div style={{width: 62, height: 62, borderRadius: '50%', border: `7px solid ${C.ink}`, background: k === 0 ? C.mint : C.white, boxSizing: 'border-box'}} />
            </div>
          );
        })}
        <At x={960} y={640} opacity={Math.min(1, prog(t, T.stagesEnd, 0.4))}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, whiteSpace: 'nowrap'}}>provisions take effect in stages</div>
        </At>
      </div>

      {/* details keep evolving: check a current official source */}
      <div style={{position: 'absolute', inset: 0, opacity: p3, display: p3 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={205} style={enter(t, T.details, {dy: -30, s: 0.9})}>
          <div style={{display: 'flex', alignItems: 'center', gap: 18, fontFamily: FONT_UI, fontWeight: 800, fontSize: 56, whiteSpace: 'nowrap'}}>
            <LoopIcon size={64} stroke={2.4} />
            the details will keep evolving
          </div>
        </At>
        {t < T.check ? <Slot x={470} y={300} w={460} h={420} at={T.details + 0.35} radius={34} /> : null}
        {t < T.check ? <Slot x={1170} y={410} w={460} h={140} at={T.details + 0.6} radius={34} /> : null}
        <Card x={470} y={300} w={460} h={420} style={{opacity: Math.min(1, official * 2), transform: `translateX(${(1 - Math.min(1, official)) * -70}px) scale(${0.92 + 0.08 * Math.min(1.04, official)})`}}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18}}>
            <DocIcon size={150} stroke={1.8} />
            <div style={{display: 'flex', flexDirection: 'column', gap: 12, width: 300}}>
              {[100, 84, 92, 60].map((w, i) => (
                <div key={i} style={{height: 14, width: `${w}%`, borderRadius: 7, background: C.grayLight}} />
              ))}
            </div>
          </div>
          <div style={{position: 'absolute', right: 26, bottom: 24, width: 96, height: 96, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, pop(t, T.matters - 0.3, 11, 230) * 2)}}>
            <CheckIcon size={60} stroke={4.6} />
          </div>
        </Card>
        <At x={1010} y={480} opacity={Math.min(1, official * 2)}>
          <SearchIcon size={150} stroke={2.2} />
        </At>
        <At x={1400} y={480} style={{opacity: Math.min(1, official * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, official)})`}}>
          <div style={{padding: '16px 40px', border: `6px solid ${C.ink}`, borderRadius: 32, background: C.mint, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 52, lineHeight: 1.1, textAlign: 'center'}}>
            check a current
            <br />
            official source
          </div>
        </At>
      </div>

      {note ? (
        <SourceNote x={960} y={800} at={T.stages - 0.1} w={1740} source="Regulation (EU) 2024/1689, European Parliament and Council">
          in effect in phases, starting in 2024 · risk-based tiering of AI systems
        </SourceNote>
      ) : null}
    </div>
  );
};
