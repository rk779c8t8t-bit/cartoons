import React from 'react';
import { Composition } from 'remotion';
import { LastDecember } from './Video';
import { FPS, TOTAL_FRAMES } from './timeline/timeline';

export const RemotionRoot: React.FC = () => (
  <>
    {/* Master: vertical 9:16 */}
    <Composition id="LastDecember" component={LastDecember} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920} />
    {/* Same scenes re-framed for 16:9 (the rig keeps the short-side coverage) */}
    <Composition id="LastDecember-16x9" component={LastDecember} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
    {/* Fast preview */}
    <Composition id="LastDecember-preview" component={LastDecember} durationInFrames={TOTAL_FRAMES} fps={FPS} width={540} height={960} />
  </>
);
