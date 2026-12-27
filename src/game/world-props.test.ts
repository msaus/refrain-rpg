import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { addVillageProps } from './village-props';
import { addRoyalTownStreetProps } from './royal-town-props';

describe('village prop resource ownership', () => {
  it('disposes every unique generated geometry and material once', () => {
    const scene = new THREE.Scene();
    const disposer = addVillageProps(scene, vi.fn());
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material);
    });
    const geometrySpies = [...geometries].map((geometry) => vi.spyOn(geometry, 'dispose'));
    const materialSpies = [...materials].map((material) => vi.spyOn(material, 'dispose'));

    disposer();

    geometrySpies.forEach((spy) => expect(spy).toHaveBeenCalledOnce());
    materialSpies.forEach((spy) => expect(spy).toHaveBeenCalledOnce());
  });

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
  it('disposes every generated shared resource once without touching existing town assets', () => {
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
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    generated.forEach((root) => root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material);
    }));
    const geometrySpies = [...geometries].map((geometry) => vi.spyOn(geometry, 'dispose'));
    const materialSpies = [...materials].map((material) => vi.spyOn(material, 'dispose'));

    disposer();

    geometrySpies.forEach((spy) => expect(spy).toHaveBeenCalledOnce());
    materialSpies.forEach((spy) => expect(spy).toHaveBeenCalledOnce());
    expect(existingGeometryDispose).not.toHaveBeenCalled();
    expect(existingMaterialDispose).not.toHaveBeenCalled();
  });

  it('leaves unrelated children added after the prop builder untouched', () => {
    const town = new THREE.Group();
    const disposer = addRoyalTownStreetProps(town, vi.fn());
    const unrelated = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    unrelated.add(new THREE.Mesh(geometry, material));
    town.add(unrelated);
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    disposer();

    expect(unrelated.parent).toBe(town);
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();
  });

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
