import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProceduralTreeVisual } from './procedural-scene';

type ProceduralTreeVisualUnderTest = {
  readonly root: THREE.Group;
  readonly proceduralRoot: THREE.Group;
  readonly foliageRoot: THREE.Group;
  readonly fallbackLeaves: THREE.InstancedMesh;
};

const createdVisuals: ProceduralTreeVisualUnderTest[] = [];

afterEach(() => {
  for (const visual of createdVisuals) {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    visual.root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      const meshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      meshMaterials.forEach((material) => materials.add(material));
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }
  createdVisuals.length = 0;
});

describe('procedural tree scene factory', () => {
  it('returns a detached tree hierarchy and delegates the trunk mesh to the caller primitive', () => {
    const addMesh = vi.fn((
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      parent: THREE.Object3D
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    });

    const visual = createProceduralTreeVisual({ addMesh }) as ProceduralTreeVisualUnderTest;
    createdVisuals.push(visual);

    expect(visual.root.parent).toBeNull();
    expect(visual.proceduralRoot.parent).toBe(visual.root);
    expect(visual.foliageRoot.parent).toBe(visual.proceduralRoot);
    expect(addMesh).toHaveBeenCalledTimes(1);
    expect(addMesh.mock.calls[0][3]).toBe(1.62);
    expect(addMesh.mock.calls[0][5]).toBe(visual.proceduralRoot);

    const trunk = visual.proceduralRoot.children.find((child) => {
      const mesh = child as THREE.Mesh;
      return mesh.isMesh && !(mesh as THREE.InstancedMesh).isInstancedMesh;
    }) as THREE.Mesh;
    expect(trunk.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    expect((trunk.geometry as THREE.CylinderGeometry).parameters).toMatchObject({
      radiusTop: 0.22,
      radiusBottom: 0.38,
      height: 3.25,
      radialSegments: 12,
      heightSegments: 4
    });
    expect(trunk.rotation.z).toBeCloseTo(0.035);
    expect(trunk.castShadow).toBe(true);
    expect(trunk.receiveShadow).toBe(true);
  });

  it('preserves instanced root, branch and fallback foliage counts, transforms and shadows', () => {
    const visual = createProceduralTreeVisual({
      addMesh: (
        geometry: THREE.BufferGeometry,
        material: THREE.Material,
        x: number,
        y: number,
        z: number,
        parent: THREE.Object3D
      ) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      }
    }) as ProceduralTreeVisualUnderTest;
    createdVisuals.push(visual);

    const instancedMeshes: THREE.InstancedMesh[] = [];
    visual.root.traverse((object) => {
      if ((object as THREE.InstancedMesh).isInstancedMesh) {
        instancedMeshes.push(object as THREE.InstancedMesh);
      }
    });

    const cylinders = instancedMeshes
      .filter((mesh) => mesh.geometry.type === 'CylinderGeometry')
      .sort((left, right) => left.count - right.count);
    expect(cylinders.map((mesh) => mesh.count)).toEqual([5, 8]);
    expect((cylinders[0].geometry as THREE.CylinderGeometry).parameters).toMatchObject({
      radiusTop: 0.035,
      radiusBottom: 0.16,
      height: 1.05,
      radialSegments: 7
    });
    expect((cylinders[1].geometry as THREE.CylinderGeometry).parameters).toMatchObject({
      radiusTop: 0.035,
      radiusBottom: 0.13,
      height: 1,
      radialSegments: 8
    });
    expect(cylinders.every((mesh) => mesh.castShadow && mesh.receiveShadow)).toBe(true);

    const rootsMatrix = new THREE.Matrix4();
    cylinders[0].getMatrixAt(0, rootsMatrix);
    const firstRoot = new THREE.Vector3().setFromMatrixPosition(rootsMatrix);
    expect(firstRoot.x).toBeCloseTo(0.36);
    expect(firstRoot.y).toBeCloseTo(0.34);
    expect(firstRoot.z).toBeCloseTo(0);

    const branchesMatrix = new THREE.Matrix4();
    cylinders[1].getMatrixAt(0, branchesMatrix);
    const firstBranch = new THREE.Vector3().setFromMatrixPosition(branchesMatrix);
    expect(firstBranch.x).toBeCloseTo(0.34);
    expect(firstBranch.y).toBeCloseTo(2);
    expect(firstBranch.z).toBeCloseTo(0);

    expect(visual.fallbackLeaves.count).toBe(13);
    expect((visual.fallbackLeaves.geometry as THREE.SphereGeometry).parameters).toMatchObject({
      radius: 0.78,
      widthSegments: 14,
      heightSegments: 12
    });
    const foliageColors = [0, 1, 2, 3].map((index) => {
      const color = new THREE.Color();
      visual.fallbackLeaves.getColorAt(index, color);
      return color.getHexString();
    });
    expect(foliageColors).toEqual(['315b43', '3e704e', '4c8057', '5b8b5c']);
    expect(visual.fallbackLeaves.parent).toBe(visual.foliageRoot);
    expect(visual.fallbackLeaves.geometry).toBeInstanceOf(THREE.SphereGeometry);
    expect(visual.fallbackLeaves.castShadow).toBe(true);
    expect(visual.fallbackLeaves.receiveShadow).toBe(true);
    const leavesMatrix = new THREE.Matrix4();
    visual.fallbackLeaves.getMatrixAt(0, leavesMatrix);
    const firstLeaf = new THREE.Vector3().setFromMatrixPosition(leavesMatrix);
    expect(firstLeaf.x).toBeCloseTo(0.78);
    expect(firstLeaf.y).toBeCloseTo(3.05);
    expect(firstLeaf.z).toBeCloseTo(0);
    expect(instancedMeshes).toHaveLength(3);
  });
});
