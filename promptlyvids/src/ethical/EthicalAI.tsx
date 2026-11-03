import React from 'react';
import {Audio, staticFile} from 'remotion';
import {Scene} from '../lib/ui';
import {Background} from './Background';
import {Captions} from './Captions';
import {cue} from './cues';
import {Header} from './Header';
import {NARRATION_SECONDS, TAIL_SECONDS} from './timing';
import {E1Hook} from './scenes/E1Hook';
import {E2Assist} from './scenes/E2Assist';
import {E3Disclosure} from './scenes/E3Disclosure';
import {E4Bias} from './scenes/E4Bias';
import {E5Privacy} from './scenes/E5Privacy';
import {E6Deepfake} from './scenes/E6Deepfake';
import {E7Literacy} from './scenes/E7Literacy';
import {E8Nist} from './scenes/E8Nist';
import {E10Final, E9Habits} from './scenes/E9Final';

export {NARRATION_SECONDS, TAIL_SECONDS};
export const ETHICAL_FRAMES = Math.ceil((NARRATION_SECONDS + TAIL_SECONDS) * 30);

// Each scene starts a hair before its first sentence and overlaps the next by OV for a cross-fade.
const LEAD = 0.12;
const OV = 0.3;
const S = {
  assist: cue('That’s the difference') - LEAD,
  disclosure: cue('When AI use is allowed') - LEAD,
  bias: cue('Responsible use also means') - LEAD,
  privacy: cue('Next, think about data privacy') - LEAD,
  deepfake: cue('AI can also make') - LEAD,
  literacy: cue('That pause is') - LEAD,
  nist: cue('These concerns matter') - LEAD,
  habits: cue('Here’s the habit') - LEAD,
  final: cue('Using AI responsibly means') - LEAD,
};
const END = NARRATION_SECONDS + TAIL_SECONDS;

export const EthicalAI: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#FBFBF8'}}>
    {/* ethical-narration-adv.wav = the ElevenLabs file trimmed by 42.7 ms: the MP4's AAC encode adds exactly that much start-up delay */}
    <Audio src={staticFile('ethical-narration-adv.wav')} />
    <Background />
    <Scene from={0} to={S.assist + OV} inDur={0.01}>
      <E1Hook />
    </Scene>
    <Scene from={S.assist} to={S.disclosure + OV}>
      <E2Assist />
    </Scene>
    <Scene from={S.disclosure} to={S.bias + OV}>
      <E3Disclosure />
    </Scene>
    <Scene from={S.bias} to={S.privacy + OV}>
      <E4Bias />
    </Scene>
    <Scene from={S.privacy} to={S.deepfake + OV}>
      <E5Privacy />
    </Scene>
    <Scene from={S.deepfake} to={S.literacy + OV}>
      <E6Deepfake />
    </Scene>
    <Scene from={S.literacy} to={S.nist + OV}>
      <E7Literacy />
    </Scene>
    <Scene from={S.nist} to={S.habits + OV}>
      <E8Nist />
    </Scene>
    <Scene from={S.habits} to={S.final + OV}>
      <E9Habits />
    </Scene>
    <Scene from={S.final} to={END} outDur={0.01}>
      <E10Final />
    </Scene>
    <Header />
    <Captions />
  </div>
);
