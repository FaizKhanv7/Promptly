import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, FlagIcon, PencilIcon, PersonIcon, PlayIcon, RobotIcon, SearchIcon, XIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {BoltIcon, ChartIcon, ChatIcon, CodeIcon, MusicIcon, QuestionIcon} from '../icons';
import {Slot, TermPill} from '../parts';

const T = {
  agi: cue('What about artificial general'),
  would: cue('AGI would be a system'),
  broad: cue('broad, flexible reasoning'),
  tasks: cue('many different tasks'),
  human: cue('at a human level'),
  hypo: cue('It remains hypothetical'),
  disagree: cue('researchers disagree'),
  whether: cue('whether or when'),
  exist: cue('might exist'),
  survey: cue('In a 2025 survey'),
  pct: cueWord('76% of respondents', 0),
  scaling: cue('simply scaling up current'),
  unlikely: cue('unlikely to produce AGI'),
  result: cue('That’s a survey result'),
  settles: cue('settles the debate'),
  // alignment
  different: cue('A different question is how'),
  intend: cue('what people actually intend'),
  called: cue('This is called AI alignment'),
  align: cueWord('This is called AI alignment', 3),
  picture: cue('Picture a video app'),
  maximize: cue('maximize watch time'),
  promote: cue('It might promote content'),
  scrolling: cue('keeps people scrolling'),
  notUseful: cue('isn’t useful to them'),
  followed: cue('The system followed its measured goal'),
  measured: cue('its measured goal'),
  missed: cue('missed the broader purpose'),
  broader: cue('the broader purpose'),
  tg1Slot: cue('its measured goal') - 0.2,
  tg2Slot: cue('the broader purpose') - 0.3,
};

const TASKS = [
  {icon: <ChatIcon size={60} stroke={2.2} />, at: () => T.tasks},
  {icon: <CodeIcon size={60} stroke={2.2} />, at: () => T.tasks + 0.18},
  {icon: <ChartIcon size={60} stroke={2.2} />, at: () => T.tasks + 0.36},
  {icon: <PencilIcon size={60} stroke={2.2} />, at: () => T.tasks + 0.54},
  {icon: <MusicIcon size={60} stroke={2.2} />, at: () => T.tasks + 0.72},
  {icon: <SearchIcon size={60} stroke={2.2} />, at: () => T.tasks + 0.9},
];

