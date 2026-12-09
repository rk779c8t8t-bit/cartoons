import React, { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Engine } from './engine/Engine';
import { SONG_OFFSET, DURATION } from './timeline/timeline';

export const LastDecember: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [engine, setEngine] = useState<Engine | null>(null);
  const [initHandle] = useState(() => delayRender('Building the set', { timeoutInMilliseconds: 600000 }));

  useEffect(() => {
    if (!canvas.current) return;
    const e = new Engine(canvas.current, width, height);
    e.init().then(() => { setEngine(e); continueRender(initHandle); }).catch((err) => { console.error(err); throw err; });
  }, [width, height, initHandle]);

  useEffect(() => {
    if (!engine) return;
    const h = delayRender(`frame ${frame}`, { timeoutInMilliseconds: 600000 });
    // Development aid: inputProps {"debug":{"t":12.3,"pos":[..],"tgt":[..],"fov":50}} renders a free camera.
    const dbg = (getInputProps() as { debug?: { t?: number; pos?: number[]; tgt?: number[]; fov?: number } }).debug;
    engine.render(dbg?.t ?? frame / fps, frame, dbg?.pos ? dbg : undefined);
    continueRender(h);
  }, [engine, frame, fps]);

  return (
    <AbsoluteFill style={{ backgroundColor: 'black' }}>
      <canvas ref={canvas} width={width} height={height} style={{ width: '100%', height: '100%' }} />
      {/* Original audio, untouched: song 00:44.000 -> 01:25.000 */}
      <Audio src={staticFile('audio/back-to-friends.mp3')} startFrom={SONG_OFFSET * fps} endAt={(SONG_OFFSET + DURATION) * fps} />
    </AbsoluteFill>
  );
};
