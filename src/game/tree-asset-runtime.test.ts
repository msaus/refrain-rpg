import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createFoliageCanopy, createProceduralTreeMaterials, hasRenderableFoliageCanopy, normalizeTreeModel } from './tree-asset-runtime';

describe('environment tree asset runtime', () => {
  it('allocates only the bark, branch and single instance-colored foliage materials', () => {
    const materials = createProceduralTreeMaterials();

    expect(new Set(Object.values(materials)).size).toBe(3);
    expect(materials.foliage.color.getHex()).toBe(new THREE.Color('#315b43').getHex());

    Object.values(materials).forEach((material) => material.dispose());
  });


  it('normalizes a loaded tree to the requested height and ground pivot', () => {
    const root = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1), new THREE.MeshBasicMaterial());
    trunk.position.y = 2;
    root.add(trunk);

    normalizeTreeModel(root, 6);
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);

    expect(bounds.getSize(new THREE.Vector3()).y).toBeCloseTo(6);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.getCenter(new THREE.Vector3()).x).toBeCloseTo(0);
    expect(bounds.getCenter(new THREE.Vector3()).z).toBeCloseTo(0);
  });

  it('creates reusable instanced foliage without mutating the source template', () => {
    const template = new THREE.Group();
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.1), new THREE.MeshBasicMaterial());
    leaf.position.y = 0.5;
    template.add(leaf);

    const canopy = createFoliageCanopy(template, { count: 7, seed: 2 });

    expect(canopy.children).toHaveLength(1);
    expect((canopy.children[0] as THREE.InstancedMesh).count).toBe(7);
    expect(template.children).toHaveLength(1);
    expect(leaf.position.y).toBe(0.5);
  });

  it('returns an empty canopy when the template has no meshes', () => {
    const canopy = createFoliageCanopy(new THREE.Group());
    expect(canopy.children).toHaveLength(0);
    expect(hasRenderableFoliageCanopy(canopy)).toBe(false);
  });

  it('recognizes a canopy with drawable instanced foliage', () => {
    const template = new THREE.Group();
    template.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    expect(hasRenderableFoliageCanopy(createFoliageCanopy(template, { count: 2 }))).toBe(true);
  });
});
