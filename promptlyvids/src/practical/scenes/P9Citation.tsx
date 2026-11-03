import React from 'react';
import {C, FONT_DISPLAY, FONT_MONO, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, Display, DocIcon, RobotIcon, Scene, SearchIcon, SparkIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueEnd, cueWord} from '../cues';
import {BanIcon, BookIcon, CopyIcon, QuoteIcon} from '../icons';

const T = {
  careful: cue('Be especially careful'),
  citations: cue('with citations'),
  fab: cue('A fabricated citation'),
  invents: cue('AI invents'),
  looksReal: cue('looks real'),
  dont: cue('Don’t copy a reference'),
  supplied: cue('the AI supplied it'),
  find: cue('Find the actual source'),
  confirm: cue('confirm it exists'),
  check: cue('check that it really supports'),
  supports: cue('really supports the claim'),
  supportsEnd: cueEnd('really supports the claim'),
};
const B = {
  fab: T.fab - 0.1,
  copy: T.dont - 0.1,
  verify: T.find - 0.1,
  end: cue('So here’s the practical routine') - 0.12,
};
const OV = 0.3;

// A clearly generic placeholder: no real author, title or journal, so it cannot be mistaken for (or collide with) a real source.
const CLAIM = 'Students who sleep well remember more of what they study.';
const REF_AUTHOR = 'Author, A. (Year).';
const REF_TITLE = 'Title of the article.';
const REF_JOURNAL = 'Journal Name, 00(0), 00–00.';

const InventedTag: React.FC<{small?: boolean}> = ({small}) => (
  <Sticker size={small ? 26 : 32} bg={C.coralSoft} style={{borderColor: C.coral, color: C.coral}}>
    <BanIcon size={small ? 26 : 32} stroke={3} color={C.coral} />
    placeholder · not a real source
  </Sticker>
);

