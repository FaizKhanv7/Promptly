import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, GearIcon, GlobeIcon, SearchIcon, ShieldIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {CapIcon, ClipboardIcon, LockIcon, ScaleIcon, TargetIcon, UsersIcon} from '../icons';
import {Spoken, Typed} from '../ui';

const QUAL = 'reliability safety privacy accountability and fairness';
const T = {
  beyond: cue('These concerns matter beyond school'),
  school: cueWord('matter beyond school', 2),
  nist: cue('The NIST AI Risk Management Framework'),
  helps: cue('helps organizations think'),
  qualities: cue('qualities such as'),
  guide: cue('It’s a guide for evaluating'),
  evaluating: cue('evaluating and managing'),
  managing: cue('managing risks'),
  notGuar: cue('not a guarantee'),
  trust: cue('is trustworthy'),
};

const QUALITIES = [
  {label: 'Reliability', k: 0, icon: <TargetIcon size={104} stroke={2} />},
  {label: 'Safety', k: 1, icon: <ShieldIcon size={104} stroke={2} />},
  {label: 'Privacy', k: 2, icon: <LockIcon size={104} stroke={2} />},
  {label: 'Accountability', k: 3, icon: <ClipboardIcon size={104} stroke={2} />},
  {label: 'Fairness', k: 5, icon: <ScaleIcon size={104} stroke={2} />},
];

