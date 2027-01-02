import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import "@fontsource/dela-gothic-one/400.css";
import "@fontsource/unbounded/900.css";
import "@fontsource/rubik-wet-paint/400.css";
import "../styles/global.css";

/** Ждёт шрифты: текстуры с надписями нельзя строить раньше. */
export const Preload: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, set] = useState(false);
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(['400 80px "Dela Gothic One"', '900 80px "Unbounded"', '400 80px "Rubik Wet Paint"'].map((f) => document.fonts.load(f, "Династи Fanta cash … $")))
      .then(() => { set(true); continueRender(h); }).catch(cancelRender);
  }, [h]);
  return ready ? <>{children}</> : null;
};
