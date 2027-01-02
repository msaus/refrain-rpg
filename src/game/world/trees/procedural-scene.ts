import * as THREE from 'three';
import { createProceduralTreeMaterials } from './tree-asset-runtime';

export interface ProceduralTreeScenePrimitives {
  addMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D
  ): THREE.Mesh;
}

export interface ProceduralTreeVisual {
  readonly root: THREE.Group;
  readonly proceduralRoot: THREE.Group;
  readonly foliageRoot: THREE.Group;
  readonly fallbackLeaves: THREE.InstancedMesh;
}

/** Creates one detached, draw-call-friendly procedural tree visual hierarchy. */
export function createProceduralTreeVisual(
  primitives: ProceduralTreeScenePrimitives
): ProceduralTreeVisual {
  const root = new THREE.Group();
  const proceduralRoot = new THREE.Group();
  const foliageRoot = new THREE.Group();
  root.add(proceduralRoot);
  proceduralRoot.add(foliageRoot);

  const { bark, barkLight, foliage: leafMaterial } = createProceduralTreeMaterials();
  const trunk = primitives.addMesh(
    new THREE.CylinderGeometry(0.22, 0.38, 3.25, 12, 4),
    bark,
    0,
    1.62,
    0,
    proceduralRoot
  );
  trunk.rotation.z = 0.035;

  // Instanced roots, branches and foliage keep the forest affordable on iPhone.
  const rootGeometry = new THREE.CylinderGeometry(0.035, 0.16, 1.05, 7);
  const roots = new THREE.InstancedMesh(rootGeometry, bark, 5);
  const branchGeometry = new THREE.CylinderGeometry(0.035, 0.13, 1, 8);
  const branches = new THREE.InstancedMesh(branchGeometry, barkLight, 8);
  const leafGeometry = new THREE.SphereGeometry(0.78, 14, 12);
  const leaves = new THREE.InstancedMesh(leafGeometry, leafMaterial, 13);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 5; i += 1) {
    const angle = i * Math.PI * 2 / 5;
    dummy.position.set(Math.cos(angle) * 0.36, 0.34, Math.sin(angle) * 0.36);
    dummy.rotation.set(Math.sin(angle) * 0.7, 0, Math.cos(angle) * 0.7);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    roots.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 8; i += 1) {
    const angle = i * Math.PI * 2 / 8;
    const length = 1.0 + (i % 2) * 0.34;
    dummy.position.set(Math.cos(angle) * length * 0.34, 2.0 + (i % 3) * 0.38, Math.sin(angle) * length * 0.34);
    dummy.rotation.set(Math.sin(angle) * 0.72, 0, Math.cos(angle) * 0.72);
    dummy.scale.set(1, length, 1);
    dummy.updateMatrix();
    branches.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 13; i += 1) {
    const angle = i * 2.399;
    const ring = i < 8 ? 0 : 1;
    const radius = ring === 0 ? 0.78 : 0.38;
    const y = ring === 0 ? 3.05 + (i % 3) * 0.32 : 4.05 + (i % 3) * 0.24;
    const size = 0.72 + (i % 4) * 0.09;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(size * 1.12, size * 0.92, size);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    leaves.setColorAt(i, new THREE.Color(['#315b43', '#3e704e', '#4c8057', '#5b8b5c'][i % 4]));
  }
  proceduralRoot.add(roots, branches);
  foliageRoot.add(leaves);
  roots.castShadow = branches.castShadow = leaves.castShadow = true;
  roots.receiveShadow = branches.receiveShadow = leaves.receiveShadow = true;

  return { root, proceduralRoot, foliageRoot, fallbackLeaves: leaves };
}
