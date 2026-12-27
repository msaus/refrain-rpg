import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AssetManager, disposeObject3DInstanceResources, disposeObject3DResources } from './asset-manager';
import { createFoliageCanopy, normalizeTreeModel } from './tree-asset-runtime';
import { EnvironmentComponent } from './environment-component';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createScene() {
  const scene = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff' });
  scene.add(new THREE.Mesh(geometry, material));
  return { scene, geometry, material };
}

describe('AssetManager', () => {
  it('deduplicates concurrent template loads by URL', async () => {
    const loaded = deferred<{ scene: THREE.Object3D }>();
    const loader = { loadAsync: vi.fn(() => loaded.promise) };
    const manager = new AssetManager(loader, { cloneScene: (source) => source.clone(true) });
    const first = manager.loadTemplate('/assets/trees/oak.glb');
    const second = manager.loadTemplate('/assets/trees/oak.glb');
    const source = new THREE.Group();

    expect(loader.loadAsync).toHaveBeenCalledOnce();
    loaded.resolve({ scene: source });
    await expect(first).resolves.toBe(source);
    await expect(second).resolves.toBe(source);
    manager.dispose();
  });

  it('creates independent scene instances from one cached template', async () => {
    const { scene } = createScene();
    const loader = { loadAsync: vi.fn().mockResolvedValue({ scene }) };
    const manager = new AssetManager(loader, { cloneScene: (source) => source.clone(true) });

    const first = await manager.createInstance('/assets/trees/oak.glb');
    const second = await manager.createInstance('/assets/trees/oak.glb');

    expect(first).not.toBe(second);
    expect(first.children[0]).not.toBe(second.children[0]);
    expect(loader.loadAsync).toHaveBeenCalledOnce();
    manager.dispose();
  });

  it('releasing one instance does not dispose resources shared by another instance', async () => {
    const { scene, geometry, material } = createScene();
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const manager = new AssetManager(
      { loadAsync: vi.fn().mockResolvedValue({ scene }) },
      { cloneScene: (source) => source.clone(true) }
    );
    const first = await manager.createInstance('/assets/trees/oak.glb');
    const second = await manager.createInstance('/assets/trees/oak.glb');
    const root = new THREE.Group();
    root.add(first, second);

    manager.releaseInstance(first);

    expect(first.parent).toBeNull();
    expect(second.parent).toBe(root);
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();
    manager.dispose();
  });

  it('releases only instance-owned material clones without disposing shared textures', async () => {
    const texture = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const { scene } = createScene();
    const sourceMesh = scene.children[0] as THREE.Mesh;
    (sourceMesh.material as THREE.MeshStandardMaterial).map = texture;
    const sourceMaterial = sourceMesh.material as THREE.MeshStandardMaterial;
    const sourceMaterialDispose = vi.spyOn(sourceMaterial, 'dispose');
    const textureDispose = vi.spyOn(texture, 'dispose');
    const manager = new AssetManager(
      { loadAsync: vi.fn().mockResolvedValue({ scene }) },
      { cloneScene: (source) => source.clone(true) }
    );

    const instance = await manager.createInstance('/assets/trees/oak.glb', { cloneMaterials: true });
    const instanceMaterial = (instance.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
    const instanceMaterialDispose = vi.spyOn(instanceMaterial, 'dispose');

    expect(instanceMaterial.map).toBe(texture);
    manager.releaseInstance(instance);

    expect(instanceMaterial).not.toBe(sourceMaterial);
    expect(instanceMaterialDispose).toHaveBeenCalledOnce();
    expect(sourceMaterialDispose).not.toHaveBeenCalled();
    expect(textureDispose).not.toHaveBeenCalled();
    manager.dispose();
    expect(textureDispose).toHaveBeenCalledOnce();
  });

  it('releases partial instance material clones when material cloning fails', async () => {
    const scene = new THREE.Group();
    const firstGeometry = new THREE.BoxGeometry(1, 1, 1);
    const secondGeometry = new THREE.SphereGeometry(0.5);
    const firstSourceMaterial = new THREE.MeshStandardMaterial();
    const secondSourceMaterial = new THREE.MeshStandardMaterial();
    scene.add(
      new THREE.Mesh(firstGeometry, firstSourceMaterial),
      new THREE.Mesh(secondGeometry, secondSourceMaterial)
    );
    const firstClone = new THREE.MeshStandardMaterial();
    const firstCloneDispose = vi.spyOn(firstClone, 'dispose');
    const firstSourceDispose = vi.spyOn(firstSourceMaterial, 'dispose');
    const secondSourceDispose = vi.spyOn(secondSourceMaterial, 'dispose');
    vi.spyOn(firstSourceMaterial, 'clone').mockReturnValue(firstClone);
    vi.spyOn(secondSourceMaterial, 'clone').mockImplementation(() => {
      throw new Error('material clone failure');
    });
    const manager = new AssetManager(
      { loadAsync: vi.fn().mockResolvedValue({ scene }) },
      { cloneScene: (source) => source.clone(true) }
    );

    await expect(
      manager.createInstance('/assets/trees/oak.glb', { cloneMaterials: true })
    ).rejects.toThrow('material clone failure');

    expect(firstCloneDispose).toHaveBeenCalledOnce();
    expect(firstSourceDispose).not.toHaveBeenCalled();
    expect(secondSourceDispose).not.toHaveBeenCalled();

    manager.dispose();

    expect(firstSourceDispose).toHaveBeenCalledOnce();
    expect(secondSourceDispose).toHaveBeenCalledOnce();
  });

  it('retries a failed template load instead of caching the rejection', async () => {
    const { scene } = createScene();
    const loader = {
      loadAsync: vi.fn()
        .mockRejectedValueOnce(new Error('temporary network failure'))
        .mockResolvedValueOnce({ scene })
    };
    const manager = new AssetManager(loader, { cloneScene: (source) => source.clone(true) });

    await expect(manager.loadTemplate('/assets/trees/oak.glb')).rejects.toThrow('temporary network failure');
    await expect(manager.loadTemplate('/assets/trees/oak.glb')).resolves.toBe(scene);
    expect(loader.loadAsync).toHaveBeenCalledTimes(2);
    manager.dispose();
  });

  it('continues releasing other instances and templates when an instance disposer throws', async () => {
    const scene = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    scene.add(new THREE.InstancedMesh(geometry, material, 2));
    const manager = new AssetManager({ loadAsync: vi.fn().mockResolvedValue({ scene }) });
    const first = await manager.createInstance('/assets/world/instances.glb');
    const second = await manager.createInstance('/assets/world/instances.glb');
    const firstMesh = first.getObjectByProperty('isInstancedMesh', true) as THREE.InstancedMesh;
    const secondMesh = second.getObjectByProperty('isInstancedMesh', true) as THREE.InstancedMesh;
    const secondDispose = vi.spyOn(secondMesh, 'dispose');
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    firstMesh.addEventListener('dispose', () => { throw new Error('instance buffer failure'); });

    expect(() => manager.dispose()).toThrow('instance buffer failure');
    expect(secondDispose).toHaveBeenCalledOnce();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });

  it('continues disposing other resources when one GPU resource listener throws', () => {
    const root = new THREE.Group();
    const firstGeometry = new THREE.BoxGeometry(1, 1, 1);
    const secondGeometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    root.add(new THREE.Mesh(firstGeometry, material));
    root.add(new THREE.Mesh(secondGeometry, material));
    const secondGeometryDispose = vi.spyOn(secondGeometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    firstGeometry.addEventListener('dispose', () => { throw new Error('geometry dispose failure'); });

    expect(() => disposeObject3DResources(root)).toThrow('geometry dispose failure');
    expect(secondGeometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });

  it('disposes a template that finishes loading after the manager was disposed', async () => {
    const loaded = deferred<{ scene: THREE.Object3D }>();
    const { scene, geometry, material } = createScene();
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const manager = new AssetManager({ loadAsync: vi.fn(() => loaded.promise) });

    const pending = manager.loadTemplate('/assets/trees/oak.glb');
    manager.dispose();
    loaded.resolve({ scene });

    await expect(pending).rejects.toThrow('AssetManager has been disposed');
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });

  it('releases instances and template resources only once when disposed repeatedly', async () => {
    const { scene, geometry, material } = createScene();
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const manager = new AssetManager(
      { loadAsync: vi.fn().mockResolvedValue({ scene }) },
      { cloneScene: (source) => source.clone(true) }
    );
    const instance = await manager.createInstance('/assets/trees/oak.glb');

    manager.dispose();
    manager.dispose();

    expect(instance.parent).toBeNull();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
    await expect(manager.loadTemplate('/assets/trees/oak.glb')).rejects.toThrow('AssetManager has been disposed');
  });
  it('retains GLTF animation clips for each cloned instance', async () => {
    const { scene } = createScene();
    const clip = new THREE.AnimationClip('Idle', 1, []);
    const manager = new AssetManager(
      { loadAsync: vi.fn().mockResolvedValue({ scene, animations: [clip] }) },
      { cloneScene: (source) => source.clone(true) }
    );

    const instance = await manager.createInstance('/assets/characters/leon.glb');

    expect(manager.getAnimations(instance)).toEqual([clip]);
    expect(await manager.loadAsset('/assets/characters/leon.glb')).toMatchObject({
      scene,
      animations: [clip]
    });
    manager.dispose();
  });

  it('releases only the cloned skeleton when an instance lease ends', async () => {
    const scene = new THREE.Group();
    const mesh = new THREE.SkinnedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial()
    );
    const bone = new THREE.Bone();
    mesh.add(bone);
    mesh.bind(new THREE.Skeleton([bone]));
    scene.add(mesh);
    const templateSkeleton = mesh.skeleton;
    const templateDispose = vi.spyOn(templateSkeleton, 'dispose');
    const manager = new AssetManager({ loadAsync: vi.fn().mockResolvedValue({ scene }) });

    const first = await manager.createInstance('/assets/characters/leon.glb');
    const second = await manager.createInstance('/assets/characters/leon.glb');
    const firstMesh = first.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh;
    const secondMesh = second.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh;
    const firstSkeleton = firstMesh.skeleton;
    const secondSkeleton = secondMesh.skeleton;
    const firstDispose = vi.spyOn(firstSkeleton, 'dispose');
    const secondDispose = vi.spyOn(secondSkeleton, 'dispose');

    expect(firstSkeleton).not.toBe(templateSkeleton);
    expect(secondSkeleton).not.toBe(templateSkeleton);
    expect(firstSkeleton).not.toBe(secondSkeleton);

    manager.releaseInstance(first);

    expect(firstDispose).toHaveBeenCalledOnce();
    expect(secondDispose).not.toHaveBeenCalled();
    expect(templateDispose).not.toHaveBeenCalled();

    manager.dispose();

    expect(secondDispose).toHaveBeenCalledOnce();
    expect(templateDispose).toHaveBeenCalledOnce();
  });

  it('disposes resources shared by templates from different URLs only once', async () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    const firstScene = new THREE.Group();
    const secondScene = new THREE.Group();
    firstScene.add(new THREE.Mesh(geometry, material));
    secondScene.add(new THREE.Mesh(geometry, material));
    const loader = {
      loadAsync: vi.fn(async (url: string) => ({ scene: url.endsWith('first.glb') ? firstScene : secondScene }))
    };
    const manager = new AssetManager(loader);
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    await manager.loadAsset('/assets/first.glb');
    await manager.loadAsset('/assets/second.glb');
    manager.dispose();

    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });

  it('disposes shared resources across multiple owned roots only once', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    const first = new THREE.Group();
    const second = new THREE.Group();
    first.add(new THREE.Mesh(geometry, material));
    second.add(new THREE.Mesh(geometry, material));
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    disposeObject3DResources([first, second]);

    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });

  it('disposes resources shared by different template URLs only once', async () => {
    const { scene, geometry, material } = createScene();
    const loader = { loadAsync: vi.fn().mockResolvedValue({ scene }) };
    const manager = new AssetManager(loader);
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    await Promise.all([
      manager.loadTemplate('/assets/world/tree-a.glb'),
      manager.loadTemplate('/assets/world/tree-b.glb')
    ]);
    manager.dispose();

    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });

  it('releases InstancedMesh-owned GPU buffers without disposing shared geometry or material', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    const instance = new THREE.InstancedMesh(geometry, material, 4);
    const instanceDispose = vi.spyOn(instance, 'dispose');
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    disposeObject3DInstanceResources(instance);

    expect(instanceDispose).toHaveBeenCalledOnce();
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();
  });

  it('releases only cloned InstancedMesh buffers with an instance lease', async () => {
    const scene = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    const templateMesh = new THREE.InstancedMesh(geometry, material, 3);
    scene.add(templateMesh);
    const templateInstanceDispose = vi.spyOn(templateMesh, 'dispose');
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const manager = new AssetManager({ loadAsync: vi.fn().mockResolvedValue({ scene }) });

    const instance = await manager.createInstance('/assets/world/foliage.glb');
    const clonedMesh = instance.getObjectByProperty('isInstancedMesh', true) as THREE.InstancedMesh;
    const instanceDispose = vi.spyOn(clonedMesh, 'dispose');

    manager.releaseInstance(instance);

    expect(instanceDispose).toHaveBeenCalledOnce();
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();

    manager.dispose();

    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
    expect(templateInstanceDispose).toHaveBeenCalledOnce();
  });

  it('closes owned ImageBitmap sources once after disposing their textures', () => {
    const bitmap = { close: vi.fn() } as unknown as ImageBitmap;
    const texture = new THREE.Texture(bitmap);
    const firstMaterial = new THREE.MeshStandardMaterial({ map: texture });
    const secondMaterial = new THREE.MeshStandardMaterial({ map: texture });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), firstMaterial));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), secondMaterial));
    const textureDispose = vi.spyOn(texture, 'dispose');

    disposeObject3DResources(root);

    expect(textureDispose).toHaveBeenCalledOnce();
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('continues disposing instance buffers when one InstancedMesh listener throws', () => {
    const root = new THREE.Group();
    const first = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 1);
    const second = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 1);
    root.add(first, second);
    const secondDispose = vi.spyOn(second, 'dispose');
    first.addEventListener('dispose', () => { throw new Error('instance disposal failure'); });

    expect(() => disposeObject3DInstanceResources(root)).toThrow('instance disposal failure');
    expect(secondDispose).toHaveBeenCalledOnce();
  });

  it('disposes geometry and materials for GLTF line and point primitives', () => {
    const lineGeometry = new THREE.BufferGeometry();
    const lineMaterial = new THREE.LineBasicMaterial();
    const pointsGeometry = new THREE.BufferGeometry();
    const pointsMaterial = new THREE.PointsMaterial();
    const root = new THREE.Group();
    root.add(new THREE.Line(lineGeometry, lineMaterial));
    root.add(new THREE.Points(pointsGeometry, pointsMaterial));
    const lineGeometryDispose = vi.spyOn(lineGeometry, 'dispose');
    const lineMaterialDispose = vi.spyOn(lineMaterial, 'dispose');
    const pointsGeometryDispose = vi.spyOn(pointsGeometry, 'dispose');
    const pointsMaterialDispose = vi.spyOn(pointsMaterial, 'dispose');

    disposeObject3DResources(root);

    expect(lineGeometryDispose).toHaveBeenCalledOnce();
    expect(lineMaterialDispose).toHaveBeenCalledOnce();
    expect(pointsGeometryDispose).toHaveBeenCalledOnce();
    expect(pointsMaterialDispose).toHaveBeenCalledOnce();
  });

});


