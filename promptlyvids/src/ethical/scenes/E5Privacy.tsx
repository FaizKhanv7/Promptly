import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, DocIcon, GearIcon, PersonIcon, RobotIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {CloudIcon, EyeIcon, LockIcon, UsersIcon} from '../icons';
import {Lines, Spoken} from '../ui';

const T = {
  next: cue('Next, think about data privacy'),
  what: cue('What happens to the information'),
  type: cue('you type into an AI tool'),
  depends: cue('The answer depends on'),
  tool: cueWord('depends on the tool', 3),
  settings: cue('and its settings'),
  before: cue('Before entering private schoolwork'),
  schoolwork: cue('private schoolwork'),
  personal: cue('personal details'),
  someone: cue('information about someone else'),
  check: cue('check how the tool'),
  stores: cue('stores and uses'),
  uses: cue('and uses that data'),
  doubt: cue('When in doubt'),
  leave: cue('leave sensitive details out'),
};

const phase = (t: number, a: number, b: number) => Math.min(prog(t, a, 0.3), 1 - prog(t, b - 0.1, 0.3));

const Toggle: React.FC<{on: boolean; size?: number}> = ({on, size = 1}) => (
  <div style={{width: 92 * size, height: 50 * size, borderRadius: 999, border: `5px solid ${C.ink}`, background: on ? C.mint : C.grayLight, position: 'relative', boxSizing: 'border-box', flex: '0 0 auto'}}>
    <div style={{position: 'absolute', top: 4 * size, left: on ? 46 * size : 4 * size, width: 32 * size, height: 32 * size, borderRadius: '50%', background: C.white, border: `4px solid ${C.ink}`, boxSizing: 'border-box'}} />
  </div>
);

type Item = {label: string; icon: React.ReactNode; at: number; out: number};
const ITEMS: Item[] = [
  {label: 'my private essay draft', icon: <DocIcon size={40} stroke={2.4} />, at: T.schoolwork, out: cueWord('leave sensitive details out', 1)},
  {label: 'my full name and address', icon: <PersonIcon size={40} stroke={2.4} />, at: T.personal, out: cueWord('leave sensitive details out', 2)},
  {label: 'a friend’s private story', icon: <UsersIcon size={40} stroke={2.4} />, at: T.someone, out: cueWord('leave sensitive details out', 3)},
];

const Row: React.FC<{item: Item}> = ({item}) => {
  const t = useT();
  const flagged = t >= item.at;
  const outOn = t >= item.out;
  const v = pop(t, item.at, 12, 220);
  return (
    <div
      style={{
        position: 'relative',
        height: 98,
        borderRadius: 26,
        border: `5px ${flagged ? 'solid' : 'dashed'} ${flagged ? (outOn ? C.gray : C.coral) : C.gray}`,
        background: outOn ? C.grayLight : flagged ? C.coralSoft : C.white,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '0 22px',
        boxSizing: 'border-box',
        transform: flagged ? `scale(${0.96 + 0.04 * Math.min(1.1, v)})` : 'none',
      }}
    >
      {flagged ? (
        <>
          <div style={{width: 62, height: 62, flex: '0 0 62px', borderRadius: 18, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: outOn ? 0.45 : 1}}>{item.icon}</div>
          <div style={{flex: 1, fontFamily: FONT_UI, fontWeight: 800, fontSize: 36, color: outOn ? C.gray : C.ink, textDecoration: outOn ? 'line-through' : 'none', textDecorationThickness: 4, whiteSpace: 'nowrap'}}>{item.label}</div>
          <Toggle on={!outOn} />
        </>
      ) : (
        <div style={{flex: 1}}>
          <Lines w={[78]} t={t} h={18} color={C.grayLight} />
        </div>
      )}
    </div>
  );
};

