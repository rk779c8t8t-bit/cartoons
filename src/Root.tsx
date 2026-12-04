import React from "react";
import { Composition } from "remotion";
import { NaviTrailer } from "./Video";
import { FPS, TOTAL_FRAMES } from "./lib/time";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="NaviTrailer"
      component={NaviTrailer}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1920}
      height={1080}
    />
  );
};