const ReferenceCard: React.FC<{x: number; y: number; w: number; h?: number; typedAt?: number; style?: React.CSSProperties; tag?: boolean}> = ({x, y, w, h = 300, typedAt, style, tag = true}) => {
  const t = useT();
  const full = REF_AUTHOR + ' ' + REF_TITLE + ' ' + REF_JOURNAL;
  const n = typedAt === undefined ? full.length : Math.floor(Math.max(0, t - typedAt) * 70);
  const shown = full.slice(0, n);
  const a = shown.slice(0, REF_AUTHOR.length);
  const rest1 = shown.slice(REF_AUTHOR.length + 1, REF_AUTHOR.length + 1 + REF_TITLE.length);
  const rest2 = shown.slice(REF_AUTHOR.length + 1 + REF_TITLE.length + 1);
  return (
    <Card x={x} y={y} w={w} h={h} shadow={C.coral} style={style}>
      <div style={{height: 72, borderBottom: `5px solid ${C.ink}`, background: C.grayLight, display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', fontWeight: 800, fontSize: 34, fontFamily: FONT_UI}}>
        <BookIcon size={42} stroke={2.4} />
        Reference [1]
      </div>
      <div style={{padding: '16px 26px', fontFamily: FONT_UI, fontSize: 34, fontWeight: 600, lineHeight: 1.3}}>
        <span style={{fontWeight: 800}}>{a}</span> <span style={{fontStyle: 'italic'}}>{rest1}</span> {rest2}
        {tag ? (
          <div style={{marginTop: 14}}>
            <InventedTag small />
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* ---------------------------------- a: be careful with citations ---------------------------------- */

const CarefulBeat: React.FC = () => {
  const t = useT();
  const q = pop(t, T.careful - 0.05, 11, 170);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={420} scale={0.5 + 0.5 * Math.min(1.06, q)} opacity={Math.min(1, q * 2)}>
        <div style={{width: 300, height: 300, borderRadius: '50%', border: `8px solid ${C.ink}`, background: C.mint, boxShadow: `14px 14px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <QuoteIcon size={190} stroke={2} />
        </div>
      </At>
      <At x={960} y={690} style={enter(t, T.citations - 0.05, {dy: 50, s: 0.7})}>
        <Display size={150}>Citations</Display>
      </At>
      <At x={960} y={290} style={enter(t, T.careful + 0.1, {dy: 30})}>
        <Sticker size={44} bg="#FFF1CF">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l10 18H2zM12 10v5M12 18v.1" />
          </svg>
          be especially careful
        </Sticker>
      </At>
    </div>
  );
};

/* -------------------------------- b: a fabricated citation -------------------------------- */

const FabBeat: React.FC = () => {
  const t = useT();
  const stamp = pop(t, T.invents + 0.05, 10, 230);
  const polish = pop(t, T.looksReal - 0.05, 12, 200);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={560} y={186} style={enter(t, T.fab, {dy: 30})}>
        <Sticker size={38} bg={C.mint}>
          <QuoteIcon size={38} stroke={2.6} />
          fabricated citation
        </Sticker>
      </At>
      <Card x={90} y={240} w={1740} h={190} style={enter(t, T.fab - 0.05, {dy: 70})}>
        <div style={{height: '100%', display: 'flex', alignItems: 'center', gap: 28, padding: '0 34px', fontFamily: FONT_UI}}>
          <div style={{width: 96, height: 96, flex: '0 0 96px', borderRadius: 26, border: `5px solid ${C.ink}`, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <RobotIcon size={64} stroke={2.4} />
          </div>
          <div style={{fontWeight: 700, fontSize: 44, lineHeight: 1.2}}>
            {CLAIM} <span style={{background: '#FFE7AE', borderRadius: 10, padding: '0 10px', fontWeight: 800}}>[1]</span>
          </div>
        </div>
      </Card>
      <At x={960} y={480} style={enter(t, T.invents - 0.2, {dy: 20, s: 0.7})}>
        <ArrowIcon size={72} stroke={3} style={{transform: 'rotate(90deg)'}} />
      </At>
      <ReferenceCard x={330} y={540} w={1260} h={300} typedAt={T.invents - 0.1} style={enter(t, T.invents - 0.15, {dy: 70})} tag={false} />
      {/* looks real: official polish + the truth stamped on top */}
      <At x={1500} y={598} scale={Math.min(1.1, polish)} opacity={Math.min(1, polish * 2)}>
        <Sticker size={30} bg={C.white}>
          <CheckIcon size={30} stroke={4} />
          looks official
        </Sticker>
      </At>
      {stamp > 0.02 ? (
        <At x={960} y={808} scale={Math.min(1.12, 2.2 - 1.2 * Math.min(1, stamp))} rotate={-4} opacity={Math.min(1, stamp * 2)}>
          <div style={{padding: '10px 36px', border: `9px solid ${C.coral}`, borderRadius: 24, background: 'rgba(255,255,255,0.95)', color: C.coral, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 70, whiteSpace: 'nowrap', textAlign: 'center', lineHeight: 1.05}}>
            INVENTED BY AI
            <div style={{fontFamily: FONT_UI, fontSize: 28, letterSpacing: 0.5}}>generic placeholder · not a real source</div>
          </div>
        </At>
      ) : null}
    </div>
  );
};

/* -------------------------------- c: don't just copy it -------------------------------- */

const CopyBeat: React.FC = () => {
  const t = useT();
  const slide = prog(t, T.dont, 0.9, easeInOut);
  const ban = pop(t, T.supplied - 0.05, 10, 230);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <ReferenceCard x={70} y={300} w={800} h={400} style={enter(t, B.copy + 0.05, {dx: -100})} />
      {/* the reference tries to travel into "my references" */}
      <At x={960} y={500} style={{opacity: Math.min(1, slide * 2)}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 6, transform: `translateX(${(slide - 0.5) * 30}px)`}}>
          <CopyIcon size={96} stroke={2.4} />
          <ArrowIcon size={96} stroke={3} />
        </div>
      </At>
      <Card x={1050} y={300} w={800} h={400} style={enter(t, T.dont, {dx: 100})}>
        <div style={{height: 72, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', fontWeight: 800, fontSize: 34, fontFamily: FONT_UI}}>
          <DocIcon size={42} stroke={2.4} />
          My essay: references
        </div>
        <div style={{padding: '26px', display: 'flex', flexDirection: 'column', gap: 20}}>
          {[92, 84, 70].map((w, i) => (
            <div key={i} style={{height: 16, borderRadius: 8, width: `${w}%`, background: C.grayLight}} />
          ))}
          <div style={{height: 80, borderRadius: 20, border: `4px dashed ${C.gray}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_UI, fontWeight: 800, fontSize: 32, color: C.gray}}>
            paste here?
          </div>
        </div>
      </Card>
      {ban > 0.02 ? (
        <At x={960} y={500} scale={Math.min(1.12, ban)} opacity={Math.min(1, ban * 2)}>
          <div style={{width: 230, height: 230, borderRadius: '50%', border: `14px solid ${C.coral}`, background: 'rgba(255,255,255,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <svg width="190" height="190" viewBox="0 0 24 24"><path d="M5.5 5.5l13 13" stroke={C.coral} strokeWidth="2.8" strokeLinecap="round" /></svg>
          </div>
        </At>
      ) : null}
      <At x={960} y={800} style={enter(t, T.dont + 0.3, {dy: 30})}>
        <Sticker size={40} bg={C.coralSoft}>
          don’t copy it just because the AI gave it
        </Sticker>
      </At>
    </div>
  );
};

/* ------------------------------ d: check the claim against a real source ------------------------------ */

const STEPS = [
  {n: 1, label: 'Find the actual source', at: T.find},
  {n: 2, label: 'Confirm it exists', at: T.confirm},
  {n: 3, label: 'Check that it supports the claim', at: T.check},
];

const VerifyBeat: React.FC = () => {
  const t = useT();
  const typedLen = Math.floor(Math.max(0, t - (T.find + 0.15)) * 34);
  const query = REF_TITLE.slice(0, typedLen);
  const noMatch = pop(t, T.confirm + 0.1, 11, 220);
  const real = pop(t, T.supports - 0.3, 12, 190);
  const tick = pop(t, T.supports + 0.55, 10, 230);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* left column: the claim and the reference that came with it */}
      <Card x={60} y={150} w={600} h={250} style={enter(t, B.verify + 0.05, {dx: -100})}>
        <div style={{height: 66, borderBottom: `5px solid ${C.ink}`, background: C.mintSoft, display: 'flex', alignItems: 'center', gap: 12, padding: '0 22px', fontWeight: 800, fontSize: 32, fontFamily: FONT_UI}}>
          <SparkIcon size={38} stroke={2.4} />
          AI’s claim
        </div>
        <div style={{padding: '14px 24px', fontFamily: FONT_UI, fontWeight: 700, fontSize: 34, lineHeight: 1.22}}>
          {CLAIM} <span style={{background: '#FFE7AE', borderRadius: 8, padding: '0 8px', fontWeight: 800}}>[1]</span>
        </div>
      </Card>
      <ReferenceCard x={60} y={430} w={600} h={410} style={enter(t, B.verify + 0.15, {dx: -100})} />

      {/* the library catalog */}
      <Card x={720} y={150} w={1140} h={690} style={enter(t, B.verify, {dx: 120})}>
        <div style={{height: 86, borderBottom: `5px solid ${C.ink}`, background: '#E6F0FF', display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px', fontWeight: 800, fontSize: 38, fontFamily: FONT_UI}}>
          <SearchIcon size={50} stroke={2.4} />
          Library catalog search
          <span style={{marginLeft: 'auto', fontSize: 24, color: C.inkSoft, fontWeight: 700}}>demo</span>
        </div>
        <div style={{padding: '20px 28px', fontFamily: FONT_UI}}>
          {/* search field */}
          <div style={{height: 78, borderRadius: 22, border: `5px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', padding: '0 24px', fontSize: 38, fontWeight: 600, overflow: 'hidden', whiteSpace: 'nowrap'}}>
            {query}
            {typedLen < REF_TITLE.length ? <span style={{opacity: Math.floor(t * 3) % 2 ? 0 : 1}}>▌</span> : null}
          </div>
          <div style={{marginTop: 22, display: 'flex', gap: 24}}>
            {/* the three checks, one per spoken instruction */}
            <div style={{flex: '0 0 500px', display: 'flex', flexDirection: 'column', gap: 16}}>
              {STEPS.map((s) => {
                const v = pop(t, s.at - 0.05, 12, 210);
                return (
                  <div key={s.n} style={{height: 140, borderRadius: 24, border: `4px solid ${C.ink}`, background: C.white, display: 'flex', alignItems: 'center', gap: 18, padding: '0 20px', fontWeight: 800, fontSize: 36, lineHeight: 1.1, opacity: Math.min(1, v * 2), transform: `translateX(${(1 - Math.min(1, v)) * 80}px)`}}>
                    <div style={{width: 58, height: 58, flex: '0 0 58px', borderRadius: '50%', background: C.mint, border: `4px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34}}>{s.n}</div>
                    {s.label}
                  </div>
                );
              })}
            </div>
            <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 18}}>
              {/* the catalog's answer for the AI's reference */}
              <div style={{height: 150, borderRadius: 24, border: `5px ${noMatch > 0.2 ? 'solid' : 'dashed'} ${C.ink}`, background: noMatch > 0.2 ? C.coralSoft : C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, fontWeight: 800, fontSize: 42}}>
                {noMatch > 0.2 ? (
                  <>
                    <div style={{width: 80, height: 80, flex: '0 0 80px', borderRadius: '50%', background: C.coral, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${Math.min(1.1, noMatch)})`}}>
                      <XIcon size={48} color={C.white} stroke={4.2} />
                    </div>
                    No matching record
                  </>
                ) : (
                  <span style={{color: C.gray}}>searching…</span>
                )}
              </div>
              {/* step 3: with a real source in hand, read it and compare it to the claim */}
              <div style={{height: 252, borderRadius: 26, border: `5px ${real > 0.05 ? 'solid' : 'dashed'} ${real > 0.05 ? C.ink : C.gray}`, background: C.white, padding: '16px 22px', position: 'relative', boxShadow: real > 0.05 ? `9px 9px 0 ${C.mint}` : 'none'}}>
                {real > 0.05 ? (
                  <div style={{position: 'relative', height: '100%', opacity: Math.min(1, real * 2), transform: `translateY(${(1 - Math.min(1, real)) * 40}px)`}}>
                    <div style={{fontWeight: 800, fontSize: 30, color: C.inkSoft, marginBottom: 14}}>A real source you opened</div>
                    {[92, 100, 76].map((w, i) => (
                      <div key={i} style={{height: 15, borderRadius: 8, width: `${w}%`, background: i === 1 ? C.mint : C.grayLight, marginBottom: 14}} />
                    ))}
                    {tick > 0.1 ? (
                      <div style={{position: 'absolute', right: 18, bottom: 14, transform: `scale(${Math.min(1.1, tick)})`}}>
                        <Sticker size={30} bg={C.mint}>
                          <CheckIcon size={30} stroke={4} />
                          supports the claim
                        </Sticker>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div style={{height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 34, color: C.gray}}>a real source goes here</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export const P9Citation: React.FC = () => (
  <div style={{position: 'absolute', inset: 0}}>
    <Scene from={T.careful - 0.12} to={B.fab + OV}>
      <CarefulBeat />
    </Scene>
    <Scene from={B.fab} to={B.copy + OV}>
      <FabBeat />
    </Scene>
    <Scene from={B.copy} to={B.verify + OV}>
      <CopyBeat />
    </Scene>
    <Scene from={B.verify} to={B.end + OV}>
      <VerifyBeat />
    </Scene>
  </div>
);
