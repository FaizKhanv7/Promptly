import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {enter, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, DocIcon, PencilIcon, PersonIcon, RobotIcon, SearchIcon, Sticker, XIcon} from '../../lib/ui';
import {BulbIcon, CapIcon, ChatIcon, ClipboardIcon} from '../icons';
import {cue, cueWord} from '../cues';
import {Bubble, Lines, Spoken} from '../ui';

const T = {
  assist: cue('AI assistance'),
  gen: cue('and AI-generated work'),
  supports: cue('Assistance supports your thinking'),
  brain: cue('brainstorming'),
  grammar: cue('checking grammar'),
  feedback: cueWord('or getting feedback', 1),
  genLead: cue('AI-generated work lets'),
  produce: cue('produce the work'),
  supposed: cue('you’re supposed to do'),
  before: cue('Before an assignment'),
  rules: cue('check your teacher’s rules'),
  unsure: cue('If you’re unsure'),
  ask: cueWord('unsure ask', 1),
};

const Row: React.FC<{at: number; label: string; bg: string; icon: React.ReactNode}> = ({at, label, bg, icon}) => {
  const t = useT();
  const v = pop(t, at - 0.05, 12, 210);
  if (t < at - 0.05) {
    // waiting slot: it fills in when the narrator says the word
    return (
      <div style={{height: 118, display: 'flex', alignItems: 'center', gap: 24, padding: '0 26px', borderRadius: 30, border: `5px dashed ${C.gray}`, boxSizing: 'border-box', opacity: 0.6}}>
        <div style={{width: 84, height: 84, flex: '0 0 84px', borderRadius: 24, border: `4px dashed ${C.gray}`}} />
        <div style={{width: 300, height: 20, borderRadius: 10, background: C.grayLight}} />
      </div>
    );
  }
  return (
    <div style={{height: 118, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 24, padding: '0 26px', borderRadius: 30, border: `5px solid ${C.ink}`, background: C.white, transform: `scale(${0.94 + 0.06 * Math.min(1.1, v)})`}}>
      <div style={{width: 84, height: 84, flex: '0 0 84px', borderRadius: 24, border: `4px solid ${C.ink}`, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{icon}</div>
      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 50}}>{label}</div>
      <div style={{marginLeft: 'auto'}}>
        <CheckIcon size={50} stroke={4.2} />
      </div>
    </div>
  );
};

const Tile: React.FC<{at: number; label: string; bg: string; children: React.ReactNode}> = ({at, label, bg, children}) => {
  const t = useT();
  const v = pop(t, at, 12, 210);
  if (t < at) {
    return (
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, opacity: 0.55}}>
        <div style={{width: 150, height: 150, borderRadius: 36, border: `6px dashed ${C.gray}`}} />
        <div style={{width: 110, height: 18, borderRadius: 9, background: C.grayLight, marginTop: 6}} />
      </div>
    );
  }
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, transform: `scale(${0.88 + 0.12 * Math.min(1.08, v)})`}}>
      <div style={{width: 150, height: 150, borderRadius: 36, border: `6px solid ${C.ink}`, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
      <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, textAlign: 'center', lineHeight: 1.1}}>{label}</div>
    </div>
  );
};

