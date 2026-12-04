import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import subtitles from "../data/subtitles.json";
import { BODY } from "../lib/fonts";
import { clamp, FPS } from "../lib/time";
import { LETTERBOX } from "./Overlays";

/** Русские субтитры в нижней шторке каше, синхронизированные с озвучкой. */
export const Subtitles: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const cue = subtitles.find((c) => t >= c.start && t <= c.end);
  if (!cue) return null;
  const o = Math.min(
    interpolate(t, [cue.start, cue.start + 0.12], [0, 1], clamp),
    interpolate(t, [cue.end - 0.12, cue.end], [1, 0], clamp),
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: LETTERBOX,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: o,
      }}
    >
      <div
        style={{
          fontFamily: BODY,
          fontWeight: 600,
          fontSize: 38,
          color: "#F4F4F4",
          letterSpacing: "0.01em",
          textShadow: "0 2px 6px rgba(0,0,0,0.9)",
          maxWidth: 1600,
          textAlign: "center",
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};
