import React from 'react';
import {C, FONT_UI} from '../../lib/theme';
import {easeInOut, enter, map, pop, prog, useT} from '../../lib/anim';
import {ArrowIcon, At, Card, CheckIcon, GearIcon, PersonIcon, Sticker} from '../../lib/ui';
import {cue, cueWord} from '../cues';
import {BagIcon, BankIcon, CarIcon, ChatIcon, FlaskIcon, HospitalIcon} from '../icons';
import {Bubble, Spoken} from '../ui';

const T = {
  chatbot: cue('AI isn’t only a chatbot'),
  shows: cue('It shows up in'),
  labs: cue('laboratories'),
  hospitals: cue('hospitals'),
  cars: cueWord('hospitals cars shopping apps and banks', 1),
  apps: cue('shopping apps'),
  banks: cue('and banks'),
  what: cue('What it does'),
  who: cue('and who makes the final decision'),
  depends: cue('depends on the setting'),
  setting: cue('on the setting'),
};

const TILES = [
  {label: 'chatbot', icon: <ChatIcon size={104} stroke={1.9} />, at: () => T.chatbot},
  {label: 'laboratories', icon: <FlaskIcon size={104} stroke={1.9} />, at: () => T.labs},
  {label: 'hospitals', icon: <HospitalIcon size={104} stroke={1.9} />, at: () => T.hospitals},
  {label: 'cars', icon: <CarIcon size={104} stroke={1.9} />, at: () => T.cars},
  {label: 'shopping apps', icon: <BagIcon size={104} stroke={1.9} />, at: () => T.apps},
  {label: 'banks', icon: <BankIcon size={104} stroke={1.9} />, at: () => T.banks},
];
const TILE_W = 250;
const TILE_GAP = 32;
const TILE_X0 = 130;
const TILE_Y = 330;
const TILE_H = 290;

export const R1Hook: React.FC = () => {
  const t = useT();
  const lead = 1 - prog(t, T.shows - 0.2, 0.3);
  const shrink = prog(t, T.shows, 0.75, easeInOut);
  const whatOn = pop(t, T.what, 12, 210);
  const whoOn = pop(t, T.who, 12, 210);
  const dep = pop(t, T.depends, 12, 210);
  const rowGlow = prog(t, T.setting - 0.1, 0.4);

  // the chat card starts large in the middle and settles into the first tile of the row
  const bx = 560 + (TILE_X0 - 560) * shrink;
  const by = 270 + (TILE_Y - 270) * shrink;
  const bw = 800 + (TILE_W - 800) * shrink;
  const bh = 400 + (TILE_H - 400) * shrink;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', inset: 0, opacity: lead, display: lead > 0.001 ? 'block' : 'none'}}>
        <At x={960} y={196} style={{width: 1700}}>
          <Spoken phrase="AI isn’t only a chatbot" size={92} highlight={[4]} />
        </At>
      </div>

      {/* the places AI shows up */}
      <div style={{position: 'absolute', inset: 0, opacity: Math.min(prog(t, T.shows - 0.05, 0.3), 1 - prog(t, T.what - 0.3, 0.3))}}>
        <At x={960} y={200} style={{width: 1700}}>
          <Spoken phrase="It shows up in" size={88} highlight={[2]} />
        </At>
      </div>

      {/* chat card -> first tile */}
      <Card x={bx} y={by} w={bw} h={bh} style={enter(t, 0.15, {dy: 40, s: 0.9})}>
        <div style={{position: 'absolute', inset: 0, opacity: 1 - map(shrink, 0, 0.4, 0, 1)}}>
          <Bubble from="user" at={0.25} x={30} y={36} w={560} size={36}>
            Can you help me?
          </Bubble>
          <Bubble from="ai" at={1.1} x={200} y={196} w={570} size={36}>
            Sure! What do you need?
          </Bubble>
        </div>
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, opacity: map(shrink, 0.5, 1, 0, 1)}}>
          {TILES[0].icon}
          <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30}}>{TILES[0].label}</div>
        </div>
      </Card>

      {/* the other places AI shows up */}
      {TILES.slice(1).map((tile, i) => {
        const v = pop(t, tile.at() - 0.05, 12, 210);
        return (
          <Card
            key={tile.label}
            x={TILE_X0 + (i + 1) * (TILE_W + TILE_GAP)}
            y={TILE_Y}
            w={TILE_W}
            h={TILE_H}
            style={{opacity: Math.min(1, v * 2), transform: `translateY(${(1 - Math.min(1, v)) * 60}px) scale(${0.8 + 0.2 * Math.min(1.06, v)})`}}
          >
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20}}>
              {tile.icon}
              <div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 29, whiteSpace: 'nowrap'}}>{tile.label}</div>
            </div>
          </Card>
        );
      })}

      {/* what it does, who decides, depends on the setting */}
      <At x={560} y={720} opacity={Math.min(1, whatOn * 2)} scale={Math.min(1.04, whatOn)}>
        <Sticker size={44} bg={C.white}>
          <GearIcon size={48} stroke={2.4} />
          what it does
        </Sticker>
      </At>
      <At x={1280} y={720} opacity={Math.min(1, whoOn * 2)} scale={Math.min(1.04, whoOn)}>
        <Sticker size={44} bg={C.coralSoft}>
          <PersonIcon size={48} stroke={2.4} />
          who makes the final decision
        </Sticker>
      </At>
      {/* the setting frames both */}
      <div style={{position: 'absolute', left: TILE_X0, top: 650, width: 6 * TILE_W + 5 * TILE_GAP, height: 0, borderTop: `7px solid ${C.mint}`, borderRadius: 4, opacity: rowGlow, transform: `scaleX(${rowGlow})`}} />
      <At x={960} y={832} opacity={Math.min(1, dep * 2)} scale={Math.min(1.05, dep)}>
        <Sticker size={50} bg={C.mint}>
          <ArrowIcon size={52} stroke={3} style={{transform: 'rotate(-90deg)'}} />
          depends on the setting
        </Sticker>
      </At>
    </div>
  );
};
