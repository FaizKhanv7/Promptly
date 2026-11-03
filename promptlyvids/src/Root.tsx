import React from 'react';
import {Composition, continueRender, delayRender} from 'remotion';
import {AIFundamentals, DURATION_FRAMES} from './AIFundamentals';
import {PracticalAI, PRACTICAL_FRAMES} from './practical/PracticalAI';
import {EthicalAI, ETHICAL_FRAMES} from './ethical/EthicalAI';
import {RealWorldAI, REAL_FRAMES} from './real/RealWorldAI';
import {CreativeAI, CREATIVE_FRAMES} from './creative/CreativeAI';
import {FutureAI, FUTURE_FRAMES} from './future/FutureAI';
import {SustainAI, SUSTAIN_FRAMES} from './sustain/SustainAI';
import {FPS, H, W, waitForFonts} from './lib/theme';

const fontsHandle = delayRender('fonts');
waitForFonts().then(() => continueRender(fontsHandle));

export const Root: React.FC = () => (
  <>
    <Composition id="AIFundamentals" component={AIFundamentals} width={W} height={H} fps={FPS} durationInFrames={DURATION_FRAMES} />
    <Composition id="PracticalAI" component={PracticalAI} width={W} height={H} fps={FPS} durationInFrames={PRACTICAL_FRAMES} />
    <Composition id="EthicalAI" component={EthicalAI} width={W} height={H} fps={FPS} durationInFrames={ETHICAL_FRAMES} />
    <Composition id="RealWorldAI" component={RealWorldAI} width={W} height={H} fps={FPS} durationInFrames={REAL_FRAMES} />
    <Composition id="CreativeAI" component={CreativeAI} width={W} height={H} fps={FPS} durationInFrames={CREATIVE_FRAMES} />
    <Composition id="FutureAI" component={FutureAI} width={W} height={H} fps={FPS} durationInFrames={FUTURE_FRAMES} />
    <Composition id="SustainAI" component={SustainAI} width={W} height={H} fps={FPS} durationInFrames={SUSTAIN_FRAMES} />
  </>
);
