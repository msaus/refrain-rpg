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
    // Object3D.visible is inherited by rendering; do not count descendants of
    // a hidden fallback model when measuring the active GLB on its actor root.
    let ancestor = object.parent;
    while (ancestor && ancestor !== root) {
      if (!ancestor.visible) return;
      ancestor = ancestor.parent;
    }
    const geometry = object.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (!geometry.boundingBox || geometry.boundingBox.isEmpty()) return;
    bounds.union(geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
  });

  return bounds;
}


export interface CharacterNormalizationResult {
  readonly sourceHeight: number;
  readonly targetHeight: number;
  readonly scaleFactor: number;
  readonly bounds: THREE.Box3;
}

/**
 * Applies the shared character-space contract to an unattached model root:
 * stable geometry bounds, target world height, X/Z centering and feet at Y=0.
 *
 * Call this before adding the model to its gameplay actor. The gameplay actor
 * remains the movement/terrain transform; only the child model is normalized.
 */
export function normalizeCharacterModel(
  root: THREE.Object3D,
  targetHeight: number
): CharacterNormalizationResult {
  if (!Number.isFinite(targetHeight) || targetHeight <= 0) {
    throw new Error(`Character target height must be a positive finite number: ${targetHeight}`);
  }

  root.updateMatrixWorld(true);
  const sourceBounds = getStaticModelBounds(root);
  const sourceSize = sourceBounds.getSize(new THREE.Vector3());
  if (sourceBounds.isEmpty() || !Number.isFinite(sourceSize.y) || sourceSize.y <= 0) {
    throw new Error('Character model has empty or invalid geometry bounds');
  }

  const scaleFactor = targetHeight / sourceSize.y;
  root.scale.multiplyScalar(scaleFactor);
  root.updateMatrixWorld(true);

  const scaledBounds = getStaticModelBounds(root);
  const center = scaledBounds.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.y -= scaledBounds.min.y;
  root.position.z -= center.z;
  root.updateMatrixWorld(true);

  const normalizedBounds = getStaticModelBounds(root);
  const normalizedSize = normalizedBounds.getSize(new THREE.Vector3());
  if (
    normalizedBounds.isEmpty()
    || !Number.isFinite(normalizedSize.y)
    || Math.abs(normalizedSize.y - targetHeight) > Math.max(0.001, targetHeight * 0.001)
    || Math.abs(normalizedBounds.min.y) > 0.001
  ) {
    throw new Error('Character model could not be normalized to the requested height and ground origin');
  }

  return {
    sourceHeight: sourceSize.y,
    targetHeight,
    scaleFactor,
    bounds: normalizedBounds
  };
}
