import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { useT, useVertical } from "./anim";

/** Единый «клей» ролика: плёночное зерно и виньетка. */
export const Grade: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const t = useT();
  const [w, h] = useVertical() ? [270, 480] : [480, 270];
  const f = Math.floor(t * 30);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const im = ctx.createImageData(w, h);
    let s = (f + 1) * 2654435761 >>> 0;
    for (let i = 0; i < im.data.length; i += 4) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const v = (s >>> 0) & 255;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  }, [f, w, h]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <canvas ref={ref} width={w} height={h}
        style={{ position: "absolute", width: "100%", height: "100%", opacity: 0.1, mixBlendMode: "overlay" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.6) 115%)" }} />
    </AbsoluteFill>
  );
};
