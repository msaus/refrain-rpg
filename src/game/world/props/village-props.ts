import * as THREE from 'three';
import { createModularPartLibrary, createPartMesh } from './modular-parts';
import { disposeObject3DResources } from '../../asset-manager';

export interface VillagePropPlacement {
  readonly id: string;
  readonly kind: 'stall' | 'barrel' | 'crate' | 'bench' | 'planter' | 'sign';
  readonly x: number;
  readonly z: number;
  readonly rotation: number;
  readonly radius: number;
}

/** Decorative set dressing kept around the plaza edge so the main road stays open. */
export const VILLAGE_PROP_LAYOUT: readonly VillagePropPlacement[] = [
  { id: 'west-market-stall', kind: 'stall', x: -6.4, z: -8.4, rotation: 0.12, radius: 1.55 },
  { id: 'east-market-stall', kind: 'stall', x: 6.4, z: -8.4, rotation: -0.12, radius: 1.55 },
  { id: 'west-market-barrel', kind: 'barrel', x: -7.7, z: -5.2, rotation: 0.2, radius: 0.48 },
  { id: 'east-market-crate', kind: 'crate', x: 7.7, z: -5.2, rotation: -0.18, radius: 0.52 },
  { id: 'west-plaza-bench', kind: 'bench', x: -7.1, z: 3.5, rotation: Math.PI / 2, radius: 0.9 },
  { id: 'east-plaza-bench', kind: 'bench', x: 7.1, z: 3.5, rotation: -Math.PI / 2, radius: 0.9 },
  { id: 'west-flower-planter', kind: 'planter', x: -5.5, z: 8.2, rotation: 0, radius: 0.55 },
  { id: 'east-flower-planter', kind: 'planter', x: 5.5, z: 8.2, rotation: 0, radius: 0.55 },
  { id: 'road-signpost', kind: 'sign', x: 0, z: -16.2, rotation: 0, radius: 0.42 }
] as const;

