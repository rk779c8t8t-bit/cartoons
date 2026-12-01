import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {FPS, H, TOTAL_SEC, W} from './lib/theme';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="EminemLegend" component={Main} durationInFrames={TOTAL_SEC * FPS} fps={FPS} width={W} height={H} defaultProps={{offset: 0, audio: true}} />
    {/* first 15 seconds: style + sync check */}
    <Composition id="EminemPreview" component={Main} durationInFrames={15 * FPS} fps={FPS} width={W} height={H} defaultProps={{offset: 0, audio: true}} />
  </>
);
