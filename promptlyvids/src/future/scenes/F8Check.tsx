import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, DocIcon, PersonIcon, SearchIcon} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {NewsIcon, ScaleIcon, WarnIcon} from '../icons';
import {Slot, SourceNote} from '../parts';
import {Spoken} from '../ui';

const T = {
  durable: cue('The most durable AI skill'),
  curiosity: cue('curiosity with judgment'),
  judgment: cue('with judgment'),
  ask: cue('Ask what a system can do'),
  can: cue('what a system can do'),
  evidence: cue('what evidence supports the claim'),
  evidenceEnd: cueEnd('what evidence supports the claim'),
  fail: cue('where it can fail'),
  benefits: cue('who benefits'),
  harmed: cue('who might be harmed'),
};

const CHIPS = [
  {label: 'what it can do', at: () => T.can, end: () => cueEnd('what a system can do')},
  {label: 'what evidence supports it', at: () => T.evidence, end: () => T.evidenceEnd},
  {label: 'where it can fail', at: () => T.fail, end: () => cueEnd('where it can fail')},
  {label: 'who benefits', at: () => T.benefits, end: () => cueEnd('who benefits')},
  {label: 'who might be harmed', at: () => T.harmed, end: () => cueEnd('who might be harmed')},
];

export const F8Check: React.FC = () => {
  const t = useT();
  const p1 = Math.min(prog(t, T.durable - 0.05, 0.3), 1 - prog(t, T.ask - 0.3, 0.3));
  const p2 = prog(t, T.ask - 0.05, 0.3);

  const head = pop(t, T.ask, 12, 200);
  const stu = pop(t, T.can - 0.1, 12, 210);
  const a1 = prog(t, T.can + 0.3, 0.5);
  const a2 = prog(t, T.evidence - 0.1, 0.5);
  const src1 = pop(t, T.evidence, 12, 210);
  const src2 = pop(t, T.evidence + 0.35, 12, 210);
  const ok = pop(t, T.evidenceEnd - 0.1, 11, 230);
  const warn = pop(t, T.fail + 0.2, 11, 240);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* curiosity with judgment */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={330} style={{width: 1700}}>
          <Spoken phrase="The most durable AI skill is" size={58} color={C.inkSoft} font="ui" weight={700} />
        </At>
        <At x={960} y={500} style={{width: 1700}}>
          <Spoken phrase="curiosity with judgment" size={132} highlight={[0, 2]} />
        </At>
        <At x={760} y={720} style={{opacity: Math.min(1, pop(t, T.curiosity + 0.3, 12, 210) * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, pop(t, T.curiosity + 0.3, 12, 210))})`}}>
          <div style={{width: 130, height: 130, borderRadius: 36, background: C.white, border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <SearchIcon size={80} stroke={2.2} />
          </div>
        </At>
        <At x={1160} y={720} style={{opacity: Math.min(1, pop(t, T.judgment + 0.2, 12, 210) * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.1, pop(t, T.judgment + 0.2, 12, 210))})`}}>
          <div style={{width: 130, height: 130, borderRadius: 36, background: C.white, border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <ScaleIcon size={80} stroke={2.2} />
          </div>
        </At>
      </div>

      {/* a student checks a bold headline against credible sources */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        {/* the bold headline (a fictional example) */}
        <Card x={90} y={225} w={650} h={355} shadow={C.coral} style={{opacity: Math.min(1, head * 2), transform: `translateY(${(1 - Math.min(1, head)) * 40}px) scale(${0.94 + 0.06 * Math.min(1.04, head)})`}}>
          <div style={{height: 70, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
            <NewsIcon size={42} stroke={2.4} />
            a headline
          </div>
          <div style={{position: 'absolute', left: 30, right: 30, top: 96, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 62, lineHeight: 1.04, letterSpacing: -1}}>
            THIS AI CHANGES EVERYTHING!
          </div>
          <div style={{position: 'absolute', right: 22, bottom: 16, opacity: 1}}>
            <div style={{display: 'inline-block', padding: '2px 16px', borderRadius: 999, border: `4px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>fictional example</div>
          </div>
          <div style={{position: 'absolute', left: 30, bottom: 16, opacity: Math.min(1, warn * 2), transform: `scale(${Math.min(1.1, warn)})`, transformOrigin: 'left bottom'}}>
            <div style={{display: 'inline-flex', alignItems: 'center', gap: 8, padding: '2px 16px', borderRadius: 999, border: `4px solid ${C.ink}`, background: '#FFE98A', fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
              <WarnIcon size={30} stroke={2.6} />
              bold claim
            </div>
          </div>
        </Card>

        {/* the student checking */}
        <At x={945} y={420} style={{opacity: Math.min(1, stu * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, stu)})`}}>
          <div style={{position: 'relative', width: 200, height: 200, borderRadius: '50%', background: C.mint, border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <PersonIcon size={126} stroke={2} />
            <div style={{position: 'absolute', right: -24, bottom: -14, width: 96, height: 96, borderRadius: '50%', background: C.white, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <SearchIcon size={58} stroke={2.6} />
            </div>
          </div>
        </At>
        <At x={812} y={420} opacity={a1} style={{transform: `scaleX(${0.4 + 0.6 * a1})`}}>
          <ArrowIcon size={72} stroke={3.6} style={{transform: 'rotate(180deg)'}} />
        </At>
        <At x={1090} y={420} opacity={a2} style={{transform: `scaleX(${0.4 + 0.6 * a2})`}}>
          <ArrowIcon size={72} stroke={3.6} />
        </At>

        {/* the original source and credible reporting */}
        {[
          {y: 225, at: src1, title: 'original source', icon: <DocIcon size={62} stroke={2.2} />},
          {y: 412, at: src2, title: 'credible reporting', icon: <NewsIcon size={62} stroke={2.2} />},
        ].map((s, i) => (
          <React.Fragment key={s.title}>
            {t < T.evidence ? <Slot x={1200} y={s.y} w={630} h={168} at={T.ask + 0.8 + 0.15 * i} radius={30} /> : null}
            {t >= T.evidence ? (
              <Card x={1200} y={s.y} w={630} h={168} shadow={C.mint} radius={30} style={{opacity: Math.min(1, s.at * 2), transform: `translateX(${(1 - Math.min(1, s.at)) * 60}px) scale(${0.92 + 0.08 * Math.min(1.04, s.at)})`}}>
                <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px'}}>
                  <div style={{width: 96, height: 96, flex: '0 0 96px', borderRadius: 26, border: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>{s.icon}</div>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, flex: 1, lineHeight: 1.08}}>{s.title}</div>
                  <div style={{width: 78, height: 78, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, ok * 2), transform: `scale(${Math.min(1.12, ok)})`}}>
                    <CheckIcon size={50} stroke={4.6} />
                  </div>
                </div>
              </Card>
            ) : null}
          </React.Fragment>
        ))}

        <SourceNote x={960} y={672} at={T.evidenceEnd} w={1740} source="e.g. AAAI 2025 panel report · Stanford AI Index · International AI Safety Report">
          follow credible, technically grounded sources
        </SourceNote>

        {/* the five questions */}
        <div style={{position: 'absolute', left: 90, top: 770, width: 1740, display: 'flex', gap: 12, justifyContent: 'center'}}>
          {CHIPS.map((c) => {
            const v = pop(t, c.at() - 0.05, 12, 220);
            const done = t >= c.end() - 0.05;
            return (
              <div key={c.label} style={{display: 'flex', alignItems: 'center', gap: 10, height: 66, padding: '0 22px', borderRadius: 999, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: done ? C.mintSoft : C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 29, whiteSpace: 'nowrap', opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 24}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
                {done ? <CheckIcon size={30} stroke={4.4} /> : null}
                {c.label}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
