import React from 'react';
import {C, FONT_DISPLAY, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {At, Card, DocIcon, FlagIcon, GearIcon, PersonIcon, RobotIcon, Sticker, XIcon} from '../../lib/ui';
import {cue, cueEnd, cueWord} from '../cues';
import {BellIcon, CarIcon, EyeIcon, EyeOffIcon, GaugeIcon, LanesIcon, MoonIcon, PinIcon, RainIcon, SnowIcon, SunIcon, WarnIcon, WheelIcon} from '../icons';
import {Spoken, Typed} from '../ui';

/* ------------------------------- geometry ------------------------------- */

const COL_W = 270;
const COL_GAP = 24;
const X0 = 90;
const colX = (i: number) => X0 + i * (COL_W + COL_GAP);
const STAGE = {x: 90, y: 134, w: 1740, h: 214};
const BODY_Y = 366; // top of the sorted-card area
const CARD_H = 156;
const BIN = {y: 700, h: 86};
const BRACKET = {y: 798, h: 60};
const slotY = (slot: number) => BODY_Y + slot * (CARD_H + 8);
// where an example waits (inside the staging card, right-hand side) before it is sorted
const WAIT = {x: 1540, y: STAGE.y + 29};

/* -------------------------------- timings -------------------------------- */

const T = {
  cars: cue('Now let’s look at cars'),
  intro: cue('The SAE J3016'),
  levels: cueWord('six levels of driving automation', 1),
  from0: cueWord('from Level Zero', 1),
  to5: cueWord('to Level Five', 1),
  aeb: cue('Automatic emergency braking'),
  intervenes: cue('intervenes only for a moment'),
  moment: cueEnd('only for a moment'),
  l0: cueWord('is Level Zero', 1),
  notCont: cue('It doesn’t continuously drive the car'),
  acc: cue('Adaptive cruise control alone'),
  l1a: cueWord('alone is Level One', 2),
  speed: cue('helps control speed'),
  driverSteers: cue('while the driver steers'),
  lc: cue('Lane-centering alone'),
  l1b: cueWord('also Level One', 1),
  helpsSteer: cue('helps steer'),
  driverSpeed: cue('while the driver controls speed'),
  l2start: cue('When a car assists'),
  steering: cueWord('assists with steering and speed together', 2),
  speedW: cueWord('assists with steering and speed together', 4),
  l2: cueWord('that’s Level Two', 1),
  mustWatch: cue('The driver must still'),
  watch: cue('watch the road'),
  ready: cue('be ready to act'),
  l3start: cue('At Level Three'),
  l3: cueWord('At Level Three', 1),
  canDrive: cue('a system can drive'),
  underSpecific: cue('under specific conditions'),
  stopMon: cue('may stop monitoring'),
  asks: cue('until the system asks'),
  takeOver: cue('to take over'),
  l4start: cue('A driverless robotaxi'),
  mapped: cue('only in a mapped zone'),
  l4: cueWord('is Level Four', 1),
  l5: cueWord('Level Five would mean', 0),
  allCond: cue('under all conditions'),
  noHuman: cue('without a human driver'),
  key: cue('The key question'),
  called: cue('what a feature is called'),
  controls: cue('what the system actually controls'),
  human: cue('what the human still has to do'),
};
const SEND = {
  aeb: T.l0 - 0.05,
  acc: T.l1a - 0.05,
  lc: T.l1b - 0.05,
  l2: T.l2 - 0.05,
  l3: T.underSpecific + 1.35,
  l4: T.l4 - 0.05,
  l5: T.noHuman + 0.3,
};
const FLY = 0.65;

/* ------------------------------- ingredients ------------------------------- */

const CarSide: React.FC<{w?: number; fill?: string; brake?: boolean; driver?: boolean}> = ({w = 160, fill = C.white, brake, driver}) => (
  <svg width={w} height={w * 0.5} viewBox="0 0 160 80" style={{overflow: 'visible', display: 'block'}}>
    <path d="M8 56V40a7 7 0 0 1 4.8-6.6L36 26 52 8a9 9 0 0 1 7-3.5H100a9 9 0 0 1 7.4 4L124 30l20 5a8 8 0 0 1 6 7.8V56a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill={fill} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
    <path d="M46 28 58 13H78V28zM84 28V13H100L112 28z" fill={C.mintSoft} stroke={C.ink} strokeWidth="3.5" strokeLinejoin="round" />
    {driver ? <circle cx="68" cy="22" r="6.5" fill={C.ink} /> : null}
    <circle cx="38" cy="62" r="12" fill={C.ink} />
    <circle cx="38" cy="62" r="4.5" fill={C.white} />
    <circle cx="122" cy="62" r="12" fill={C.ink} />
    <circle cx="122" cy="62" r="4.5" fill={C.white} />
    <rect x="4" y="38" width="8" height="13" rx="3" fill={brake ? C.coral : C.grayLight} stroke={C.ink} strokeWidth="2.5" />
    <rect x="146" y="38" width="7" height="9" rx="3" fill="#FFE98A" stroke={C.ink} strokeWidth="2.5" />
  </svg>
);

const TopCar: React.FC<{w?: number}> = ({w = 120}) => (
  <svg width={w} height={w * 0.47} viewBox="0 0 120 56" style={{display: 'block', overflow: 'visible'}}>
    <rect x="22" y="1" width="22" height="8" rx="3" fill={C.ink} />
    <rect x="22" y="47" width="22" height="8" rx="3" fill={C.ink} />
    <rect x="78" y="1" width="22" height="8" rx="3" fill={C.ink} />
    <rect x="78" y="47" width="22" height="8" rx="3" fill={C.ink} />
    <rect x="4" y="6" width="112" height="44" rx="15" fill={C.white} stroke={C.ink} strokeWidth="4" />
    <path d="M76 13 94 18V38L76 43z" fill={C.mintSoft} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
    <path d="M44 15H28V41H44z" fill={C.mintSoft} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
  </svg>
);

type Tone = 'sys' | 'human' | 'off' | 'plain';
const TONE: Record<Tone, {bg: string; color: string}> = {
  sys: {bg: C.mint, color: C.ink},
  human: {bg: C.coralSoft, color: C.ink},
  off: {bg: C.grayLight, color: C.inkSoft},
  plain: {bg: C.white, color: C.ink},
};
const Chip: React.FC<{at: number; tone: Tone; icon: React.ReactNode; children: React.ReactNode}> = ({at, tone, icon, children}) => {
  const t = useT();
  const v = pop(t, at - 0.03, 12, 220);
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        height: 60,
        padding: '0 22px 0 16px',
        borderRadius: 999,
        border: `5px solid ${C.ink}`,
        boxSizing: 'border-box',
        background: TONE[tone].bg,
        color: TONE[tone].color,
        fontFamily: FONT_UI,
        fontWeight: 800,
        fontSize: 30,
        whiteSpace: 'nowrap',
        opacity: Math.min(1, v * 2),
        transform: `translateY(${(1 - Math.min(1, v)) * 22}px) scale(${0.88 + 0.12 * Math.min(1.06, v)})`,
      }}
    >
      {icon}
      {children}
    </div>
  );
};