describe('tree asset lifecycle integration', () => {
  it('keeps shared foliage template resources alive when a canopy instance is released', () => {
    const template = new THREE.Group();
    const geometry = new THREE.IcosahedronGeometry(1, 1);
    const material = new THREE.MeshStandardMaterial({ color: '#47734c' });
    template.add(new THREE.Mesh(geometry, material));
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    const canopy = createFoliageCanopy(template, { count: 4 });
    const instances = canopy.children[0] as THREE.InstancedMesh;
    const instanceDispose = vi.spyOn(instances, 'dispose');

    expect(instances.geometry).toBe(geometry);
    expect(instances.material).toBe(material);
    expect(instances.count).toBe(4);

    disposeObject3DInstanceResources(canopy);

    expect(instanceDispose).toHaveBeenCalledOnce();
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();

    geometry.dispose();
    material.dispose();
  });

  it('releases a broadleaf instance before its shared template is disposed', async () => {
    const template = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 2, 1);
    const material = new THREE.MeshStandardMaterial();
    template.add(new THREE.Mesh(geometry, material));
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const manager = new AssetManager({ loadAsync: vi.fn().mockResolvedValue({ scene: template }) });
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const component = new EnvironmentComponent(root, { fallbackNodes: [fallback] });
    component.beginLoading();
    const instance = await manager.createInstance('/assets/environment/trees/broadleaf.glb');
    const release = vi.fn((model: THREE.Object3D) => manager.releaseInstance(model));

    expect(component.setReady(instance, release)).toBe(true);
    expect(fallback.parent).toBeNull();
    component.dispose();

    expect(release).toHaveBeenCalledOnce();
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();

    manager.dispose();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });

  it('preserves procedural tree fallback resources when authored loading fails', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const geometry = new THREE.ConeGeometry(0.5, 2, 8);
    const material = new THREE.MeshStandardMaterial();
    fallback.add(new THREE.Mesh(geometry, material));
    root.add(fallback);
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const component = new EnvironmentComponent(root, { fallbackNodes: [fallback] });

    component.beginLoading();
    component.fail();

    expect(component.state).toBe('failed');
    expect(fallback.visible).toBe(true);
    expect(fallback.parent).toBe(root);
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();
  });

  it('normalizes authored trees to the requested height and ground pivot', () => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.BoxGeometry(1, 4, 1),
      new THREE.MeshBasicMaterial()
    );
    trunk.position.y = 2;
    tree.add(trunk);

    normalizeTreeModel(tree, 6);

    const bounds = new THREE.Box3().setFromObject(tree);
    expect(bounds.getSize(new THREE.Vector3()).y).toBeCloseTo(6);
    expect(bounds.min.y).toBeCloseTo(0);
  });
});
