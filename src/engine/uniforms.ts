// Global animated uniforms shared by every custom shader in the world.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  /** 0 = cold present, 1 = warm memory (drives snow, lamp, partner, grading). */
  uMemory: { value: 0 },
  /** Partner presence under the duvet / in the memory (0..1). */
  uPartner: { value: 0 },
  /** Dissolve progress of the partner into light particles (0..1). */
  uDissolve: { value: 0 },
  /** Chest rise from breathing (0..1). */
  uBreath: { value: 0 },
  /** Ghost stir of the empty half of the duvet (0..1). */
  uStir: { value: 0 },
  /** Present-pose (side, back to the empty half) vs memory-pose (on back) blend. */
  uPose: { value: 0 },
  /** Moon direction (direction light travels). */
  uMoonDir: { value: new THREE.Vector3(0.82, -0.44, -0.3).normalize() },
  uMoonColor: { value: new THREE.Color(0.55, 0.68, 1.0) },
  uLamp: { value: 0 },
  uSnow: { value: 0 },
  /** Snow flakes turning into glowing memory particles. */
  uSnowGlow: { value: 0 },
  uWind: { value: 0 },
};
