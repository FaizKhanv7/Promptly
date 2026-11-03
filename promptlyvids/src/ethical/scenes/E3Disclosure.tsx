import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, DocIcon, RobotIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {ClipboardIcon, NoteIcon, QuoteIcon} from '../icons';
import {Lines, Paper, Spoken, Typed} from '../ui';

const QUOTE = 'I used an AI tool to suggest questions for revising my draft';
const T = {
  when: cue('When AI use is allowed'),
  disclosure: cue('disclosure means'),
  how: cueWord('how you used it', 0),
  usedIt: cueWord('how you used it', 2),
  example: cue('For example'),
  quote: cue(QUOTE),
  teacher: cue('Your teacher may want'),
  format: cueWord('a particular format', 2),
  follow: cue('so follow their instructions'),
  mla: cue('The MLA also offers'),
  guidance: cue('guidance for acknowledging'),
  ack: cue('acknowledging and citing'),
  citing: cueWord('acknowledging and citing', 2),
  gen: cueWord('acknowledging and citing generative AI', 3),
};

/** Opacity of a content phase that is on screen from `a` until `b` (the next phase takes over at b). */
const phase = (t: number, a: number, b: number) => Math.min(prog(t, a, 0.3), 1 - prog(t, b - 0.1, 0.3));

const Tile: React.FC<{at: number; label: string; bg: string; children: React.ReactNode}> = ({at, label, bg, children}) => {
  const t = useT();
  const v = pop(t, at, 12, 210);
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 30}px) scale(${0.8 + 0.2 * Math.min(1.06, v)})`}}>
      <div style={{width: 168, height: 168, borderRadius: 40, border: `6px solid ${C.ink}`, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>{label}</div>
    </div>
  );
};

export const E3Disclosure: React.FC = () => {
  const t = useT();
  const p1 = phase(t, T.when - 0.1, T.teacher);
  const p2 = phase(t, T.teacher, T.mla);
  const p3 = prog(t, T.mla, 0.3);
  const arrowA = pop(t, T.how - 0.1, 12, 200);
  const arrowB = pop(t, T.usedIt - 0.1, 12, 200);
  const followed = pop(t, T.follow + 0.15, 11, 220);
  const noteOn = t >= T.example;
  const fmt = pop(t, T.format, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* LEFT: the concept, one card whose content follows the narration */}
      <Card x={70} y={186} w={820} h={640} style={enter(t, T.when - 0.05, {dx: -100})}>
        {/* 1. what disclosure means */}
        <div style={{position: 'absolute', inset: 0, opacity: p1, display: p1 > 0.001 ? 'block' : 'none'}}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 24, display: 'flex', justifyContent: 'center'}}>
            <Spoken phrase="When AI use is allowed" shown={['When', 'AI', 'use', 'is', 'allowed,']} size={46} font="ui" weight={700} color={C.inkSoft} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 88, display: 'flex', justifyContent: 'center'}}>
            <Spoken phrase="disclosure" shown={['Disclosure']} size={128} highlight={[0]} />
          </div>
          <div style={{position: 'absolute', left: 30, right: 30, top: 262, display: 'flex', justifyContent: 'center'}}>
            <Spoken phrase="means explaining how you used it" shown={['means', 'explaining', 'how', 'you', 'used', 'it.']} size={52} font="ui" weight={700} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 388, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14}}>
            <Tile at={T.disclosure + 0.1} label="your work" bg={C.mintSoft}>
              <DocIcon size={104} stroke={2.2} />
            </Tile>
            <div style={{opacity: Math.min(1, arrowA * 2), transform: `scale(${Math.min(1.05, arrowA)})`, marginTop: -44}}>
              <ArrowIcon size={64} stroke={3.2} />
            </div>
            <Tile at={T.how} label="AI helped" bg={C.white}>
              <RobotIcon size={104} stroke={2.2} />
            </Tile>
            <div style={{opacity: Math.min(1, arrowB * 2), transform: `scale(${Math.min(1.05, arrowB)})`, marginTop: -44}}>
              <ArrowIcon size={64} stroke={3.2} />
            </div>
            <Tile at={T.usedIt} label="your note" bg={C.mint}>
              <NoteIcon size={104} stroke={2.2} />
            </Tile>
          </div>
        </div>

        {/* 2. the teacher's format */}
        <div style={{position: 'absolute', inset: 0, opacity: p2, display: p2 > 0.001 ? 'block' : 'none'}}>
          <div style={{position: 'absolute', left: 40, top: 34, display: 'flex', alignItems: 'center', gap: 20}}>
            <div style={{width: 96, height: 96, borderRadius: 28, border: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <ClipboardIcon size={64} stroke={2.2} />
            </div>
            <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 60, lineHeight: 1.04}}>Your teacher’s instructions</div>
          </div>
          <div style={{position: 'absolute', left: 40, right: 40, top: 190, display: 'flex', flexDirection: 'column', gap: 26}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px', borderRadius: 26, border: `5px solid ${C.ink}`, background: fmt > 0.05 ? C.mintSoft : C.white, boxShadow: fmt > 0.05 ? `0 0 0 5px ${C.mint}` : 'none'}}>
              <Sticker size={34} bg={C.mint}>
                format
              </Sticker>
              <div style={{flex: 1}}>
                <Lines w={[92, 64]} t={t} color={C.grayLight} h={18} gap={16} />
              </div>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px', borderRadius: 26, border: `5px solid ${C.grayLight}`, background: C.white}}>
              <div style={{width: 120, height: 18, borderRadius: 9, background: C.grayLight}} />
              <div style={{flex: 1}}>
                <Lines w={[80, 52]} t={t} color={C.grayLight} h={18} gap={16} />
              </div>
            </div>
          </div>
          <At x={410} y={528} opacity={Math.min(1, followed * 2)} scale={Math.min(1.06, followed)}>
            <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '16px 34px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.ink, color: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>
              <CheckIcon size={44} stroke={4} color={C.mint} />
              follow their instructions
            </div>
          </At>
        </div>

        {/* 3. MLA */}
        <div style={{position: 'absolute', inset: 0, opacity: p3, display: p3 > 0.001 ? 'block' : 'none'}}>
          <div style={{position: 'absolute', left: 40, top: 40, display: 'flex', alignItems: 'center', gap: 28}}>
            <div style={{padding: '8px 40px', borderRadius: 30, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `10px 10px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 130, letterSpacing: -2, ...enter(t, T.mla, {s: 0.7})}}>MLA</div>
            <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 44, lineHeight: 1.2, color: C.inkSoft, ...enter(t, T.mla + 0.35, {dx: 40})}}>
              also offers
              <br />
              guidance for
            </div>
          </div>
          <div style={{position: 'absolute', left: 40, right: 40, top: 270, display: 'flex', flexDirection: 'column', gap: 24}}>
            {[
              {at: T.ack, label: 'acknowledging', icon: <NoteIcon size={64} stroke={2.2} />},
              {at: T.citing, label: 'citing', icon: <QuoteIcon size={64} stroke={2.2} />},
            ].map((r) => {
              const v = pop(t, r.at - 0.05, 12, 210);
              return (
                <div key={r.label} style={{display: 'flex', alignItems: 'center', gap: 24, padding: '16px 30px', borderRadius: 30, border: `5px solid ${C.ink}`, background: C.white, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * 60}px)`}}>
                  <div style={{width: 92, height: 92, borderRadius: 26, background: C.mintSoft, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{r.icon}</div>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 56}}>{r.label}</div>
                </div>
              );
            })}
          </div>
          <At x={410} y={560} style={enter(t, T.gen - 0.05, {dy: 24, s: 0.85})}>
            <Sticker size={42} bg={C.white}>
              of generative AI
            </Sticker>
          </At>
        </div>
      </Card>

      {/* RIGHT: the student's actual disclosure, written the way the narrator says it */}
      <Paper x={950} y={176} w={900} h={670} title="Essay" style={enter(t, T.when + 0.05, {dx: 100})}>
        <Lines w={[96, 90, 72, 94, 84, 60]} t={t} color={C.mint} gap={26} h={18} />
        <div
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            bottom: 24,
            height: 232,
            borderRadius: 24,
            border: `5px ${noteOn ? 'solid' : 'dashed'} ${noteOn ? C.ink : C.gray}`,
            background: noteOn ? C.mintSoft : 'transparent',
            padding: '62px 28px 0',
            boxSizing: 'border-box',
          }}
        >
          <div style={{position: 'absolute', left: 22, top: -26, ...enter(t, T.example, {dy: 16, s: 0.8})}}>
            <Sticker size={30} bg={C.mint}>
              <NoteIcon size={32} stroke={2.4} />
              AI-use note
            </Sticker>
          </div>
          {/* the format tab shows up when the teacher's format is mentioned */}
          <div style={{position: 'absolute', right: 22, top: -26, opacity: Math.min(1, fmt * 2), transform: `scale(${Math.min(1.06, fmt)})`}}>
            <Sticker size={30} bg={C.white}>
              match their format
            </Sticker>
          </div>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 44, lineHeight: 1.28}}>
            <Typed phrase={QUOTE} shown={QUOTE.split(' ').map((w, k, a) => (k === a.length - 1 ? 'draft.' : w))} wordStyle={(k) => (k >= 3 && k <= 4 ? {background: C.mint, borderRadius: 8, boxShadow: `0 0 0 3px ${C.mint}`} : {})} />
          </div>
        </div>
      </Paper>
    </div>
  );
};
