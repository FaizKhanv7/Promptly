import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, rand, useT} from '../../lib/anim';
import {At, Card, CheckIcon, GearIcon as GearI, PencilIcon, PersonIcon, SparkIcon, Sticker} from '../../lib/ui';
import {cue} from '../cues';
import {BulbIcon, ChartIcon, MedIcon, ScaleIcon} from '../icons';
import {Spoken} from '../ui';

const T = {
  who: cue('Who works on these systems'),
  ds: cue('A data scientist'),
  prepares: cue('prepares and analyzes data'),
  cleaned: cue('and analyzes'),
  analyzes: cue('analyzes data'),
  studies: cue('studies patterns'),
  helps: cue('helps test whether'),
  works: cue('works as intended'),
  intended: cue('as intended'),
  doctors: cue('Doctors'),
  engineers: cue('engineers'),
  designers: cue('designers'),
  policy: cue('policy experts'),
  bring: cue('bring knowledge'),
  fields: cue('their own fields'),
};

export const R7Careers: React.FC = () => {
  const t = useT();
  const pWho = Math.min(prog(t, T.who - 0.05, 0.3), 1 - prog(t, T.ds - 0.3, 0.3));
  const pDs = Math.min(prog(t, T.ds - 0.05, 0.3), 1 - prog(t, T.doctors - 0.35, 0.3));
  const pTeam = prog(t, T.doctors - 0.1, 0.35);

  // data cleaning: messy cells settle into rows
  const tidy = prog(t, T.cleaned - 0.15, 0.8);
  const line = prog(t, T.studies, 1.0, (n) => n);
  const check = pop(t, T.intended, 11, 230);
  const bring = pop(t, T.bring, 12, 210);
  const own = pop(t, T.fields - 0.05, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* who works on these systems? */}
      <div style={{position: 'absolute', inset: 0, opacity: pWho, display: pWho > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={400} style={{width: 1700}}>
          <Spoken phrase="Who works on these systems" shown={['Who', 'works', 'on', 'these', 'systems?']} size={104} highlight={[0]} />
        </At>
        <div style={{position: 'absolute', left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center', gap: 36}}>
          {[0, 1, 2, 3, 4].map((i) => {
            const v = pop(t, T.who + 0.5 + i * 0.15, 12, 210);
            return (
              <div key={i} style={{width: 150, height: 150, borderRadius: '50%', border: `6px dashed ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, v * 2), transform: `scale(${0.6 + 0.4 * Math.min(1.08, v)})`}}>
                <PersonIcon size={92} stroke={1.8} color={C.gray} />
              </div>
            );
          })}
        </div>
      </div>

      {/* the data scientist */}
      <div style={{position: 'absolute', inset: 0, opacity: pDs, display: pDs > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={208} style={enter(t, T.ds, {dy: -30, s: 0.9})}>
          <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '8px 44px 12px 30px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 70, letterSpacing: -1, whiteSpace: 'nowrap'}}>
            <ChartIcon size={72} stroke={2.2} />
            Data scientist
          </div>
        </At>

        {/* 1. prepares data */}
        <Card x={110} y={310} w={520} h={510} style={enter(t, T.prepares - 0.05, {dx: -80, s: 0.94})}>
          <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', padding: '0 26px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>prepares data</div>
          <div style={{position: 'absolute', left: 30, top: 118, width: 450, height: 360}}>
            {Array.from({length: 4}).flatMap((_, r) =>
              Array.from({length: 3}).map((__, c) => {
                const k = r * 3 + c;
                const jx = (rand(k + 1) - 0.5) * 70 * (1 - tidy);
                const jy = (rand(k + 40) - 0.5) * 60 * (1 - tidy);
                const rot = (rand(k + 80) - 0.5) * 30 * (1 - tidy);
                const junk = k === 1 || k === 5 || k === 8;
                return (
                  <div
                    key={k}
                    style={{
                      position: 'absolute',
                      left: c * 150 + jx,
                      top: r * 90 + jy,
                      width: 130,
                      height: 66,
                      borderRadius: 16,
                      border: `4px solid ${C.ink}`,
                      boxSizing: 'border-box',
                      background: junk && tidy < 0.7 ? C.coralSoft : C.white,
                      transform: `rotate(${rot}deg)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {junk && tidy < 0.7 ? (
                      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>?</div>
                    ) : (
                      <div style={{height: 14, width: 60 + (k % 3) * 10, borderRadius: 7, background: tidy > 0.9 ? C.mint : C.grayLight}} />
                    )}
                  </div>
                );
              }),
            )}
          </div>
        </Card>

        {/* 2. analyzes data, studies patterns */}
        <Card x={700} y={310} w={520} h={510} style={enter(t, T.analyzes - 0.05, {dy: 60, s: 0.94})}>
          <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', padding: '0 26px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>studies patterns</div>
          <svg width="510" height="410" viewBox="0 0 510 410" style={{position: 'absolute', left: 0, top: 88}}>
            <path d="M50 20V350H470" stroke={C.ink} strokeWidth="6" fill="none" strokeLinecap="round" />
            {Array.from({length: 16}).map((_, i) => {
              const x = 80 + i * 24;
              const y = 320 - i * 14 + (rand(i + 7) - 0.5) * 80;
              const v = pop(t, T.analyzes + 0.1 + i * 0.05, 12, 220);
              return <circle key={i} cx={x} cy={y} r={11 * Math.min(1.1, v)} fill={i % 3 === 0 ? C.mint : C.white} stroke={C.ink} strokeWidth="4" />;
            })}
            <path d="M70 322 L 450 96" stroke={C.mintDeep} strokeWidth="9" strokeLinecap="round" strokeDasharray="520" strokeDashoffset={520 * (1 - line)} fill="none" />
          </svg>
        </Card>

        {/* 3. tests whether the model works as intended */}
        <Card x={1290} y={310} w={520} h={510} style={enter(t, T.helps - 0.05, {dx: 80, s: 0.94})}>
          <div style={{height: 84, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', padding: '0 26px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 42}}>tests the model</div>
          <div style={{position: 'absolute', left: 32, right: 32, top: 120, display: 'flex', flexDirection: 'column', gap: 24}}>
            {[
              {label: 'what was intended', w: 86, bg: C.white},
              {label: 'what the model does', w: 86, bg: C.mint},
            ].map((r, i) => {
              const v = pop(t, T.helps + 0.3 + i * 0.5, 12, 210);
              return (
                <div key={r.label} style={{opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * 50}px)`}}>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, color: C.inkSoft, marginBottom: 8}}>{r.label}</div>
                  <div style={{height: 46, width: `${r.w * Math.min(1, v)}%`, borderRadius: 23, background: r.bg, border: `5px solid ${C.ink}`, boxSizing: 'border-box'}} />
                </div>
              );
            })}
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 350, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: Math.min(1, check * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, check)})`}}>
            <div style={{width: 110, height: 110, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <CheckIcon size={70} stroke={4.4} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>works as intended?</div>
          </div>
        </Card>
      </div>

      {/* doctors, engineers, designers, policy experts */}
      <div style={{position: 'absolute', inset: 0, opacity: pTeam, display: pTeam > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={230} style={enter(t, T.doctors - 0.1, {dy: -30, s: 0.85})}>
          <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '10px 46px 12px 30px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 64, letterSpacing: -1, whiteSpace: 'nowrap'}}>
            <SparkIcon size={68} stroke={2} />
            AI system
          </div>
        </At>
        {[
          {label: 'Doctors', at: T.doctors, icon: <MedIcon size={96} stroke={2} />, tag: 'medicine'},
          {label: 'Engineers', at: T.engineers, icon: <GearI size={96} stroke={2} />, tag: 'engineering'},
          {label: 'Designers', at: T.designers, icon: <PencilIcon size={96} stroke={2} />, tag: 'design'},
          {label: 'Policy experts', at: T.policy, icon: <ScaleIcon size={96} stroke={2} />, tag: 'policy'},
        ].map((p, i) => {
          const v = pop(t, p.at - 0.05, 12, 210);
          const x = 100 + i * 440;
          return (
            <React.Fragment key={p.label}>
              <div style={{position: 'absolute', left: x + 200, top: 300, width: 0, height: 100 * Math.min(1, bring), borderLeft: `6px dashed ${C.mintDeep}`, opacity: Math.min(1, v * 2)}} />
              <Card x={x} y={400} w={400} h={330} style={{opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 70}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
                <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22}}>
                  <div style={{width: 150, height: 150, borderRadius: 40, background: C.mintSoft, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>{p.icon}</div>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, whiteSpace: 'nowrap'}}>{p.label}</div>
                </div>
              </Card>
            </React.Fragment>
          );
        })}
        <At x={960} y={810} opacity={Math.min(1, own * 2)} scale={Math.min(1.05, own)}>
          <Sticker size={44} bg={C.white}>
            <BulbIcon size={48} stroke={2.4} />
            knowledge from their own fields
          </Sticker>
        </At>
      </div>
    </div>
  );
};