export const F5Agi: React.FC = () => {
  const t = useT();
  const pFull = Math.min(prog(t, T.agi - 0.05, 0.3), 1 - prog(t, T.different - 0.3, 0.3));
  const pMini = prog(t, T.different - 0.1, 0.35);

  /* ---------------- AGI, full size ---------------- */
  const sys = pop(t, T.would - 0.05, 12, 200);
  const hypo = pop(t, T.hypo, 10, 240);
  const human = pop(t, T.human - 0.1, 12, 210);
  const dis = pop(t, T.disagree - 0.05, 12, 210);
  const q1 = pop(t, T.whether, 11, 230);
  const q2 = pop(t, T.whether + 0.5, 11, 230);
  const sv = pop(t, T.survey - 0.05, 12, 200);
  const bar = prog(t, T.pct, 0.9);
  const settle = pop(t, T.settles - 0.8, 11, 230);

  /* ---------------- alignment, on the right ---------------- */
  const intend = pop(t, T.intend - 0.5, 12, 210);
  const pill = pop(t, T.called, 12, 200);
  const app = pop(t, T.picture - 0.05, 12, 200);
  const meter = prog(t, T.maximize - 0.2, 4.2, (n) => 1 - Math.pow(1 - n, 2));
  const promote = pop(t, T.promote, 12, 210);
  const scroll = pop(t, T.scrolling - 0.1, 11, 230);
  const notUseful = pop(t, T.notUseful - 0.2, 11, 230);
  const tg1 = pop(t, T.measured - 0.2, 12, 210);
  const tg2 = pop(t, T.broader - 0.3, 12, 210);
  const gap = pop(t, T.missed, 11, 230);

  const Target: React.FC<{hit: boolean; size: number}> = ({hit, size}) => (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="44" fill={C.white} stroke={C.ink} strokeWidth="5" />
      <circle cx="50" cy="50" r="30" fill={hit ? C.mint : C.coralSoft} stroke={C.ink} strokeWidth="5" />
      <circle cx="50" cy="50" r="13" fill={C.ink} />
      <path d={hit ? 'M82 18L52 48' : 'M96 8L74 30'} stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
      <path d={hit ? 'M82 18l4-10M82 18l10 4' : 'M96 8l4-10M96 8l6 4'} stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* ---- AGI at full size ---- */}
      <div style={{position: 'absolute', inset: 0, opacity: pFull, display: pFull > 0.001 ? 'block' : 'none'}}>
        <TermPill x={960} y={205} at={T.agi} size={62}>
          AGI · artificial general intelligence
        </TermPill>

        {t < T.would - 0.05 ? (
          <At x={420} y={500} opacity={Math.min(0.5, pop(t, T.agi + 0.3, 13, 190))}>
            <div style={{width: 420, height: 420, borderRadius: '50%', border: `7px dashed ${C.gray}`, boxSizing: 'border-box'}} />
          </At>
        ) : null}
        {/* a hypothetical system: dashed, not real */}
        <At x={420} y={500} style={{opacity: Math.min(1, sys * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, sys)})`}}>
          <div style={{position: 'relative', width: 420, height: 420, borderRadius: '50%', border: `8px dashed ${C.ink}`, background: 'rgba(255,255,255,0.85)', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6}}>
            <RobotIcon size={150} stroke={1.6} color={C.gray} />
            <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 100, letterSpacing: -2, color: C.inkSoft}}>AGI</div>
            <div style={{position: 'absolute', right: -26, top: 24, transform: `rotate(8deg) scale(${Math.min(1.1, hypo)})`, opacity: Math.min(1, hypo * 2)}}>
              <div style={{padding: '4px 22px 6px', border: `7px solid ${C.coral}`, borderRadius: 16, background: C.white, color: C.coral, fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, letterSpacing: 1}}>HYPOTHETICAL</div>
            </div>
          </div>
        </At>

        {/* broad, flexible reasoning across many tasks, at a human level */}
        <div style={{position: 'absolute', left: 780, top: 300, width: 1040, display: 'flex', flexWrap: 'wrap', gap: 20}}>
          {TASKS.map((k, i) => {
            const v = pop(t, k.at() - 0.05, 12, 210);
            return (
              <div key={i} style={{width: 320, height: 112, borderRadius: 28, border: `5px dashed ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, v * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.08, v)})`}}>
                {k.icon}
              </div>
            );
          })}
        </div>
        <At x={1300} y={590} opacity={Math.min(1, human * 2)} scale={Math.min(1.05, human)}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '8px 30px', background: C.mintSoft, border: `5px solid ${C.ink}`, borderRadius: 999, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>
            <PersonIcon size={46} stroke={2.4} />
            at a human level
          </div>
        </At>

        {/* researchers disagree about whether or when */}
        <div style={{position: 'absolute', left: 780, top: 660, width: 1040, height: 150, opacity: Math.min(1, dis * 2) * (1 - prog(t, T.survey - 0.3, 0.3))}}>
          <div style={{position: 'absolute', left: 0, right: 40, top: 98, borderTop: `7px solid ${C.ink}`}} />
          <div style={{position: 'absolute', right: 20, top: 74, opacity: 1}}>
            <ArrowIcon size={54} stroke={3.4} />
          </div>
          {[
            {x: 90, label: 'whether?', v: q1},
            {x: 520, label: 'when?', v: q2},
            {x: 850, label: 'when?', v: q2},
          ].map((m, i) => (
            <div key={i} style={{position: 'absolute', left: m.x, top: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, opacity: Math.min(1, m.v * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.1, m.v)})`}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 8, padding: '4px 20px', borderRadius: 999, border: `4px solid ${C.ink}`, background: i === 0 ? C.coralSoft : C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
                <PersonIcon size={34} stroke={2.4} />
                {m.label}
              </div>
              <div style={{width: 0, height: 26, borderLeft: `5px dashed ${C.ink}`}} />
              <div style={{width: 26, height: 26, borderRadius: '50%', background: C.white, border: `5px solid ${C.ink}`}} />
            </div>
          ))}
        </div>

        {/* the survey result */}
        {t < T.survey - 0.05 ? null : (
          <Card x={780} y={300} w={1040} h={430} shadow={C.mint} style={{opacity: Math.min(1, sv * 2), transform: `translateY(${(1 - Math.min(1, sv)) * 40}px) scale(${0.94 + 0.06 * Math.min(1.04, sv)})`, background: C.white, zIndex: 3}}>
            <div style={{position: 'absolute', left: 32, top: 24, display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>
              <ChartIcon size={52} stroke={2.4} />
              a survey result
            </div>
            <div style={{position: 'absolute', left: 32, top: 110, display: 'flex', alignItems: 'flex-start', gap: 22}}>
              <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 170, lineHeight: 0.9, letterSpacing: -4, opacity: Math.min(1, prog(t, T.pct, 0.3) * 2)}}>76%</div>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, lineHeight: 1.15, width: 600, paddingTop: 12}}>
                of respondents: simply scaling up current AI approaches is <span style={{background: C.coralSoft, borderRadius: 10, padding: '0 8px'}}>unlikely</span> to produce AGI
              </div>
            </div>
            <div style={{position: 'absolute', left: 32, right: 32, top: 316, height: 40, borderRadius: 20, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, overflow: 'hidden'}}>
              <div style={{width: `${76 * bar}%`, height: '100%', background: C.mint}} />
            </div>
            <div style={{position: 'absolute', left: 32, bottom: 18, fontFamily: FONT_UI, fontWeight: 700, fontSize: 25, color: C.inkSoft}}>source: AAAI 2025 Presidential Panel on the Future of AI Research</div>
          </Card>
        )}
        <At x={1300} y={795} opacity={Math.min(1, settle * 2)} scale={Math.min(1.05, settle)}>
          <div style={{display: 'flex', alignItems: 'center', gap: 20, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>
            <span style={{padding: '4px 22px', border: `5px solid ${C.ink}`, borderRadius: 999, background: C.white}}>a survey result</span>
            <span style={{fontFamily: FONT_DISPLAY, fontSize: 64, lineHeight: 1}}>≠</span>
            <span style={{padding: '4px 22px', border: `5px dashed ${C.ink}`, borderRadius: 999, background: C.white}}>a settled debate</span>
          </div>
        </At>
      </div>

      {/* ---- AGI, compact: an open question ---- */}
      <div style={{position: 'absolute', inset: 0, opacity: pMini, display: pMini > 0.001 ? 'block' : 'none'}}>
        <Card x={70} y={235} w={560} h={600} shadow={C.grayLight} style={enter(t, T.different - 0.05, {dx: -60, s: 0.96})}>
          <div style={{position: 'absolute', left: 28, top: 22, display: 'flex', alignItems: 'center', gap: 14}}>
            <div style={{padding: '2px 20px 4px', borderRadius: 999, background: C.mint, border: `5px solid ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 50}}>AGI</div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36}}>an open question</div>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 100, display: 'flex', justifyContent: 'center'}}>
            <div style={{position: 'relative', width: 190, height: 190, borderRadius: '50%', border: `7px dashed ${C.ink}`, background: C.white, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <RobotIcon size={92} stroke={1.6} color={C.gray} />
              <div style={{position: 'absolute', right: -22, top: -18, width: 76, height: 76, borderRadius: '50%', background: C.coralSoft, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <QuestionIcon size={54} stroke={3} />
              </div>
            </div>
          </div>
          <div style={{position: 'absolute', left: 28, right: 28, top: 322, display: 'flex', flexDirection: 'column', gap: 12, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 20px', border: `5px dashed ${C.ink}`, borderRadius: 24}}>hypothetical</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 20px', border: `5px solid ${C.ink}`, borderRadius: 24, background: C.coralSoft}}>whether or when: disputed</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 20px', border: `5px solid ${C.ink}`, borderRadius: 24, background: C.mintSoft}}>
              <span style={{fontFamily: FONT_DISPLAY, fontSize: 46, lineHeight: 1}}>76%</span>
              <span style={{fontSize: 27, lineHeight: 1.1}}>survey: scaling alone unlikely</span>
            </div>
          </div>
        </Card>

        {/* ---- AI alignment ---- */}
        {t < T.tg1Slot ? <Slot x={1290} y={300} w={540} h={250} at={T.different + 1.0} radius={34} /> : null}
        {t < T.tg2Slot ? <Slot x={1290} y={590} w={540} h={250} at={T.different + 1.3} radius={34} /> : null}
        {t < T.called ? (
          <At x={1270} y={207} style={{opacity: Math.min(1, intend * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.05, intend)})`}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '10px 36px', background: C.white, border: `5px solid ${C.ink}`, borderRadius: 999, fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, whiteSpace: 'nowrap'}}>
              <PersonIcon size={52} stroke={2.4} />
              what people actually intend
            </div>
          </At>
        ) : (
          <TermPill x={1270} y={207} at={T.called} size={60}>
            AI alignment
          </TermPill>
        )}

        {/* the video app told to maximize watch time */}
        {t < T.picture - 0.05 ? (
          <Slot x={690} y={300} w={540} h={540} at={T.different + 1.2} />
        ) : (
          <Card x={690} y={300} w={540} h={540} style={{opacity: Math.min(1, app * 2), transform: `scale(${0.92 + 0.08 * Math.min(1.04, app)})`}}>
            <div style={{height: 82, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 38}}>
              <PlayIcon size={46} stroke={2.4} />
              video app
            </div>
            <div style={{position: 'absolute', left: 26, right: 26, top: 104}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>
                <FlagIcon size={34} stroke={2.4} />
                told: maximize watch time
              </div>
              <div style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 12}}>
                <div style={{flex: 1, height: 38, borderRadius: 19, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: C.white, overflow: 'hidden'}}>
                  <div style={{width: `${92 * meter}%`, height: '100%', background: C.mint}} />
                </div>
                <BoltIcon size={36} stroke={2.4} />
              </div>
              <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 26, color: C.inkSoft, marginTop: 6}}>watch time</div>
            </div>
            {[
              {label: 'keeps people scrolling', hi: true, v: scroll, tag: promote},
              {label: 'not useful to them', hi: false, v: notUseful, tag: promote},
            ].map((r, i) => (
              <div key={r.label} style={{position: 'absolute', left: 26, right: 26, top: 262 + i * 128, height: 108, borderRadius: 26, border: `5px solid ${C.ink}`, boxSizing: 'border-box', background: r.hi ? C.mint : C.white, display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 31, opacity: Math.min(1, r.tag * 2), transform: `translateX(${(1 - Math.min(1, r.tag)) * 50}px)`}}>
                <div style={{width: 64, height: 64, flex: '0 0 64px', borderRadius: 16, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                  <PlayIcon size={36} stroke={2.4} />
                </div>
                <div style={{flex: 1}}>{i === 0 ? 'promoted: keeps people scrolling' : 'content that isn’t useful to them'}</div>
                <div style={{opacity: Math.min(1, r.v * 2)}}>{r.hi ? <ArrowIcon size={40} stroke={3.4} /> : <XIcon size={40} stroke={4} color={C.coral} />}</div>
              </div>
            ))}
          </Card>
        )}

        {/* it followed its measured goal, but missed the broader purpose */}
        <div style={{position: 'absolute', left: 1290, top: 300, width: 540, height: 250, opacity: Math.min(1, tg1 * 2), transform: `translateX(${(1 - Math.min(1, tg1)) * 60}px)`}}>
          <Card x={0} y={0} w={540} h={250} shadow={C.mint}>
            <div style={{position: 'absolute', left: 22, top: 20}}>
              <Target hit size={140} />
            </div>
            <div style={{position: 'absolute', left: 190, top: 28, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, lineHeight: 1.1}}>
              measured goal
              <div style={{fontSize: 30, fontWeight: 700, color: C.inkSoft, marginTop: 8}}>watch time</div>
            </div>
            <div style={{position: 'absolute', left: 190, bottom: 24, display: 'flex', alignItems: 'center', gap: 10, padding: '4px 20px', borderRadius: 999, background: C.mint, border: `4px solid ${C.ink}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>
              <CheckIcon size={32} stroke={4.4} />
              followed
            </div>
          </Card>
        </div>
        <div style={{position: 'absolute', left: 1290, top: 590, width: 540, height: 250, opacity: Math.min(1, tg2 * 2), transform: `translateX(${(1 - Math.min(1, tg2)) * 60}px)`}}>
          <Card x={0} y={0} w={540} h={250} shadow={C.coral}>
            <div style={{position: 'absolute', left: 22, top: 20}}>
              <Target hit={false} size={140} />
            </div>
            <div style={{position: 'absolute', left: 190, top: 28, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, lineHeight: 1.1}}>
              broader purpose
              <div style={{fontSize: 30, fontWeight: 700, color: C.inkSoft, marginTop: 8}}>what people want</div>
            </div>
            <div style={{position: 'absolute', left: 190, bottom: 24, display: 'flex', alignItems: 'center', gap: 10, padding: '4px 20px', borderRadius: 999, background: C.coralSoft, border: `4px solid ${C.ink}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, opacity: Math.min(1, gap * 2)}}>
              <XIcon size={30} stroke={4.4} />
              missed
            </div>
          </Card>
        </div>
        <At x={1260} y={570} opacity={Math.min(1, gap * 2)} scale={Math.min(1.1, gap)}>
          <div style={{width: 84, height: 84, borderRadius: '50%', background: C.white, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 56, lineHeight: 1}}>≠</div>
        </At>
      </div>
    </div>
  );
};
