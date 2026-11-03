import React from 'react';
import {Audio, staticFile} from 'remotion';
import {Scene} from '../lib/ui';
import {Background} from './Background';
import {Captions} from './Captions';
import {cue} from './cues';
import {Header} from './Header';
import {NARRATION_SECONDS, TAIL_SECONDS} from './timing';
import {F1Hook} from './scenes/F1Hook';
import {F2Multimodal} from './scenes/F2Multimodal';
import {F3Agent} from './scenes/F3Agent';
import {F4Device} from './scenes/F4Device';
import {F5Agi} from './scenes/F5Agi';
import {F6Safety} from './scenes/F6Safety';
import {F7Eu} from './scenes/F7Eu';
import {F8Check} from './scenes/F8Check';
import {F9Final} from './scenes/F9Final';

export {NARRATION_SECONDS, TAIL_SECONDS};
export const FUTURE_FRAMES = Math.ceil((NARRATION_SECONDS + TAIL_SECONDS) * 30);

// Each scene starts a hair before its first sentence and overlaps the next by OV for a cross-fade.
const LEAD = 0.12;
const OV = 0.3;
const S = {
  multimodal: cue('One direction is multimodal') - LEAD,
  agent: cue('Another direction is the AI') - LEAD,
  device: cue('Then there’s on-device') - LEAD,
  agi: cue('What about artificial general') - LEAD,
  safety: cue('The International AI Safety') - LEAD,
  eu: cue('Rules are changing too') - LEAD,
  check: cue('The most durable AI') - LEAD,
  final: cue('The future is uncertain') - LEAD,
};
const END = NARRATION_SECONDS + TAIL_SECONDS;

export const FutureAI: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#FBFBF8'}}>
    {/* future-narration-adv.wav = the ElevenLabs file trimmed by 42.7 ms: the MP4's AAC encode adds exactly that much start-up delay */}
    <Audio src={staticFile('future-narration-adv.wav')} />
    <Background />
    <Scene from={0} to={S.multimodal + OV} inDur={0.01}>
      <F1Hook />
    </Scene>
    <Scene from={S.multimodal} to={S.agent + OV}>
      <F2Multimodal />
    </Scene>
    <Scene from={S.agent} to={S.device + OV}>
      <F3Agent />
    </Scene>
    <Scene from={S.device} to={S.agi + OV}>
      <F4Device />
    </Scene>
    <Scene from={S.agi} to={S.safety + OV}>
      <F5Agi />
    </Scene>
    <Scene from={S.safety} to={S.eu + OV}>
      <F6Safety />
    </Scene>
    <Scene from={S.eu} to={S.check + OV}>
      <F7Eu />
    </Scene>
    <Scene from={S.check} to={S.final + OV}>
      <F8Check />
    </Scene>
    <Scene from={S.final} to={END} outDur={0.01}>
      <F9Final />
    </Scene>
    <Header />
    <Captions />
  </div>
);
