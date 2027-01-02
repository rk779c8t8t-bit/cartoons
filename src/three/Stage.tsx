import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { useVideoConfig } from "remotion";

export type World = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Полностью детерминированное обновление по времени ролика */
  update: (t: number) => void;
  bloom?: [strength: number, radius: number, threshold: number];
  exposure?: number;
  /**
   * Кадрирование для 9:16: [k, cx, dy].
   * k — во сколько раз шире брать угол, cx — точка горизонтального кадра (-1..1), которую ставим в центр, dy — подъём картинки (-1..1).
   */
  vertical?: (t: number) => [k: number, cx: number, dy: number];
};

/** Three.js-холст, который рендерится строго по кадрам Remotion. */
export const Stage: React.FC<{ t: number; build: (r: THREE.WebGLRenderer, vertical: boolean) => World }> = ({ t, build }) => {
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ draw: (t: number) => void; dispose: () => void } | null>(null);
  useLayoutEffect(() => {
    const r = new THREE.WebGLRenderer({ canvas: ref.current!, antialias: false, preserveDrawingBuffer: true, alpha: false });
    r.setPixelRatio(1);
    r.setSize(width, height, false);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const w = build(r, height > width);
    w.camera.aspect = width / height;
    r.toneMappingExposure = w.exposure ?? 1;
    const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
    const comp = new EffectComposer(r, target);
    comp.addPass(new RenderPass(w.scene, w.camera));
    const b = w.bloom ?? [0.6, 0.5, 0.8];
    // bloom в четверть разрешения: мягче и в разы быстрее на CPU
    const pass = new UnrealBloomPass(new THREE.Vector2(width / 4, height / 4), ...b);
    const setSize = pass.setSize.bind(pass);
    pass.setSize = (x, y) => setSize(x / 4, y / 4);
    comp.addPass(pass);
    comp.addPass(new OutputPass());
    const frame = (time: number) => {
      const c = w.camera;
      if (height <= width) { c.updateProjectionMatrix(); return; }
      const [k, cx, dy] = w.vertical?.(time) ?? [1.5, 0, 0], fov = c.fov;
      const tan = Math.min(Math.tan((fov * Math.PI) / 360) * k, 1.9), kk = tan / Math.tan((fov * Math.PI) / 360);
      c.fov = (Math.atan(tan) * 360) / Math.PI;
      c.updateProjectionMatrix();
      c.fov = fov;
      c.projectionMatrix.elements[8] += cx / (kk * (c.aspect / (16 / 9)));
      c.projectionMatrix.elements[9] -= dy;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    };
    api.current = {
      draw: (time) => { w.update(time); frame(time); comp.render(0); },
      dispose: () => {
        w.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
        });
        comp.dispose(); target.dispose(); r.dispose(); r.forceContextLoss();
      },
    };
    return () => { api.current?.dispose(); api.current = null; };
  }, [build, width, height]);
  useLayoutEffect(() => { api.current?.draw(t); }, [t, build, width, height]);
  return <canvas ref={ref} width={width} height={height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
