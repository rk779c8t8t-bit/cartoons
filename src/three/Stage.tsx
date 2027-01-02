import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { VIDEO } from "../config/video";

export type World = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Полностью детерминированное обновление по времени ролика */
  update: (t: number) => void;
  bloom?: [strength: number, radius: number, threshold: number];
  exposure?: number;
};

/** Three.js-холст, который рендерится строго по кадрам Remotion. */
export const Stage: React.FC<{ t: number; build: (r: THREE.WebGLRenderer) => World }> = ({ t, build }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ draw: (t: number) => void; dispose: () => void } | null>(null);
  useLayoutEffect(() => {
    const r = new THREE.WebGLRenderer({ canvas: ref.current!, antialias: false, preserveDrawingBuffer: true, alpha: false });
    r.setPixelRatio(1);
    r.setSize(VIDEO.width, VIDEO.height, false);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const w = build(r);
    r.toneMappingExposure = w.exposure ?? 1;
    const target = new THREE.WebGLRenderTarget(VIDEO.width, VIDEO.height, { type: THREE.HalfFloatType, samples: 4 });
    const comp = new EffectComposer(r, target);
    comp.addPass(new RenderPass(w.scene, w.camera));
    const b = w.bloom ?? [0.6, 0.5, 0.8];
    // bloom в четверть разрешения: мягче и в разы быстрее на CPU
    const pass = new UnrealBloomPass(new THREE.Vector2(VIDEO.width / 4, VIDEO.height / 4), ...b);
    const setSize = pass.setSize.bind(pass);
    pass.setSize = (x, y) => setSize(x / 4, y / 4);
    comp.addPass(pass);
    comp.addPass(new OutputPass());
    api.current = {
      draw: (time) => { w.update(time); w.camera.updateProjectionMatrix(); comp.render(0); },
      dispose: () => {
        w.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
        });
        comp.dispose(); target.dispose(); r.dispose(); r.forceContextLoss();
      },
    };
    return () => { api.current?.dispose(); api.current = null; };
  }, [build]);
  useLayoutEffect(() => { api.current?.draw(t); }, [t, build]);
  return <canvas ref={ref} width={VIDEO.width} height={VIDEO.height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
