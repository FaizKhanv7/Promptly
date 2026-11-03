import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {map, pop, prog, useT, easeInOut} from '../lib/anim';
import {cue, cueEnd, cueWord} from '../lib/cues';
import {At, Card, CheckIcon, Display, MailIcon, PlayIcon, SparkIcon, Spoken, Sticker} from '../lib/ui';

const CARD_W = 560;
const CARD_H = 636;
const CARD_Y = 160;
const CARD_X = [60, 680, 1300];

const T = {
  title: 0.1,
  aiWord: cue('AI today'),
  maybe: cue('Maybe'),
  spam: cue('spam,'),
  phone: cue('your phone'),
  nextWord: cue('next word'),
  nextWordEnd: cueEnd('next word'),
  app: cue('an app'),
  recommended: cue('recommended'),
  something: cue('something to watch'),
  toWatch: cue('to watch'),
  qStart: cue('But what is AI'),
  aiQ: cueWord('But what is AI', 3),
  canDo: cue('And what can it actually do'),
};

/* -------------------------------- title lockup ------------------------------- */

const Title: React.FC = () => {
  const t = useT();
  const out = map(t, T.maybe - 0.15, T.maybe + 0.3, 0, 1, easeInOut);
  if (out >= 1) return null;
  const hl = pop(t, T.aiWord, 16, 150);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out, transform: `translateY(${-out * 70}px) scale(${1 - out * 0.06})`}}>
      <At x={960} y={290} scale={pop(t, T.title)}>
        <Sticker size={34} bg={C.white}>
          <span style={{width: 18, height: 18, borderRadius: '50%', background: C.mint, border: `3px solid ${C.ink}`}} />
          PROMPTLY · AI FUNDAMENTALS
        </Sticker>
      </At>
      <At x={960} y={462} scale={0.7 + 0.3 * Math.min(1, pop(t, T.title + 0.12))} opacity={Math.min(1, pop(t, T.title + 0.12) * 2)}>
        <div style={{display: 'flex', alignItems: 'center', gap: 36, whiteSpace: 'nowrap'}}>
          <Display size={206}>What</Display>
          <div
            style={{
              fontFamily: FONT_DISPLAY,
              fontWeight: 800,
              fontSize: 206,
              lineHeight: 1,
              letterSpacing: -3,
              padding: '0 40px',
              background: hl > 0.05 ? C.mint : 'transparent',
              border: hl > 0.05 ? `6px solid ${C.ink}` : '6px solid transparent',
              borderRadius: 60,
              transform: `scale(${0.8 + 0.2 * Math.min(1.1, hl)}) rotate(${(1 - Math.min(1, hl)) * -6}deg)`,
              boxShadow: hl > 0.05 ? `10px 10px 0 ${C.ink}` : 'none',
            }}
          >
            AI
          </div>
        </div>
      </At>
      <At x={960} y={652} scale={0.7 + 0.3 * Math.min(1, pop(t, T.title + 0.3))} opacity={Math.min(1, pop(t, T.title + 0.3) * 2)}>
        <Display size={206} style={{whiteSpace: 'nowrap'}}>actually is.</Display>
      </At>
    </div>
  );
};

/* ----------------------------------- cards ----------------------------------- */

const CardHeader: React.FC<{title: string; icon: React.ReactNode}> = ({title, icon}) => (
  <div
    style={{
      height: 92,
      borderBottom: `5px solid ${C.ink}`,
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      padding: '0 26px',
      background: C.mintSoft,
      fontWeight: 800,
      fontSize: 40,
      color: C.ink,
    }}
  >
    {icon}
    {title}
  </div>
);

const AiBadge: React.FC<{at: number; label: string}> = ({at, label}) => {
  const t = useT();
  const v = pop(t, at, 12, 200);
  return (
    <div style={{position: 'absolute', right: 20, top: 16, transform: `scale(${v}) rotate(${(1 - v) * 14 + 3}deg)`, transformOrigin: 'center'}}>
      <Sticker size={26} bg={C.mint}>
        <SparkIcon size={26} stroke={2.6} />
        {label}
      </Sticker>
    </div>
  );
};

