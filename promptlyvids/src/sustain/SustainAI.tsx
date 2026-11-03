import React from 'react';
import {Audio, staticFile} from 'remotion';
import {Scene} from '../lib/ui';
import {Background} from './Background';
import {Captions} from './Captions';
import {cue} from './cues';
import {Header} from './Header';
import {NARRATION_SECONDS, TAIL_SECONDS} from './timing';
import {S1Hook} from './scenes/S1Hook';
import {S2Train} from './scenes/S2Train';
import {S3Carbon} from './scenes/S3Carbon';
import {S4Center} from './scenes/S4Center';
import {S5Iea} from './scenes/S5Iea';
import {S6Size} from './scenes/S6Size';
import {S7Neuro} from './scenes/S7Neuro';
import {S8Final} from './scenes/S8Final';

export {NARRATION_SECONDS, TAIL_SECONDS};
export const SUSTAIN_FRAMES = Math.ceil((NARRATION_SECONDS + TAIL_SECONDS) * 30);

// Each scene starts a hair before its first sentence and overlaps the next by OV for a cross-fade.
const LEAD = 0.12;
const OV = 0.3;
const S = {
  train: cue('First, separate training') - LEAD,
  carbon: cue('Electricity use also affects') - LEAD,
  dc: cue('Where does this computing') - LEAD,
  iea: cue('The International Energy Agency') - LEAD,
  size: cue('The size of a model') - LEAD,
  neuro: cue('Researchers are also exploring') - LEAD,
  final: cue('Here’s the practical idea') - LEAD,
};
const END = NARRATION_SECONDS + TAIL_SECONDS;

export const SustainAI: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#FBFBF8'}}>
    {/* sustain-narration-adv.wav = the ElevenLabs file trimmed by 42.7 ms: the MP4's AAC encode adds exactly that much start-up delay */}
    <Audio src={staticFile('sustain-narration-adv.wav')} />
    <Background />
    <Scene from={0} to={S.train + OV} inDur={0.01}>
      <S1Hook />
    </Scene>
    <Scene from={S.train} to={S.carbon + OV}>
      <S2Train />
    </Scene>
    <Scene from={S.carbon} to={S.dc + OV}>
      <S3Carbon />
    </Scene>
    <Scene from={S.dc} to={S.iea + OV}>
      <S4Center />
    </Scene>
    <Scene from={S.iea} to={S.size + OV}>
      <S5Iea />
    </Scene>
    <Scene from={S.size} to={S.neuro + OV}>
      <S6Size />
    </Scene>
    <Scene from={S.neuro} to={S.final + OV}>
      <S7Neuro />
    </Scene>
    <Scene from={S.final} to={END} outDur={0.01}>
      <S8Final />
    </Scene>
    <Header />
    <Captions />
  </div>
);
