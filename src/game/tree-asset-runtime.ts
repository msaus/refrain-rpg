import * as THREE from 'three';

export interface ProceduralTreeMaterials {
  readonly bark: THREE.MeshStandardMaterial;
  readonly barkLight: THREE.MeshStandardMaterial;
  readonly foliage: THREE.MeshStandardMaterial;
}

/** Creates only the three materials used by one procedural tree instance. */
export function createProceduralTreeMaterials(): ProceduralTreeMaterials {
  return {
    bark: new THREE.MeshStandardMaterial({ color: '#59402e', roughness: 0.96 }),
    barkLight: new THREE.MeshStandardMaterial({ color: '#79563a', roughness: 0.92 }),
    // Instance colors provide foliage variation; one base material is sufficient.
    foliage: new THREE.MeshStandardMaterial({ color: '#315b43', roughness: 0.92 })
  };
}

/** Returns whether a generated canopy contains at least one drawable instance mesh. */
export function hasRenderableFoliageCanopy(canopy: THREE.Group): boolean {
  return canopy.children.some((child) => {
    const instances = child as THREE.InstancedMesh;
    return instances.isInstancedMesh && instances.count > 0;
  });
}

export interface FoliageCanopyOptions {
  readonly count?: number;
  readonly radius?: number;
  readonly baseHeight?: number;
  readonly verticalSpread?: number;
  readonly scale?: number;
  readonly seed?: number;
}

/** Normalizes a loaded tree model to a predictable height and ground-level pivot. */
export function normalizeTreeModel(root: THREE.Object3D, targetHeight: number): THREE.Object3D {
  if (!Number.isFinite(targetHeight) || targetHeight <= 0) {
    throw new RangeError('targetHeight must be a positive finite number');
  }
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y <= 0) {
    throw new Error('Tree model must have a non-zero finite height');
  }
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = targetHeight / size.y;
  root.scale.multiplyScalar(scale);
  root.position.x -= center.x * scale;
  root.position.y -= bounds.min.y * scale;
  root.position.z -= center.z * scale;
  root.updateMatrixWorld(true);
  return root;
}

/** Builds one draw-call-friendly canopy from a reusable foliage-cluster GLB. */
export function createFoliageCanopy(
  template: THREE.Object3D,
  options: FoliageCanopyOptions = {}
): THREE.Group {
  const count = Math.max(1, Math.floor(options.count ?? 9));
  const radius = options.radius ?? 0.72;
  const baseHeight = options.baseHeight ?? 3.05;
  const verticalSpread = options.verticalSpread ?? 1.15;
  const clusterScale = options.scale ?? 0.82;
  const seed = options.seed ?? 0;
  const canopy = new THREE.Group();
  template.updateMatrixWorld(true);

  const sourceMeshes: THREE.Mesh[] = [];
  template.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) sourceMeshes.push(node as THREE.Mesh);
  });

  for (const source of sourceMeshes) {
    const instances = new THREE.InstancedMesh(source.geometry, source.material, count);
    instances.name = `foliage-clusters-${source.name || 'mesh'}`;
    instances.castShadow = true;
    instances.receiveShadow = true;
    const localMatrix = source.matrixWorld.clone();
    const dummy = new THREE.Object3D();

    for (let index = 0; index < count; index += 1) {
      const angle = index * 2.399963229728653 + seed;
      const ring = 0.62 + (index % 3) * 0.2;
      const y = baseHeight + ((index * 7) % count) / Math.max(1, count - 1) * verticalSpread;
      dummy.position.set(Math.cos(angle) * radius * ring, y, Math.sin(angle) * radius * ring);
      dummy.rotation.set(
        0.18 * Math.sin(angle * 1.7),
        angle,
        Math.PI / 2 + 0.16 * Math.cos(angle * 1.3)
      );
      const size = clusterScale * (0.88 + (index % 4) * 0.08);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      dummy.matrix.multiply(localMatrix);
      instances.setMatrixAt(index, dummy.matrix);
    }

    instances.instanceMatrix.needsUpdate = true;
    canopy.add(instances);
  }

  return canopy;
}
