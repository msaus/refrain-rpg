import * as THREE from 'three';

function isUnderVisibleHierarchy(object: THREE.Object3D, root: THREE.Object3D): boolean {
  if (object.userData.excludeFromCharacterBounds === true) return false;
  let ancestor = object.parent;
  while (ancestor && ancestor !== root) {
    if (!ancestor.visible || ancestor.userData.excludeFromCharacterBounds === true) return false;
    ancestor = ancestor.parent;
  }
  return true;
}

/**
 * Measures undeformed geometry bounds. Useful for static meshes and for
 * diagnostics that must not change when a character animation is playing.
 */
export function getStaticModelBounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.visible || !isUnderVisibleHierarchy(object, root)) return;
    const geometry = object.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (!geometry.boundingBox || geometry.boundingBox.isEmpty()) return;
    bounds.union(geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
  });

  return bounds;
}
