import * as THREE from 'three';

/**
 * Adds a lightweight, mobile-friendly epic-fantasy backdrop.
 * Geometry is procedural and local: no paid services or remote assets.
 */
export function addEpicWorldBackdrop(scene: THREE.Scene): void {
  // A luminous twilight sky and atmospheric distance.
  scene.background = new THREE.Color('#8ebbd1');
  scene.fog = new THREE.FogExp2('#a9c8d5', 0.0065);

  // Layered mountain silhouettes create a sense of scale without heavy meshes.
  const layers = [
    { z: -62, color: '#647f9b', count: 11, height: 22, width: 15 },
    { z: -49, color: '#8298aa', count: 13, height: 15, width: 12 },
    { z: -38, color: '#a2b5b9', count: 15, height: 9, width: 10 }
  ];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i += 1) {
      const x = (i - (layer.count - 1) / 2) * layer.width;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(layer.width * 0.8, layer.height, 5),
        new THREE.MeshStandardMaterial({ color: layer.color, roughness: 1, flatShading: true })
      );
      peak.position.set(x, layer.height * 0.48 - 1.5, layer.z + (i % 2) * 4);
      peak.rotation.y = Math.PI / 5;
      peak.castShadow = false;
      peak.receiveShadow = false;
      scene.add(peak);
      // Snow caps make distant peaks read clearly at a glance.
      if (i % 2 === 0) {
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(layer.width * 0.29, layer.height * 0.27, 5),
          new THREE.MeshBasicMaterial({ color: '#e5f1ed' })
        );
        cap.position.set(x, layer.height * 0.83 - 1.5, peak.position.z);
        cap.rotation.y = peak.rotation.y;
        scene.add(cap);
      }
    }
  }

  // Floating crystal-island silhouettes in the far distance.
  for (let i = 0; i < 4; i += 1) {
    const island = new THREE.Group();
    island.position.set(-39 + i * 26, 13 + (i % 2) * 5, -43 - (i % 2) * 9);
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(5.2, 1),
      new THREE.MeshStandardMaterial({ color: '#718b9c', roughness: 0.92, flatShading: true })
    );
    rock.scale.set(1.7, 0.58, 1.05);
    island.add(rock);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15),
      new THREE.MeshStandardMaterial({ color: '#9cecff', emissive: '#3c9fc9', emissiveIntensity: 0.8, metalness: 0.25, roughness: 0.25 })
    );
    crystal.position.y = 3.1;
    island.add(crystal);
    scene.add(island);
  }

  // Warm focal light reinforces the hopeful, adventurous fantasy mood.
  const glow = new THREE.PointLight('#ffd69a', 34, 85, 2);
  glow.position.set(-24, 24, -24);
  scene.add(glow);
  // A distant moon, a soft halo and a sparse star field add a clear focal point.
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 24, 18),
    new THREE.MeshBasicMaterial({ color: '#fff0cf' })
  );
  moon.position.set(-27, 27, -78);
  scene.add(moon);

  const moonHalo = new THREE.Mesh(
    new THREE.RingGeometry(5.4, 8.2, 48),
    new THREE.MeshBasicMaterial({ color: '#d5efff', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
  );
  moonHalo.position.copy(moon.position);
  moonHalo.lookAt(0, 8, 0);
  scene.add(moonHalo);

  const starPositions: number[] = [];
  for (let i = 0; i < 180; i += 1) {
    const x = Math.sin(i * 127.1) * 72;
    const y = 17 + (Math.cos(i * 311.7) * 0.5 + 0.5) * 34;
    const z = -72 - (Math.sin(i * 71.3) * 0.5 + 0.5) * 38;
    starPositions.push(x, y, z);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  scene.add(new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({ color: '#e4f5ff', size: 0.22, transparent: true, opacity: 0.82, sizeAttenuation: true })
  ));

  // Crystal falls beneath the floating islands make their height and scale readable.
  for (let i = 0; i < 4; i += 1) {
    const x = -39 + i * 26;
    const y = 13 + (i % 2) * 5;
    const z = -43 - (i % 2) * 9;
    const fall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.42, 8.5, 7, 1, true),
      new THREE.MeshBasicMaterial({ color: '#78dfff', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    fall.position.set(x, y - 5.1, z);
    scene.add(fall);

    const underside = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 3.2, 6),
      new THREE.MeshStandardMaterial({ color: '#526d82', roughness: 1, flatShading: true })
    );
    underside.position.set(x, y - 3.5, z);
    underside.rotation.x = Math.PI;
    scene.add(underside);
  }

  // A subtle atmospheric cloud bank softens the horizon without expensive textures.
  for (let i = 0; i < 9; i += 1) {
    const cloud = new THREE.Mesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#d7e8ed', transparent: true, opacity: 0.12, depthWrite: false })
    );
    cloud.scale.set(8 + (i % 3) * 2, 1.1 + (i % 2) * 0.45, 2.2);
    cloud.position.set(-48 + i * 12, 10 + (i % 3) * 2.2, -48 - (i % 2) * 8);
    scene.add(cloud);
  }

}
