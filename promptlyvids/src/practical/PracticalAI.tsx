import React from 'react';
import {Audio, staticFile} from 'remotion';
import {Scene} from '../lib/ui';
import {Background} from './Background';
import {Captions} from './Captions';
import {cue} from './cues';
import {Header} from './Header';
import {NARRATION_SECONDS, TAIL_SECONDS} from './timing';
import {P1Tools} from './scenes/P1Tools';
import {P10Routine, P11Final} from './scenes/P10Routine';
import {P2Policy} from './scenes/P2Policy';
import {P3Ask} from './scenes/P3Ask';
import {P4Compare} from './scenes/P4Compare';
import {P5Engineering} from './scenes/P5Engineering';
import {P6Iterate} from './scenes/P6Iterate';
import {P7Study} from './scenes/P7Study';
import {P8Verify} from './scenes/P8Verify';
import {P9Citation} from './scenes/P9Citation';

export {NARRATION_SECONDS, TAIL_SECONDS};
export const PRACTICAL_FRAMES = Math.ceil((NARRATION_SECONDS + TAIL_SECONDS) * 30);

// Each scene starts a hair before its first sentence and overlaps the next by OV for a cross-fade.
const LEAD = 0.12;
const OV = 0.3;
const S = {
  policy: cue('Before you use one') - LEAD,
  asking: cue('Once you know') - LEAD,
  compare: cue('Compare these two prompts') - LEAD,
  engineering: cue('Writing prompts this way') - LEAD,
  iterate: cue('And your first prompt') - LEAD,
  study: cue('For school one of') - LEAD,
  habit: cue('There’s one more habit') - LEAD,
  citations: cue('Be especially careful') - LEAD,
  routine: cue('So here’s the practical routine') - LEAD,
  final: cue('AI is most useful') - LEAD,
};
const END = NARRATION_SECONDS + TAIL_SECONDS;

export const PracticalAI: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#FBFBF8'}}>
    {/* practical-narration-adv.wav = the ElevenLabs file trimmed by 42.7 ms: the MP4's AAC encode adds exactly that much start-up delay */}
    <Audio src={staticFile('practical-narration-adv.wav')} />
    <Background />
    <Scene from={0} to={S.policy + OV} inDur={0.01}>
      <P1Tools />
    </Scene>
    <Scene from={S.policy} to={S.asking + OV}>
      <P2Policy />
    </Scene>
    <Scene from={S.asking} to={S.compare + OV}>
      <P3Ask />
    </Scene>
    <Scene from={S.compare} to={S.engineering + OV}>
      <P4Compare />
    </Scene>
    <Scene from={S.engineering} to={S.iterate + OV}>
      <P5Engineering />
    </Scene>
    <Scene from={S.iterate} to={S.study + OV}>
      <P6Iterate />
    </Scene>
    <Scene from={S.study} to={S.habit + OV}>
      <P7Study />
    </Scene>
    <Scene from={S.habit} to={S.citations + OV}>
      <P8Verify />
    </Scene>
    <Scene from={S.citations} to={S.routine + OV}>
      <P9Citation />
    </Scene>
    <Scene from={S.routine} to={S.final + OV}>
      <P10Routine />
    </Scene>
    <Scene from={S.final} to={END} outDur={0.01}>
      <P11Final />
    </Scene>
    <Header />
    <Captions />
  </div>
);
