import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import { FilmGrain, Letterbox, ReconstructionBadge, Vignette } from "./components/Overlays";
import { Subtitles } from "./components/Subtitles";
import { loadFonts } from "./lib/fonts";
import { clamp, FPS, sceneDuration, sceneFrom } from "./lib/time";
import { Collapse } from "./scenes/Collapse";
import { Comeback } from "./scenes/Comeback";
import { Final } from "./scenes/Final";
import { GoldenEra } from "./scenes/GoldenEra";
import { Intro } from "./scenes/Intro";
import { Question } from "./scenes/Question";

loadFonts();

/**
 * «NAVI — От вершины до падения». Монтажная линейка: тайминги сцен и
 * раскладка озвучки берутся из src/data/timeline.json (её же читает
 * scripts/build_audio.py), поэтому картинка, голос и субтитры не расходятся.
 */
export const NaviTrailer: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const badge = interpolate(t, [8.6, 9.4, 77.0, 77.8], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence from={sceneFrom("intro")} durationInFrames={sceneDuration("intro")} name="1 · Хук">
        <Intro />
      </Sequence>
      <Sequence from={sceneFrom("golden")} durationInFrames={sceneDuration("golden")} name="2 · Золотая эпоха">
        <GoldenEra />
      </Sequence>
      <Sequence from={sceneFrom("collapse")} durationInFrames={sceneDuration("collapse")} name="3 · Перелом">
        <Collapse />
      </Sequence>
      <Sequence from={sceneFrom("comeback")} durationInFrames={sceneDuration("comeback")} name="4 · Новая эпоха">
        <Comeback />
      </Sequence>
      <Sequence from={sceneFrom("question")} durationInFrames={sceneDuration("question")} name="5 · Главный вопрос">
        <Question />
      </Sequence>
      <Sequence from={sceneFrom("final")} durationInFrames={sceneDuration("final")} name="6 · Финал">
        <Final />
      </Sequence>

      <Vignette />
      <FilmGrain />
      <Letterbox />
      <ReconstructionBadge opacity={badge * 0.9} />
      <Subtitles />

      {/* Озвучка — отдельная дорожка; музыка и SFX уже «приседают» под голос. */}
      <Audio src={staticFile("audio/voiceover.wav")} />
      <Audio src={staticFile("audio/music.wav")} />
      <Audio src={staticFile("audio/sfx.wav")} />
    </AbsoluteFill>
  );
};
