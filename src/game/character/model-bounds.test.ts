import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getCharacterModelBounds, normalizeCharacterModel, type CharacterForwardAxis } from './model-bounds';
import { getStaticModelBounds } from '../model-bounds';

describe('shared character model normalization', () => {
  it('sets target height, centers X/Z and places the bind-pose feet at zero', () => {
    const root = new THREE.Group();
    root.position.set(7, 1, 9);
    root.scale.setScalar(0.5);
    const body = new THREE.Group();
    body.position.set(3, 2, -4);
    body.add(new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), new THREE.MeshBasicMaterial()));
    root.add(body);

    const result = normalizeCharacterModel(root, 2.5);
    const bounds = getStaticModelBounds(root);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());

    expect(result.sourceHeight).toBeCloseTo(2);
    expect(size.y).toBeCloseTo(2.5);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(center.x).toBeCloseTo(0);
    expect(center.z).toBeCloseTo(0);
    expect(root.scale.x).toBeCloseTo(0.625);
    expect(root.userData.characterNormalizedHeight).toBe(2.5);
  });



  it('measures skinned vertices after bone transforms instead of raw geometry bounds', () => {
    const root = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 2, 1, 1, 1, 1);
    const vertexCount = geometry.getAttribute('position').count;
    const skinIndices = new Uint16Array(vertexCount * 4);
    const skinWeights = new Float32Array(vertexCount * 4);
    for (let index = 0; index < vertexCount; index += 1) {
      skinWeights[index * 4] = 1;
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
    const bone = new THREE.Bone();
    mesh.add(bone);
    const skeleton = new THREE.Skeleton([bone]);
    mesh.bind(skeleton);
    root.add(mesh);
    root.updateMatrixWorld(true);
    skeleton.update();

    const bindBounds = getCharacterModelBounds(root);
    bone.position.y = 2;
    root.updateMatrixWorld(true);
    const animatedBounds = getCharacterModelBounds(root);

    expect(animatedBounds.min.y - bindBounds.min.y).toBeCloseTo(2);
    expect(animatedBounds.max.y - bindBounds.max.y).toBeCloseTo(2);
    expect(getStaticModelBounds(root).min.y).toBeCloseTo(-1);
  });



  it('rejects invalid target heights and models without measurable geometry', () => {
    const valid = new THREE.Group();
    valid.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    expect(() => normalizeCharacterModel(valid, 0)).toThrow(/positive finite number/);
    expect(() => normalizeCharacterModel(valid, Number.NaN)).toThrow(/positive finite number/);
    expect(() => normalizeCharacterModel(new THREE.Group(), 1.7)).toThrow(/empty or invalid geometry bounds/);
  });

  it('rotates a +X-forward model to canonical +Z before normalization', () => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1), new THREE.MeshBasicMaterial()));

    const result = normalizeCharacterModel(root, 2, { forwardAxis: '+X' });
    const bounds = getStaticModelBounds(root);
    const size = bounds.getSize(new THREE.Vector3());

    expect(result.targetHeight).toBeCloseTo(2);
    expect(size.z).toBeGreaterThan(size.x);
    expect(bounds.min.y).toBeCloseTo(0);
  });

  it('maps the declared +X forward direction to canonical +Z, including its sign', () => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1), new THREE.MeshBasicMaterial()));

    normalizeCharacterModel(root, 2, { forwardAxis: '+X' });

    const mappedForward = new THREE.Vector3(1, 0, 0).applyQuaternion(root.quaternion);
    expect(mappedForward.z).toBeCloseTo(1);
    expect(mappedForward.x).toBeCloseTo(0);
  });

  it.each([
    { axis: '-Z' as const, sourceForward: new THREE.Vector3(0, 0, -1) },
    { axis: '-X' as const, sourceForward: new THREE.Vector3(-1, 0, 0) }
  ])('maps $axis to canonical +Z', ({ axis, sourceForward }) => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 3), new THREE.MeshBasicMaterial()));

    normalizeCharacterModel(root, 2, { forwardAxis: axis });

    const mappedForward = sourceForward.applyQuaternion(root.quaternion);
    expect(mappedForward.z).toBeCloseTo(1);
    expect(mappedForward.x).toBeCloseTo(0);
  });

  it.each(['+Y', '__proto__'])('rejects unsupported runtime forward axis %s', (axis) => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshBasicMaterial()));

    expect(() => normalizeCharacterModel(root, 2, {
      forwardAxis: axis as CharacterForwardAxis
    })).toThrow(/Unsupported character forward axis/);
  });

  it('centers and grounds asymmetric +X-forward geometry after rotation', () => {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.position.set(3, 4, -2);
    body.add(new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1), new THREE.MeshBasicMaterial()));
    root.add(body);

    normalizeCharacterModel(root, 2, { forwardAxis: '+X' });

    const bounds = getStaticModelBounds(root);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    expect(size.y).toBeCloseTo(2);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(center.x).toBeCloseTo(0);
    expect(center.z).toBeCloseTo(0);
    expect(size.z).toBeGreaterThan(size.x);
  });

  it('preserves +Z-forward orientation when no forward axis is specified', () => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 4), new THREE.MeshBasicMaterial()));

    normalizeCharacterModel(root, 2);
    const bounds = getStaticModelBounds(root);
    const size = bounds.getSize(new THREE.Vector3());

    expect(size.z).toBeGreaterThan(size.x);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.getCenter(new THREE.Vector3()).x).toBeCloseTo(0);
    expect(bounds.getCenter(new THREE.Vector3()).z).toBeCloseTo(0);
  });

});
