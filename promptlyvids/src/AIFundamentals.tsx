import React from 'react';
import {Audio, staticFile} from 'remotion';
import {Background} from './Background';
import {Captions} from './Captions';
import {Tracker} from './Tracker';
import {cue} from './lib/cues';
import {Scene} from './lib/ui';
import {NARRATION_SECONDS, TAIL_SECONDS} from './lib/timing';
import {S1Hook} from './scenes/S1Hook';
import {S2NarrowAGI} from './scenes/S2NarrowAGI';
import {S3Question} from './scenes/S3Question';
import {S4ML} from './scenes/S4ML';
import {S5NeuralNet} from './scenes/S5NeuralNet';
import {S5bLLM} from './scenes/S5bLLM';
import {S6Halluc} from './scenes/S6Halluc';
import {S7Turing} from './scenes/S7Turing';
import {S8Transformer} from './scenes/S8Transformer';
import {S9Recap} from './scenes/S9Recap';

// Each scene starts a hair before its first sentence and overlaps the next by OVERLAP for a cross-fade.
const LEAD = 0.12;
const OVERLAP = 0.3;
const B = {
  s2: cue('Let’s start') - LEAD,
  s3: cue('So how does') - LEAD,
  s4: cue('One common approach') - LEAD,
  s5: cue('A neural network') - LEAD,
  s5b: cue('That brings us') - LEAD,
  s6: cue('But sounding') - LEAD,
  s7: cue('People have been') - LEAD,
  s8: cue('Much later') - LEAD,
  s9: cue('Here’s the big picture') - LEAD,
};
const END = NARRATION_SECONDS + TAIL_SECONDS;

export const AIFundamentals: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#FBFBF8'}}>
    {/* narration-adv.wav = the ElevenLabs file trimmed by 42.7 ms: the MP4's AAC encode adds exactly that much start-up delay, so this lands the audio on the frame-accurate timings */}
    <Audio src={staticFile('narration-adv.wav')} />
    <Background />
    <Scene from={0} to={B.s2 + OVERLAP} inDur={0.01}>
      <S1Hook />
    </Scene>
    <Scene from={B.s2} to={B.s3 + OVERLAP}>
      <S2NarrowAGI />
    </Scene>
    <Scene from={B.s3} to={B.s4 + OVERLAP}>
      <S3Question />
    </Scene>
    <Scene from={B.s4} to={B.s5 + OVERLAP}>
      <S4ML />
    </Scene>
    <Scene from={B.s5} to={B.s5b + OVERLAP}>
      <S5NeuralNet />
    </Scene>
    <Scene from={B.s5b} to={B.s6 + OVERLAP}>
      <S5bLLM />
    </Scene>
    <Scene from={B.s6} to={B.s7 + OVERLAP}>
      <S6Halluc />
    </Scene>
    <Scene from={B.s7} to={B.s8 + OVERLAP}>
      <S7Turing />
    </Scene>
    <Scene from={B.s8} to={B.s9 + OVERLAP}>
      <S8Transformer />
    </Scene>
    <Scene from={B.s9} to={END} inDur={0.35} outDur={0.01}>
      <S9Recap />
    </Scene>
    <Tracker />
    <Captions />
  </div>
);

export const DURATION_FRAMES = Math.ceil(END * 30);