export const E8Nist: React.FC = () => {
  const t = useT();
  const p1 = Math.min(prog(t, T.beyond - 0.05, 0.3), 1 - prog(t, T.nist - 0.3, 0.3));
  const p2 = Math.min(prog(t, T.nist - 0.05, 0.3), 1 - prog(t, T.guide - 0.3, 0.3));
  const p3 = prog(t, T.guide - 0.05, 0.3);
  const arrow = pop(t, T.school + 0.1, 12, 200);
  const evalOn = pop(t, T.evaluating, 11, 220);
  const manOn = pop(t, T.managing - 0.05, 11, 220);
  const noOn = pop(t, T.notGuar, 10, 240);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* 1. beyond school */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <Card x={150} y={280} w={460} h={420} style={enter(t, T.beyond, {dx: -90})}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20}}>
            <CapIcon size={190} stroke={1.9} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 64}}>school</div>
          </div>
        </Card>
        <At x={760} y={490} opacity={Math.min(1, arrow * 2)} scale={Math.min(1.05, arrow)}>
          <ArrowIcon size={130} stroke={3.4} />
        </At>
        <Card x={900} y={240} w={880} h={500} dashed shadow={null} style={enter(t, T.school, {dx: 90})}>
          <div style={{position: 'absolute', left: 36, top: 26}}>
            <Sticker size={38} bg={C.mint}>beyond school</Sticker>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', gap: 40}}>
            {[
              {label: 'work', icon: <ClipboardIcon size={90} stroke={2} />, at: T.school + 0.3},
              {label: 'community', icon: <UsersIcon size={90} stroke={2} />, at: T.school + 0.55},
              {label: 'organizations', icon: <GlobeIcon size={90} stroke={2} />, at: T.school + 0.8},
            ].map((x) => {
              const v = pop(t, x.at, 12, 210);
              return (
                <div key={x.label} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 30}px)`}}>
                  <div style={{width: 200, height: 200, borderRadius: 44, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `8px 8px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{x.icon}</div>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>{x.label}</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* 2. the framework and the qualities it names */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={228} style={{width: 1760, textAlign: 'center'}}>
          <div style={{display: 'inline-block', padding: '8px 44px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 36, boxShadow: `10px 10px 0 ${C.ink}`, opacity: Math.min(1, prog(t, T.nist - 0.05, 0.2))}}>
            <Spoken phrase="The NIST AI Risk Management Framework" shown={['NIST', 'AI', 'Risk', 'Management', 'Framework']} size={72} />
          </div>
        </At>
        <At x={960} y={372} style={{width: 1760}}>
          <Spoken phrase="helps organizations think about AI risks and qualities such as" shown={['helps', 'organizations', 'think', 'about', 'AI', 'risks', 'and', 'qualities', 'such', 'as']} size={52} font="ui" weight={700} />
        </At>
        <div style={{position: 'absolute', left: 70, right: 70, top: 460, display: 'flex', gap: 22}}>
          {QUALITIES.map((q, qi) => {
            const at = cueWord(QUAL, q.k);
            const v = pop(t, at - 0.05, 12, 210);
            if (t < at - 0.05) {
              // waiting slot: appears while the sentence is read and fills in on the matching word
              const w = pop(t, T.helps + 0.2 + qi * 0.18, 12, 200);
              return (
                <div key={q.label} style={{flex: 1, height: 300, borderRadius: 38, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(0.55, w), transform: `translateY(${(1 - Math.min(1, w)) * 30}px)`}}>
                  <div style={{width: 120, height: 22, borderRadius: 11, background: C.grayLight}} />
                </div>
              );
            }
            return (
              <div key={q.label} style={{flex: 1, height: 300, borderRadius: 38, border: `6px solid ${C.ink}`, background: C.white, boxShadow: `10px 10px 0 ${C.mint}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 50}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
                <div style={{width: 156, height: 156, borderRadius: 40, background: C.mintSoft, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{q.icon}</div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 37}}>{q.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. a guide, not a guarantee */}
      <div style={{position: 'absolute', inset: 0, opacity: p3, display: p3 > 0.001 ? 'block' : 'none'}}>
        <Card x={80} y={190} w={860} h={620} style={enter(t, T.guide - 0.05, {dx: -100})}>
          <div style={{height: 100, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 20, padding: '0 28px', fontWeight: 800, fontSize: 48, fontFamily: FONT_UI}}>
            <ClipboardIcon size={58} stroke={2.3} />A guide
          </div>
          <div style={{padding: '30px 34px 0', fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, lineHeight: 1.18, minHeight: 150}}>
            <Typed phrase="a guide for evaluating and managing risks" shown={['a', 'guide', 'for', 'evaluating', 'and', 'managing', 'risks']} />
          </div>
          <div style={{position: 'absolute', left: 34, right: 34, bottom: 34, display: 'flex', flexDirection: 'column', gap: 18}}>
            {[
              {label: 'evaluate risks', v: evalOn, icon: <SearchIcon size={48} stroke={2.5} />},
              {label: 'manage risks', v: manOn, icon: <GearIcon size={48} stroke={2.5} />},
            ].map((r) => (
              <div key={r.label} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '14px 24px', borderRadius: 26, border: `5px solid ${C.ink}`, background: C.white, opacity: Math.min(1, r.v * 2), transform: `translateX(${(1 - Math.min(1, r.v)) * -60}px)`}}>
                {r.icon}
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>{r.label}</div>
                <div style={{marginLeft: 'auto'}}>
                  <CheckIcon size={50} stroke={4.2} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card x={1000} y={190} w={840} h={620} style={enter(t, T.notGuar - 0.1, {dx: 100})}>
          <div style={{height: 100, borderBottom: `5px solid ${C.ink}`, background: C.coralSoft, display: 'flex', alignItems: 'center', gap: 20, padding: '0 28px', fontWeight: 800, fontSize: 48, fontFamily: FONT_UI}}>
            <ShieldIcon size={58} stroke={2.3} />
            Not a guarantee
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center'}}>
            <div style={{position: 'relative', width: 230, height: 230}}>
              <ShieldIcon size={230} stroke={1.5} color={C.gray} />
              <div style={{position: 'absolute', right: -26, bottom: -14, width: 104, height: 104, borderRadius: '50%', background: C.coral, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, noOn * 2), transform: `scale(${Math.min(1.12, noOn)})`}}>
                <XIcon size={64} stroke={4.6} />
              </div>
            </div>
          </div>
          <div style={{position: 'absolute', left: 34, right: 34, bottom: 44, fontFamily: FONT_UI, fontWeight: 800, fontSize: 48, lineHeight: 1.2, textAlign: 'center'}}>
            <Typed phrase="a guarantee that any system is trustworthy" shown={['a', 'guarantee', 'that', 'any', 'system', 'is', 'trustworthy.']} />
          </div>
        </Card>
      </div>
    </div>
  );
};
