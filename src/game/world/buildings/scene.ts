import * as THREE from 'three';
import type { VillageHousePlacement } from './layout';

export interface VillageHouseScenePrimitives {
  material(color: string, roughness?: number, metalness?: number): THREE.Material;
  addMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D
  ): THREE.Mesh;
  addBox(
    x: number,
    y: number,
    z: number,
    sizeX: number,
    sizeY: number,
    sizeZ: number,
    color: string,
    parent: THREE.Object3D
  ): THREE.Mesh;
}

/** Builds a detached village-house exterior using app-owned visual primitives. */
export function createVillageHouseVisual(
  placement: VillageHousePlacement,
  roofMaterial: THREE.Material,
  primitives: VillageHouseScenePrimitives
): THREE.Group {
  const { wallColor } = placement;
  const { material, addMesh, addBox } = primitives;
  const house = new THREE.Group();
  house.position.set(placement.x, 0, placement.z);
  house.rotation.y = placement.rotation;
  house.scale.set(1.55, 1.25, 1.55);

  const stone = material('#827d70');
  const warmGlass = new THREE.MeshStandardMaterial({ color: '#ffd58a', emissive: '#e99b42', emissiveIntensity: 0.55 });
  const trim = material('#d8c49c');
  const stoneBase = addMesh(new THREE.BoxGeometry(5.5, 0.48, 4.7), stone, 0, 0.24, 0, house);
  stoneBase.castShadow = false;

  // Split wall meshes leave a walkable entrance instead of sealing the whole house.
  addBox(-2.3, 1.55, 0, 0.4, 2.25, 4.2, wallColor, house);
  addBox(2.3, 1.55, 0, 0.4, 2.25, 4.2, wallColor, house);
  addBox(0, 1.55, -1.9, 4.2, 2.25, 0.4, wallColor, house);
  addBox(-1.75, 1.55, 1.9, 1.1, 2.25, 0.4, wallColor, house);
  addBox(1.75, 1.55, 1.9, 1.1, 2.25, 0.4, wallColor, house);
  addBox(0, 2.48, 1.9, 2.4, 0.38, 0.4, wallColor, house);
  addBox(0, 0.53, 0, 4.45, 0.1, 3.7, '#95866f', house);
  // Furnished, human-scale interior visible from the open entrance.
  addBox(-0.95, 0.9, -0.65, 1.45, 0.72, 0.82, '#76533d', house);
  addBox(-0.95, 1.29, -0.65, 1.5, 0.12, 0.88, '#b88a5b', house);
  addBox(1.0, 0.78, -0.7, 0.95, 0.5, 0.82, '#6c4938', house);
  addBox(1.0, 1.08, -0.7, 1.0, 0.12, 0.86, '#c39a69', house);
  addBox(0, 0.78, -1.35, 0.75, 0.5, 0.55, '#8d684a', house);
  addMesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd88e', emissive: '#ffad45', emissiveIntensity: 1.1 }), 0, 2.0, -0.8, house);
  // Timber-framed facade: corner posts, floor beam and diagonal braces.
  for (const side of [-1, 1]) {
    addBox(side * 2.36, 1.62, 2.14, 0.18, 2.35, 0.16, '#49372f', house);
    addBox(side * 2.36, 1.62, -2.14, 0.18, 2.35, 0.16, '#49372f', house);
    const brace = addBox(side * 1.72, 0.98, 2.17, 1.35, 0.13, 0.13, '#49372f', house);
    brace.rotation.z = side * -0.55;
  }
  addBox(-1.75, 0.55, 2.17, 1.35, 0.17, 0.16, '#49372f', house);
  addBox(1.75, 0.55, 2.17, 1.35, 0.17, 0.16, '#49372f', house);
  addBox(0, 2.55, 2.17, 4.85, 0.18, 0.16, '#49372f', house);

  // Steep gabled roof with visible eaves and ridge.
  const leftRoof = addMesh(new THREE.BoxGeometry(3.05, 0.22, 5.0), roofMaterial, -1.27, 3.03, 0, house);
  leftRoof.rotation.z = 0.58;
  const rightRoof = addMesh(new THREE.BoxGeometry(3.05, 0.22, 5.0), roofMaterial, 1.27, 3.03, 0, house);
  rightRoof.rotation.z = -0.58;
  addBox(0, 3.92, 0, 0.22, 0.22, 5.05, '#49372f', house);
  addBox(-2.42, 2.2, 0, 0.18, 0.18, 5.25, '#d4bd91', house);
  addBox(2.42, 2.2, 0, 0.18, 0.18, 5.25, '#d4bd91', house);

  // The door is hinged open so the entrance is visually obvious and passable.
  const openDoor = new THREE.Group();
  openDoor.position.set(-0.55, 0, 2.08);
  openDoor.rotation.y = -Math.PI / 2;
  house.add(openDoor);
  addBox(0.42, 1.2, 0, 0.84, 1.75, 0.1, '#392b28', openDoor);
  addBox(0.42, 1.2, 0.07, 0.7, 1.56, 0.06, '#805338', openDoor);
  addBox(0.42, 1.2, 0.11, 0.07, 1.5, 0.025, '#c59a60', openDoor);
  addMesh(new THREE.SphereGeometry(0.065, 10, 8), material('#f2d28b', 0.28, 0.72), 0.72, 1.18, 0.15, openDoor);
  addBox(0, 0.16, 2.58, 1.5, 0.28, 0.85, '#a99a82', house);
  addMesh(new THREE.TorusGeometry(0.62, 0.12, 8, 24, Math.PI), trim, 0, 2.08, 2.2, house);

  // Deep-set windows, mullions, shutters and flower boxes.
  for (const wx of [-1.58, 1.58]) {
    addBox(wx, 1.68, 2.2, 0.96, 0.94, 0.14, '#4b3b32', house);
    addBox(wx, 1.68, 2.29, 0.78, 0.76, 0.06, '#8bd8e8', house);
    addBox(wx, 1.68, 2.34, 0.075, 0.82, 0.07, '#ead8b4', house);
    addBox(wx, 1.68, 2.34, 0.82, 0.075, 0.07, '#ead8b4', house);
    for (const side of [-1, 1]) addBox(wx + side * 0.56, 1.68, 2.22, 0.22, 0.88, 0.12, '#69483a', house);
    addBox(wx, 1.14, 2.38, 1.12, 0.12, 0.34, '#654536', house);
    for (let flower = 0; flower < 3; flower += 1) {
      addMesh(new THREE.SphereGeometry(0.09, 8, 7), material(['#e98f91', '#e8c66e', '#a8d6a2'][flower]), wx - 0.28 + flower * 0.28, 1.3, 2.48, house);
    }
  }

  // Chimney, dormer and roof ornaments create a readable skyline.
  addBox(1.72, 3.75, -1.05, 0.62, 2.1, 0.68, '#8b7563', house);
  addBox(1.72, 4.84, -1.05, 0.82, 0.16, 0.86, '#5b4b43', house);
  const dormer = new THREE.Group();
  dormer.position.set(-1.0, 3.35, 1.35);
  house.add(dormer);
  addBox(0, 0.35, 0, 1.0, 0.8, 0.7, wallColor, dormer);
  const dormerRoof = addMesh(new THREE.ConeGeometry(0.82, 0.9, 4), roofMaterial, 0, 1.15, 0, dormer);
  dormerRoof.rotation.y = Math.PI / 4;
  addMesh(new THREE.BoxGeometry(0.42, 0.48, 0.06), warmGlass, 0, 0.42, 0.37, dormer);
  addMesh(new THREE.SphereGeometry(0.16, 10, 8), material('#e6c98e', 0.45, 0.25), 0, 4.16, 2.2, house);

  // Side-wall braces and small glowing windows.
  for (const side of [-1, 1]) {
    addBox(side * 2.53, 1.45, -0.55, 0.08, 1.7, 0.12, '#49372f', house);
    addMesh(new THREE.BoxGeometry(0.1, 0.62, 0.72), warmGlass, side * 2.53, 1.55, -0.5, house);
  }

  return house;
}