const slideIn = (t: number, at: number) => {
  const v = prog(t, at, 0.55);
  return {opacity: Math.min(1, v * 1.8), transform: `translateY(${(1 - v) * 90}px) scale(${0.94 + 0.06 * v})`};
};

const rowsData = [
  {n: 'Maya', s: 'Lab notes for Friday', c: C.mintSoft, spam: false},
  {n: 'Shipping', s: 'Your order is on its way', c: '#EAF0FF', spam: false},
  {n: 'WIN $$$ NOW', s: 'Claim your free prize!!!', c: C.coralSoft, spam: true},
  {n: 'Mr. Lee', s: 'Schedule update', c: '#FFF3D6', spam: false},
];

const InboxCard: React.FC = () => {
  const t = useT();
  const ROW_H = 108;
  const moved = prog(t, T.spam + 0.5, 0.55, easeInOut);
  const stamp = pop(t, T.spam, 11, 220);
  const folderCount = t > T.spam + 0.85 ? 1 : 0;
  return (
    <Card x={CARD_X[0]} y={CARD_Y} w={CARD_W} h={CARD_H} style={slideIn(useT(), T.maybe)}>
      <CardHeader title="Inbox" icon={<MailIcon size={52} stroke={2.4} />} />
      <AiBadge at={T.spam + 0.25} label="AI at work" />
      <div style={{position: 'relative', padding: '8px 22px'}}>
        {rowsData.map((r, i) => {
          const enter = pop(t, T.maybe + 0.2 + i * 0.12);
          // rows below the spam row slide up once the spam row has left
          const shift = i > 2 ? -ROW_H * moved : 0;
          const slideOut = r.spam ? moved : 0;
          return (
            <div
              key={r.n}
              style={{
                position: 'absolute',
                left: 22,
                right: 22,
                top: 12 + i * ROW_H + shift,
                height: ROW_H - 12,
                borderRadius: 22,
                border: `4px solid ${C.ink}`,
                background: r.spam && stamp > 0.2 ? C.coralSoft : C.white,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '0 18px',
                opacity: Math.min(1, enter * 1.6) * (1 - slideOut),
                transform: `translateX(${slideOut * 460}px) scale(${0.9 + 0.1 * Math.min(1, enter)})`,
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  flex: '0 0 56px',
                  borderRadius: '50%',
                  background: r.c,
                  border: `4px solid ${C.ink}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: 28,
                }}
              >
                {r.n[0]}
              </div>
              <div style={{minWidth: 0, lineHeight: 1.15}}>
                <div style={{fontWeight: 800, fontSize: 30, color: C.ink, whiteSpace: 'nowrap'}}>{r.n}</div>
                <div style={{fontWeight: 600, fontSize: 25, color: C.inkSoft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                  {r.s}
                </div>
              </div>
              {r.spam ? (
                <div
                  style={{
                    position: 'absolute',
                    right: 14,
                    top: 10,
                    transform: `scale(${stamp * 1.0}) rotate(-10deg)`,
                    padding: '4px 14px',
                    border: `4px solid ${C.coral}`,
                    color: C.coral,
                    borderRadius: 12,
                    fontWeight: 800,
                    fontSize: 30,
                    background: C.white,
                  }}
                >
                  SPAM
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {/* spam folder */}
      <div
        style={{
          position: 'absolute',
          left: 22,
          right: 22,
          bottom: 20,
          height: 78,
          borderRadius: 22,
          border: `4px dashed ${C.ink}`,
          background: moved > 0 ? C.coralSoft : C.grayLight,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          fontWeight: 800,
          fontSize: 30,
        }}
      >
        <span>Spam folder</span>
        <span style={{background: C.ink, color: C.white, borderRadius: 999, padding: '2px 16px', fontSize: 28}}>{folderCount}</span>
      </div>
    </Card>
  );
};

const KEYS = [10, 9, 7];

const PhoneCard: React.FC = () => {
  const t = useT();
  const chips = ['park', 'library', 'movies'];
  const chipsIn = pop(t, T.nextWord - 0.05);
  const tapped = t >= T.nextWordEnd - 0.05;
  const tap = pop(t, T.nextWordEnd - 0.05, 10, 260);
  const typed = 'Meet you at the';
  return (
    <Card x={CARD_X[1]} y={CARD_Y} w={CARD_W} h={CARD_H} style={slideIn(t, T.phone - 0.15)}>
      <CardHeader
        title="Messages"
        icon={
          <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5h16v11H10l-5 4v-4H4z" />
          </svg>
        }
      />
      <AiBadge at={T.nextWord} label="AI at work" />
      <div style={{position: 'relative', padding: '14px 26px'}}>
        <div
          style={{
            alignSelf: 'flex-start',
            background: C.grayLight,
            border: `4px solid ${C.ink}`,
            borderRadius: '24px 24px 24px 6px',
            padding: '10px 20px',
            fontWeight: 700,
            fontSize: 30,
            width: 'fit-content',
            opacity: Math.min(1, pop(t, T.phone) * 2),
            transform: `scale(${0.85 + 0.15 * Math.min(1, pop(t, T.phone))})`,
            transformOrigin: 'left bottom',
          }}
        >
          Where should we meet?
        </div>
        <div
          style={{
            marginTop: 14,
            marginLeft: 'auto',
            background: C.mint,
            border: `4px solid ${C.ink}`,
            borderRadius: '24px 24px 6px 24px',
            padding: '10px 20px',
            fontWeight: 800,
            fontSize: 32,
            width: 'fit-content',
            opacity: Math.min(1, pop(t, T.phone + 0.35) * 2),
            transformOrigin: 'right bottom',
            transform: `scale(${0.85 + 0.15 * Math.min(1, pop(t, T.phone + 0.35))})`,
          }}
        >
          {typed}
          {tapped ? (
            <span style={{display: 'inline-block', marginLeft: 12, transform: `scale(${Math.min(1, tap)})`, transformOrigin: 'left center'}}>park</span>
          ) : (
            <span style={{display: 'inline-block', marginLeft: 6, opacity: Math.floor(t * 2.4) % 2 ? 0 : 1}}>▏</span>
          )}
        </div>
      </div>
      {/* suggestion bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 294,
          height: 78,
          background: C.grayLight,
          borderTop: `4px solid ${C.ink}`,
          borderBottom: `4px solid ${C.ink}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          padding: '0 14px',
        }}
      >
        {chips.map((c, i) => {
          const v = Math.min(1, pop(t, T.nextWord - 0.05 + i * 0.08));
          const hit = i === 0 && tapped;
          return (
            <div
              key={c}
              style={{
                padding: '6px 22px',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: 32,
                background: hit ? C.ink : C.white,
                color: hit ? C.white : C.ink,
                border: `4px solid ${C.ink}`,
                opacity: chipsIn > 0 ? v : 0,
                transform: `scale(${0.7 + 0.3 * v + (hit ? 0.12 * Math.sin(Math.min(1, tap) * Math.PI) : 0)})`,
              }}
            >
              {c}
            </div>
          );
        })}
      </div>
      {/* keyboard */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 384, bottom: 0, padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 12}}>
        {KEYS.map((n, r) => (
          <div key={r} style={{display: 'flex', justifyContent: 'center', gap: 8}}>
            {Array.from({length: n}).map((_, k) => (
              <div key={k} style={{width: 46, height: 62, borderRadius: 12, background: C.white, border: `3px solid ${C.grayLight}`, boxShadow: `0 4px 0 ${C.grayLight}`}} />
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
};

const thumbs = [
  {title: 'Space facts', bg: '#BFE9FF'},
  {title: 'Easy pasta', bg: '#FFE7B3'},
];

const WatchCard: React.FC = () => {
  const t = useT();
  const main = pop(t, T.recommended);
  const ring = pop(t, T.toWatch, 12, 220);
  return (
    <Card x={CARD_X[2]} y={CARD_Y} w={CARD_W} h={CARD_H} style={slideIn(t, T.app - 0.15)}>
      <CardHeader title="Watch" icon={<PlayIcon size={52} stroke={2.4} />} />
      <AiBadge at={T.recommended + 0.25} label="AI at work" />
      <div style={{position: 'absolute', left: 26, top: 112}}>
        <div style={{transform: `scale(${Math.min(1, main)})`, transformOrigin: 'left center', opacity: Math.min(1, main * 2)}}>
          <Sticker size={28} bg={C.white}>
            Recommended for you
          </Sticker>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 26,
          top: 176,
          width: CARD_W - 52 - 10,
          height: 230,
          borderRadius: 26,
          border: `5px solid ${C.ink}`,
          background: `linear-gradient(135deg, ${C.mint}, #7FF6D3 55%, #C6FFEA)`,
          opacity: Math.min(1, main * 2),
          transform: `scale(${0.88 + 0.12 * Math.min(1.05, main)})`,
          boxShadow: ring > 0 ? `0 0 0 ${10 * Math.min(1, ring)}px ${C.white}, 0 0 0 ${16 * Math.min(1, ring)}px ${C.ink}` : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{width: 96, height: 96, borderRadius: '50%', background: C.white, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill={C.ink}>
            <path d="M8 5l12 7-12 7z" />
          </svg>
        </div>
        {ring > 0.3 ? (
          <div style={{position: 'absolute', right: 14, bottom: 12, transform: `scale(${Math.min(1, ring)})`}}>
            <Sticker size={26} bg={C.ink} color={C.white}>
              <CheckIcon size={26} color={C.mint} stroke={4} />
              Up next
            </Sticker>
          </div>
        ) : null}
      </div>
      <div style={{position: 'absolute', left: 26, top: 438, display: 'flex', gap: 22}}>
        {thumbs.map((th, i) => {
          const v = pop(t, T.something + 0.1 + i * 0.28);
          return (
            <div key={th.title} style={{width: 245, opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.85 + 0.15 * Math.min(1, v)})`}}>
              <div
                style={{
                  height: 112,
                  borderRadius: 20,
                  border: `5px solid ${C.ink}`,
                  background: th.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="40" height="40" viewBox="0 0 24 24" fill={C.ink}>
                  <path d="M8 5l12 7-12 7z" />
                </svg>
              </div>
              <div style={{fontWeight: 800, fontSize: 28, marginTop: 8, color: C.ink}}>{th.title}</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

/* ------------------------------- question beat -------------------------------- */

const QuestionBeat: React.FC = () => {
  const t = useT();
  const v = pop(t, T.aiQ - 0.15, 12, 130);
  const q = pop(t, T.aiQ + 0.12, 10, 150);
  const wob = Math.sin(t * 2.4) * 2;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={400} scale={0.5 + 0.5 * Math.min(1.06, v)} opacity={Math.min(1, v * 2)} rotate={wob}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 20, whiteSpace: 'nowrap'}}>
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 470, lineHeight: 0.9, letterSpacing: -10, color: C.ink}}>AI</div>
          <div
            style={{
              fontFamily: FONT_DISPLAY,
              fontWeight: 800,
              fontSize: 470,
              lineHeight: 0.9,
              color: C.mint,
              WebkitTextStroke: `10px ${C.ink}`,
              transform: `scale(${Math.min(1.08, q)}) rotate(${(1 - Math.min(1, q)) * 22 + 6}deg)`,
              transformOrigin: 'bottom center',
              opacity: Math.min(1, q * 2),
            }}
          >
            ?
          </div>
        </div>
      </At>
      <At x={960} y={745} opacity={1}>
        <Spoken phrase="And what can it actually do" shown={['And', 'what', 'can', 'it', 'actually', 'do?']} size={92} highlight={[4]} />
      </At>
    </div>
  );
};

export const S1Hook: React.FC = () => {
  const t = useT();
  const cardsOut = map(t, T.qStart - 0.25, T.qStart + 0.2, 0, 1, easeInOut);
  const showQ = t >= T.aiQ - 0.3;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title />
      {t >= T.maybe - 0.1 && cardsOut < 1 ? (
        <div style={{position: 'absolute', inset: 0, opacity: 1 - cardsOut, transform: `scale(${1 - cardsOut * 0.08}) translateY(${cardsOut * -40}px)`}}>
          <InboxCard />
          <PhoneCard />
          <WatchCard />
        </div>
      ) : null}
      {showQ ? <QuestionBeat /> : null}
    </div>
  );
};
