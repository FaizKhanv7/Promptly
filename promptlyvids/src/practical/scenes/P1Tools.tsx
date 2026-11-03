import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, GearIcon, PencilIcon, PersonIcon, RobotIcon, Scene, SearchIcon, SparkIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueEnd, cueWord} from '../cues';
import {BulbIcon, CapIcon, ChatIcon, CodeIcon, PaletteIcon} from '../icons';
import {Spoken} from '../ui';

const PHRASE = 'can help you write research design code and study';
const T = {
  write: cueWord(PHRASE, 3),
  research: cueWord(PHRASE, 4),
  design: cueWord(PHRASE, 5),
  code: cueWord(PHRASE, 6),
  study: cueWord(PHRASE, 8),
  chatbot: cue('A chatbot might explain'),
  concept: cueWord('explain a difficult concept', 3),
  studyTool: cue('A study tool might turn'),
  notes: cue('your notes'),
  practice: cue('practice questions'),
  assistants: cue('these tools are assistants'),
  notShortcuts: cue('not shortcuts'),
  learning: cue('around learning'),
  learningEnd: cueEnd('around learning'),
};
const B = {
  chat: T.chatbot - 0.1,
  study: T.studyTool - 0.1,
  assist: T.assistants - 0.1,
};
const OV = 0.3;

const TOOLS = [
  {label: 'Write', icon: <PencilIcon size={64} stroke={2.2} />, bg: '#FFF1CF', at: T.write},
  {label: 'Research', icon: <SearchIcon size={64} stroke={2.2} />, bg: '#E6F0FF', at: T.research},
  {label: 'Design', icon: <PaletteIcon size={64} stroke={2.2} />, bg: '#FFE3F1', at: T.design},
  {label: 'Code', icon: <CodeIcon size={64} stroke={2.2} />, bg: C.mintSoft, at: T.code},
  {label: 'Study', icon: <CapIcon size={64} stroke={2.2} />, bg: '#EAE1FF', at: T.study},
];
const TILE_W = 336;
const TILE_H = 128;
const TILE_GAP = 22;
const ROW_X = (1920 - (5 * TILE_W + 4 * TILE_GAP)) / 2;
const ROW_Y_TOP = 140;
const ROW_Y_START = 600;

/* ---------------- tool tiles: empty slots that fill on the spoken word, then dock to the top ---------------- */