export function addVillageProps(
  scene: THREE.Scene,
  registerCollision: (x: number, z: number, radius: number) => void
): () => void {
  const ownedGroups: THREE.Group[] = [];
  let disposed = false;
  const parts = createModularPartLibrary();
  const wood = parts.wood;
  const darkWood = parts.darkWood;
  const canvas = new THREE.MeshStandardMaterial({ color: '#c5a36e', roughness: 0.98 });
  const canvasAlt = new THREE.MeshStandardMaterial({ color: '#8d594c', roughness: 0.98 });
  const stone = new THREE.MeshStandardMaterial({ color: '#8c8778', roughness: 1 });
  const metal = parts.metal;
  const flowers = ['#d98b91', '#e5c16f', '#a9c68b'].map(
    color => new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addSharedPart = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    scaleX = 1,
    scaleY = 1,
    scaleZ = 1
  ) => {
    const mesh = createPartMesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(scaleX, scaleY, scaleZ);
    parent.add(mesh);
    return mesh;
  };

  for (const placement of VILLAGE_PROP_LAYOUT) {
    const group = new THREE.Group();
    group.name = placement.id;
    group.position.set(placement.x, 0, placement.z);
    group.rotation.y = placement.rotation;
    scene.add(group);
    ownedGroups.push(group);
    registerCollision(placement.x, placement.z, placement.radius);

    if (placement.kind === 'stall') {
      for (const side of [-1, 1]) {
        addSharedPart(group, parts.timberPost, darkWood, side * 1.18, 1.17, -0.55, 1, 2.35, 1);
        addSharedPart(group, parts.timberPost, darkWood, side * 1.18, 1.17, 0.75, 1, 2.35, 1);
      }
      add(group, new THREE.BoxGeometry(2.75, 0.16, 1.8), wood, 0, 1.05, 0.12);
      add(group, new THREE.BoxGeometry(2.9, 0.12, 1.95), canvas, 0, 2.42, 0.08);
      for (let stripe = 0; stripe < 5; stripe += 1) {
        const panel = add(group, new THREE.BoxGeometry(0.56, 0.035, 1.98), stripe % 2 === 0 ? canvasAlt : canvas, -1.12 + stripe * 0.56, 2.48, 0.08);
        panel.castShadow = false;
      }
      add(group, new THREE.BoxGeometry(2.55, 0.42, 0.12), wood, 0, 0.78, 0.88);
      for (let basket = 0; basket < 3; basket += 1) {
        const crate = add(group, new THREE.BoxGeometry(0.48, 0.28, 0.42), basket === 1 ? canvasAlt : wood, -0.78 + basket * 0.78, 1.28, 0.2);
        crate.rotation.y = (basket - 1) * 0.12;
        add(group, new THREE.SphereGeometry(0.13, 10, 8), flowers[basket], -0.78 + basket * 0.78, 1.48, 0.2);
      }
    } else if (placement.kind === 'barrel') {
      add(group, new THREE.CylinderGeometry(0.36, 0.42, 0.82, 12), wood, 0, 0.43, 0);
      for (const y of [0.18, 0.68]) {
        const hoop = addSharedPart(group, parts.metalHoop, metal, 0, y, 0);
        hoop.rotation.x = Math.PI / 2;
      }
      add(group, new THREE.CylinderGeometry(0.34, 0.34, 0.035, 12), darkWood, 0, 0.85, 0);
    } else if (placement.kind === 'crate') {
      add(group, new THREE.BoxGeometry(0.9, 0.82, 0.82), wood, 0, 0.42, 0);
      for (const y of [0.16, 0.42, 0.68]) {
        addSharedPart(group, parts.cratePanel, darkWood, 0, y, 0.43, 0.94, 0.875, 1);
      }
      const diagonal = add(group, new THREE.BoxGeometry(0.08, 0.94, 0.07), metal, 0, 0.42, 0.47);
      diagonal.rotation.z = -Math.PI / 4;
    } else if (placement.kind === 'bench') {
      addSharedPart(group, parts.plank, wood, 0, 0.62, 0, 1.75, 1.1667, 2.1818);
      for (const x of [-0.68, 0.68]) {
        add(group, new THREE.BoxGeometry(0.13, 0.58, 0.42), darkWood, x, 0.31, 0);
        add(group, new THREE.BoxGeometry(0.13, 0.58, 0.12), darkWood, x, 0.87, -0.12);
      }
      addSharedPart(group, parts.beam, darkWood, 0, 0.92, -0.12, 1.75, 0.75, 0.75);
    } else if (placement.kind === 'planter') {
      add(group, new THREE.CylinderGeometry(0.38, 0.3, 0.42, 10), stone, 0, 0.21, 0);
      add(group, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10), darkWood, 0, 0.43, 0);
      for (let flower = 0; flower < 5; flower += 1) {
        const angle = flower * Math.PI * 2 / 5;
        const stem = add(group, new THREE.CylinderGeometry(0.018, 0.025, 0.38, 5), flowers[2], Math.cos(angle) * 0.16, 0.64, Math.sin(angle) * 0.16);
        stem.rotation.z = Math.cos(angle) * 0.18;
        add(group, new THREE.SphereGeometry(0.105, 9, 7), flowers[flower % flowers.length], Math.cos(angle) * 0.22, 0.86, Math.sin(angle) * 0.22);
      }
    } else {
      addSharedPart(group, parts.timberPost, darkWood, 0, 1.22, 0, 1.2, 2.45, 1.2);
      add(group, new THREE.BoxGeometry(1.55, 0.56, 0.12), wood, 0, 2.0, 0.02);
      add(group, new THREE.BoxGeometry(1.34, 0.38, 0.035), canvas, 0, 2.0, 0.1);
      add(group, new THREE.BoxGeometry(0.08, 0.4, 0.05), darkWood, 0, 2.0, 0.13);
      add(group, new THREE.ConeGeometry(0.14, 0.28, 6), metal, 0, 2.56, 0);
    }
  }
  return () => {
    if (disposed) return;
    disposed = true;
    try {
      disposeObject3DResources(ownedGroups);
    } finally {
      ownedGroups.forEach((group) => group.removeFromParent());
    }
  };
}
