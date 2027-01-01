import { describe, expect, it } from 'vitest';
import {
  VILLAGE_HOUSE_LAYOUT,
  createVillageHouseShellCollisionCircles,
  createVillageHouseInteriorCollisionCircles,
  getVillageHouseLocalPosition
} from './index';

describe('village house layout', () => {
  it('preserves the four authored house placements and palettes', () => {
    expect(VILLAGE_HOUSE_LAYOUT).toEqual([
      { id: '0', x: -10, z: -2, rotation: -0.12, wallColor: '#d7bc94', roofColor: '#765047' },
      { id: '1', x: 10, z: -5, rotation: 0.18, wallColor: '#b8c4ad', roofColor: '#526d65' },
      { id: '2', x: -11, z: 9, rotation: 0.1, wallColor: '#c99f7d', roofColor: '#76534b' },
      { id: '3', x: 12, z: 10, rotation: -0.2, wallColor: '#d8c8a6', roofColor: '#8a6848' }
    ]);
  });

  it('creates nine shell blockers using the authored horizontal scale and rotation', () => {
    const firstHouse = VILLAGE_HOUSE_LAYOUT[0];
    const blockers = createVillageHouseShellCollisionCircles(firstHouse);

    expect(blockers).toHaveLength(9);
    expect(blockers.map((blocker: { readonly x: number; readonly z: number }) => [
      Number(blocker.x.toFixed(5)),
      Number(blocker.z.toFixed(5))
    ])).toEqual([
      [-12.98382, -5.09193],
      [-6.36675, -4.29405],
      [-13.63325, 0.29405],
      [-7.01618, 1.09193],
      [-13.61631, -2.43605],
      [-6.38369, -1.56395],
      [-9.61961, -5.15465],
      [-12.61172, 0.8856],
      [-8.14905, 1.4237]
    ]);
    expect(blockers.map((blocker: { readonly radius: number }) => Number(blocker.radius.toFixed(5))))
      .toEqual([1.116, 1.116, 1.116, 1.116, 1.116, 1.116, 1.1625, 0.961, 0.961]);
  });

  it('creates five furniture blockers without applying the shell scale', () => {
    const firstHouse = VILLAGE_HOUSE_LAYOUT[0];
    const blockers = createVillageHouseInteriorCollisionCircles(firstHouse);

    expect(blockers).toHaveLength(5);
    expect(blockers.map((blocker: { readonly x: number; readonly z: number }) => [
      Number(blocker.x.toFixed(5)),
      Number(blocker.z.toFixed(5))
    ])).toEqual([
      [-11.45258, -3.73638],
      [-8.71709, -2.19784],
      [-7.36411, -3.39448],
      [-12.71123, -0.81605],
      [-7.65389, -0.15588]
    ]);
    expect(blockers.map((blocker: { readonly radius: number }) => Number(blocker.radius.toFixed(5))))
      .toEqual([0.92, 0.78, 0.48, 0.52, 0.35]);
  });

  it('converts a world position back into the authored house-local coordinates', () => {
    const placement = VILLAGE_HOUSE_LAYOUT[2];
    const local = { x: 1.2, z: -0.45 };
    const cos = Math.cos(placement.rotation);
    const sin = Math.sin(placement.rotation);
    const world = {
      x: placement.x + cos * local.x + sin * local.z,
      z: placement.z - sin * local.x + cos * local.z
    };

    expect(getVillageHouseLocalPosition(placement, world).x).toBeCloseTo(local.x);
    expect(getVillageHouseLocalPosition(placement, world).z).toBeCloseTo(local.z);
  });
});
