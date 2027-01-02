import React from "react";
import type * as THREE from "three";
import { Stage, World } from "../three/Stage";
import { useT } from "./anim";

/** 3D-план, который существует только в интервале [from, to). */
export const Scene3D: React.FC<{ from: number; to: number; build: (r: THREE.WebGLRenderer, vertical: boolean) => World }> = ({ from, to, build }) => {
  const t = useT();
  if (t < from || t >= to) return null;
  return <Stage t={t} build={build} />;
};
