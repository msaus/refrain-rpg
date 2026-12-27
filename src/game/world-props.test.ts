import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { addVillageProps } from './village-props';
import { addRoyalTownStreetProps } from './royal-town-props';

describe('village prop resource ownership', () => {
  it('removes generated prop roots and releases their shared resources idempotently', () => {
    const scene = new THREE.Scene();
    const disposer = addVillageProps(scene, vi.fn());
    const stall = scene.getObjectByName('west-market-stall');

    expect(stall).toBeInstanceOf(THREE.Group);
    const mesh = stall!.getObjectByProperty('isMesh', true) as THREE.Mesh;
    const geometryDispose = vi.spyOn(mesh.geometry, 'dispose');
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const materialDispose = vi.spyOn(material, 'dispose');

    disposer();
    disposer();

    expect(stall!.parent).toBeNull();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });
});

describe('royal town prop resource ownership', () => {
  it('preserves pre-existing town children while releasing only generated props', () => {
    const town = new THREE.Group();
    const existing = new THREE.Group();
    const existingGeometry = new THREE.BoxGeometry(1, 1, 1);
    const existingMaterial = new THREE.MeshStandardMaterial();
    existing.add(new THREE.Mesh(existingGeometry, existingMaterial));
    town.add(existing);
    const existingGeometryDispose = vi.spyOn(existingGeometry, 'dispose');
    const existingMaterialDispose = vi.spyOn(existingMaterial, 'dispose');

    const disposer = addRoyalTownStreetProps(town, vi.fn());
    const generated = town.children.filter((child) => child !== existing);
    const generatedMesh = generated.find((child) => (child as THREE.Mesh).isMesh) as THREE.Mesh;
    const generatedGeometryDispose = vi.spyOn(generatedMesh.geometry, 'dispose');
    const generatedMaterial = Array.isArray(generatedMesh.material)
      ? generatedMesh.material[0]
      : generatedMesh.material;
    const generatedMaterialDispose = vi.spyOn(generatedMaterial, 'dispose');

    disposer();
    disposer();

    expect(town.children).toEqual([existing]);
    expect(existingGeometryDispose).not.toHaveBeenCalled();
    expect(existingMaterialDispose).not.toHaveBeenCalled();
    expect(generatedGeometryDispose).toHaveBeenCalledOnce();
    expect(generatedMaterialDispose).toHaveBeenCalledOnce();
  });
});
