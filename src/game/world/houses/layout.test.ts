import { describe, expect, it } from 'vitest';
import {
  HOUSE_LAYOUTS,
  getHouseWallBlockerCircles,
  getHouseInteriorBlockerCircles
} from './index';

describe('World Houses layout', () => {
  it('preserves the four authored houses in their stable interior order', () => {
    expect(HOUSE_LAYOUTS).toEqual([
      { interiorId: '0', x: -10, z: -2, rotation: -0.12, wallColor: '#d7bc94', roofColor: '#765047' },
      { interiorId: '1', x: 10, z: -5, rotation: 0.18, wallColor: '#b8c4ad', roofColor: '#526d65' },
      { interiorId: '2', x: -11, z: 9, rotation: 0.1, wallColor: '#c99f7d', roofColor: '#76534b' },
      { interiorId: '3', x: 12, z: 10, rotation: -0.2, wallColor: '#d8c8a6', roofColor: '#8a6848' }
    ]);
  });

  it('returns nine world-space wall blockers for each house', () => {
    for (const layout of HOUSE_LAYOUTS) {
      expect(getHouseWallBlockerCircles(layout)).toHaveLength(9);
    }
  });

  it('scales and rotates the first and last wall blockers before translating to world space', () => {
    const blockers = getHouseWallBlockerCircles(HOUSE_LAYOUTS[0]);

    expect(blockers[0].x).toBeCloseTo(-12.983815416711815, 10);
    expect(blockers[0].z).toBeCloseTo(-5.091934355543936, 10);
    expect(blockers[0].radius).toBeCloseTo(1.116, 10);
    expect(blockers[8].x).toBeCloseTo(-8.149048129578976, 10);
    expect(blockers[8].z).toBeCloseTo(1.4237026263075063, 10);
    expect(blockers[8].radius).toBeCloseTo(0.961, 10);
  });

  it('returns five world-space furniture blockers per house without scaling their dimensions', () => {
    for (const layout of HOUSE_LAYOUTS) {
      expect(getHouseInteriorBlockerCircles(layout)).toHaveLength(5);
    }

    const firstHouseFurniture = getHouseInteriorBlockerCircles(HOUSE_LAYOUTS[2])[0];
    expect(firstHouseFurniture.x).toBeCloseTo(-12.796498668511328, 10);
    expect(firstHouseFurniture.z).toBeCloseTo(7.6224686812863265, 10);
    expect(firstHouseFurniture.radius).toBe(0.92);

    const lastHouseFurniture = getHouseInteriorBlockerCircles(HOUSE_LAYOUTS[3])[4];
    expect(lastHouseFurniture.x).toBeCloseTo(14.19123231076282, 10);
    expect(lastHouseFurniture.z).toBeCloseTo(12.025709989181331, 10);
    expect(lastHouseFurniture.radius).toBe(0.35);
  });
});
