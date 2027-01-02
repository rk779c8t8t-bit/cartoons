import React from "react";
import { Scene3D } from "../components/Scene3D";
import { Word } from "../components/Word";
import { LINE_3 as L, SCENES } from "../config/timings";
import { C, F } from "../config/theme";
import { buildFanta, buildLamba } from "../three/fanta";

const CUT = L.lamba.at - 0.033;
/** СЦЕНА 4. Салют банкой → взрыв сока → волны цвета → дрифт суперкара. */
export const Fanta: React.FC = () => (
  <>
    <Scene3D from={SCENES.fanta.from} to={CUT} build={buildFanta} />
    <Scene3D from={CUT} to={SCENES.fanta.to} build={buildLamba} />
    <Word word={L.salyutuyu} v={[540, 1400, 250]} out={8.54} x={1270} y={850} size={160} enter="up" rot={-5} extrude="#b32a00" />
    <Word word={L.fanta} v={[540, 1390, 360]} out={9.33} x={960} y={870} size={330} enter="slam" rot={-5} extrude="#0d2bb8" depth={22} color={C.white} outline={`10px #ff6a00`} />
    <Word word={L.ha} v={[380, 350, 240]} out={9.34} x={960} y={250} size={250} enter="pop" rot={-14} font={F.spray} upper={false} color={C.lime} jitter={9} />
    <Word word={L.cveta} v={[540, 1400, 320]} out={CUT} x={960} y={880} size={290} enter="stretch" fill="linear-gradient(90deg,#fff200,#fff 35%,#8dff5a 65%,#34d6ff)" extrude="#8a0030" />
    <Word word={L.budto} v={[540, 330, 230]} out={CUT} x={960} y={200} size={180} enter="up" color={C.white} exit="zoom" />
    <Word word={L.lamba} v={[540, 1330, 340]} out={10.54} x={960} y={885} size={320} enter="left" skew={-12} extrude="#7a2200" depth={20} fill="linear-gradient(180deg,#fff 20%,#ffe14a 46%,#ff7a00 54%,#ffb52e)" />
    <Word word={L.lamba2} v={[540, 1370, 260]} out={SCENES.fanta.to} x={1000} y={900} size={250} enter="right" skew={-12} rot={-3} font={F.spray} upper={false} color={C.yellow} jitter={6} exit="right" />
  </>
);
