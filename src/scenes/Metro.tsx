import React from "react";
import { Scene3D } from "../components/Scene3D";
import { Word } from "../components/Word";
import { INTRO, LINE_1 as L, SCENES } from "../config/timings";
import { C, F } from "../config/theme";
import { buildMetro } from "../three/metro";

/** СЦЕНА 2. Эскалатор → зал → поезд врывается на станцию. */
export const Metro: React.FC = () => (
  <>
    <Scene3D from={INTRO.tear - 0.02} to={SCENES.metro.to} build={buildMetro} />
    <Word word={L.ya} v={[540, 400, 270]} out={2.58} x={1180} y={300} size={300} enter="slam" />
    <Word word={L.dazhe} v={[540, 640, 240]} out={2.58} x={1400} y={600} size={190} enter="right" color={C.metro} rot={-4} />
    <Word word={L.ne} v={[540, 390, 230]} out={3.1} x={1200} y={350} size={180} enter="down" rot={-5} />
    <Word word={L.davno} v={[540, 610, 250]} out={3.1} x={1450} y={560} size={165} enter="depth" extrude="#0b4f86" />
    <Word word={L.pomnyu} v={[540, 330, 230]} out={4.03} x={420} y={240} size={140} enter="left" rot={-6} color={C.metroAcc} />
    <Word word={L.zahodil} v={[540, 1390, 230]} out={4.03} x={1400} y={880} size={140} enter="right" rot={-3} exit="left" />
    <Word word={L.v} v={[540, 960, 420]} out={4.19} x={960} y={540} size={420} enter="spin" exit="zoom" />
    <Word word={L.metro} v={[540, 1370, 330]} out={5.02} x={760} y={830} size={290} enter="slam" extrude="#a80f1a" fill="linear-gradient(180deg,#fff 30%,#ffd9d9 50%,#ff3b47 54%,#ff8a7a)" depth={20} skew={-6} />
    <Word word={L.aga} v={[730, 400, 170]} out={5.02} x={1560} y={250} size={130} enter="pop" rot={9} color={C.metroAcc} font={F.spray} upper={false} jitter={5} />
  </>
);
