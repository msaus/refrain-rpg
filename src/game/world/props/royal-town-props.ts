import * as THREE from 'three';
import { disposeObject3DResources } from '../../asset-manager';

export interface RoyalTownPropPlacement {
  readonly id: string;
  readonly kind: 'barrel' | 'crate' | 'bench' | 'planter' | 'lantern' | 'cart' | 'sign';
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

/** Street furniture around the royal market lane, clear of the shop fronts. */
export const ROYAL_TOWN_PROP_LAYOUT: readonly RoyalTownPropPlacement[] = [
  { id: 'west-lane-barrel', kind: 'barrel', x: -6.15, z: 0.9, radius: 0.48 },
  { id: 'west-lane-crates', kind: 'crate', x: -5.95, z: -1.0, radius: 0.55 },
  { id: 'east-lane-barrel', kind: 'barrel', x: 6.05, z: 0.85, radius: 0.48 },
  { id: 'east-lane-bench', kind: 'bench', x: 6.25, z: -1.25, radius: 0.92 },
  { id: 'west-street-planter', kind: 'planter', x: -6.5, z: -2.55, radius: 0.48 },
  { id: 'east-street-planter', kind: 'planter', x: 6.5, z: -2.55, radius: 0.48 },
  { id: 'west-street-lantern', kind: 'lantern', x: -7.15, z: 2.4, radius: 0.32 },
  { id: 'east-street-lantern', kind: 'lantern', x: 7.15, z: 2.4, radius: 0.32 },
  { id: 'market-handcart', kind: 'cart', x: 0.1, z: 3.35, radius: 0.9 },
  { id: 'lane-signpost', kind: 'sign', x: -7.05, z: -3.8, radius: 0.34 }
] as const;

export function addRoyalTownStreetProps(
  town: THREE.Group,
  registerCollision: (x: number, z: number, radius: number) => void
): () => void {
  const ownedRoots: THREE.Object3D[] = [];
  let disposed = false;
  const wood = new THREE.MeshStandardMaterial({ color: '#79543a', roughness: 0.94 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#49372d', roughness: 0.96 });
  const canvas = new THREE.MeshStandardMaterial({ color: '#d0b77e', roughness: 0.98 });
  const redCanvas = new THREE.MeshStandardMaterial({ color: '#a94f46', roughness: 0.98 });
  const stone = new THREE.MeshStandardMaterial({ color: '#888477', roughness: 1 });
  const iron = new THREE.MeshStandardMaterial({ color: '#555e62', metalness: 0.55, roughness: 0.56 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c39a56', metalness: 0.45, roughness: 0.48 });
  const leaf = ['#66865b', '#82985c', '#a2a65d'].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (parent === town) ownedRoots.push(mesh);
    return mesh;
  };

  // Add recognizable awnings, counters, wares and hanging signs to each existing shop.
  for (const [index, x] of [-3.8, 0, 3.6].entries()) {
    const accent = index === 1 ? canvas : redCanvas;
    for (const side of [-1, 1]) add(town, new THREE.BoxGeometry(0.12, 1.45, 0.12), darkWood, x + side * 1.18, 1.15, 1.0);
    add(town, new THREE.BoxGeometry(2.55, 0.12, 0.22), darkWood, x, 1.78, 1.02);
    const awning = add(town, new THREE.BoxGeometry(2.62, 0.1, 0.82), accent, x, 1.88, 0.52);
    awning.rotation.x = -0.12;
    add(town, new THREE.BoxGeometry(2.48, 0.08, 0.16), brass, x, 1.79, 0.08);
    for (let item = 0; item < 3; item += 1) {
      const itemX = x + (item - 1) * 0.58;
      if (index === 0) {
        const produce = add(town, new THREE.SphereGeometry(0.19, 10, 8), item === 1 ? redCanvas : leaf[item], itemX, 1.43, 1.02);
        produce.scale.set(1, 0.78, 1);
      } else if (index === 1) {
        add(town, new THREE.CylinderGeometry(0.12, 0.15, 0.32, 9), stone, itemX, 1.48, 1.02);
        add(town, new THREE.CylinderGeometry(0.13, 0.13, 0.045, 9), brass, itemX, 1.66, 1.02);
      } else {
        add(town, new THREE.BoxGeometry(0.28, 0.28, 0.28), wood, itemX, 1.45, 1.02);
      }
    }
    add(town, new THREE.BoxGeometry(0.08, 0.55, 0.08), darkWood, x + 0.92, 2.02, -1.18);
    add(town, new THREE.BoxGeometry(0.72, 0.46, 0.08), wood, x + 0.92, 1.82, -1.18);
    add(town, new THREE.BoxGeometry(0.5, 0.25, 0.035), index === 0 ? redCanvas : index === 1 ? canvas : iron, x + 0.92, 1.82, -1.125);
  }

  for (const placement of ROYAL_TOWN_PROP_LAYOUT) {
    const group = new THREE.Group();
    group.name = `RoyalTownProp:${placement.id}`;
    group.position.set(placement.x, 0, placement.z);
    town.add(group);
    ownedRoots.push(group);
    switch (placement.kind) {
      case 'barrel':
        add(group, new THREE.CylinderGeometry(0.34, 0.38, 0.82, 12), wood, 0, 0.42, 0);
        for (const y of [0.16, 0.67]) add(group, new THREE.TorusGeometry(0.35, 0.035, 6, 16), iron, 0, y, 0);
        break;
      case 'crate': {
        const box = add(group, new THREE.BoxGeometry(0.78, 0.72, 0.72), wood, 0, 0.38, 0);
        box.rotation.y = 0.12;
        for (const y of [0.08, 0.68]) add(group, new THREE.BoxGeometry(0.82, 0.07, 0.08), darkWood, 0, y, 0);
        add(group, new THREE.BoxGeometry(0.08, 0.74, 0.08), darkWood, 0, 0.38, 0.38);
        break;
      }
      case 'bench':
        add(group, new THREE.BoxGeometry(1.5, 0.14, 0.48), wood, 0, 0.58, 0);
        add(group, new THREE.BoxGeometry(1.5, 0.5, 0.12), darkWood, 0, 0.94, -0.17);
        for (const x of [-0.58, 0.58]) add(group, new THREE.BoxGeometry(0.12, 0.58, 0.14), darkWood, x, 0.3, 0);
        break;
      case 'planter':
        add(group, new THREE.CylinderGeometry(0.38, 0.29, 0.42, 10), stone, 0, 0.22, 0);
        for (let i = 0; i < 5; i += 1) {
          const angle = i * Math.PI * 2 / 5;
          const flower = add(group, new THREE.SphereGeometry(0.17, 8, 6), leaf[i % leaf.length], Math.cos(angle) * 0.2, 0.58, Math.sin(angle) * 0.2);
          flower.scale.y = 1.45;
        }
        break;
      case 'lantern':
        add(group, new THREE.CylinderGeometry(0.08, 0.13, 3.0, 8), darkWood, 0, 1.5, 0);
        add(group, new THREE.BoxGeometry(0.42, 0.52, 0.42), iron, 0, 2.95, 0);
        add(group, new THREE.BoxGeometry(0.27, 0.34, 0.27), new THREE.MeshStandardMaterial({ color: '#f6d99b', emissive: '#e8a74d', emissiveIntensity: 0.72 }), 0, 2.95, 0);
        add(group, new THREE.ConeGeometry(0.34, 0.25, 4), brass, 0, 3.34, 0);
        break;
      case 'cart':
        add(group, new THREE.BoxGeometry(1.25, 0.2, 0.82), wood, 0, 0.72, 0);
        for (const x of [-0.48, 0.48]) {
          add(group, new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12), iron, x, 0.48, 0).rotation.z = Math.PI / 2;
          const wheel = add(group, new THREE.TorusGeometry(0.38, 0.075, 8, 16), darkWood, x, 0.48, 0);
          wheel.rotation.y = Math.PI / 2;
        }
        for (const x of [-0.5, 0.5]) add(group, new THREE.BoxGeometry(0.09, 0.74, 0.09), darkWood, x, 1.1, -0.31);
        add(group, new THREE.BoxGeometry(1.08, 0.08, 0.08), darkWood, 0, 1.42, -0.31);
        add(group, new THREE.BoxGeometry(0.95, 0.5, 0.58), canvas, 0, 1.08, 0);
        break;
      case 'sign':
        add(group, new THREE.CylinderGeometry(0.07, 0.1, 2.2, 8), darkWood, 0, 1.1, 0);
        for (const y of [1.55, 1.12]) {
          const board = add(group, new THREE.BoxGeometry(0.95, 0.32, 0.1), wood, 0.34, y, 0);
          board.rotation.y = -0.08;
          add(group, new THREE.BoxGeometry(0.7, 0.045, 0.025), y > 1.3 ? canvas : redCanvas, 0.34, y, 0.06);
        }
        break;
    }
    const world = town.localToWorld(new THREE.Vector3(placement.x, 0, placement.z));
    registerCollision(world.x, world.z, placement.radius);
  }
  return () => {
    if (disposed) return;
    disposed = true;
    try {
      disposeObject3DResources(ownedRoots);
    } finally {
      ownedRoots.forEach((root) => root.removeFromParent());
    }
  };
}
