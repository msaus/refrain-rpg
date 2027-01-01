/**
 * Returns the authored world-space ground height for the terrain surface.
 * The height function mirrors the terrain plane's -90 degree X rotation.
 */
export function getTerrainHeightAt(worldX: number, worldZ: number): number {
  // PlaneGeometry is rotated -90 degrees around X, so its local Z is -world Z.
  const terrainZ = -worldZ;
  const broad = Math.sin(worldX * 0.105 + Math.cos(terrainZ * 0.08)) * 0.11
    + Math.cos(terrainZ * 0.13 - worldX * 0.04) * 0.07;
  const detail = Math.sin(worldX * 0.48 + terrainZ * 0.31)
    * Math.cos(terrainZ * 0.39 - worldX * 0.22) * 0.025;
  return -0.13 + broad + detail;
}
