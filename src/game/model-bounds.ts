import * as THREE from 'three';

/**
 * Measures the authored mesh geometry in world space, independent of a
 * SkinnedMesh's cached/deformed animation bounds. Character normalization
 * must use the stable bind-pose geometry so an uninitialized skeleton cannot
 * produce a tiny height and amplify the whole model.
 */
export function getStaticModelBounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.visible) return;
    const geometry = object.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (!geometry.boundingBox || geometry.boundingBox.isEmpty()) return;
    bounds.union(geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
  });

  return bounds;
}
