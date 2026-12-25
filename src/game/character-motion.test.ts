import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { updateCharacterLocomotion } from './character-motion';

describe('updateCharacterLocomotion', () => {
  it('animates both arms and legs with alternating phases while moving', () => {
    const actor = new THREE.Group();
    const arms = [new THREE.Group(), new THREE.Group()];
    const legs = [new THREE.Group(), new THREE.Group()];
    actor.userData.walkArms = arms;
    actor.userData.walkLegs = legs;

    updateCharacterLocomotion(actor, 1 / 60);
    actor.position.x = 0.1;
    expect(updateCharacterLocomotion(actor, 1 / 60)).toBe(true);
    expect(arms[0].rotation.x).not.toBe(0);
    expect(arms[0].rotation.x).toBeCloseTo(-arms[1].rotation.x);
    expect(legs[0].rotation.x).toBeCloseTo(-legs[1].rotation.x);
  });

  it('fades the gait out after movement stops', () => {
    const actor = new THREE.Group();
    const legs = [new THREE.Group(), new THREE.Group()];
    actor.userData.walkLegs = legs;
    updateCharacterLocomotion(actor, 1 / 60);
    actor.position.z = 0.1;
    updateCharacterLocomotion(actor, 1 / 60);
    updateCharacterLocomotion(actor, 1 / 60);
    const movingRotation = legs[0].rotation.x;
    updateCharacterLocomotion(actor, 0.2);
    expect(Math.abs(legs[0].rotation.x)).toBeLessThan(Math.abs(movingRotation));
  });

  it('animates Gear through its mechanical clamp instead of human limbs', () => {
    const gear = new THREE.Group();
    const clamp = new THREE.Group();
    gear.userData.clamp = clamp;
    updateCharacterLocomotion(gear, 1 / 60);
    gear.position.x = 0.1;
    updateCharacterLocomotion(gear, 1 / 60);
    expect(clamp.rotation.z).not.toBe(0);
  });
});
