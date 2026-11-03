import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, FlagIcon, PencilIcon, PersonIcon, RobotIcon, SparkIcon, Sticker} from '../../lib/ui';
import {cue} from '../cues';
import {BookIcon, BulbIcon, ListIcon, MusicIcon} from '../icons';

const T = {
  creative: cue('Creative AI can also'),
  melodies: cue('melodies'),
  chords: cue('chord progressions'),
  story: cue('story ideas'),
  drafts: cue('rough drafts'),
  option: cue('an option from a tool'),
  start: cue('only a starting point'),
  collab: cue('In human-AI collaboration'),
  person: cue('a person chooses'),
  keep: cue('what to keep'),
  change: cue('what to change'),
  express: cue('should express'),
  finished: cue('the finished work'),
  songwriter: cue('A songwriter might'),
  several: cue('several suggested'),
  chordsW: cue('suggested chord progressions'),
  thenWrite: cue('then write their own'),
  melody: cue('own melody'),
  over: cue('over the one'),
  sparks: cue('sparks an idea'),
};

const SUGGESTIONS = [
  {label: 'melodies', at: () => T.melodies, icon: <MusicIcon size={96} stroke={2} />},
  {label: 'chord progressions', at: () => T.chords, icon: <ListIcon size={96} stroke={2} />},
  {label: 'story ideas', at: () => T.story, icon: <BookIcon size={96} stroke={2} />},
  {label: 'rough drafts', at: () => T.drafts, icon: <PencilIcon size={96} stroke={2} />},
];

const PROGRESSIONS = [
  {label: 'I – V – vi – IV', at: () => T.several + 0.1},
  {label: 'vi – IV – I – V', at: () => T.several + 0.55},
  {label: 'I – vi – IV – V', at: () => T.chordsW + 0.35},
];
const CHOSEN = 1;
const CHORDS = ['vi', 'IV', 'I', 'V'];
// notehead y-positions on the staff, two notes per measure
const NOTE_Y = [160, 130, 115, 145, 100, 130, 160, 175];

