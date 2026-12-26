import * as THREE from 'three';

export interface ModularPartLibrary {
  readonly timberPost: THREE.BoxGeometry;
  readonly plank: THREE.BoxGeometry;
  readonly beam: THREE.BoxGeometry;
  readonly cratePanel: THREE.BoxGeometry;
  readonly metalHoop: THREE.TorusGeometry;
  readonly wood: THREE.MeshStandardMaterial;
  readonly darkWood: THREE.MeshStandardMaterial;
  readonly metal: THREE.MeshStandardMaterial;
}

/**
 * Creates one reusable set of environment-part resources.
 * Keep one library per assembled scene so geometry and materials can be shared safely.
 */
export function createModularPartLibrary(): ModularPartLibrary {
  return {
    timberPost: new THREE.BoxGeometry(0.14, 1, 0.14),
    plank: new THREE.BoxGeometry(1, 0.12, 0.22),
    beam: new THREE.BoxGeometry(1, 0.16, 0.16),
    cratePanel: new THREE.BoxGeometry(1, 0.08, 0.06),
    metalHoop: new THREE.TorusGeometry(0.37, 0.035, 6, 16),
    wood: new THREE.MeshStandardMaterial({ color: '#79543a', roughness: 0.92 }),
    darkWood: new THREE.MeshStandardMaterial({ color: '#49372d', roughness: 0.96 }),
    metal: new THREE.MeshStandardMaterial({ color: '#b28b55', metalness: 0.35, roughness: 0.58 })
  };
}

/** Creates an independently transformable mesh while retaining shared resources. */
export function createPartMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Creates an isolated material variant without mutating the shared base material. */
export function createMaterialVariant(
  material: THREE.MeshStandardMaterial,
  color: THREE.ColorRepresentation
): THREE.MeshStandardMaterial {
  const variant = material.clone();
  variant.color.set(color);
  return variant;
}
