import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, FlagIcon, GearIcon, PersonIcon, RobotIcon, SearchIcon, Sticker} from '../../lib/ui';
import {cue, cueEnd} from '../cues';
import {EyeIcon, MedIcon} from '../icons';
import {Spoken} from '../ui';

const T = {
  health: cue('In healthcare'),
  flag: cue('flag an area'),
  review: cue('closer review'),
  assistive: cue('That’s assistive AI'),
  helps: cue('it helps a trained professional'),
  pro: cue('a trained professional'),
  notice: cue('notice or process'),
  process: cue('process something'),
  clin: cue('A clinician still evaluates'),
  evaluates: cue('evaluates the result'),
  evaluated: cueEnd('evaluates the result'),
  decides: cue('makes the medical decision'),
  decided: cueEnd('makes the medical decision'),
  notDiag: cue('An AI flag is not'),
  is_not: cue('is not a diagnosis'),
  diag: cue('a diagnosis by itself'),
  itself: cue('by itself'),
};

/** A stylised, clearly illustrative scan slice: not a real image, not any real patient. */
const Scan: React.FC<{w: number; h: number}> = ({w, h}) => (
  <svg width={w} height={h} viewBox="0 0 664 520" style={{display: 'block'}}>
    <rect width="664" height="520" fill="#151a18" />
    <ellipse cx="332" cy="262" rx="262" ry="226" fill="#1f2624" stroke="#66706c" strokeWidth="5" />
    <ellipse cx="332" cy="262" rx="226" ry="190" fill="none" stroke="#2f3835" strokeWidth="3" />
    <path d="M300 74 C250 90 180 130 160 240 C146 330 190 430 262 440 C300 444 306 380 304 300 C302 220 306 140 300 74Z" fill="#2a3331" stroke="#59635f" strokeWidth="4" />
    <path d="M364 74 C414 90 484 130 504 240 C518 330 474 430 402 440 C364 444 358 380 360 300 C362 220 358 140 364 74Z" fill="#2a3331" stroke="#59635f" strokeWidth="4" />
    <path d="M330 86V430" stroke="#46504d" strokeWidth="8" strokeLinecap="round" />
    {[130, 180, 230, 280, 330, 380].map((y) => (
      <path key={y} d={`M210 ${y} C250 ${y - 14} 280 ${y - 10} 300 ${y}M364 ${y} C384 ${y - 10} 414 ${y - 14} 454 ${y}`} fill="none" stroke="#3a4441" strokeWidth="3" />
    ))}
    <circle cx="440" cy="214" r="34" fill="#3a4642" opacity="0.8" />
  </svg>
);

