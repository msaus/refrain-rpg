import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createStoryMarkerVisual } from './index';

const createdGroups: THREE.Group[] = [];

afterEach(() => {
  for (const group of createdGroups) {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      const meshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      meshMaterials.forEach((material) => materials.add(material));
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }
  createdGroups.length = 0;
});

describe('story marker visual factory', () => {
  it('creates a detached marker at the supplied world position', () => {
    const marker = createStoryMarkerVisual({ x: -9, z: -13, color: '#8de6b9' });
    createdGroups.push(marker.group);

    expect(marker.group.parent).toBeNull();
    expect(marker.group.position.toArray()).toEqual([-9, 0, -13]);
    expect(marker.group.children).toHaveLength(3);
    expect(marker.ring.parent).toBe(marker.group);
    expect(marker.crystal.parent).toBe(marker.group);
  });

  it('preserves the exact ring, beam and crystal geometry/material/transform contract', () => {
    const marker = createStoryMarkerVisual({ x: 9, z: -19, color: '#a9a0ff' });
    createdGroups.push(marker.group);

    const beam = marker.group.children.find((child: THREE.Object3D) => child !== marker.ring && child !== marker.crystal);
    expect(beam).toBeDefined();

    expect(marker.ring.geometry).toBeInstanceOf(THREE.TorusGeometry);
    expect((marker.ring.geometry as THREE.TorusGeometry).parameters).toMatchObject({
      radius: 0.72,
      tube: 0.07,
      radialSegments: 10,
      tubularSegments: 36
    });
    expect(marker.ring.position.toArray()).toEqual([0, 0.18, 0]);
    expect(marker.ring.rotation.x).toBe(-Math.PI / 2);
    expect(marker.ring.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    const ringMaterial = marker.ring.material as THREE.MeshStandardMaterial;
    expect(ringMaterial.color.getHexString()).toBe('a9a0ff');
    expect(ringMaterial.emissive.getHexString()).toBe('a9a0ff');
    expect(ringMaterial.emissiveIntensity).toBe(0.7);

    expect(beam).toBeInstanceOf(THREE.Mesh);
    const beamMesh = beam as THREE.Mesh;
    expect(beamMesh.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    expect((beamMesh.geometry as THREE.CylinderGeometry).parameters).toMatchObject({
      radiusTop: 0.035,
      radiusBottom: 0.16,
      height: 2.2,
      radialSegments: 12,
      heightSegments: 1,
      openEnded: true
    });
    expect(beamMesh.position.toArray()).toEqual([0, 1.2, 0]);
    expect(beamMesh.material).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect((beamMesh.material as THREE.MeshBasicMaterial).transparent).toBe(true);
    expect((beamMesh.material as THREE.MeshBasicMaterial).opacity).toBe(0.14);
    expect((beamMesh.material as THREE.MeshBasicMaterial).side).toBe(THREE.DoubleSide);

    expect(marker.crystal.geometry).toBeInstanceOf(THREE.OctahedronGeometry);
    expect((marker.crystal.geometry as THREE.OctahedronGeometry).parameters.radius).toBe(0.4);
    expect(marker.crystal.position.toArray()).toEqual([0, 1.65, 0]);
    expect(marker.crystal.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    const crystalMaterial = marker.crystal.material as THREE.MeshStandardMaterial;
    expect(crystalMaterial.color.getHexString()).toBe('e4fbff');
    expect(crystalMaterial.emissive.getHexString()).toBe('a9a0ff');
    expect(crystalMaterial.emissiveIntensity).toBe(1.5);
    expect(crystalMaterial.metalness).toBe(0.3);
  });

  it('keeps shadows enabled on all authored marker meshes', () => {
    const marker = createStoryMarkerVisual({ x: 0, z: 0, color: '#8de6b9' });
    createdGroups.push(marker.group);

    expect(marker.group.children.every((child: THREE.Object3D) => {
      const mesh = child as THREE.Mesh;
      return mesh.castShadow && mesh.receiveShadow;
    })).toBe(true);
  });
});