/** Builds a detached, initially hidden village-house interior. */
export function createVillageHouseInteriorVisual(
  placement: VillageHousePlacement,
  primitives: VillageHouseScenePrimitives
): THREE.Group {
  const { material, addMesh, addBox } = primitives;
  const group = new THREE.Group();
  group.position.set(placement.x, 0.9, placement.z);
  group.rotation.y = placement.rotation;

  // Warm timber floor, rug, bed, table, chairs, shelves and fireplace.
  addBox(0, 0.02, 0, 6.5, 0.08, 5.9, '#9a7654', group);
  addBox(0, 0.09, 0.35, 3.1, 0.035, 2.2, '#9b5650', group);
  addBox(-1.65, 0.55, -1.55, 1.65, 0.85, 2.0, '#76523e', group);
  addBox(-1.65, 1.02, -1.55, 1.7, 0.16, 2.05, '#e5d7b9', group);
  addBox(1.25, 0.62, -0.35, 1.2, 0.16, 1.0, '#68452f', group);
  addBox(1.25, 0.32, -0.35, 0.12, 0.55, 0.12, '#68452f', group);
  for (const side of [-1, 1]) addBox(1.25 + side * 0.42, 0.35, -0.35, 0.1, 0.62, 0.1, '#68452f', group);
  addBox(2.45, 0.8, -1.7, 0.55, 1.5, 0.5, '#8b6848', group);
  addBox(2.45, 1.62, -1.7, 0.7, 0.12, 0.65, '#5d4538', group);
  addBox(-2.55, 0.7, 1.5, 0.8, 1.25, 0.35, '#634c3a', group);
  addBox(-2.55, 1.38, 1.5, 0.9, 0.12, 0.42, '#ad865d', group);
  addMesh(new THREE.CylinderGeometry(0.18, 0.24, 0.9, 10), material('#756050'), 2.55, 0.48, 1.55, group);
  addMesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd58a', emissive: '#e99b42', emissiveIntensity: 0.9 }), 2.55, 1.12, 1.55, group);
  group.visible = false;
  return group;
}
