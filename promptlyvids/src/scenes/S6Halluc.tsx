import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../lib/theme';
import {easeInOut, map, pop, prog, useT} from '../lib/anim';
import {cue, cueEnd} from '../lib/cues';
import {ArrowIcon, At, Card, CheckIcon, Display, DocIcon, FlagIcon, SearchIcon, SparkIcon, Sticker, XIcon} from '../lib/ui';

const T = {
  sounding: cue('But sounding'),
  confident: cue('confident'),
  correct: cue('being correct'),
  halluc: cue('An AI hallucination'),
  hallucWord: cue('hallucination'),
  plausible: cue('plausible'),
  falseInfo: cue('contains false information'),
  falseWord: cue('false information'),
  falseWordEnd: cueEnd('false information'),
  matters: cue('If a fact matters'),
  check: cue('check it'),
  source: cue('reliable source'),
  sourceEnd: cueEnd('reliable source'),
};

const CARD_Y = 140;
const CARD_H = 716;

const PARTS = [
  {s: 'The tallest mountain on Earth is ', wrong: false},
  {s: 'Mount Kilimanjaro', wrong: true},
  {s: ', famous for its snowy summit.', wrong: false},
];
const TOTAL = PARTS.reduce((a, p) => a + p.s.length, 0);

const Chat: React.FC = () => {
  const t = useT();
  const shift = prog(t, T.halluc - 0.15, 0.8, easeInOut);
  const x = 330 - 270 * shift;
  const w = 1260 - 280 * shift;
  const enter = prog(t, T.sounding - 0.05, 0.55);

  const typeFrac = map(t, T.confident - 0.1, T.confident + 1.6, 0, 1);
  let left = Math.floor(typeFrac * TOTAL);
  const wrongFlag = pop(t, T.falseInfo, 11, 210);
  const fixed = pop(t, T.source + 0.1, 12, 190);

  const confBar = prog(t, T.confident + 0.2, 0.7);
  const corrPop = pop(t, T.correct, 11, 200);
  const corrBar = prog(t, T.correct + 0.3, 0.6);

  return (
    <Card x={x} y={CARD_Y} w={w} h={CARD_H} style={{opacity: Math.min(1, enter * 2), transform: `translateY(${(1 - enter) * 70}px)`}}>
      <div style={{height: 88, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 38}}>
        <SparkIcon size={50} stroke={2.4} />
        AI assistant
        <div style={{marginLeft: 'auto', fontSize: 24, color: C.inkSoft, fontWeight: 700}}>illustrative example</div>
      </div>
      {/* user */}
      <div style={{position: 'absolute', right: 32, top: 112, maxWidth: w - 140, transform: `scale(${Math.min(1, pop(t, T.sounding + 0.1))})`, transformOrigin: 'right bottom', opacity: Math.min(1, pop(t, T.sounding + 0.1) * 2)}}>
        <div style={{background: C.ink, color: C.white, borderRadius: '30px 30px 6px 30px', padding: '14px 28px', fontWeight: 700, fontSize: 38}}>
          What’s the tallest mountain on Earth?
        </div>
      </div>
      {/* assistant */}
      {left > 0 ? (
        <div style={{position: 'absolute', left: 32, top: 232, maxWidth: w - 100, transform: 'none'}}>
          <div
            style={{
              background: C.white,
              border: `5px solid ${C.ink}`,
              borderRadius: '30px 30px 30px 6px',
              padding: '18px 30px',
              position: 'relative',
              fontWeight: 700,
              fontSize: 40,
              lineHeight: 1.3,
              color: C.ink,
            }}
          >
            {PARTS.map((p, i) => {
              const take = Math.max(0, Math.min(p.s.length, left));
              left -= take;
              if (take === 0) return null;
              const txt = p.s.slice(0, take);
              if (!p.wrong) return <span key={i}>{txt}</span>;
              const fixedShow = fixed > 0.2;
              return (
                <span
                  key={i}
                  style={{
                    position: 'relative',
                    background: wrongFlag > 0.1 ? C.coralSoft : 'transparent',
                    boxShadow: wrongFlag > 0.1 ? `0 0 0 5px ${C.coralSoft}` : 'none',
                    borderRadius: 8,
                    textDecoration: fixedShow ? 'line-through' : wrongFlag > 0.1 ? 'underline wavy' : 'none',
                    textDecorationColor: C.coral,
                    textDecorationThickness: 5,
                    textUnderlineOffset: 6,
                  }}
                >
                  {txt}
                </span>
              );
            })}
            {wrongFlag > 0.1 ? (
              <div
                style={{
                  position: 'absolute',
                  right: -26,
                  top: -30,
                  width: 74,
                  height: 74,
                  borderRadius: '50%',
                  background: C.coral,
                  border: `5px solid ${C.ink}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `scale(${Math.min(1.1, wrongFlag)}) rotate(${(1 - Math.min(1, wrongFlag)) * 25}deg)`,
                }}
              >
                <FlagIcon size={42} color={C.white} stroke={2.6} />
              </div>
            ) : null}
          </div>
          {fixed > 0.05 ? (
            <div style={{marginTop: 14, transform: `scale(${Math.min(1.05, fixed)})`, transformOrigin: 'left top', opacity: Math.min(1, fixed * 2)}}>
              <Sticker size={34} bg={C.mint}>
                <CheckIcon size={34} stroke={4} />
                Mount Everest
              </Sticker>
            </div>
          ) : null}
        </div>
      ) : null}
      {/* meters */}
      <div style={{position: 'absolute', left: 32, right: 32, top: 526, display: 'flex', flexDirection: 'column', gap: 18}}>
        <Meter label="Sounds confident" fill={confBar} color={C.mint} show={t >= T.confident + 0.1} at={T.confident + 0.1} />
        <Meter label="Actually correct" fill={0.1 * corrBar} color={C.coral} show={t >= T.correct - 0.05} at={T.correct} icon={<XIcon size={44} color={C.coral} stroke={4} />} pulse={corrPop} />
      </div>
    </Card>
  );
};

const Meter: React.FC<{label: string; fill: number; color: string; show: boolean; at: number; icon?: React.ReactNode; pulse?: number}> = ({label, fill, color, show, at, icon, pulse = 0}) => {
  const t = useT();
  const v = pop(t, at, 13, 190);
  if (!show) return <div style={{height: 78}} />;
  return (
    <div style={{height: 78, display: 'flex', alignItems: 'center', gap: 22, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * -50}px)`}}>
      <div style={{width: 300, fontWeight: 800, fontSize: 34, color: C.ink, whiteSpace: 'nowrap'}}>{label}</div>
      <div style={{flex: 1, height: 46, borderRadius: 999, border: `5px solid ${C.ink}`, background: C.white, overflow: 'hidden'}}>
        <div style={{width: `${Math.max(fill, 0.001) * 100}%`, height: '100%', background: color}} />
      </div>
      <div style={{width: 60, transform: `scale(${1 + 0.2 * Math.sin(Math.min(1, pulse) * Math.PI)})`}}>{icon ?? <CheckIcon size={50} stroke={4.2} />}</div>
    </div>
  );
};

/* --------------------------------- right panels ------------------------------- */

const RX = 1100;
const RW = 760;

const Definition: React.FC = () => {
  const t = useT();
  const enter = prog(t, T.halluc, 0.6);
  const out = map(t, T.matters - 0.25, T.matters + 0.1, 0, 1, easeInOut);
  if (enter <= 0 || out >= 1) return null;
  const term = pop(t, T.hallucWord - 0.05, 13, 160);
  const p = pop(t, T.plausible - 0.05, 12, 200);
  const f = pop(t, T.falseWord - 0.05, 12, 200);
  return (
    <Card x={RX} y={CARD_Y} w={RW} h={CARD_H} style={{opacity: Math.min(1, enter * 2) * (1 - out), transform: `translateX(${(1 - enter) * 120 + out * 80}px)`}}>
      <div style={{position: 'absolute', left: 36, top: 30, transform: `scale(${0.9 + 0.1 * Math.min(1.05, term)})`, opacity: Math.min(1, term * 2), transformOrigin: 'left top'}}>
        <Sticker size={30} bg={C.coralSoft}>
          TERM 6
        </Sticker>
        <Display size={84} style={{marginTop: 18, lineHeight: 1}}>
          <span style={{background: C.mint, border: `5px solid ${C.ink}`, borderRadius: 28, padding: '0 22px'}}>Hallucination</span>
        </Display>
        <Display size={52} color={C.inkSoft} style={{marginTop: 20, fontWeight: 600}}>
          an answer that…
        </Display>
      </div>
      {[
        {ok: true, s: 'seems plausible', at: p},
        {ok: false, s: 'contains false information', at: f},
      ].map((r, i) => (
        <div
          key={r.s}
          style={{
            position: 'absolute',
            left: 36,
            right: 36,
            top: 340 + i * 156,
            height: 130,
            borderRadius: 28,
            border: `5px solid ${C.ink}`,
            background: r.ok ? C.mintSoft : C.coralSoft,
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '0 28px',
            opacity: Math.min(1, r.at * 2),
            transform: `translateX(${(1 - Math.min(1, r.at)) * 80}px) scale(${0.94 + 0.06 * Math.min(1.04, r.at)})`,
            fontWeight: 800,
            fontSize: 48,
            lineHeight: 1.1,
          }}
        >
          <div style={{flex: '0 0 76px', height: 76, borderRadius: '50%', background: r.ok ? C.mint : C.coral, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {r.ok ? <CheckIcon size={48} stroke={4.2} /> : <XIcon size={44} stroke={4.2} color={C.white} />}
          </div>
          {r.s}
        </div>
      ))}
      {(() => {
        const v = pop(t, T.falseWordEnd + 0.05, 12, 190);
        return (
          <div style={{position: 'absolute', left: 36, right: 36, bottom: 34, display: 'flex', justifyContent: 'center', opacity: Math.min(1, v * 2), transform: `scale(${Math.min(1.04, v)})`}}>
            <Sticker size={36} bg={C.white}>
              sounds right <span style={{fontFamily: FONT_DISPLAY, fontSize: 46, lineHeight: 0.8}}>≠</span> is right
            </Sticker>
          </div>
        );
      })()}
    </Card>
  );
};

const CheckPanel: React.FC = () => {
  const t = useT();
  const enter = prog(t, T.matters - 0.05, 0.6);
  if (enter <= 0) return null;
  const a = pop(t, T.matters, 12, 190);
  const b = pop(t, T.check, 12, 190);
  const c = pop(t, T.source - 0.05, 12, 190);
  const Step: React.FC<{v: number; top: number; bg: string; icon: React.ReactNode; title: string; sub?: string}> = ({v, top, bg, icon, title, sub}) => (
    <div
      style={{
        position: 'absolute',
        left: 36,
        right: 36,
        top,
        height: 150,
        borderRadius: 30,
        border: `5px solid ${C.ink}`,
        background: bg,
        display: 'flex',
        alignItems: 'center',
        gap: 26,
        padding: '0 30px',
        opacity: Math.min(1, v * 2),
        transform: `translateY(${(1 - Math.min(1, v)) * 50}px) scale(${0.94 + 0.06 * Math.min(1.04, v)})`,
      }}
    >
      <div style={{width: 92, height: 92, borderRadius: 24, border: `5px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 92px'}}>{icon}</div>
      <div>
        <div style={{fontWeight: 800, fontSize: 48, lineHeight: 1.05}}>{title}</div>
        {sub ? <div style={{fontWeight: 700, fontSize: 32, color: C.inkSoft, marginTop: 4}}>{sub}</div> : null}
      </div>
    </div>
  );
  return (
    <Card x={RX} y={CARD_Y} w={RW} h={CARD_H} style={{opacity: Math.min(1, enter * 2), transform: `translateX(${(1 - enter) * 120}px)`}}>
      <div style={{position: 'absolute', left: 36, top: 26}}>
        <Display size={74}>If a fact matters…</Display>
      </div>
      <Step v={a} top={150} bg={C.white} icon={<FlagIcon size={56} stroke={2.4} color={C.coral} />} title="This fact matters" />
      <div style={{position: 'absolute', left: RW / 2 - 30, top: 312, opacity: Math.min(1, b * 2), transform: 'rotate(90deg)'}}>
        <ArrowIcon size={50} stroke={3} />
      </div>
      <Step v={b} top={360} bg={C.mintSoft} icon={<SearchIcon size={56} stroke={2.4} />} title="Check it" sub="against a reliable source" />
      <div style={{position: 'absolute', left: RW / 2 - 30, top: 522, opacity: Math.min(1, c * 2), transform: 'rotate(90deg)'}}>
        <ArrowIcon size={50} stroke={3} />
      </div>
      <Step v={c} top={566} bg={C.mint} icon={<DocIcon size={56} stroke={2.4} />} title="Reliable source" sub="says: Mount Everest" />
    </Card>
  );
};

export const S6Halluc: React.FC = () => (
  <div style={{position: 'absolute', inset: 0}}>
    <Chat />
    <Definition />
    <CheckPanel />
  </div>
);