export const E5Privacy: React.FC = () => {
  const t = useT();
  const r1 = phase(t, T.what - 0.05, T.depends);
  const r2 = phase(t, T.depends, T.before);
  const r3 = phase(t, T.before, T.doubt);
  const r4 = prog(t, T.doubt, 0.3);
  const sendOn = t >= T.leave + 1.1;
  const stored = pop(t, T.stores, 12, 210);
  const used = pop(t, T.uses, 12, 210);
  const tool = pop(t, T.tool - 0.05, 12, 210);
  const sets = pop(t, T.settings - 0.05, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* heading: the term */}
      <At x={470} y={206} style={enter(t, T.next - 0.05, {dy: -30, s: 0.9})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '10px 36px 10px 20px', background: C.mint, border: `6px solid ${C.ink}`, borderRadius: 34, boxShadow: `10px 10px 0 ${C.ink}`, whiteSpace: 'nowrap'}}>
          <LockIcon size={76} stroke={2.3} />
          <span style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 78, letterSpacing: -1, lineHeight: 1.06}}>Data privacy</span>
        </div>
      </At>

      {/* LEFT: what the student is about to type */}
      <Card x={70} y={300} w={780} h={540} style={enter(t, T.next + 0.3, {dx: -90})}>
        <div style={{height: 76, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 16, padding: '0 26px', fontWeight: 800, fontSize: 36, fontFamily: FONT_UI}}>
          <RobotIcon size={46} stroke={2.4} />
          AI tool
          <div style={{marginLeft: 'auto', fontSize: 28, color: C.inkSoft, fontWeight: 700}}>message to send</div>
        </div>
        <div style={{padding: '26px 28px 0', display: 'flex', flexDirection: 'column', gap: 18}}>
          {ITEMS.map((it) => (
            <Row key={it.label} item={it} />
          ))}
        </div>
        <div style={{position: 'absolute', right: 28, bottom: 22, display: 'flex', alignItems: 'center', gap: 16}}>
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, color: C.inkSoft, opacity: sendOn ? 1 : 0}}>nothing sensitive left</div>
          <div style={{padding: '10px 34px', borderRadius: 999, border: `5px solid ${C.ink}`, background: sendOn ? C.mint : C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 34}}>Send</div>
        </div>
      </Card>

      {/* the message travels toward the unknown */}
      <At x={900} y={570} opacity={Math.min(1, pop(t, T.what, 12, 200) * 2)}>
        <ArrowIcon size={70} stroke={3.4} />
      </At>

      {/* RIGHT: where it goes / what it depends on / what to check / what to leave out */}
      <Card x={950} y={300} w={910} h={540} style={enter(t, T.what - 0.05, {dx: 90})}>
        {/* 1. where does it go? */}
        <div style={{position: 'absolute', inset: 0, opacity: r1, display: r1 > 0.001 ? 'block' : 'none'}}>
          <At x={455} y={236}>
            <div style={{position: 'relative', width: 400, height: 300}}>
              <CloudIcon size={400} stroke={1.2} style={{position: 'absolute', left: 0, top: -50}} />
              <div style={{position: 'absolute', left: 0, right: 0, top: 36, textAlign: 'center', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 190}}>?</div>
            </div>
          </At>
          <At x={455} y={466} style={enter(t, T.type, {dy: 30})}>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 52, whiteSpace: 'nowrap'}}>Where does it go?</div>
          </At>
        </div>

        {/* 2. depends on the tool and its settings */}
        <div style={{position: 'absolute', inset: 0, opacity: r2, display: r2 > 0.001 ? 'block' : 'none'}}>
          <div style={{position: 'absolute', left: 30, top: 24, display: 'flex', gap: 20}}>
            <div style={{opacity: Math.min(1, tool * 2), transform: `scale(${Math.min(1.05, tool)})`}}>
              <Sticker size={36} bg={C.mint}>the tool</Sticker>
            </div>
            <div style={{opacity: Math.min(1, sets * 2), transform: `scale(${Math.min(1.05, sets)})`}}>
              <Sticker size={36} bg={C.white}>
                <GearIcon size={38} stroke={2.4} />
                its settings
              </Sticker>
            </div>
          </div>
          <div style={{position: 'absolute', left: 30, right: 30, top: 118, display: 'flex', gap: 30}}>
            {[
              {name: 'Tool A', on: [true, false, true]},
              {name: 'Tool B', on: [false, false, true]},
            ].map((p, k) => {
              const v = pop(t, T.depends + 0.2 + k * 0.3, 12, 200);
              return (
                <div key={p.name} style={{flex: 1, border: `5px solid ${C.ink}`, borderRadius: 28, padding: '20px 24px', background: C.white, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px)`}}>
                  <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, marginBottom: 22}}>{p.name}</div>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
                    {p.on.map((on, i) => (
                      <div key={i} style={{display: 'flex', alignItems: 'center', gap: 20}}>
                        <div style={{flex: 1, height: 18, borderRadius: 9, background: C.grayLight}} />
                        <Toggle on={on} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. check how it stores and uses your data */}
        <div style={{position: 'absolute', inset: 0, opacity: r3, display: r3 > 0.001 ? 'block' : 'none'}}>
          <div style={{position: 'absolute', left: 36, top: 26, display: 'flex', alignItems: 'center', gap: 18, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 64}}>
            <EyeIcon size={72} stroke={2.2} />
            Check first
          </div>
          <div style={{position: 'absolute', left: 36, right: 36, top: 150, display: 'flex', flexDirection: 'column', gap: 30}}>
            {[
              {label: 'How it stores your data', v: stored, icon: <CloudIcon size={64} stroke={2.2} />},
              {label: 'How it uses your data', v: used, icon: <GearIcon size={64} stroke={2.2} />},
            ].map((r) => (
              <div key={r.label} style={{display: 'flex', alignItems: 'center', gap: 24, padding: '18px 26px', borderRadius: 30, border: `5px solid ${C.ink}`, background: r.v > 0.05 ? C.mintSoft : C.white, opacity: Math.min(1, 0.25 + r.v), transform: `scale(${0.97 + 0.03 * Math.min(1.1, r.v)})`}}>
                <div style={{width: 96, height: 96, flex: '0 0 96px', borderRadius: 28, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{r.icon}</div>
                <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 50}}>{r.label}</div>
                <div style={{marginLeft: 'auto', opacity: Math.min(1, r.v * 2), transform: `scale(${Math.min(1.1, r.v)})`}}>
                  <CheckIcon size={64} stroke={4.2} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. when in doubt, leave it out */}
        <div style={{position: 'absolute', inset: 0, opacity: r4, display: r4 > 0.001 ? 'block' : 'none'}}>
          <div style={{position: 'absolute', left: 30, right: 30, top: 44, display: 'flex', justifyContent: 'center'}}>
            <Spoken phrase="When in doubt" shown={['When', 'in', 'doubt,']} size={78} font="ui" weight={700} />
          </div>
          <div style={{position: 'absolute', left: 30, right: 30, top: 160, display: 'flex', justifyContent: 'center'}}>
            <Spoken phrase="leave sensitive details out" shown={['leave', 'sensitive', 'details', 'out.']} size={84} highlight={[1, 2]} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 404, display: 'flex', justifyContent: 'center', gap: 28}}>
            {ITEMS.map((it, k) => {
              const v = pop(t, it.out, 12, 220);
              return (
                <div key={it.label} style={{width: 88, height: 88, borderRadius: '50%', border: `6px solid ${C.ink}`, background: C.coralSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, v * 2), transform: `scale(${Math.min(1.08, v)})`}}>
                  <XIcon size={56} stroke={4.5} />
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
};