export const R3Health: React.FC = () => {
  const t = useT();
  const p1 = Math.min(prog(t, T.health - 0.05, 0.3), 1 - prog(t, T.assistive - 0.3, 0.3));
  const p2 = Math.min(prog(t, T.assistive - 0.05, 0.3), 1 - prog(t, T.clin - 0.3, 0.3));
  const p3 = Math.min(prog(t, T.clin - 0.05, 0.3), 1 - prog(t, T.notDiag - 0.3, 0.3));
  const p4 = prog(t, T.notDiag - 0.05, 0.3);

  const ring = pop(t, T.flag + 0.1, 11, 200);
  const reviewed = t >= T.evaluated;
  const rv = pop(t, T.evaluated, 11, 220);
  const tagFlag = pop(t, T.flag + 0.5, 11, 220);

  const arrow = prog(t, T.helps, 0.5);
  const proOn = pop(t, T.pro - 0.05, 12, 210);
  const notice = pop(t, T.notice, 12, 210);
  const process = pop(t, T.process, 12, 210);
  const rowA = pop(t, T.evaluates - 0.05, 12, 210);
  const rowB = pop(t, T.decides - 0.05, 12, 210);
  const tickA = pop(t, T.evaluated - 0.05, 11, 230);
  const tickB = pop(t, T.decided - 0.05, 11, 230);
  const noPop = pop(t, T.is_not, 10, 240);
  const dimScan = 1 - 0.0 * p4;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the scan stays on screen the whole scene */}
      <Card x={100} y={190} w={720} h={650} style={{...enter(t, T.health, {dx: -90, s: 0.94}), opacity: Math.min(1, pop(t, T.health, 14, 190) * 2) * dimScan}}>
        <div style={{position: 'absolute', left: 28, top: 22}}>
          <Sticker size={30} bg={C.white}>illustrative scan, not real data</Sticker>
        </div>
        <div style={{position: 'absolute', left: 28, top: 92, width: 664, height: 520, borderRadius: 22, overflow: 'hidden', border: `4px solid ${C.ink}`, boxSizing: 'content-box'}}>
          <Scan w={664} h={520} />
          {/* the flagged area */}
          <div style={{position: 'absolute', left: 440 - 74, top: 214 - 74, width: 148, height: 148, borderRadius: '50%', border: `7px ${reviewed ? 'solid' : 'dashed'} ${reviewed ? C.mint : C.coral}`, boxSizing: 'border-box', background: reviewed ? 'rgba(46,237,180,0.18)' : 'rgba(255,92,77,0.22)', opacity: Math.min(1, ring * 2), transform: `scale(${0.5 + 0.5 * Math.min(1.08, ring)})`}} />
          <div style={{position: 'absolute', left: 330, top: 76, opacity: Math.min(1, tagFlag * 2), transform: `scale(${Math.min(1.05, tagFlag)})`, transformOrigin: 'left top'}}>
            <Sticker size={30} bg={C.coralSoft}>
              <FlagIcon size={34} stroke={2.4} />
              AI flag
            </Sticker>
          </div>
          {reviewed ? (
            <div style={{position: 'absolute', left: 250, top: 304, opacity: Math.min(1, rv * 2), transform: `scale(${Math.min(1.06, rv)})`, transformOrigin: 'left top'}}>
              <Sticker size={30} bg={C.mint}>
                <CheckIcon size={34} stroke={4.2} />
                clinician reviewed
              </Sticker>
            </div>
          ) : null}
        </div>
      </Card>

      {/* 1. AI might flag an area */}
      <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
        <At x={1355} y={440} style={{width: 880}}>
          <Spoken phrase="AI might flag an area on a scan for closer review" size={74} align="left" highlight={[3]} />
        </At>
      </div>

      {/* 2. assistive AI */}
      <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
        <At x={1355} y={262} style={enter(t, T.assistive, {dy: -30, s: 0.9})}>
          <div style={{padding: '8px 44px 12px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 36, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 78, letterSpacing: -1, whiteSpace: 'nowrap'}}>Assistive AI</div>
        </At>
        <Card x={900} y={380} w={260} h={250} style={enter(t, T.helps - 0.2, {dx: -60, s: 0.9})}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14}}>
            <RobotIcon size={110} stroke={2} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 44}}>AI</div>
          </div>
        </Card>
        <At x={1260} y={505} opacity={arrow} style={{transform: `scaleX(${0.4 + 0.6 * arrow})`}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <ArrowIcon size={110} stroke={3.4} />
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, marginTop: -6}}>helps</div>
          </div>
        </At>
        <Card x={1370} y={380} w={440} h={250} style={enter(t, T.pro - 0.05, {dx: 70, s: 0.9})}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 24, padding: '0 34px'}}>
            <div style={{position: 'relative', width: 130, height: 130, flex: '0 0 130px'}}>
              <div style={{width: 130, height: 130, borderRadius: '50%', background: C.mintSoft, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
                <PersonIcon size={84} stroke={2.1} />
              </div>
              <div style={{position: 'absolute', right: -14, bottom: -8, width: 56, height: 56, borderRadius: 16, background: C.white, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, proOn * 2)}}>
                <MedIcon size={38} stroke={2.6} />
              </div>
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34, lineHeight: 1.12}}>trained professional</div>
          </div>
        </Card>
        <At x={1160} y={740} opacity={Math.min(1, notice * 2)} scale={Math.min(1.05, notice)}>
          <Sticker size={44} bg={C.white}>
            <EyeIcon size={46} stroke={2.4} />
            notice
          </Sticker>
        </At>
        <At x={1560} y={740} opacity={Math.min(1, process * 2)} scale={Math.min(1.05, process)}>
          <Sticker size={44} bg={C.white}>
            <GearIcon size={46} stroke={2.4} />
            process
          </Sticker>
        </At>
      </div>

      {/* 3. the clinician evaluates and decides */}
      <div style={{position: 'absolute', inset: 0, opacity: p3, display: p3 > 0.001 ? 'block' : 'none'}}>
        <Card x={900} y={265} w={930} h={480} style={enter(t, T.clin - 0.05, {dx: 90, s: 0.94})}>
          <div style={{height: 100, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 20, padding: '0 30px', fontFamily: FONT_UI, fontWeight: 800, fontSize: 50}}>
            <MedIcon size={58} stroke={2.4} />
            Clinician
          </div>
          <div style={{position: 'absolute', left: 36, top: 150, width: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
            <div style={{width: 190, height: 190, borderRadius: '50%', background: C.mint, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <PersonIcon size={124} stroke={2} />
            </div>
          </div>
          <div style={{position: 'absolute', left: 290, right: 34, top: 138, display: 'flex', flexDirection: 'column', gap: 26}}>
            {[
              {label: 'evaluates the result', icon: <SearchIcon size={54} stroke={2.5} />, v: rowA, tick: tickA},
              {label: 'makes the medical decision', icon: <MedIcon size={54} stroke={2.5} />, v: rowB, tick: tickB},
            ].map((r) => (
              <div key={r.label} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '0 24px', height: 130, borderRadius: 30, border: `5px solid ${C.ink}`, background: r.tick > 0.2 ? C.mintSoft : C.white, boxShadow: `8px 8px 0 ${r.tick > 0.2 ? C.mint : C.grayLight}`, opacity: Math.min(1, r.v * 2), transform: `translateX(${(1 - Math.min(1, r.v)) * 70}px)`}}>
                {r.icon}
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, lineHeight: 1.12, flex: 1}}>{r.label}</div>
                <div style={{width: 62, height: 62, borderRadius: '50%', background: C.mint, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', opacity: Math.min(1, r.tick * 2), transform: `scale(${Math.min(1.1, r.tick)})`}}>
                  <CheckIcon size={38} stroke={4.6} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 4. an AI flag is not a diagnosis by itself */}
      <div style={{position: 'absolute', inset: 0, opacity: p4, display: p4 > 0.001 ? 'block' : 'none'}}>
        <Card x={880} y={270} w={400} h={330} style={enter(t, T.notDiag, {dx: 70, s: 0.92})}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16}}>
            <div style={{width: 130, height: 130, borderRadius: '50%', background: C.coralSoft, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <FlagIcon size={80} stroke={2.2} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 50}}>AI flag</div>
          </div>
        </Card>
        <At x={1355} y={435} opacity={Math.min(1, noPop * 2)} scale={Math.min(1.1, noPop)}>
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 150, lineHeight: 1}}>≠</div>
        </At>
        <Card x={1430} y={270} w={400} h={330} style={enter(t, T.diag, {dx: 70, s: 0.92})}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16}}>
            <div style={{width: 130, height: 130, borderRadius: '50%', background: C.mintSoft, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
              <MedIcon size={80} stroke={2.2} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 50}}>diagnosis</div>
          </div>
        </Card>
        <At x={1355} y={720} opacity={Math.min(1, pop(t, T.itself, 11, 230) * 2)} scale={Math.min(1.05, pop(t, T.itself, 11, 230))}>
          <Sticker size={52} bg={C.mint}>by itself</Sticker>
        </At>
      </div>
    </div>
  );
};
