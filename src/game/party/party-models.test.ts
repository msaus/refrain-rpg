import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createPartyModel } from './index';
import type { CharacterDesignId } from '../character';

const partyIds: CharacterDesignId[] = ['leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'];

describe('bespoke party character meshes', () => {
  it('creates an independent Three.js root for every party member', () => {
    const models = partyIds.map((id) => createPartyModel(id));
    expect(models).toHaveLength(7);
    expect(new Set(models).size).toBe(7);
    models.forEach((model, index) => {
      expect(model).toBeInstanceOf(THREE.Group);
      expect(model.userData.characterId).toBe(partyIds[index]);
      expect(model.children.length).toBeGreaterThan(0);
    });
  });

  it('gives each humanoid independent limb pivots for walk and battle motion', () => {
    for (const id of ['leon', 'seria', 'rize', 'gran', 'asha', 'zelevan'] as const) {
      const model = createPartyModel(id);
      expect(model.userData.walkArms).toHaveLength(2);
      expect(model.userData.walkLegs).toHaveLength(2);
      expect(model.userData.walkArms[0]).toBeInstanceOf(THREE.Group);
      expect(model.userData.walkLegs[1]).toBeInstanceOf(THREE.Group);
    }
  });

  it('creates exactly two eye whites, irises, pupils and ears for each humanoid', () => {
    for (const id of ['leon', 'seria', 'rize', 'gran', 'asha', 'zelevan'] as const) {
      const model = createPartyModel(id);
      const countNamed = (name: string) => {
        let count = 0;
        model.traverse((object) => {
          if (object.name === name) count += 1;
        });
        return count;
      };

      expect(countNamed('EyeWhite')).toBe(2);
      expect(countNamed('Iris')).toBe(2);
      expect(countNamed('Pupil')).toBe(2);
      expect(countNamed('Ear')).toBe(2);
    }
  });

  it('applies the seven distinct authored body proportions', () => {
    expect(createPartyModel('rize').scale.x).toBeCloseTo(0.82);
    expect(createPartyModel('gran').scale.x).toBeCloseTo(1.22);
    expect(createPartyModel('zelevan').scale.y).toBeCloseTo(1.2);
    expect(createPartyModel('gear').scale.z).toBeCloseTo(1.12);
  });


  it('keeps each playable character recognisable through signature geometry', () => {
    const signatureParts: Record<CharacterDesignId, string[]> = {
      leon: ['Leon_AsymmetricPauldron', 'Leon_SplitTabard_Left', 'Leon_SplitTabard_Right', 'Leon_CyanSword', 'Leon_DiagonalChestPlate', 'Leon_SweptFringe', 'SwordEnergyCore'],
      seria: ['BraidLink', 'Seria_ResonanceStaff'],
      rize: ['Rize_OversizedGoggle', 'Rize_ToolPack', 'Rize_HeatGauntlet'],
      gran: ['Gran_TowerShield', 'Gran_Greatsword'],
      gear: ['Gear_SensorBar', 'Gear_ExposedCore', 'Gear_ClampBase'],
      asha: ['Asha_Quiver', 'Asha_DaggerHandle', 'HunterTalisman'],
      zelevan: ['Zelevan_TimeStaff', 'Zelevan_FloatingCrystal', 'ConstellationStitch']
    };

    for (const id of partyIds) {
      const model = createPartyModel(id);
      const names = new Set<string>();
      model.traverse((object) => names.add(object.name));
      for (const partName of signatureParts[id]) {
        expect(names.has(partName), `${id} should include ${partName}`).toBe(true);
      }
    }
  });

  it('keeps Gear non-humanoid and exposes its mechanical clamp as a separate pivot', () => {
    const gear = createPartyModel('gear');
    expect(gear.userData.walkArms).toBeUndefined();
    expect(gear.userData.walkLegs).toBeUndefined();
    expect(gear.userData.clamp).toBeInstanceOf(THREE.Group);
    expect(gear.getObjectByName('Torso')).toBeUndefined();
  });

  it('uses different torso geometry for the broad, compact and tapered silhouettes', () => {
    const torsoType = (id: CharacterDesignId) => {
      const model = createPartyModel(id);
      let type = '';
      model.traverse((object) => {
        if (object instanceof THREE.Mesh && object.name === 'Torso') type = object.geometry.type;
      });
      return type;
    };
    expect(torsoType('gran')).toBe('BoxGeometry');
    expect(torsoType('rize')).toBe('BoxGeometry');
    expect(torsoType('zelevan')).toBe('CylinderGeometry');
    expect(torsoType('seria')).toBe('CapsuleGeometry');
    expect(torsoType('leon')).toBe('CapsuleGeometry');
  });
});