/** An illustration panel inside the staging card. */
const Ill: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', left: 18, top: 14, width: 520, height: 176, borderRadius: 26, border: `4px solid ${C.ink}`, background: '#F2F6F4', overflow: 'hidden', boxSizing: 'border-box'}}>{children}</div>
);
const RoadLine: React.FC<{y: number; t: number; speed?: number}> = ({y, t, speed = 90}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: y, height: 6, backgroundImage: `repeating-linear-gradient(90deg, ${C.gray} 0 34px, transparent 34px 68px)`, backgroundPositionX: -((t * speed) % 68)}} />
);

/** Title (typed on the narrator's words) and chip rows of one staging segment. */
const Title: React.FC<{phrase: string; shown?: string[]; top?: number}> = ({phrase, shown, top = 4}) => (
  <div style={{position: 'absolute', left: 566, top, fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, whiteSpace: 'nowrap', lineHeight: 1.2}}>
    <Typed phrase={phrase} shown={shown} />
  </div>
);
const Row: React.FC<{top: number; children: React.ReactNode}> = ({top, children}) => (
  <div style={{position: 'absolute', left: 566, top, display: 'flex', gap: 16}}>{children}</div>
);

/* --------------------------- the six staged examples --------------------------- */

const IntroSeg: React.FC = () => {
  const t = useT();
  const doc = pop(t, T.intro, 12, 210);
  return (
    <>
      <Ill>
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, opacity: Math.min(1, doc * 2)}}>
          <div style={{width: 120, height: 130, borderRadius: 20, border: `5px solid ${C.ink}`, background: C.white, boxShadow: `8px 8px 0 ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            <DocIcon size={76} stroke={2} />
          </div>
          <div style={{fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 84, letterSpacing: -2, background: C.mint, padding: '0 14px', borderRadius: 18}}>J3016</div>
        </div>
      </Ill>
      <div style={{position: 'absolute', left: 566, top: 8, fontFamily: FONT_UI, fontWeight: 800, fontSize: 54, whiteSpace: 'nowrap'}}>
        <Typed phrase="The SAE J3016 standard" shown={['The', 'SAE', 'J3016', 'standard']} />
      </div>
      <div style={{position: 'absolute', left: 566, top: 80, fontFamily: FONT_UI, fontWeight: 700, fontSize: 46, whiteSpace: 'nowrap', color: C.inkSoft}}>
        <Typed phrase="six levels of driving automation" />
      </div>
      <div style={{position: 'absolute', left: 566, top: 140, fontFamily: FONT_UI, fontWeight: 800, fontSize: 46, whiteSpace: 'nowrap'}}>
        <Typed phrase="from Level Zero to Level Five" shown={['from', 'Level', '0', 'to', 'Level', '5']} wordStyle={(k) => (k === 2 || k === 5 ? {background: C.mint, borderRadius: 12, padding: '0 10px'} : {})} />
      </div>
    </>
  );
};

const AebSeg: React.FC = () => {
  const t = useT();
  const run = prog(t, T.aeb, T.moment - T.aeb + 0.45, (n) => 1 - (1 - n) * (1 - n));
  const brake = t >= T.intervenes && t < T.moment + 0.5;
  const carX = 18 + 235 * run;
  const flash = brake ? 0.55 + 0.45 * Math.sin(t * 22) : 0;
  const pulse = pop(t, T.intervenes, 11, 220);
  return (
    <>
      <Ill>
        <RoadLine y={148} t={t} speed={run < 0.98 ? 120 * (1 - run) : 0} />
        <div style={{position: 'absolute', left: carX, top: 62}}>
          <CarSide w={160} brake={brake} />
          {brake ? <div style={{position: 'absolute', left: -34, top: 32, width: 36, height: 26, opacity: flash, background: `radial-gradient(circle, ${C.coral} 0, rgba(255,92,77,0) 70%)`}} /> : null}
        </div>
        {/* an obstacle ahead */}
        <svg width="70" height="86" viewBox="0 0 70 86" style={{position: 'absolute', left: 430, top: 62}}>
          <path d="M35 6 56 70H14z" fill="#FFB86B" stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
          <path d="M26 38H44M20 56H50" stroke={C.white} strokeWidth="5" />
          <rect x="6" y="70" width="58" height="10" rx="4" fill={C.ink} />
        </svg>
      </Ill>
      <Title phrase="Automatic emergency braking" />
      <Row top={86}>
        <Chip at={T.intervenes} tone="sys" icon={<WarnIcon size={38} stroke={2.6} />}>
          brakes for a moment
        </Chip>
      </Row>
      {/* a timeline: only a short stretch of the trip is automatic */}
      <div style={{position: 'absolute', left: 566, top: 160, width: 500, height: 26, borderRadius: 13, background: C.grayLight, border: `4px solid ${C.ink}`, boxSizing: 'border-box', overflow: 'hidden', opacity: prog(t, T.intervenes, 0.3)}}>
        <div style={{position: 'absolute', left: 250, top: 0, width: 64 * Math.min(1, pulse), height: 26, background: C.mint, borderLeft: `4px solid ${C.ink}`, borderRight: `4px solid ${C.ink}`, boxSizing: 'border-box'}} />
      </div>
      <div style={{position: 'absolute', left: 1086, top: 158, fontFamily: FONT_UI, fontWeight: 800, fontSize: 26, color: C.inkSoft, opacity: prog(t, T.notCont, 0.3), whiteSpace: 'nowrap'}}>not continuous driving</div>
    </>
  );
};

const AccSeg: React.FC = () => {
  const t = useT();
  const sway = Math.sin(t * 2.4) * 3;
  return (
    <>
      <Ill>
        <RoadLine y={148} t={t} speed={70} />
        <div style={{position: 'absolute', left: 300, top: 66 + sway * 0.4}}>
          <CarSide w={140} fill="#EDEFEE" />
        </div>
        <div style={{position: 'absolute', left: 60, top: 58}}>
          <CarSide w={160} fill={C.mint} driver />
        </div>
        {/* the gap the system holds */}
        <div style={{position: 'absolute', left: 232, top: 98, width: 62, height: 0, borderTop: `5px dashed ${C.ink}`, opacity: prog(t, T.speed, 0.3)}} />
        <div style={{position: 'absolute', left: 376, top: 14, opacity: prog(t, T.speed, 0.3)}}>
          <GaugeIcon size={56} stroke={2.4} />
        </div>
      </Ill>
      <Title phrase="Adaptive cruise control alone" />
      <Row top={84}>
        <Chip at={T.speed} tone="sys" icon={<GaugeIcon size={40} stroke={2.6} />}>
          speed: system
        </Chip>
        <Chip at={T.driverSteers} tone="human" icon={<WheelIcon size={40} stroke={2.4} />}>
          steering: driver
        </Chip>
      </Row>
      <div style={{position: 'absolute', left: 566, top: 152, fontFamily: FONT_UI, fontWeight: 700, fontSize: 34, color: C.inkSoft, opacity: prog(t, T.driverSteers + 0.2, 0.3)}}>
        Level 1: one task is assisted
      </div>
    </>
  );
};

const LcSeg: React.FC = () => {
  const t = useT();
  const settle = prog(t, T.helpsSteer, 0.9);
  const drift = (1 - settle) * 34 * Math.sin(t * 3.2) + (1 - settle) * 16;
  return (
    <>
      <Ill>
        <div style={{position: 'absolute', left: 0, right: 0, top: 22, height: 6, background: C.ink}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 146, height: 6, background: C.ink}} />
        <RoadLine y={85} t={t} speed={110} />
        <div style={{position: 'absolute', left: 180, top: 62 + drift}}>
          <TopCar w={150} />
        </div>
        <div style={{position: 'absolute', left: 360, top: 56, opacity: prog(t, T.helpsSteer, 0.3)}}>
          <LanesIcon size={64} stroke={2.2} />
        </div>
      </Ill>
      <Title phrase="Lane-centering alone" />
      <Row top={84}>
        <Chip at={T.helpsSteer} tone="sys" icon={<WheelIcon size={40} stroke={2.4} />}>
          steering: system
        </Chip>
        <Chip at={T.driverSpeed} tone="human" icon={<GaugeIcon size={40} stroke={2.6} />}>
          speed: driver
        </Chip>
      </Row>
      <div style={{position: 'absolute', left: 566, top: 152, fontFamily: FONT_UI, fontWeight: 700, fontSize: 34, color: C.inkSoft, opacity: prog(t, T.driverSpeed + 0.2, 0.3)}}>
        Still Level 1: one task assisted
      </div>
    </>
  );
};

const L2Seg: React.FC = () => {
  const t = useT();
  const eyes = pop(t, T.mustWatch + 0.3, 12, 210);
  const gaze = prog(t, T.watch - 0.1, 0.5);
  return (
    <>
      <Ill>
        <RoadLine y={148} t={t} speed={80} />
        <div style={{position: 'absolute', left: 40, top: 70}}>
          <CarSide w={230} fill={C.mint} driver />
        </div>
        {/* the driver's eyes stay on the road */}
        <div style={{position: 'absolute', left: 126, top: 22, opacity: Math.min(1, eyes * 2), transform: `scale(${Math.min(1.08, eyes)})`}}>
          <EyeIcon size={58} stroke={2.6} />
        </div>
        <div style={{position: 'absolute', left: 190, top: 52, width: 290 * gaze, height: 0, borderTop: `5px dashed ${C.ink}`, transform: 'rotate(8deg)', transformOrigin: 'left center'}} />
        <div style={{position: 'absolute', left: 452, top: 84, opacity: gaze}}>
          <FlagIcon size={44} stroke={2.4} />
        </div>
      </Ill>
      <Title phrase="steering and speed together" shown={['Steering', 'and', 'speed', 'together']} />
      <Row top={76}>
        <Chip at={T.steering} tone="sys" icon={<WheelIcon size={38} stroke={2.4} />}>
          steering: system
        </Chip>
        <Chip at={T.speedW} tone="sys" icon={<GaugeIcon size={38} stroke={2.6} />}>
          speed: system
        </Chip>
      </Row>
      <Row top={140}>
        <Chip at={T.watch} tone="human" icon={<EyeIcon size={38} stroke={2.6} />}>
          driver watches the road
        </Chip>
        <Chip at={T.ready} tone="human" icon={<PersonIcon size={38} stroke={2.4} />}>
          ready to act
        </Chip>
      </Row>
    </>
  );
};

const L3Seg: React.FC = () => {
  const t = useT();
  const zone = pop(t, T.underSpecific, 12, 200);
  const off = pop(t, T.stopMon, 12, 210);
  const bell = pop(t, T.takeOver - 0.3, 11, 220);
  return (
    <>
      <Ill>
        <div style={{position: 'absolute', left: 22, top: 18, width: 474, height: 128, borderRadius: 24, border: `5px dashed ${C.mintDeep}`, background: 'rgba(46,237,180,0.14)', opacity: Math.min(1, zone * 2), boxSizing: 'border-box'}} />
        <RoadLine y={134} t={t} speed={100} />
        <div style={{position: 'absolute', left: 60, top: 58}}>
          <CarSide w={210} fill={C.mint} driver />
        </div>
        <div style={{position: 'absolute', left: 120, top: 18, opacity: Math.min(1, off * 2), transform: `scale(${Math.min(1.08, off)})`}}>
          <EyeOffIcon size={54} stroke={2.6} color={C.inkSoft} />
        </div>
        <div style={{position: 'absolute', left: 396, top: 38, opacity: Math.min(1, bell * 2), transform: `scale(${Math.min(1.1, bell)}) rotate(${Math.sin(t * 18) * 8 * (t < T.takeOver + 0.8 ? 1 : 0)}deg)`}}>
          <BellIcon size={80} stroke={2.4} />
        </div>
      </Ill>
      <Title phrase="a system can drive" shown={['A', 'system', 'can', 'drive']} />
      <Row top={76}>
        <Chip at={T.underSpecific} tone="sys" icon={<LanesIcon size={38} stroke={2.4} />}>
          specific conditions
        </Chip>
        <Chip at={T.stopMon} tone="off" icon={<EyeOffIcon size={38} stroke={2.6} />}>
          may stop monitoring
        </Chip>
      </Row>
      <Row top={140}>
        <Chip at={T.asks} tone="human" icon={<BellIcon size={38} stroke={2.6} />}>
          system asks: take over
        </Chip>
      </Row>
    </>
  );
};

const L4Seg: React.FC = () => {
  const t = useT();
  const zone = pop(t, T.mapped - 0.1, 12, 200);
  const drive = ((t * 36) % 300);
  return (
    <>
      <Ill>
        {/* a small street map */}
        <svg width="520" height="176" viewBox="0 0 520 176" style={{position: 'absolute', left: 0, top: 0}}>
          {[40, 100, 150].map((y) => (
            <path key={y} d={`M0 ${y}H520`} stroke="#D3DAD7" strokeWidth="10" />
          ))}
          {[70, 190, 310, 430].map((x) => (
            <path key={x} d={`M${x} 0V176`} stroke="#D3DAD7" strokeWidth="10" />
          ))}
        </svg>
        <div style={{position: 'absolute', left: 60, top: 18, width: 340, height: 140, borderRadius: 26, border: `6px dashed ${C.mintDeep}`, background: 'rgba(46,237,180,0.16)', opacity: Math.min(1, zone * 2), boxSizing: 'border-box'}} />
        {/* the driverless taxi stays inside the zone */}
        <div style={{position: 'absolute', left: 82 + (drive > 150 ? 300 - drive : drive) * 0.8, top: 80}}>
          <CarSide w={104} fill={C.white} />
        </div>
        <div style={{position: 'absolute', left: 410, top: 26, opacity: Math.min(1, zone * 2)}}>
          <PinIcon size={60} stroke={2.4} />
        </div>
      </Ill>
      <Title phrase="A driverless robotaxi" />
      <Row top={86}>
        <Chip at={T.mapped} tone="sys" icon={<PinIcon size={40} stroke={2.4} />}>
          only in a mapped zone
        </Chip>
      </Row>
    </>
  );
};

const L5Seg: React.FC = () => {
  const t = useT();
  const items = [
    {icon: <SunIcon size={46} stroke={2.4} />, x: 62, y: 20},
    {icon: <RainIcon size={46} stroke={2.4} />, x: 190, y: 14},
    {icon: <SnowIcon size={46} stroke={2.4} />, x: 316, y: 14},
    {icon: <MoonIcon size={46} stroke={2.4} />, x: 430, y: 20},
  ];
  return (
    <>
      <Ill>
        <RoadLine y={148} t={t} speed={100} />
        {items.map((it, i) => {
          const v = pop(t, T.allCond + 0.08 * i, 12, 200);
          return (
            <div key={i} style={{position: 'absolute', left: it.x, top: it.y, opacity: Math.min(1, v * 2), transform: `scale(${0.6 + 0.4 * Math.min(1.1, v)})`}}>
              {it.icon}
            </div>
          );
        })}
        <div style={{position: 'absolute', left: 150, top: 74}}>
          <CarSide w={210} fill={C.white} />
        </div>
      </Ill>
      <Title phrase="Level Five would mean" shown={['Level', '5', 'would', 'mean']} />
      <Row top={76}>
        <Chip at={T.allCond} tone="sys" icon={<SunIcon size={38} stroke={2.4} />}>
          all conditions
        </Chip>
        <Chip at={T.noHuman} tone="sys" icon={<XIcon size={38} stroke={3.2} />}>
          no human driver
        </Chip>
      </Row>
    </>
  );
};

const KeySeg: React.FC = () => {
  const t = useT();
  const strike = prog(t, T.called + 0.4, 0.35);
  const v = pop(t, T.key, 12, 200);
  return (
    <>
      <Ill>
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: Math.min(1, v * 2)}}>
          <div style={{position: 'relative', padding: '8px 26px', borderRadius: 18, border: `5px solid ${C.ink}`, background: C.white, fontFamily: FONT_UI, fontWeight: 800, fontSize: 42, whiteSpace: 'nowrap', boxShadow: `6px 6px 0 ${C.grayLight}`}}>
            “DriveAssist Plus”
            <div style={{position: 'absolute', left: 14, top: '50%', height: 6, width: `calc(${strike * 100}% - 28px)`, background: C.coral, borderRadius: 3}} />
          </div>
          <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 28, color: C.inkSoft, opacity: prog(t, T.called, 0.3)}}>a made-up feature name</div>
        </div>
      </Ill>
      <div style={{position: 'absolute', left: 566, top: 8, fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>
        <Typed phrase="The key question is not what a feature is called" shown={['The', 'key', 'question', 'is', 'not', 'what', 'a', 'feature', 'is', 'called.']} wordStyle={(k) => (k >= 5 ? {color: C.inkSoft} : {})} />
      </div>
      <Row top={72}>
        <Chip at={T.controls} tone="sys" icon={<GearIcon size={38} stroke={2.4} />}>
          what the system controls
        </Chip>
      </Row>
      <Row top={140}>
        <Chip at={T.human} tone="human" icon={<PersonIcon size={38} stroke={2.4} />}>
          what the human still has to do
        </Chip>
      </Row>
    </>
  );
};

/* ------------------------------ example cards ------------------------------ */

type Ex = {
  lvl: number;
  slot: number;
  appear: number;
  send: number;
  label: string;
  badges: React.ReactNode[];
};
const BADGE = 38;
const EXAMPLES: Ex[] = [
  {lvl: 0, slot: 0, appear: T.aeb, send: SEND.aeb, label: 'Automatic emergency braking', badges: [<WarnIcon key="a" size={BADGE} stroke={2.6} />]},
  {lvl: 1, slot: 0, appear: T.acc, send: SEND.acc, label: 'Adaptive cruise control alone', badges: [<GaugeIcon key="a" size={BADGE} stroke={2.6} />]},
  {lvl: 1, slot: 1, appear: T.lc, send: SEND.lc, label: 'Lane-centering alone', badges: [<WheelIcon key="a" size={BADGE} stroke={2.4} />]},
  {lvl: 2, slot: 0, appear: T.l2start, send: SEND.l2, label: 'Steering and speed together', badges: [<WheelIcon key="a" size={BADGE} stroke={2.4} />, <GaugeIcon key="b" size={BADGE} stroke={2.6} />, <EyeIcon key="c" size={BADGE} stroke={2.6} />]},
  {lvl: 3, slot: 0, appear: T.canDrive, send: SEND.l3, label: 'System drives in set conditions', badges: [<RobotIcon key="a" size={BADGE} stroke={2.2} />, <BellIcon key="b" size={BADGE} stroke={2.6} />]},
  {lvl: 4, slot: 0, appear: T.l4start, send: SEND.l4, label: 'Driverless robotaxi, mapped zone', badges: [<PinIcon key="a" size={BADGE} stroke={2.4} />]},
  {lvl: 5, slot: 0, appear: T.allCond, send: SEND.l5, label: 'Any conditions, no human driver', badges: [<SunIcon key="a" size={BADGE} stroke={2.4} />]},
];

const ExampleCard: React.FC<{ex: Ex}> = ({ex}) => {
  const t = useT();
  const vIn = pop(t, ex.appear - 0.03, 13, 210);
  if (t < ex.appear - 0.03) return null;
  const k = prog(t, ex.send, FLY, easeInOut);
  const fromX = WAIT.x;
  const fromY = WAIT.y;
  const toX = colX(ex.lvl);
  const toY = slotY(ex.slot);
  const x = fromX + (toX - fromX) * k;
  const y = fromY + (toY - fromY) * k - Math.sin(k * Math.PI) * 26;
  const sc = 1 + 0.0 * k;
  const landed = t >= ex.send + FLY;
  const bounce = landed ? Math.max(0, 1 - (t - ex.send - FLY) * 5) : 0;
  const human = ex.lvl <= 2;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: COL_W,
        height: CARD_H,
        boxSizing: 'border-box',
        borderRadius: 30,
        border: `5px solid ${C.ink}`,
        background: C.white,
        boxShadow: `8px 8px 0 ${human ? C.coralSoft : C.mint}`,
        fontFamily: FONT_UI,
        padding: '9px 14px',
        opacity: Math.min(1, vIn * 2),
        transform: `scale(${(0.8 + 0.2 * Math.min(1.06, vIn)) * sc * (1 + 0.04 * bounce)})`,
        zIndex: k > 0 && k < 1 ? 5 : 2,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
        <CarIcon size={48} stroke={2} />
        {ex.badges.map((b, i) => (
          <div key={i} style={{width: 46, height: 46, borderRadius: '50%', background: human ? C.coralSoft : C.mintSoft, border: `3.5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'}}>
            {React.cloneElement(ex.badges[i] as React.ReactElement, {size: 26})}
          </div>
        ))}
      </div>
      <div style={{marginTop: 4, fontWeight: 800, fontSize: 24, lineHeight: 1.1}}>{ex.label}</div>
    </div>
  );
};

