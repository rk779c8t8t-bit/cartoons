import React from 'react';
import {Easing} from 'remotion';
import {prog} from '../lib/anim';
import {H, W} from '../lib/theme';

export type Cam = {
  zoom?: [number, number];        // scale from → to over the shot
  pan?: [number, number];         // x offset px from → to
  tilt?: [number, number];        // y offset px from → to
  originY?: number;               // 0..1 focus point
  shake?: {at: number; dur?: number; amp?: number}[];
};

/** Smooth camera: slow push-ins, pans and impact shakes, applied to a whole shot. */
export const CameraMovement: React.FC<{t: number; a: number; b: number; cam?: Cam; children: React.ReactNode}> = ({t, a, b, cam = {}, children}) => {
  const p = prog(t, a, b, Easing.inOut(Easing.sin));
  const z = cam.zoom ? cam.zoom[0] + (cam.zoom[1] - cam.zoom[0]) * p : 1.0 + 0.05 * p;
  const x = cam.pan ? cam.pan[0] + (cam.pan[1] - cam.pan[0]) * p : 0;
  const y = cam.tilt ? cam.tilt[0] + (cam.tilt[1] - cam.tilt[0]) * p : 0;
  let sx = 0, sy = 0;
  for (const s of cam.shake ?? []) {
    const d = s.dur ?? 0.35;
    if (t >= s.at && t < s.at + d) {
      const k = 1 - (t - s.at) / d;
      sx += Math.sin(t * 90) * (s.amp ?? 14) * k;
      sy += Math.cos(t * 77) * (s.amp ?? 14) * k;
    }
  }
  return (
    <div style={{position: 'absolute', width: W, height: H, overflow: 'hidden'}}>
      <div style={{position: 'absolute', width: W, height: H, transformOrigin: `50% ${(cam.originY ?? 0.55) * 100}%`,
        transform: `translate(${x + sx}px, ${y + sy}px) scale(${z})`}}>
        {children}
      </div>
    </div>
  );
};
