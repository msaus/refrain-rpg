import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMaterialVariant, createModularPartLibrary, createPartMesh } from './modular-parts';

describe('modular part library', () => {
  it('creates reusable structural geometries with stable dimensions', () => {
    const parts = createModularPartLibrary();
    expect(parts.timberPost).toBeInstanceOf(THREE.BoxGeometry);
    expect(parts.timberPost.parameters).toMatchObject({ width: 0.14, height: 1, depth: 0.14 });
    expect(parts.plank.parameters).toMatchObject({ width: 1, height: 0.12, depth: 0.22 });
    expect(parts.beam.parameters).toMatchObject({ width: 1, height: 0.16, depth: 0.16 });
    expect(parts.cratePanel.parameters).toMatchObject({ width: 1, height: 0.08, depth: 0.06 });
    expect(parts.metalHoop).toBeInstanceOf(THREE.TorusGeometry);
  });

  it('returns shared geometry and material references from one library instance', () => {
    const first = createModularPartLibrary();
    const second = createModularPartLibrary();
    expect(first.timberPost).toBe(first.timberPost);
    expect(first.wood).toBe(first.wood);
    expect(first.timberPost).not.toBe(second.timberPost);
  });

  it('creates color variants without mutating the shared base material', () => {
    const parts = createModularPartLibrary();
    const variant = createMaterialVariant(parts.wood, '#cc8844');
    expect(variant).not.toBe(parts.wood);
    expect(variant.color.getHexString()).toBe('cc8844');
    expect(parts.wood.color.getHexString()).toBe('79543a');
  });

  it('creates independent meshes that share the supplied geometry and material', () => {
    const parts = createModularPartLibrary();
    const first = createPartMesh(parts.timberPost, parts.darkWood);
    const second = createPartMesh(parts.timberPost, parts.darkWood);
    first.position.x = 2;
    expect(first).not.toBe(second);
    expect(first.geometry).toBe(second.geometry);
    expect(first.material).toBe(second.material);
    expect(second.position.x).toBe(0);
  });
});
