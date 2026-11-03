import React from 'react';
import {Audio, staticFile} from 'remotion';
import {Scene} from '../lib/ui';
import {Background} from './Background';
import {Captions} from './Captions';
import {cue} from './cues';
import {Header} from './Header';
import {NARRATION_SECONDS, TAIL_SECONDS} from './timing';
import {C1Hook} from './scenes/C1Hook';
import {C2Diffusion} from './scenes/C2Diffusion';
import {C3Latent} from './scenes/C3Latent';
import {C4Collab} from './scenes/C4Collab';
import {C5Training} from './scenes/C5Training';
import {C6Copyright} from './scenes/C6Copyright';
import {C7Authorship} from './scenes/C7Authorship';
import {C8Final} from './scenes/C8Final';

export {NARRATION_SECONDS, TAIL_SECONDS};
export const CREATIVE_FRAMES = Math.ceil((NARRATION_SECONDS + TAIL_SECONDS) * 30);

// Each scene starts a hair before its first sentence and overlaps the next by OV for a cross-fade.
const LEAD = 0.12;
const OV = 0.3;
const S = {
  diffusion: cue('Many image generators use') - LEAD,
  latent: cue('A refinement called latent') - LEAD,
  collab: cue('Creative AI can also') - LEAD,
  training: cue('These systems learn patterns') - LEAD,
  copyright: cue('There’s also a separate') - LEAD,
  authorship: cue('This connects to the human') - LEAD,
  final: cue('The useful question') - LEAD,
};
const END = NARRATION_SECONDS + TAIL_SECONDS;

export const CreativeAI: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#FBFBF8'}}>
    {/* creative-narration-adv.wav = the ElevenLabs file trimmed by 42.7 ms: the MP4's AAC encode adds exactly that much start-up delay */}
    <Audio src={staticFile('creative-narration-adv.wav')} />
    <Background />
    <Scene from={0} to={S.diffusion + OV} inDur={0.01}>
      <C1Hook />
    </Scene>
    <Scene from={S.diffusion} to={S.latent + OV}>
      <C2Diffusion />
    </Scene>
    <Scene from={S.latent} to={S.collab + OV}>
      <C3Latent />
    </Scene>
    <Scene from={S.collab} to={S.training + OV}>
      <C4Collab />
    </Scene>
    <Scene from={S.training} to={S.copyright + OV}>
      <C5Training />
    </Scene>
    <Scene from={S.copyright} to={S.authorship + OV}>
      <C6Copyright />
    </Scene>
    <Scene from={S.authorship} to={S.final + OV}>
      <C7Authorship />
    </Scene>
    <Scene from={S.final} to={END} outDur={0.01}>
      <C8Final />
    </Scene>
    <Header />
    <Captions />
  </div>
);
