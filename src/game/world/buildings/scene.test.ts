import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createVillageHouseInteriorVisual,
  createVillageHouseVisual
} from './scene';

interface VillageHouseScenePrimitives {
  material(color: string, roughness?: number, metalness?: number): THREE.Material;
  addMesh(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D): THREE.Mesh;
  addBox(x: number, y: number, z: number, sizeX: number, sizeY: number, sizeZ: number, color: string, parent: THREE.Object3D): THREE.Mesh;
}

const placement = {
  id: 'test-house',
  x: -10,
  z: -2,
  rotation: -0.12,
  wallColor: '#d7bc94',
  roofColor: '#765047'
};

const createdRoots: THREE.Group[] = [];
const createdMaterials = new Set<THREE.Material>();

function createPrimitives(): VillageHouseScenePrimitives {
  const material: VillageHouseScenePrimitives['material'] = (
    color,
    roughness = 0.86,
    metalness = 0
  ) => {
    const created = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    createdMaterials.add(created);
    return created;
  };

  const addMesh: VillageHouseScenePrimitives['addMesh'] = (
    geometry,
    meshMaterial,
    x,
    y,
    z,
    parent
  ) => {
    const mesh = new THREE.Mesh(geometry, meshMaterial);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addBox: VillageHouseScenePrimitives['addBox'] = (
    x,
    y,
    z,
    sizeX,
    sizeY,
    sizeZ,
    color,
    parent
  ) => addMesh(
    new THREE.BoxGeometry(sizeX, sizeY, sizeZ),
    material(color),
    x,
    y,
    z,
    parent
  );

  return { material, addMesh, addBox };
}

function collectMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) meshes.push(object);
  });
  return meshes;
}

afterEach(() => {
  for (const root of createdRoots) {
    for (const mesh of collectMeshes(root)) {
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) mesh.material.forEach((material) => createdMaterials.add(material));
      else createdMaterials.add(mesh.material);
    }
    root.removeFromParent();
  }
  createdRoots.length = 0;
  for (const material of createdMaterials) material.dispose();
  createdMaterials.clear();
});

describe('World Buildings scene visuals', () => {
  it('creates a detached exterior with the authored transform and supplied roof material', () => {
    const roofMaterial = new THREE.MeshStandardMaterial({ color: placement.roofColor, roughness: 0.9 });
    createdMaterials.add(roofMaterial);

    const exterior = createVillageHouseVisual(placement, roofMaterial, createPrimitives());
    createdRoots.push(exterior);

    const meshes = collectMeshes(exterior);
    const roofMeshes = meshes.filter((mesh) => mesh.material === roofMaterial);

    expect(exterior.parent).toBeNull();
    expect(exterior.position.toArray()).toEqual([placement.x, 0, placement.z]);
    expect(exterior.rotation.y).toBe(placement.rotation);
    expect(exterior.scale.toArray()).toEqual([1.55, 1.25, 1.55]);
    expect(meshes.length).toBeGreaterThan(0);
    expect(roofMeshes.length).toBeGreaterThanOrEqual(2);
    expect(roofMeshes.every((mesh) => mesh.castShadow && mesh.receiveShadow)).toBe(true);
  });

  it('creates a detached interior at the authored transform and keeps it hidden', () => {
    const interior = createVillageHouseInteriorVisual(placement, createPrimitives());
    createdRoots.push(interior);

    const meshes = collectMeshes(interior);

    expect(interior.parent).toBeNull();
    expect(interior.position.toArray()).toEqual([placement.x, 0.9, placement.z]);
    expect(interior.rotation.y).toBe(placement.rotation);
    expect(interior.visible).toBe(false);
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.every((mesh) => mesh.castShadow && mesh.receiveShadow)).toBe(true);
  });
});
