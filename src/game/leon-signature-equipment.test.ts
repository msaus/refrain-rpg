import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { attachLeonSignatureEquipment } from './leon-signature-equipment';

describe('attachLeonSignatureEquipment', () => {
  it('attaches the asymmetrical pauldron and cyan sword to animated Mixamo bones', () => {
    const model = new THREE.Group();
    const shoulder = new THREE.Bone();
    shoulder.name = 'mixamorig:RightShoulder';
    const hand = new THREE.Bone();
    hand.name = 'mixamorig:RightHand';
    model.add(shoulder, hand);

    expect(attachLeonSignatureEquipment(model)).toBe(true);
    expect(shoulder.getObjectByName('Leon_RightShoulderPauldron')).toBeDefined();
    expect(hand.getObjectByName('Leon_CyanEnergySword')).toBeDefined();
    expect(model.userData.leonSignatureEquipment).toBe(true);
  });

  it('does not attach partial equipment when the expected rig bones are absent', () => {
    const model = new THREE.Group();
    const shoulder = new THREE.Bone();
    shoulder.name = 'mixamorig:RightShoulder';
    model.add(shoulder);

    expect(attachLeonSignatureEquipment(model)).toBe(false);
    expect(shoulder.children).toHaveLength(0);
    expect(model.userData.leonSignatureEquipment).toBeUndefined();
  });
});
