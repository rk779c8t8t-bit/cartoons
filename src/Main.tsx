import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { CameraFX } from "./components/CameraFX";
import { Grade } from "./components/Grade";
import { Preload } from "./components/Preload";
import { VIDEO } from "./config/video";
import { Banner } from "./scenes/Banner";
import { Contracts } from "./scenes/Contracts";
import { Fanta } from "./scenes/Fanta";
import { Intro } from "./scenes/Intro";
import { Metro } from "./scenes/Metro";

export const Main: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Audio src={staticFile(VIDEO.audio)} />
    <Preload>
      <CameraFX>
        <Metro />
        <Banner />
        <Fanta />
        <Contracts />
        <Grade />
        <Intro />
      </CameraFX>
    </Preload>
  </AbsoluteFill>
);
