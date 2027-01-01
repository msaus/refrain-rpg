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
 * Measures the actual current vertex positions of skinned meshes.
 *
 * BufferGeometry.boundingBox does not include bone deformation. A character
 * can therefore have a mathematically correct bind-geometry box while its
 * rendered feet are somewhere else. Update skeleton matrices and use
 * SkinnedMesh.computeBoundingBox(), which evaluates getVertexPosition().
 * Call during loading/diagnostics, not every render frame.
 */
export function getCharacterModelBounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.visible || !isUnderVisibleHierarchy(object, root)) return;

    if (object instanceof THREE.SkinnedMesh) {
      object.skeleton.update();
      object.computeBoundingBox();
      if (object.boundingBox && !object.boundingBox.isEmpty()) {
        bounds.union(object.boundingBox.clone().applyMatrix4(object.matrixWorld));
      }
      return;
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

export type CharacterForwardAxis = '+Z' | '+X' | '-Z' | '-X';

export interface CharacterNormalizationOptions {
  readonly forwardAxis?: CharacterForwardAxis;
}

const FORWARD_AXIS_ROTATION: Readonly<Record<CharacterForwardAxis, number>> = {
  '+Z': 0,
  '+X': -Math.PI / 2,
  '-Z': Math.PI,
  '-X': Math.PI / 2
};

/**
 * Applies the shared character-space contract to an unattached model root:
 * skinned bind/current-pose bounds, target world height, X/Z centering and
 * rendered feet at Y=0.
 *
 * Call exactly once on an unnormalized, unattached model root before creating
 * the animation controller. This operation is intentionally not idempotent: axis
 * rotation, scaling and centering accumulate if the same root is normalized twice.
 * The gameplay actor remains the movement/terrain transform; only the child model is normalized.
 */
export function normalizeCharacterModel(
  root: THREE.Object3D,
  targetHeight: number,
  options: CharacterNormalizationOptions = {}
): CharacterNormalizationResult {
  if (!Number.isFinite(targetHeight) || targetHeight <= 0) {
    throw new Error(`Character target height must be a positive finite number: ${targetHeight}`);
  }

  const forwardAxis = options.forwardAxis ?? '+Z';
  if (!Object.prototype.hasOwnProperty.call(FORWARD_AXIS_ROTATION, forwardAxis)) {
    throw new Error(`Unsupported character forward axis: ${String(forwardAxis)}`);
  }

  root.rotateY(FORWARD_AXIS_ROTATION[forwardAxis]);
  root.updateMatrixWorld(true);
  const sourceBounds = getCharacterModelBounds(root);
  const sourceSize = sourceBounds.getSize(new THREE.Vector3());
  if (sourceBounds.isEmpty() || !Number.isFinite(sourceSize.y) || sourceSize.y <= 0) {
    throw new Error('Character model has empty or invalid geometry bounds');
  }

  const scaleFactor = targetHeight / sourceSize.y;
  root.scale.multiplyScalar(scaleFactor);
  root.updateMatrixWorld(true);

  const scaledBounds = getCharacterModelBounds(root);
  const center = scaledBounds.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.y -= scaledBounds.min.y;
  root.position.z -= center.z;
  root.updateMatrixWorld(true);

  const normalizedBounds = getCharacterModelBounds(root);
  const normalizedSize = normalizedBounds.getSize(new THREE.Vector3());
  if (
    normalizedBounds.isEmpty()
    || !Number.isFinite(normalizedSize.y)
    || Math.abs(normalizedSize.y - targetHeight) > Math.max(0.001, targetHeight * 0.001)
    || Math.abs(normalizedBounds.min.y) > 0.001
  ) {
    throw new Error('Character model could not be normalized to the requested height and ground origin');
  }

  root.userData.characterNormalizedHeight = targetHeight;
  return {
    sourceHeight: sourceSize.y,
    targetHeight,
    scaleFactor,
    bounds: normalizedBounds
  };
}
