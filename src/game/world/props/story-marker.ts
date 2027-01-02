import * as THREE from 'three';

export interface StoryMarkerVisualInput {
  readonly x: number;
  readonly z: number;
  readonly color: string;
}

export interface StoryMarkerVisual {
  readonly group: THREE.Group;
  readonly ring: THREE.Mesh;
  readonly crystal: THREE.Mesh;
}

function addStoryMarkerMesh(
  parent: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Creates a detached forest/ruins story marker; scene and animation ownership stay with the caller. */
export function createStoryMarkerVisual(input: StoryMarkerVisualInput): StoryMarkerVisual {
  const group = new THREE.Group();
  group.position.set(input.x, 0, input.z);

  const ring = addStoryMarkerMesh(
    group,
    new THREE.TorusGeometry(0.72, 0.07, 10, 36),
    new THREE.MeshStandardMaterial({
      color: input.color,
      emissive: input.color,
      emissiveIntensity: 0.7
    }),
    0,
    0.18,
    0
  );
  ring.rotation.x = -Math.PI / 2;

  addStoryMarkerMesh(
    group,
    new THREE.CylinderGeometry(0.035, 0.16, 2.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: input.color,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide
    }),
    0,
    1.2,
    0
  );

  const crystal = addStoryMarkerMesh(
    group,
    new THREE.OctahedronGeometry(0.4),
    new THREE.MeshStandardMaterial({
      color: '#e4fbff',
      emissive: input.color,
      emissiveIntensity: 1.5,
      metalness: 0.3
    }),
    0,
    1.65,
    0
  );

  return { group, ring, crystal };
}
