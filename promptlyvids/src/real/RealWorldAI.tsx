import React from 'react';
import {Audio, staticFile} from 'remotion';
import {Scene} from '../lib/ui';
import {Background} from './Background';
import {Captions} from './Captions';
import {cue} from './cues';
import {Header} from './Header';
import {NARRATION_SECONDS, TAIL_SECONDS} from './timing';
import {R1Hook} from './scenes/R1Hook';
import {R2Science} from './scenes/R2Science';
import {R3Health} from './scenes/R3Health';
import {R4Cars} from './scenes/R4Cars';
import {R5Recs} from './scenes/R5Recs';
import {R6Lending} from './scenes/R6Lending';
import {R7Careers} from './scenes/R7Careers';
import {R8Final} from './scenes/R8Final';

export {NARRATION_SECONDS, TAIL_SECONDS};
export const REAL_FRAMES = Math.ceil((NARRATION_SECONDS + TAIL_SECONDS) * 30);

// Each scene starts a hair before its first sentence and overlaps the next by OV for a cross-fade.
const LEAD = 0.12;
const OV = 0.3;
const S = {
  science: cue('Start with science') - LEAD,
  health: cue('In healthcare') - LEAD,
  cars: cue('Now let’s look at cars') - LEAD,
  recs: cue('AI also shapes what') - LEAD,
  lending: cue('In finance') - LEAD,
  careers: cue('Who works on these') - LEAD,
  final: cue('Across every industry') - LEAD,
};
const END = NARRATION_SECONDS + TAIL_SECONDS;

export const RealWorldAI: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#FBFBF8'}}>
    {/* real-narration-adv.wav = the ElevenLabs file trimmed by 42.7 ms: the MP4's AAC encode adds exactly that much start-up delay */}
    <Audio src={staticFile('real-narration-adv.wav')} />
    <Background />
    <Scene from={0} to={S.science + OV} inDur={0.01}>
      <R1Hook />
    </Scene>
    <Scene from={S.science} to={S.health + OV}>
      <R2Science />
    </Scene>
    <Scene from={S.health} to={S.cars + OV}>
      <R3Health />
    </Scene>
    <Scene from={S.cars} to={S.recs + OV}>
      <R4Cars />
    </Scene>
    <Scene from={S.recs} to={S.lending + OV}>
      <R5Recs />
    </Scene>
    <Scene from={S.lending} to={S.careers + OV}>
      <R6Lending />
    </Scene>
    <Scene from={S.careers} to={S.final + OV}>
      <R7Careers />
    </Scene>
    <Scene from={S.final} to={END} outDur={0.01}>
      <R8Final />
    </Scene>
    <Header />
    <Captions />
  </div>
);
