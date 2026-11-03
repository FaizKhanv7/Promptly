import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, DocIcon, GlobeIcon, PersonIcon} from '../../lib/ui';
import {cue} from '../cues';
import {BoltIcon, ChartIcon, QuestionIcon, ScaleIcon, WarnIcon} from '../icons';
import {Slot, SourceNote, TermPill} from '../parts';

const T = {
  report: cue('The International AI Safety'),
  experts: cue('brings experts from'),
  many: cue('many countries'),
  together: cue('together to assess'),
  capabilities: cue('AI capabilities'),
  risks: cue('and risks'),
  helps: cue('It helps people compare'),
  evidence: cue('compare evidence'),
  uncertain: cue('and uncertainties'),
  rather: cue('rather than treating'),
  forecast: cue('one confident forecast'),
  fact: cue('forecast as fact'),
};

// experts around the globe: positions on a ring
const RING = [
  [-210, -60],
  [-150, -170],
  [0, -215],
  [150, -170],
  [210, -60],
  [160, 90],
  [0, 140],
  [-160, 90],
];

export const F6Safety: React.FC = () => {
  const t = useT();
  const p1 = Math.min(prog(t, T.report - 0.05, 0.3), 1 - prog(t, T.helps - 0.35, 0.3));
  const p2 = prog(t, T.helps - 0.1, 0.35);
  const globe = pop(t, T.experts - 0.1, 12, 200);
  const doc = pop(t, T.together - 0.05, 12, 200);
  const link = prog(t, T.together, 0.6);
  const cap = pop(t, T.capabilities, 12, 220);
  const rsk = pop(t, T.risks - 0.05, 12, 220);
  const ev = pop(t, T.evidence, 12, 210);
  const un = pop(t, T.uncertain - 0.05, 12, 210);
  const fc = pop(t, T.forecast - 0.1, 12, 210);
  const strike = prog(t, T.fact - 0.3, 0.4);
  const tilt = Math.sin(Math.min(1, ev) * Math.PI * 1.2) * 6;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <TermPill x={960} y={205} at={T.report} size={58}>
        International AI Safety Report
      </TermPill>

      {/* experts from many countries come together to assess capabilities and risks */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        {t < T.experts - 0.1 ? <Slot x={170} y={280} w={560} h={400} at={T.report + 0.5} radius={44} /> : null}
        <div style={{position: 'absolute', left: 450, top: 462, width: 0, height: 0, opacity: Math.min(1, globe * 2)}}>
          <div style={{position: 'absolute', left: -130, top: -130, width: 260, height: 260, borderRadius: '50%', background: C.mintSoft, border: `7px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.7 + 0.3 * Math.min(1.06, globe)})`}}>
            <GlobeIcon size={170} stroke={1.8} />
          </div>
          {RING.map(([x, y], i) => {
            const v = pop(t, T.many - 0.1 + 0.11 * i, 12, 220);
            return (
              <div key={i} style={{position: 'absolute', left: x - 40, top: y - 40, width: 80, height: 80, borderRadius: '50%', background: i % 3 === 0 ? C.mint : C.white, border: `6px solid ${C.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, v * 2), transform: `scale(${Math.min(1.1, v)})`}}>
                <PersonIcon size={46} stroke={2.4} />
              </div>
            );
          })}
        </div>
        <At x={450} y={683} opacity={Math.min(1, pop(t, T.many, 12, 210) * 2)}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>experts from many countries</div>
        </At>

        <At x={870} y={480} opacity={link} style={{transform: `scaleX(${0.4 + 0.6 * link})`}}>
          <ArrowIcon size={96} stroke={3.6} />
        </At>

        {t < T.together - 0.05 ? (
          <Slot x={1000} y={280} w={760} h={400} at={T.report + 0.7} radius={44} />
        ) : (
          <Card x={1000} y={280} w={760} h={400} shadow={C.mint} style={{opacity: Math.min(1, doc * 2), transform: `translateX(${(1 - Math.min(1, doc)) * 70}px) scale(${0.94 + 0.06 * Math.min(1.04, doc)})`}}>
            <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
              <DocIcon size={54} stroke={2.2} />
              one report: assess
            </div>
            {[
              {label: 'AI capabilities', v: cap, icon: <BoltIcon size={60} stroke={2.4} />, bg: C.mint},
              {label: 'AI risks', v: rsk, icon: <WarnIcon size={60} stroke={2.4} />, bg: '#FFE98A'},
            ].map((r, i) => (
              <div key={r.label} style={{position: 'absolute', left: 30, right: 30, top: 120 + i * 130, height: 112, borderRadius: 30, border: `6px solid ${C.ink}`, boxSizing: 'border-box', background: r.bg, display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 48, opacity: Math.min(1, r.v * 2), transform: `translateX(${(1 - Math.min(1, r.v)) * 60}px)`}}>
                {r.icon}
                {r.label}
              </div>
            ))}
          </Card>
        )}
        <SourceNote x={960} y={800} at={T.many + 0.3} w={1740} source="International AI Safety Report (2026), as described in Promptly’s module sources">
          chaired by Yoshua Bengio · contributors nominated by dozens of countries plus the UN, EU and OECD
        </SourceNote>
      </div>

      {/* compare evidence and uncertainties instead of treating one confident forecast as fact */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={540} style={{opacity: Math.min(1, ev * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, ev)}) rotate(${tilt}deg)`}}>
          <ScaleIcon size={260} stroke={1.5} />
        </At>
        <Card x={110} y={290} w={620} h={480} shadow={C.mint} style={{opacity: Math.min(1, ev * 2), transform: `translateX(${(1 - Math.min(1, ev)) * -80}px)`}}>
          <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>
            <ChartIcon size={54} stroke={2.4} />
            compare evidence
          </div>
          {[88, 62, 76].map((w, i) => (
            <div key={i} style={{position: 'absolute', left: 36, right: 36, top: 126 + i * 66, display: 'flex', alignItems: 'center', gap: 14}}>
              <div style={{width: `${w}%`, height: 30, borderRadius: 15, background: C.mint, border: `4px solid ${C.ink}`, boxSizing: 'border-box'}} />
              <div style={{width: 40, height: 0, borderTop: `5px solid ${C.ink}`, position: 'relative', opacity: Math.min(1, un * 2)}}>
                <div style={{position: 'absolute', left: -2, top: -12, width: 0, height: 24, borderLeft: `5px solid ${C.ink}`}} />
                <div style={{position: 'absolute', right: -2, top: -12, width: 0, height: 24, borderLeft: `5px solid ${C.ink}`}} />
              </div>
            </div>
          ))}
          <div style={{position: 'absolute', left: 36, right: 36, bottom: 24, display: 'flex', alignItems: 'center', gap: 14, opacity: Math.min(1, un * 2), fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
            <QuestionIcon size={50} stroke={2.6} />
            and uncertainties
          </div>
        </Card>
        {t < T.forecast - 0.1 ? <Slot x={1190} y={290} w={620} h={480} at={T.helps + 0.1} radius={34} /> : null}
        {t < T.evidence ? <Slot x={110} y={290} w={620} h={480} at={T.helps + 0.0} radius={34} /> : null}
        {t >= T.forecast - 0.1 ? (
          <Card x={1190} y={290} w={620} h={480} shadow={C.coral} style={{opacity: Math.min(1, fc * 2), transform: `translateX(${(1 - Math.min(1, fc)) * 80}px)`}}>
            <div style={{height: 92, borderBottom: `5px solid ${C.ink}`, background: C.coralSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>
              <ChartIcon size={54} stroke={2.4} />
              one confident forecast
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 116, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 70, lineHeight: 1.05}}>“it will<br />definitely<br />happen!”</div>
            <div style={{position: 'absolute', left: 36, right: 36, bottom: 26, textAlign: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>
              <span style={{position: 'relative', display: 'inline-block'}}>
                treated as fact
                <span style={{position: 'absolute', left: -8, right: -8, top: '52%', height: 8, background: C.coral, borderRadius: 4, transformOrigin: 'left', transform: `scaleX(${strike})`}} />
              </span>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
};