/* --------------------------------- scene --------------------------------- */

export const R4Cars: React.FC = () => {
  const t = useT();
  const open = Math.min(prog(t, T.cars - 0.05, 0.3), 1 - prog(t, T.intro - 0.3, 0.3));
  const SEGS = [
    {from: T.intro, node: <IntroSeg />},
    {from: T.aeb, node: <AebSeg />},
    {from: T.acc, node: <AccSeg />},
    {from: T.lc, node: <LcSeg />},
    {from: T.l2start, node: <L2Seg />},
    {from: T.l3start, node: <L3Seg />},
    {from: T.l4start, node: <L4Seg />},
    {from: T.l5, node: <L5Seg />},
    {from: T.key, node: <KeySeg />},
  ];
  const ladder = prog(t, T.intro - 0.05, 0.3);

  // bins that glow: a landing example, or a level the narrator is naming
  const glows: [number, number][] = [
    [0, T.from0],
    [5, T.to5],
    [0, SEND.aeb],
    [1, SEND.acc],
    [1, SEND.lc],
    [2, SEND.l2],
    [3, T.l3],
    [4, SEND.l4],
    [5, T.l5],
    [5, SEND.l5],
  ];
  const glow = (i: number) => glows.some(([b, s]) => b === i && t >= s && t < s + 1.3);
  const br02 = pop(t, T.mustWatch, 12, 200);
  const br35 = pop(t, T.l3 + 0.1, 12, 200);
  const flag5 = pop(t, T.l5 + 0.2, 12, 210);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* opener: cars */}
      <div style={{position: 'absolute', inset: 0, opacity: open, display: open > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={440 + Math.sin(t * 9) * 2} style={{transform: `translateX(${(1 - prog(t, T.cars, 0.9)) * -500}px)`}}>
          <CarSide w={560} fill={C.mint} driver />
        </At>
        <div style={{position: 'absolute', left: 300, right: 300, top: 600, height: 8, backgroundImage: `repeating-linear-gradient(90deg, ${C.ink} 0 50px, transparent 50px 100px)`, backgroundPositionX: -((t * 220) % 100)}} />
        <At x={960} y={730} style={{width: 1400}}>
          <Spoken phrase="Now let’s look at cars" size={92} highlight={[4]} />
        </At>
      </div>

      {/* the Level 0–5 ladder */}
      <div style={{position: 'absolute', inset: 0, opacity: ladder, display: ladder > 0.001 ? 'block' : 'none'}}>
        {/* staging card */}
        <Card x={STAGE.x} y={STAGE.y} w={STAGE.w} h={STAGE.h} shadow={C.grayLight} style={enter(t, T.intro - 0.05, {dy: -30, s: 0.96})}>
          {SEGS.map((s, i) => {
            const next = SEGS[i + 1];
            const a = Math.min(prog(t, s.from - 0.05, 0.25), next ? 1 - prog(t, next.from - 0.3, 0.25) : 1);
            return (
              <div key={i} style={{position: 'absolute', inset: 0, opacity: a, display: a > 0.001 ? 'block' : 'none'}}>
                {s.node}
              </div>
            );
          })}
          {/* the waiting spot for the next example to sort */}
          <div style={{position: 'absolute', left: WAIT.x - STAGE.x - 5 - 6, top: WAIT.y - STAGE.y - 5 - 6, width: COL_W + 12, height: CARD_H + 12, borderRadius: 34, border: `4px dashed ${C.grayLight}`, boxSizing: 'border-box', opacity: 1 - prog(t, T.key - 0.3, 0.3)}} />
        </Card>

        {/* six columns */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const at = T.levels + i * 0.2;
          const v = pop(t, at, 12, 210);
          const on = glow(i);
          return (
            <React.Fragment key={i}>
              <div style={{position: 'absolute', left: colX(i), top: BODY_Y, width: COL_W, height: BIN.y - BODY_Y - 12, borderRadius: 30, border: `4px dashed ${C.gray}`, boxSizing: 'border-box', opacity: Math.min(0.5, Math.max(v, pop(t, T.intro + 0.35 + i * 0.12, 13, 190)))}} />
              <div
                style={{
                  position: 'absolute',
                  left: colX(i),
                  top: BIN.y,
                  width: COL_W,
                  height: BIN.h,
                  borderRadius: 28,
                  border: `5px solid ${C.ink}`,
                  boxSizing: 'border-box',
                  background: on ? C.mint : C.white,
                  boxShadow: `0 8px 0 ${on ? C.ink : C.grayLight}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  fontFamily: FONT_UI,
                  fontWeight: 800,
                  fontSize: 44,
                  opacity: Math.min(1, v * 2),
                  transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${on ? 1.04 : 1})`,
                }}
              >
                {i === 5 ? <FlagIcon size={40} stroke={2.4} /> : null}
                Level {i}
              </div>
            </React.Fragment>
          );
        })}

        {/* Level 5 is the endpoint */}
        <At x={colX(5) + COL_W / 2} y={BODY_Y + 250} opacity={Math.min(1, flag5 * 2)} scale={Math.min(1.05, flag5)} rotate={-4}>
          <Sticker size={34} bg={C.mint}>
            <FlagIcon size={36} stroke={2.4} />
            endpoint
          </Sticker>
        </At>

        {EXAMPLES.map((ex) => (
          <ExampleCard key={ex.label} ex={ex} />
        ))}

        {/* who is driving */}
        <div
          style={{
            position: 'absolute',
            left: colX(0),
            top: BRACKET.y,
            width: 3 * COL_W + 2 * COL_GAP,
            height: BRACKET.h,
            borderRadius: 30,
            border: `5px solid ${C.ink}`,
            boxSizing: 'border-box',
            background: C.coralSoft,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            fontFamily: FONT_UI,
            fontWeight: 800,
            fontSize: 30,
            whiteSpace: 'nowrap',
            opacity: Math.min(1, br02 * 2),
            transform: `translateY(${(1 - Math.min(1, br02)) * 30}px)`,
          }}
        >
          <PersonIcon size={40} stroke={2.4} />
          Levels 0–2: the human drives and supervises
        </div>
        <div
          style={{
            position: 'absolute',
            left: colX(3),
            top: BRACKET.y,
            width: 3 * COL_W + 2 * COL_GAP,
            height: BRACKET.h,
            borderRadius: 30,
            border: `5px solid ${C.ink}`,
            boxSizing: 'border-box',
            background: C.mint,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            fontFamily: FONT_UI,
            fontWeight: 800,
            fontSize: 30,
            whiteSpace: 'nowrap',
            opacity: Math.min(1, br35 * 2),
            transform: `translateY(${(1 - Math.min(1, br35)) * 30}px)`,
          }}
        >
          <RobotIcon size={40} stroke={2.2} />
          Levels 3–5: the system does the driving
        </div>
      </div>
    </div>
  );
};
