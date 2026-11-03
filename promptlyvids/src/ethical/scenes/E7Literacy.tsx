import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, SearchIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {ClipFrame} from '../ClipFrame';
import {LinkIcon, NewsIcon} from '../icons';
import {Typed} from '../ui';

const T = {
  pause: cue('That pause is'),
  inAction: cue('in action'),
  look: cue('Look for the original source'),
  original: cueWord('Look for the original source', 3),
  check: cue('Check whether credible sources'),
  indep: cue('independently confirm the claim'),
  real: cue('A realistic-looking video'),
  itself: cue('by itself'),
  doesnt: cue('doesn’t prove an event happened'),
  event: cueWord('prove an event happened', 2),
};

const Tile: React.FC<{at: number; label: string; bg: string; children: React.ReactNode}> = ({at, label, bg, children}) => {
  const t = useT();
  const v = pop(t, at, 12, 210);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 18, opacity: Math.min(1, v * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.06, v)})`}}>
      <div style={{width: 88, height: 88, borderRadius: 26, border: `5px solid ${C.ink}`, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, lineHeight: 1.1}}>{label}</div>
    </div>
  );
};

export const E7Literacy: React.FC = () => {
  const t = useT();
  const paused = t >= T.pause + 0.1;
  const dash = ((t * 40) % 24);
  const found = pop(t, T.original + 0.2, 12, 220);
  const trace = prog(t, T.look + 0.5, 0.9);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* the suspicious clip (a diagram, not footage) */}
      <Card x={70} y={186} w={620} h={566} style={enter(t, T.pause - 0.1, {dx: -90})}>
        <div style={{padding: '22px 24px 0'}}>
          <ClipFrame w={570} h={330} paused={paused} dim={0} />
          <div style={{marginTop: 22, display: 'flex', alignItems: 'center', gap: 16}}>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40}}>Shocking clip</div>
            <Sticker size={28} bg={C.coralSoft}>
              unverified
            </Sticker>
          </div>
          <div style={{marginTop: 14, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT_UI, fontWeight: 700, fontSize: 30, color: C.inkSoft, opacity: paused ? 1 : 0}}>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <rect x="4" y="3" width="6" height="18" rx="1.6" fill={C.ink} />
              <rect x="14" y="3" width="6" height="18" rx="1.6" fill={C.ink} />
            </svg>
            paused before sharing
          </div>
        </div>
      </Card>

      {/* term banner */}
      <At x={1290} y={222} style={enter(t, T.pause, {dy: -30, s: 0.9})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, whiteSpace: 'nowrap'}}>
          <div style={{padding: '8px 34px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 32, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 72, letterSpacing: -1, lineHeight: 1.06}}>Media literacy</div>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 48, color: C.inkSoft, opacity: prog(t, T.inAction, 0.25)}}>in action</div>
        </div>
      </At>

      {/* 1. original source */}
      <Card x={730} y={296} w={1130} h={216} style={enter(t, T.look - 0.1, {dx: 90})}>
        <div style={{position: 'absolute', left: 28, top: 22}}>
          <Tile at={T.look} label="Find the original source" bg={C.mintSoft}>
            <LinkIcon size={56} stroke={2.4} />
          </Tile>
        </div>
        <div style={{position: 'absolute', left: 28, right: 28, bottom: 16, height: 70, display: 'flex', alignItems: 'center', gap: 16}}>
          <div style={{width: 112, height: 62, borderRadius: 12, border: `4px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 24}}>clip</div>
          <div style={{flex: 1, height: 0, borderTop: `6px dashed ${C.ink}`, transformOrigin: 'left center', transform: `scaleX(${trace})`, backgroundPosition: `${dash}px 0`}} />
          <div style={{opacity: Math.min(1, trace * 2), transform: `translateX(${(1 - trace) * -20}px)`}}>
            <ArrowIcon size={48} stroke={3.4} />
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '8px 22px', borderRadius: 18, border: `4px solid ${C.ink}`, background: C.white, opacity: Math.min(1, found * 2), transform: `scale(${Math.min(1.06, 0.85 + 0.15 * found)})`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 32}}>
            <SearchIcon size={40} stroke={2.6} />
            original source
            <CheckIcon size={40} stroke={4.2} />
          </div>
        </div>
      </Card>

      {/* 2. other reporting */}
      <Card x={730} y={528} w={1130} h={224} style={enter(t, T.check - 0.1, {dx: 90})}>
        <div style={{position: 'absolute', left: 28, right: 28, top: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, lineHeight: 1.12}}>
          <Typed phrase="Check whether credible sources independently confirm the claim" shown={['Check', 'whether', 'credible', 'sources', 'independently', 'confirm', 'the', 'claim']} />
        </div>
        <div style={{position: 'absolute', left: 28, right: 28, bottom: 18, display: 'flex', gap: 24}}>
          {[1, 2, 3].map((n, k) => {
            const v = pop(t, T.indep + k * 0.3, 12, 220);
            const c = pop(t, T.indep + 0.7 + k * 0.3, 11, 230);
            return (
              <div key={n} style={{flex: 1, height: 74, borderRadius: 18, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', opacity: Math.min(1, 0.35 + v), transform: `translateY(${(1 - Math.min(1, v)) * 20}px)`}}>
                <NewsIcon size={42} stroke={2.4} />
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>Source {n}</div>
                <div style={{marginLeft: 'auto', width: 44, height: 44, borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, c * 2), transform: `scale(${Math.min(1.1, c)})`}}>
                  <CheckIcon size={28} stroke={4.4} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. looks real is not proof */}
      <Card x={70} y={778} w={1790} h={88} shadow={null} style={enter(t, T.real - 0.1, {dy: 50, s: 0.95})}>
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '8px 28px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.coralSoft, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, ...enter(t, T.real, {dy: 20})}}>
            a realistic-looking video
          </div>
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 90, lineHeight: 1, opacity: Math.min(1, pop(t, T.doesnt, 10, 240) * 2), transform: `scale(${Math.min(1.15, pop(t, T.doesnt, 10, 240))})`}}>≠</div>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '8px 28px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, ...enter(t, T.event - 0.1, {dy: 20})}}>
            proof it happened
          </div>
        </div>
      </Card>
    </div>
  );
};
