import React from "react";
import { Scene3D } from "../components/Scene3D";
import { Word } from "../components/Word";
import { LINE_2 as L, SCENES } from "../config/timings";
import { C, F } from "../config/theme";
import { buildBannerCity } from "../three/city";

/** СЦЕНА 3. Полёт по ночной улице → 3D-баннер с лицом героя. */
export const Banner: React.FC = () => {
  const end = SCENES.banner.to;
  return (
    <>
      <Scene3D from={SCENES.banner.from} to={end} build={buildBannerCity} />
      <Word word={L.chtoby} v={[540, 1340, 270]} out={5.26} x={960} y={760} size={220} enter="up" exit="zoom" />
      <Word word={L.posmotret} v={[540, 1330, 260]} out={6.07} x={960} y={790} size={172} enter="stretch" color={C.white} glow={C.pink} spacing={0.02} />
      <Word word={L.na} v={[540, 1490, 140]} out={6.07} x={960} y={960} size={130} enter="pop" color={C.pink} />
      <Word word={L.banner} v={[540, 1400, 290]} out={6.95} x={960} y={930} size={235} enter="slam" extrude="#7a0f7e" depth={18} fill="linear-gradient(180deg,#fff 25%,#ffe08a 48%,#ff2e93 56%,#ff9ad0)" />
      <Word word={L.so} v={[170, 1210, 105]} out={6.95} x={220} y={620} size={120} enter="left" rot={-8} font={F.wide} weight={900} />
      <Word word={L.svoim} v={[735, 1210, 92]} out={6.95} x={1630} y={620} size={105} enter="right" rot={-8} font={F.wide} weight={900} color="#7fe3ff" />
      <Word word={L.licom} v={[540, 1390, 300]} out={end} x={960} y={920} size={250} enter="depth" extrude="#3b0f9e" depth={20} color={C.white} exit="zoom" />
      <Word word={L.oda} v={[370, 330, 200]} out={end} x={330} y={250} size={200} enter="spin" rot={-12} font={F.spray} upper={false} color={C.yellow} jitter={11} />
    </>
  );
};
