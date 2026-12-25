import * as THREE from 'three';

type LocomotionState = {
  phase: number;
  blend: number;
  lastX: number;
  lastZ: number;
};

const states = new WeakMap<THREE.Object3D, LocomotionState>();

/**
 * Drives the same alternating walk cycle for every party model.
 * Movement is measured in world-space X/Z so vertical bobbing never
 * falsely keeps a stationary character in the walking state.
 */
export function updateCharacterLocomotion(
  actor: THREE.Object3D,
  delta: number,
  cadence = 10.8
): boolean {
  let state = states.get(actor);
  if (!state) {
    state = {
      phase: 0,
      blend: 0,
      lastX: actor.position.x,
      lastZ: actor.position.z
    };
    states.set(actor, state);
  }

  const dx = actor.position.x - state.lastX;
  const dz = actor.position.z - state.lastZ;
  const moving = Math.hypot(dx, dz) > 0.0005;
  state.lastX = actor.position.x;
  state.lastZ = actor.position.z;
  state.blend = THREE.MathUtils.damp(state.blend, moving ? 1 : 0, 12, delta);
  if (moving) state.phase += delta * cadence;

  const stride = Math.sin(state.phase);
  const counterStride = -stride;
  const gait = state.blend;
  const arms = actor.userData.walkArms as THREE.Group[] | undefined;
  const legs = actor.userData.walkLegs as THREE.Group[] | undefined;
  const cape = actor.userData.walkCape as THREE.Object3D | undefined;
  const coatTail = actor.userData.walkCoatTail as THREE.Object3D | undefined;
  const clamp = actor.userData.clamp as THREE.Group | undefined;

  arms?.forEach((arm, index) => {
    const phase = index === 0 ? counterStride : stride;
    arm.rotation.x = phase * 0.48 * gait;
    arm.rotation.z = (index === 0 ? -1 : 1) * (0.035 + Math.abs(phase) * 0.035) * gait;
  });
  legs?.forEach((leg, index) => {
    const phase = index === 0 ? stride : counterStride;
    leg.rotation.x = phase * 0.62 * gait;
  });
  if (cape) {
    cape.rotation.x = -0.18 - Math.abs(stride) * 0.1 * gait;
    cape.rotation.z = Math.sin(state.phase * 0.5) * 0.035 * gait;
  }
  if (coatTail) {
    coatTail.rotation.x = -0.08 - Math.abs(stride) * 0.12 * gait;
    coatTail.rotation.z = Math.sin(state.phase * 0.5) * 0.045 * gait;
  }
  if (clamp) {
    // Gear has no humanoid limbs; its articulated tool arm and chassis
    // provide an equivalent mechanical stepping rhythm.
    clamp.rotation.z = Math.sin(state.phase + Math.PI / 2) * 0.2 * gait;
    actor.rotation.z = Math.sin(state.phase * 2) * 0.035 * gait;
  }

  return moving;
}