export const E2Assist: React.FC = () => {
  const t = useT();
  const lead = 1 - prog(t, T.assist - 0.1, 0.25);
  const cards = 1 - prog(t, T.before - 0.2, 0.3);
  const rules = prog(t, T.before - 0.05, 0.35);
  const supports = pop(t, T.supports, 12, 200);
  const arrowA = pop(t, T.genLead + 0.9, 12, 200);
  const arrowB = pop(t, T.produce + 0.1, 12, 200);
  const skipped = pop(t, T.supposed, 11, 210);
  const lens = prog(t, T.rules - 0.1, 0.7);
  const ruled = pop(t, T.rules + 0.75, 11, 230);
  const askV = pop(t, T.ask, 10, 230);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {lead > 0.001 ? (
        <div style={{position: 'absolute', inset: 0, opacity: lead}}>
          <At x={960} y={470} style={{width: 1500}}>
            <Spoken phrase="That’s the difference between" shown={['That’s', 'the', 'difference', 'between']} size={128} highlight={[2]} />
          </At>
        </div>
      ) : null}
      <div style={{position: 'absolute', inset: 0, opacity: cards, display: cards > 0.001 ? 'block' : 'none'}}>
        {/* AI assistance: supports your thinking */}
        <Card x={70} y={170} w={840} h={650} style={enter(t, T.assist - 0.15, {dx: -110})}>
          <div style={{height: 100, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 20, padding: '0 28px', fontWeight: 800, fontSize: 46, fontFamily: FONT_UI}}>
            <div style={{position: 'relative', width: 66, height: 66}}>
              <div style={{width: 66, height: 66, borderRadius: '50%', border: `4px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <PersonIcon size={44} stroke={2.4} />
              </div>
            </div>
            AI assistance
          </div>
          <div style={{padding: '30px 28px 0', display: 'flex', flexDirection: 'column', gap: 20}}>
            <Row at={T.brain} label="Brainstorming" bg={C.mintSoft} icon={<BulbIcon size={52} stroke={2.4} />} />
            <Row at={T.grammar} label="Checking grammar" bg={C.mintSoft} icon={<PencilIcon size={52} stroke={2.4} />} />
            <Row at={T.feedback} label="Getting feedback" bg={C.mintSoft} icon={<ChatIcon size={52} stroke={2.4} />} />
          </div>
          <At x={420} y={584} style={{opacity: Math.min(1, supports * 2), transform: `scale(${Math.min(1.06, supports)})`}}>
            <Sticker size={38} bg={C.mint}>
              supports your thinking
            </Sticker>
          </At>
        </Card>

        {/* AI-generated work: the tool produces the work you're supposed to do */}
        <Card x={1010} y={170} w={840} h={650} style={enter(t, T.gen - 0.15, {dx: 110})}>
          <div style={{height: 100, borderBottom: `5px solid ${C.ink}`, background: C.coralSoft, display: 'flex', alignItems: 'center', gap: 20, padding: '0 28px', fontWeight: 800, fontSize: 46, fontFamily: FONT_UI}}>
            <div style={{width: 66, height: 66, borderRadius: '50%', border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <RobotIcon size={44} stroke={2.4} />
            </div>
            AI-generated work
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20}}>
            <Tile at={T.genLead} label="assignment" bg={C.white}>
              <DocIcon size={86} stroke={2.2} />
            </Tile>
            <div style={{opacity: 0.3 + 0.7 * Math.min(1, arrowA * 2), transform: `scale(${Math.min(1.05, 0.9 + 0.1 * arrowA)})`, marginTop: -40}}>
              <ArrowIcon size={56} stroke={3.4} />
            </div>
            <Tile at={T.genLead + 0.9} label="AI tool" bg={C.white}>
              <RobotIcon size={92} stroke={2.2} />
            </Tile>
            <div style={{opacity: 0.3 + 0.7 * Math.min(1, arrowB * 2), transform: `scale(${Math.min(1.05, 0.9 + 0.1 * arrowB)})`, marginTop: -40}}>
              <ArrowIcon size={56} stroke={3.4} />
            </div>
            <Tile at={T.produce} label="finished work" bg={C.grayLight}>
              <div style={{width: 84}}>
                <Lines w={[100, 90, 100, 70]} t={t} color={C.gray} h={10} gap={12} />
              </div>
            </Tile>
          </div>
          {/* the part that was supposed to be yours */}
          <div style={{position: 'absolute', left: 36, right: 36, bottom: 40, display: 'flex', alignItems: 'center', gap: 22, padding: '18px 26px', borderRadius: 30, border: `5px dashed ${skipped > 0.05 ? C.ink : C.gray}`, background: C.white, opacity: skipped > 0.05 ? Math.min(1, 0.4 + skipped) : 0.45}}>
            <div style={{position: 'relative', width: 92, height: 92, flex: '0 0 92px', borderRadius: '50%', border: `4px dashed ${C.gray}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <PersonIcon size={58} stroke={2.2} color={C.gray} />
              <div style={{position: 'absolute', right: -12, bottom: -12, width: 44, height: 44, borderRadius: '50%', background: C.coral, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <XIcon size={26} stroke={4.4} />
              </div>
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, lineHeight: 1.15}}>
              the work you’re supposed to do
              <div style={{fontWeight: 700, fontSize: 32, color: C.inkSoft}}>done by the tool instead</div>
            </div>
          </div>
        </Card>
      </div>

      {/* check the rules, and ask if you're unsure */}
      <div style={{position: 'absolute', inset: 0, opacity: rules, display: rules > 0.001 ? 'block' : 'none'}}>
        <Card x={90} y={190} w={880} h={620} style={enter(t, T.before - 0.05, {dx: -100})}>
          <div style={{height: 96, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontWeight: 800, fontSize: 44, fontFamily: FONT_UI}}>
            <DocIcon size={52} stroke={2.4} />
            Assignment
          </div>
          <div style={{padding: '30px 34px 0'}}>
            <Lines w={[90, 70]} t={t} h={18} gap={18} />
          </div>
          <div style={{position: 'absolute', left: 34, right: 34, top: 230, display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px', borderRadius: 28, border: `5px solid ${C.ink}`, background: ruled > 0.05 ? C.mintSoft : C.white, boxShadow: ruled > 0.05 ? `0 0 0 6px ${C.mint}` : 'none'}}>
            <div style={{width: 92, height: 92, flex: '0 0 92px', borderRadius: 26, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <ClipboardIcon size={58} stroke={2.3} />
            </div>
            <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, lineHeight: 1.1}}>your teacher’s rules</div>
            <div style={{marginLeft: 'auto', opacity: Math.min(1, ruled * 2), transform: `scale(${Math.min(1.1, ruled)})`}}>
              <CheckIcon size={64} stroke={4.4} />
            </div>
          </div>
          <div style={{position: 'absolute', left: 34, right: 34, top: 400, display: 'flex', flexDirection: 'column', gap: 18}}>
            <Lines w={[84, 62, 76]} t={t} h={18} gap={18} />
          </div>
          {/* magnifier sliding to the rules row */}
          <div style={{position: 'absolute', left: 660 + (1 - lens) * 150, top: 214 + (1 - lens) * 150, opacity: Math.min(1, lens * 3), transform: `rotate(${(1 - lens) * 20}deg)`}}>
            <div style={{width: 110, height: 110, borderRadius: '50%', background: C.white, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `6px 6px 0 ${C.mint}`}}>
              <SearchIcon size={66} stroke={2.6} />
            </div>
          </div>
        </Card>

        <Card x={1010} y={190} w={820} h={620} style={enter(t, T.before + 0.35, {dx: 100})}>
          <div style={{height: 96, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px', fontWeight: 800, fontSize: 44, fontFamily: FONT_UI}}>
            <ChatIcon size={52} stroke={2.4} />
            Not sure?
          </div>
          <div style={{position: 'relative', height: 500}}>
            {t < T.unsure ? <div style={{position: 'absolute', left: 30, top: 30, width: 750, height: 104, borderRadius: 30, border: `5px dashed ${C.gray}`, opacity: 0.55}} /> : null}
            {t < T.ask ? <div style={{position: 'absolute', left: 30, top: 190, width: 750, height: 104, borderRadius: 30, border: `5px dashed ${C.gray}`, opacity: 0.55}} /> : null}
            <Bubble from="user" at={T.unsure} x={30} y={30} w={750} size={36}>
              Is AI okay for this assignment?
            </Bubble>
            <Bubble from="ai" at={T.ask} x={30} y={190} w={750} size={36} icon={<CapIcon size={38} stroke={2.4} />}>
              Good question. Here is what’s allowed.
            </Bubble>
            <At x={400} y={420} opacity={Math.min(1, askV * 2)} scale={Math.min(1.08, askV)}>
              <div style={{padding: '4px 56px', borderRadius: 999, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `8px 8px 0 ${C.ink}`, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 72, lineHeight: 1.2}}>Ask.</div>
            </At>
          </div>
        </Card>
      </div>
    </div>
  );
};
