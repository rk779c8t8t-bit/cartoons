import React from "react";
import { Composition } from "remotion";
import { VIDEO } from "./config/video";
import { Main } from "./Main";

export const Root: React.FC = () => (
  <>
  <Composition id="Vertical" component={Main} width={VIDEO.vertical.width} height={VIDEO.vertical.height} fps={VIDEO.fps}
    durationInFrames={Math.round(VIDEO.duration * VIDEO.fps)} />
  <Composition id="Main" component={Main} width={VIDEO.width} height={VIDEO.height} fps={VIDEO.fps}
    durationInFrames={Math.round(VIDEO.duration * VIDEO.fps)} />
  </>
);
