import React from "react";
import { AbsoluteFill } from "remotion";
import { E, prog, useT } from "../components/anim";
import { Scene3D } from "../components/Scene3D";
import { Word } from "../components/Word";
import { LINE_4 as L, SCENES } from "../config/timings";
import { C, F } from "../config/theme";
import { buildBigBoy } from "../three/city";
import { buildContracts } from "../three/contracts";

const CUT = L.ogromnye.at - 0.033, GOLD = "linear-gradient(180deg,#fff6cf 14%,#ffd35a 44%,#b36a00 52%,#ffe28a 78%,#fff3c0)";
/** СЦЕНА 5. Великан над городом → башни контрактов → взрыв денег. */
export const Contracts: React.FC = () => {
  const t = useT();
  return (
    <>
      <Scene3D from={SCENES.contracts.from} to={CUT} build={buildBigBoy} />
      <Scene3D from={CUT} to={SCENES.contracts.to + 1} build={buildContracts} />
      <Word word={L.u} v={[220, 370, 220]} out={11.48} x={330} y={330} size={200} enter="pop" color={C.gold} />
      <Word word={L.bolshogo} v={[540, 1290, 270]} out={CUT} x={960} y={800} size={245} enter="depth" extrude="#5c3a00" fill={GOLD} />
      <Word word={L.malchika} v={[540, 1450, 150]} out={CUT} x={960} y={985} size={130} enter="up" font={F.wide} weight={900} color={C.white} spacing={0.06} />
      <Word word={L.ogromnye} v={[540, 1290, 300]} out={13.43} x={960} y={800} size={222} enter="slam" extrude="#6b3f00" depth={26} fill={GOLD} grow={0.14} />
      <Word word={L.kontrakty} v={[540, 1460, 160]} out={13.43} x={960} y={990} size={150} enter="stretch" font={F.wide} weight={900} color={C.white} spacing={0.04} />
      <Word word={L.cash} v={[540, 1290, 330]} out={13.76} x={960} y={760} size={360} enter="slam" rot={-5} extrude="#00542a" depth={24} color={C.cash} upper={false} outline="8px #eafff2" jitter={6} />
      <AbsoluteFill style={{ background: "#fff", opacity: prog(t, 13.62, 13.69, E.in) * (1 - prog(t, 13.69, 13.733)) }} />
      <AbsoluteFill style={{ background: "#000", opacity: prog(t, 13.68, 13.73) }} />
    </>
  );
};