const ToolRow: React.FC = () => {
  const t = useT();
  const dock = prog(t, B.chat, 0.7, easeInOut);
  const y = ROW_Y_START + (ROW_Y_TOP - ROW_Y_START) * dock;
  const slots = prog(t, 0.2, 0.5);
  return (
    <div style={{position: 'absolute', left: 0, top: y, width: 1920, height: TILE_H, opacity: slots}}>
      {TOOLS.map((tool, i) => {
        const v = pop(t, tool.at - 0.04, 12, 200);
        const filled = t >= tool.at - 0.04;
        return (
          <div key={tool.label} style={{position: 'absolute', left: ROW_X + i * (TILE_W + TILE_GAP), top: 0, width: TILE_W, height: TILE_H}}>
            {/* empty slot until its word is spoken */}
            {!filled ? (
              <svg width={TILE_W} height={TILE_H} style={{position: 'absolute', left: 0, top: 0}}>
                <rect x={3} y={3} width={TILE_W - 6} height={TILE_H - 6} rx={30} fill="none" stroke={C.gray} strokeWidth={4} strokeDasharray="14 11" strokeDashoffset={-t * 40} />
              </svg>
            ) : (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 30,
                  border: `5px solid ${C.ink}`,
                  background: C.white,
                  boxShadow: `9px 9px 0 ${C.mint}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '0 20px',
                  fontFamily: FONT_UI,
                  fontWeight: 800,
                  fontSize: 38,
                  whiteSpace: 'nowrap',
                  opacity: Math.min(1, v * 2),
                  transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.8 + 0.2 * Math.min(1.06, v)}) rotate(${(1 - Math.min(1, v)) * -6}deg)`,
                }}
              >
                <div style={{width: 80, height: 80, flex: '0 0 80px', borderRadius: 22, border: `4px solid ${C.ink}`, background: tool.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {tool.icon}
                </div>
                {tool.label}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const Headline: React.FC = () => {
  const t = useT();
  const out = map(t, B.chat - 0.15, B.chat + 0.25, 0, 1, easeInOut);
  if (out >= 1) return null;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out, transform: `translateY(${-out * 50}px)`}}>
      <At x={960} y={290} style={{width: 1600}}>
        <Spoken phrase="AI tools can help you" size={130} highlight={[1]} />
      </At>
      <At x={960} y={440} style={{width: 1600}}>
        <Spoken phrase="write research design code and study" shown={['write,', 'research,', 'design,', 'code,', 'and', 'study.']} size={74} color={C.inkSoft} font="ui" weight={700} />
      </At>
    </div>
  );
};

/* ----------------------------------------- chatbot ----------------------------------------- */

const EXPLAIN = 'Gravity is the force that pulls objects with mass toward each other. That is why things fall to the ground.';

const ChatBeat: React.FC = () => {
  const t = useT();
  const typed = Math.floor(Math.max(0, t - (T.chatbot + 0.55)) * 40);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={130} y={330} w={1060} h={500} style={enter(t, T.chatbot - 0.05, {dx: -120})}>
        <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <ChatIcon size={50} stroke={2.4} />
          Chatbot
        </div>
        <div style={{padding: '28px 34px', fontFamily: FONT_UI, display: 'flex', flexDirection: 'column', gap: 24}}>
          <div style={{alignSelf: 'flex-end', background: C.ink, color: C.white, borderRadius: '28px 28px 6px 28px', padding: '12px 28px', fontWeight: 700, fontSize: 38, ...enter(t, T.chatbot + 0.1, {dx: 50})}}>
            Explain gravity to me, simply.
          </div>
          <div style={{alignSelf: 'flex-start', maxWidth: 900, minHeight: 190, background: C.white, border: `5px solid ${C.ink}`, borderRadius: '28px 28px 28px 6px', padding: '16px 28px', fontWeight: 600, fontSize: 40, lineHeight: 1.3, ...enter(t, T.chatbot + 0.5, {dx: -50, s: 0.92})}}>
            {EXPLAIN.slice(0, typed)}
            {typed < EXPLAIN.length ? <span style={{opacity: Math.floor(t * 3) % 2 ? 0 : 1}}>▌</span> : null}
          </div>
        </div>
      </Card>
      {/* a hard concept becomes a clear one */}
      {(() => {
        const k = prog(t, T.concept, 0.6, easeInOut);
        return (
          <>
            <At x={1560} y={470} style={enter(t, T.chatbot + 0.2, {dy: 40})}>
              <div style={{width: 300, height: 300, borderRadius: '50%', border: `7px solid ${C.ink}`, background: k > 0.5 ? C.mint : C.white, boxShadow: `12px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${(1 - k) * Math.sin(t * 5) * 4}deg)`}}>
                {k > 0.5 ? <BulbIcon size={170} stroke={2} /> : <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 190, lineHeight: 1}}>?</div>}
              </div>
            </At>
            <At x={1560} y={715} style={enter(t, T.chatbot + 0.35, {dy: 30})}>
              <Sticker size={38} bg={k > 0.5 ? C.mint : C.white}>
                {k > 0.5 ? 'clear explanation' : 'difficult concept'}
              </Sticker>
            </At>
          </>
        );
      })()}
    </div>
  );
};

/* ------------------------------ notes → practice questions ------------------------------ */

const NOTES = ['Chloroplast: where photosynthesis happens', 'Chlorophyll: absorbs sunlight', 'Stomata: let gases in and out'];
const QUESTIONS = ['Where does photosynthesis happen?', 'What does chlorophyll absorb?', 'What do stomata do?'];

const StudyBeat: React.FC = () => {
  const t = useT();
  const spin = (t - T.studyTool) * 180;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Card x={110} y={330} w={620} h={500} style={enter(t, T.studyTool - 0.05, {dx: -120})}>
        <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: '#FFF1CF', display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 40, fontFamily: FONT_UI}}>
          <PencilIcon size={50} stroke={2.4} />
          Your notes
        </div>
        <div style={{padding: '26px 30px', display: 'flex', flexDirection: 'column', gap: 22, fontFamily: FONT_UI, fontWeight: 700, fontSize: 36, lineHeight: 1.18}}>
          {NOTES.map((n, i) => (
            <div key={n} style={{display: 'flex', gap: 14, ...enter(t, T.notes + i * 0.16, {dx: -40, s: 0.94})}}>
              <span style={{color: C.mintDeep}}>●</span>
              {n}
            </div>
          ))}
        </div>
      </Card>

      {/* the study tool in the middle */}
      <At x={875} y={580} style={enter(t, T.notes + 0.2, {s: 0.5})}>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
          <div style={{width: 150, height: 150, borderRadius: 40, border: `6px solid ${C.ink}`, background: C.mint, boxShadow: `9px 9px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <SparkIcon size={100} stroke={2.2} style={{transform: `scale(${1 + 0.12 * Math.sin(spin / 28)}) rotate(${Math.sin(spin / 40) * 8}deg)`}} />
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
            <ArrowIcon size={72} stroke={3} />
          </div>
        </div>
      </At>
      <At x={875} y={760} style={enter(t, T.studyTool + 0.2, {dy: 30})}>
        <Sticker size={32} bg={C.white}>study tool</Sticker>
      </At>

      {QUESTIONS.map((q, i) => (
        <div
          key={q}
          style={{
            position: 'absolute',
            left: 1010,
            top: 330 + i * 168,
            width: 800,
            height: 146,
            borderRadius: 30,
            border: `5px solid ${C.ink}`,
            background: C.white,
            boxShadow: `9px 9px 0 ${C.mint}`,
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '0 28px',
            fontFamily: FONT_UI,
            fontWeight: 800,
            fontSize: 38,
            lineHeight: 1.12,
            ...enter(t, T.practice + i * 0.2 - 0.1, {dx: 100}),
          }}
        >
          <div style={{width: 70, height: 70, flex: '0 0 70px', borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_DISPLAY, fontSize: 40}}>
            Q{i + 1}
          </div>
          {q}
        </div>
      ))}
    </div>
  );
};

/* -------------------------------- assistant, not a shortcut -------------------------------- */

const AssistBeat: React.FC = () => {
  const t = useT();
  const goal = pop(t, T.learning - 0.1, 12, 170);
  const walk = prog(t, T.assistants + 0.3, Math.max(1.2, T.learningEnd - T.assistants - 0.3), easeInOut);
  const short = prog(t, T.notShortcuts, 0.5);
  const cross = pop(t, T.notShortcuts + 0.45, 10, 240);
  // winding road
  const road = 'M 330 640 C 560 520, 760 780, 960 660 S 1340 540, 1560 650';
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <svg width={1920} height={900} style={{position: 'absolute', left: 0, top: 0}}>
        <path d="M 330 640 C 560 520, 760 780, 960 660 S 1340 540, 1560 650" fill="none" stroke={C.ink} strokeWidth={20} strokeLinecap="round" opacity={0.12} />
        <path d={road} fill="none" stroke={C.mintDeep} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, walk * 1.05)} />
        {/* the tempting shortcut: a straight dashed line that skips the road */}
        <path d="M 330 600 Q 960 330 1560 610" fill="none" stroke={C.coral} strokeWidth={9} strokeLinecap="round" strokeDasharray="4 22" pathLength={1} style={{strokeDashoffset: 0}} opacity={short} />
      </svg>

      <At x={330} y={640} style={enter(t, T.assistants - 0.1, {s: 0.5})}>
        <div style={{padding: '12px 30px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 38, whiteSpace: 'nowrap'}}>Question</div>
      </At>
      <At x={1560} y={650} scale={0.5 + 0.5 * Math.min(1.08, goal)} opacity={Math.min(1, goal * 2)}>
        <div style={{padding: '14px 34px', borderRadius: 999, border: `5px solid ${C.ink}`, background: C.mint, boxShadow: `8px 8px 0 ${C.ink}`, fontFamily: FONT_UI, fontWeight: 800, fontSize: 42, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 12}}>
          <CapIcon size={46} stroke={2.4} /> Learning
        </div>
      </At>

      {/* learner walking the road, with an assistant beside them */}
      {(() => {
        const px = 330 + (1560 - 330) * walk;
        const py = 640 + Math.sin(walk * Math.PI * 2.2) * -60 + 10;
        return (
          <>
            <At x={px} y={py - 30} opacity={Math.min(1, pop(t, T.assistants, 12, 200) * 2)}>
              <div style={{width: 96, height: 96, borderRadius: '50%', border: `5px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <PersonIcon size={64} stroke={2.4} />
              </div>
            </At>
            <At x={px + 84} y={py - 62} opacity={Math.min(1, pop(t, T.assistants + 0.1, 12, 200) * 2)}>
              <div style={{width: 82, height: 82, borderRadius: 24, border: `5px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <RobotIcon size={54} stroke={2.4} />
              </div>
            </At>
          </>
        );
      })()}
      <At x={600} y={296} style={enter(t, T.assistants + 0.35, {dy: 30})}>
        <Sticker size={40} bg={C.mint}>
          <RobotIcon size={40} stroke={2.4} />
          an assistant walks with you
        </Sticker>
      </At>

      {/* shortcut label, crossed out */}
      <At x={1180} y={316} opacity={short}>
        <Sticker size={40} bg={C.coralSoft}>shortcut</Sticker>
      </At>
      {cross > 0.02 ? (
        <At x={960} y={440} scale={Math.min(1.1, cross)}>
          <div style={{width: 120, height: 120, borderRadius: '50%', background: C.coral, border: `7px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <XIcon size={78} color={C.white} stroke={3.8} />
          </div>
        </At>
      ) : null}
    </div>
  );
};

export const P1Tools: React.FC = () => (
  <div style={{position: 'absolute', inset: 0}}>
    <Headline />
    <ToolRow />
    <Scene from={B.chat} to={B.study + OV}>
      <ChatBeat />
    </Scene>
    <Scene from={B.study} to={B.assist + OV}>
      <StudyBeat />
    </Scene>
    <Scene from={B.assist} to={cue('Before you use one') - 0.12 + OV}>
      <AssistBeat />
    </Scene>
  </div>
);
