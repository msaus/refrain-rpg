import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getStaticModelBounds } from './model-bounds';

describe('getStaticModelBounds', () => {
  it('uses stable skinned mesh geometry bounds instead of a stale animated bounding box', () => {
    const root = new THREE.Group();
    const scaledParent = new THREE.Group();
    scaledParent.position.set(3, 2, -1);
    scaledParent.scale.set(2, 3, 1);
    root.add(scaledParent);

    const geometry = new THREE.BoxGeometry(1, 2, 1);
    const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
    mesh.boundingBox = new THREE.Box3(
      new THREE.Vector3(-0.5, -8, -0.5),
      new THREE.Vector3(0.5, 8, 0.5)
    );
    scaledParent.add(mesh);

    const bounds = getStaticModelBounds(root);
    const size = bounds.getSize(new THREE.Vector3());

    expect(size.x).toBeCloseTo(2);
    expect(size.y).toBeCloseTo(6);
    expect(size.z).toBeCloseTo(1);
    expect(bounds.min.y).toBeCloseTo(-1);
    expect(bounds.max.y).toBeCloseTo(5);
  });

  it('excludes decorative equipment from character body bounds', () => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshBasicMaterial()));
    const equipment = new THREE.Group();
    equipment.userData.excludeFromCharacterBounds = true;
    equipment.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 0.2), new THREE.MeshBasicMaterial()));
    root.add(equipment);

    const bounds = getStaticModelBounds(root);
    expect(bounds.getSize(new THREE.Vector3()).y).toBeCloseTo(2);
  });

  it('ignores meshes nested under a hidden fallback model', () => {
    const actor = new THREE.Group();
    const activeModel = new THREE.Group();
    activeModel.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshBasicMaterial()));
    const fallback = new THREE.Group();
    fallback.visible = false;
    fallback.add(new THREE.Mesh(new THREE.BoxGeometry(1, 8, 1), new THREE.MeshBasicMaterial()));
    actor.add(activeModel, fallback);

    const bounds = getStaticModelBounds(actor);
    expect(bounds.getSize(new THREE.Vector3()).y).toBeCloseTo(2);
  });

  it('returns an empty box when no renderable geometry exists', () => {
    const bounds = getStaticModelBounds(new THREE.Group());
    expect(bounds.isEmpty()).toBe(true);
  });
});