export const C4Collab: React.FC = () => {
  const t = useT();
  const pA = Math.min(prog(t, T.creative - 0.05, 0.3), 1 - prog(t, T.collab - 0.3, 0.3));
  const pB = Math.min(prog(t, T.collab - 0.05, 0.3), 1 - prog(t, T.songwriter - 0.3, 0.3));
  const pC = prog(t, T.songwriter - 0.05, 0.3);

  const startPop = pop(t, T.start - 0.1, 12, 210);
  const pill = pop(t, T.collab, 12, 200);
  const personOn = pop(t, T.person, 12, 210);
  const keepOn = pop(t, T.keep, 12, 220);
  const changeOn = pop(t, T.change, 12, 220);
  const exprOn = pop(t, T.express - 0.1, 12, 220);
  const finOn = pop(t, T.finished - 0.2, 12, 200);

  // songwriter scene
  const pick = prog(t, T.thenWrite, 0.65, easeInOut);
  const picked = t >= T.thenWrite;
  const bulb = pop(t, T.sparks, 11, 230);
  const noteT = (i: number) => T.melody + 0.2 + i * 0.27;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* AI suggests raw material */}
      <div style={{position: 'absolute', inset: 0, opacity: pA, display: pA > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={215} style={enter(t, T.creative, {dy: -30, s: 0.9})}>
          <Sticker size={52} bg={C.white}>
            <RobotIcon size={60} stroke={2.2} />
            Creative AI can suggest
          </Sticker>
        </At>
        {SUGGESTIONS.map((s, i) => {
          const v = pop(t, s.at() - 0.05, 12, 210);
          if (t < s.at() - 0.05) {
            return <div key={s.label} style={{position: 'absolute', left: 110 + i * 440, top: 320, width: 400, height: 280, borderRadius: 34, border: `6px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, pop(t, T.creative + 0.25 + 0.12 * i, 13, 190))}} />;
          }
          return (
            <div key={s.label} style={{position: 'absolute', left: 110 + i * 440, top: 320, width: 400, height: 280, borderRadius: 34, border: `6px dashed ${C.ink}`, background: 'rgba(255,255,255,0.85)', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 50}px) scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
              <div style={{width: 150, height: 150, borderRadius: 40, background: C.mintSoft, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>{s.icon}</div>
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, whiteSpace: 'nowrap'}}>{s.label}</div>
            </div>
          );
        })}
        {/* an option is only a starting point */}
        <div style={{position: 'absolute', left: 110, top: 690, width: 1700, display: 'flex', alignItems: 'center', gap: 24, opacity: Math.min(1, startPop * 2), transform: `translateY(${(1 - Math.min(1, startPop)) * 30}px)`}}>
          <div style={{width: 90, height: 90, borderRadius: '50%', background: C.mint, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 90px', boxSizing: 'border-box'}}>
            <FlagIcon size={52} stroke={2.4} />
          </div>
          <div style={{flex: 1, height: 0, borderTop: `7px dashed ${C.ink}`, transformOrigin: 'left', transform: `scaleX(${prog(t, T.start, 0.9)})`}} />
          <Sticker size={44} bg={C.mint}>
            only a starting point
          </Sticker>
        </div>
      </div>

      {/* a person chooses what to keep, what to change, what the work should express */}
      <div style={{position: 'absolute', inset: 0, opacity: pB, display: pB > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={205} style={{opacity: Math.min(1, pill * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.05, pill)})`}}>
          <div style={{padding: '8px 48px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 38, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 70, letterSpacing: -1, whiteSpace: 'nowrap'}}>Human-AI collaboration</div>
        </At>
        <div style={{position: 'absolute', left: 120, top: 340, display: 'flex', flexDirection: 'column', gap: 18}}>
          {[0, 1, 2].map((i) => {
            const v = pop(t, T.collab + 0.3 + i * 0.15, 12, 210);
            return (
              <div key={i} style={{width: 330, height: 94, borderRadius: 26, border: `5px dashed ${C.ink}`, background: 'rgba(255,255,255,0.85)', display: 'flex', alignItems: 'center', gap: 16, padding: '0 22px', boxSizing: 'border-box', opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * -60}px)`}}>
                <RobotIcon size={46} stroke={2.2} />
                <div style={{height: 16, width: [150, 120, 170][i], borderRadius: 8, background: C.grayLight}} />
              </div>
            );
          })}
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, color: C.inkSoft, textAlign: 'center'}}>options from the tool</div>
        </div>
        <At x={560} y={480} opacity={prog(t, T.person, 0.4)}>
          <ArrowIcon size={80} stroke={3.4} />
        </At>
        <At x={880} y={500} style={{opacity: Math.min(1, personOn * 2), transform: `scale(${0.7 + 0.3 * Math.min(1.08, personOn)})`}}>
          <div style={{width: 250, height: 250, borderRadius: '50%', background: C.mint, border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <PersonIcon size={164} stroke={2} />
          </div>
        </At>
        <At x={1210} y={500} opacity={prog(t, T.express - 0.2, 0.4)}>
          <ArrowIcon size={80} stroke={3.4} />
        </At>
        <div style={{position: 'absolute', left: 1330, top: 360, width: 460, height: 280, borderRadius: 34, border: `6px ${finOn > 0.3 ? 'solid' : 'dashed'} ${C.ink}`, background: finOn > 0.3 ? C.white : 'transparent', boxShadow: finOn > 0.3 ? `10px 10px 0 ${C.mint}` : 'none', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: Math.min(1, 0.5 + finOn)}}>
          <div style={{opacity: Math.min(1, finOn * 2), transform: `scale(${0.6 + 0.4 * Math.min(1.1, finOn)})`}}>
            <SparkIcon size={100} stroke={2} />
          </div>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, opacity: Math.min(1, finOn * 2)}}>the finished work</div>
        </div>
        <div style={{position: 'absolute', left: 110, top: 720, width: 1700, display: 'flex', justifyContent: 'center', gap: 36}}>
          <div style={{opacity: Math.min(1, keepOn * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, keepOn)})`}}>
            <Sticker size={46} bg={C.mint}>
              <CheckIcon size={48} stroke={4.2} />
              keep
            </Sticker>
          </div>
          <div style={{opacity: Math.min(1, changeOn * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, changeOn)})`}}>
            <Sticker size={46} bg={C.white}>
              <PencilIcon size={48} stroke={2.4} />
              change
            </Sticker>
          </div>
          <div style={{opacity: Math.min(1, exprOn * 2), transform: `scale(${0.8 + 0.2 * Math.min(1.06, exprOn)})`}}>
            <Sticker size={46} bg={C.coralSoft}>
              <SparkIcon size={48} stroke={2.2} />
              express
            </Sticker>
          </div>
        </div>
      </div>

      {/* the songwriter selects a progression and writes their own melody over it */}
      <div style={{position: 'absolute', inset: 0, opacity: pC, display: pC > 0.001 ? 'block' : 'none'}}>
        <At x={330} y={205} style={enter(t, T.songwriter, {dy: -30, s: 0.9})}>
          <Sticker size={40} bg={C.white}>
            <RobotIcon size={46} stroke={2.2} />
            AI suggestions
          </Sticker>
        </At>
        {PROGRESSIONS.map((p, i) => {
          const v = pop(t, p.at(), 12, 210);
          const isChosen = i === CHOSEN;
          const dim = picked && !isChosen ? 0.38 : 1;
          const x = isChosen ? 90 + (700 - 90) * 0 : 90;
          return (
            <div
              key={p.label}
              style={{
                position: 'absolute',
                left: x,
                top: 260 + i * 190,
                width: 480,
                height: 160,
                borderRadius: 30,
                border: `6px ${isChosen && picked ? 'solid' : 'dashed'} ${C.ink}`,
                background: isChosen && picked ? C.mint : C.white,
                boxShadow: isChosen && picked ? `10px 10px 0 ${C.ink}` : 'none',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                padding: '0 26px',
                fontFamily: FONT_UI,
                fontWeight: 800,
                fontSize: 46,
                whiteSpace: 'nowrap',
                opacity: Math.min(1, v * 2) * dim,
                transform: `translateX(${(1 - Math.min(1, v)) * -70}px) scale(${isChosen && picked ? 1.03 : 1})`,
              }}
            >
              <MusicIcon size={58} stroke={2.2} />
              {p.label}
              {isChosen && picked ? (
                <div style={{marginLeft: 'auto', width: 52, height: 52, borderRadius: '50%', background: C.white, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                  <CheckIcon size={32} stroke={4.4} />
                </div>
              ) : null}
            </div>
          );
        })}
        <At x={625} y={470} opacity={pick} style={{transform: `scaleX(${0.4 + 0.6 * pick})`}}>
          <ArrowIcon size={80} stroke={3.4} />
        </At>

        {/* the songwriter's own work */}
        <Card x={700} y={230} w={1130} h={560} style={enter(t, T.songwriter + 0.3, {dx: 80, s: 0.95})}>
          <div style={{height: 90, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>
            <PersonIcon size={50} stroke={2.3} />
            Songwriter’s work
          </div>
          {/* chord symbols from the chosen progression */}
          {CHORDS.map((c, i) => {
            const v = pop(t, T.thenWrite + 0.5 + i * 0.1, 12, 220);
            return (
              <div key={c} style={{position: 'absolute', left: 90 + i * 250, top: 120, width: 120, height: 66, borderRadius: 18, border: `5px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, boxSizing: 'border-box', opacity: Math.min(1, v * 2) * (picked ? 1 : 0), transform: `translateY(${(1 - Math.min(1, v)) * -20}px)`}}>
                {c}
              </div>
            );
          })}
          {/* the staff and the melody the human writes */}
          <svg width="1100" height="300" viewBox="0 0 1100 300" style={{position: 'absolute', left: 14, top: 210}}>
            {[70, 100, 130, 160, 190].map((y) => (
              <path key={y} d={`M40 ${y}H1060`} stroke={C.ink} strokeWidth="3.5" opacity="0.7" />
            ))}
            {[40, 290, 540, 790, 1040].map((x) => (
              <path key={x} d={`M${x} 70V190`} stroke={C.ink} strokeWidth="4" />
            ))}
            {NOTE_Y.map((y, i) => {
              const x = 110 + Math.floor(i / 2) * 250 + (i % 2) * 110;
              const v = pop(t, noteT(i), 12, 240);
              return (
                <g key={i} opacity={Math.min(1, v * 2)} transform={`translate(0 ${(1 - Math.min(1, v)) * -24})`}>
                  <path d={`M${x + 15} ${y}V${y - 82}`} stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
                  <ellipse cx={x} cy={y} rx="19" ry="14" transform={`rotate(-18 ${x} ${y})`} fill={C.mint} stroke={C.ink} strokeWidth="5" />
                </g>
              );
            })}
          </svg>
          <div style={{position: 'absolute', left: 40, bottom: 22, opacity: prog(t, T.melody, 0.3)}}>
            <Sticker size={36} bg={C.mint}>
              <PencilIcon size={40} stroke={2.4} />
              their own melody
            </Sticker>
          </div>
          <div style={{position: 'absolute', right: 40, bottom: 18, opacity: Math.min(1, bulb * 2), transform: `scale(${0.6 + 0.4 * Math.min(1.12, bulb)})`}}>
            <div style={{width: 96, height: 96, borderRadius: '50%', background: '#FFE98A', border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <BulbIcon size={60} stroke={2.2} />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
