import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { getCharacterModelBounds, getStaticModelBounds, normalizeCharacterModel } from './model-bounds';
import { classifyCharacterMotion, cloneCharacterScene, cloneCharacterMeshResources, disposeCharacter, disposeCharacterSourceAsset, disposeCharacterSourceAssets, releaseLateCharacterAssetIfDisposed, getCharacterComponent, configureCharacterSceneLifecycle, registerCharacterImageSourceCleanup, selectLocomotionMotion, AnimationMixerOwner, CharacterAnimationController, CharacterBuildScope, disposeUncommittedCharacterModel } from './external-character-runtime';
import { SceneLifecycle } from './scene-lifecycle';
import { disposeObject3DResources } from './asset-manager';
import { CharacterComponent } from './character-component';

describe('character fallback resource ownership', () => {
  it('disposes resources shared by sibling fallback nodes only once', () => {
    const actor = new THREE.Group();
    const sharedTexture = new THREE.Texture();
    const sharedMaterial = new THREE.ShaderMaterial({
      uniforms: { uTexture: { value: sharedTexture } }
    });
    const firstGeometry = new THREE.BoxGeometry(1, 1, 1);
    const secondGeometry = new THREE.SphereGeometry(0.5);
    actor.add(
      new THREE.Mesh(firstGeometry, sharedMaterial),
      new THREE.Mesh(secondGeometry, sharedMaterial)
    );
    const materialDispose = vi.spyOn(sharedMaterial, 'dispose');
    const textureDispose = vi.spyOn(sharedTexture, 'dispose');
    const firstGeometryDispose = vi.spyOn(firstGeometry, 'dispose');
    const secondGeometryDispose = vi.spyOn(secondGeometry, 'dispose');

    const component = getCharacterComponent(actor);
    expect(component.setReady(new THREE.Group())).toBe(true);

    expect(materialDispose).toHaveBeenCalledOnce();
    expect(textureDispose).toHaveBeenCalledOnce();
    expect(firstGeometryDispose).toHaveBeenCalledOnce();
    expect(secondGeometryDispose).toHaveBeenCalledOnce();
    disposeCharacter(actor);
  });
});

describe('character animation clip mapping', () => {
  it.each([
    ['Idle', 'idle'],
    ['Animation_Casual_Walk_withSkin', 'walk'],
    ['Animation_Run_withSkin', 'run'],
    ['Animation_Attack_withSkin', 'attack'],
    ['Animation_BeHit_FlyUp_withSkin', 'hurt'],
    ['Animation_Victory_Cheer_withSkin', 'victory']
  ] as const)('maps %s to %s', (clip, motion) => {
    expect(classifyCharacterMotion(clip)).toBe(motion);
  });

  it('ignores clips that are not a supported character motion', () => {
    expect(classifyCharacterMotion('LookAround')).toBeNull();
  });
});

describe('animation controller construction cleanup', () => {
  it('stops and uncaches its mixer when action creation fails', () => {
    const root = new THREE.Group();
    const clip = new THREE.AnimationClip('Idle', 1, []);
    const clipAction = vi.spyOn(THREE.AnimationMixer.prototype, 'clipAction')
      .mockImplementation(() => { throw new Error('clip action failure'); });
    const stop = vi.spyOn(THREE.AnimationMixer.prototype, 'stopAllAction');
    const uncache = vi.spyOn(THREE.AnimationMixer.prototype, 'uncacheRoot');

    try {
      expect(() => new CharacterAnimationController(root, [clip])).toThrow('clip action failure');

      expect(clipAction).toHaveBeenCalledOnce();
      expect(stop).toHaveBeenCalledOnce();
      expect(uncache).toHaveBeenCalledOnce();
    } finally {
      clipAction.mockRestore();
      stop.mockRestore();
      uncache.mockRestore();
    }
  });
});

describe('walk and run state selection', () => {
  it('selects walk at the normal movement speed', () => {
    expect(selectLocomotionMotion(5.2, true, true)).toBe('walk');
  });

  it('selects run at the sprint movement speed when a run clip exists', () => {
    expect(selectLocomotionMotion(8, true, true)).toBe('run');
  });

  it('falls back to walk when a run clip is unavailable', () => {
    expect(selectLocomotionMotion(8, true, false)).toBe('walk');
  });

  it('returns to idle when movement stops', () => {
    expect(selectLocomotionMotion(0, true, true)).toBe('idle');
  });

  it('treats invalid speed values as idle', () => {
    expect(selectLocomotionMotion(Number.NaN, true, true)).toBe('idle');
  });
});


describe('shared character model normalization', () => {
  it('sets target height, centers X/Z and places the bind-pose feet at zero', () => {
    const root = new THREE.Group();
    root.position.set(7, 1, 9);
    root.scale.setScalar(0.5);
    const body = new THREE.Group();
    body.position.set(3, 2, -4);
    body.add(new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), new THREE.MeshBasicMaterial()));
    root.add(body);

    const result = normalizeCharacterModel(root, 2.5);
    const bounds = getStaticModelBounds(root);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());

    expect(result.sourceHeight).toBeCloseTo(2);
    expect(size.y).toBeCloseTo(2.5);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(center.x).toBeCloseTo(0);
    expect(center.z).toBeCloseTo(0);
    expect(root.scale.x).toBeCloseTo(0.625);
    expect(root.userData.characterNormalizedHeight).toBe(2.5);
  });



  it('measures skinned vertices after bone transforms instead of raw geometry bounds', () => {
    const root = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 2, 1, 1, 1, 1);
    const vertexCount = geometry.getAttribute('position').count;
    const skinIndices = new Uint16Array(vertexCount * 4);
    const skinWeights = new Float32Array(vertexCount * 4);
    for (let index = 0; index < vertexCount; index += 1) {
      skinWeights[index * 4] = 1;
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
    const bone = new THREE.Bone();
    mesh.add(bone);
    const skeleton = new THREE.Skeleton([bone]);
    mesh.bind(skeleton);
    root.add(mesh);
    root.updateMatrixWorld(true);
    skeleton.update();

    const bindBounds = getCharacterModelBounds(root);
    bone.position.y = 2;
    root.updateMatrixWorld(true);
    const animatedBounds = getCharacterModelBounds(root);

    expect(animatedBounds.min.y - bindBounds.min.y).toBeCloseTo(2);
    expect(animatedBounds.max.y - bindBounds.max.y).toBeCloseTo(2);
    expect(getStaticModelBounds(root).min.y).toBeCloseTo(-1);
  });

  it('ignores meshes nested under a hidden fallback model', () => {
    const actor = new THREE.Group();
    const activeModel = new THREE.Group();
    activeModel.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshBasicMaterial()));
    const fallback = new THREE.Group();
    fallback.visible = false;
    fallback.add(new THREE.Mesh(new THREE.BoxGeometry(1, 8, 1), new THREE.MeshBasicMaterial()));
    actor.add(activeModel, fallback);

    const bounds = getStaticModelBounds(actor);
    expect(bounds.getSize(new THREE.Vector3()).y).toBeCloseTo(2);
  });

  it('rejects invalid target heights and models without measurable geometry', () => {
    const valid = new THREE.Group();
    valid.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    expect(() => normalizeCharacterModel(valid, 0)).toThrow(/positive finite number/);
    expect(() => normalizeCharacterModel(valid, Number.NaN)).toThrow(/positive finite number/);
    expect(() => normalizeCharacterModel(new THREE.Group(), 1.7)).toThrow(/empty or invalid geometry bounds/);
  });
});


describe('animation owner cleanup failures', () => {
  it('uncaches the mixer and runs owner cleanup when stopping actions throws', () => {
    const root = new THREE.Group();
    const mixer = new THREE.AnimationMixer(root);
    const stop = vi.spyOn(mixer, 'stopAllAction').mockImplementation(() => { throw new Error('stop failure'); });
    const uncache = vi.spyOn(mixer, 'uncacheRoot');
    const onDispose = vi.fn();
    const owner = new AnimationMixerOwner(mixer, root, onDispose);

    expect(() => owner.dispose()).toThrow('stop failure');
    expect(stop).toHaveBeenCalledOnce();
    expect(uncache).toHaveBeenCalledOnce();
    expect(onDispose).toHaveBeenCalledOnce();
    owner.dispose();
    expect(onDispose).toHaveBeenCalledOnce();
  });

  it('uncaches a character animation controller when stopping actions throws', () => {
    const root = new THREE.Group();
    const controller = new CharacterAnimationController(root, []);
    const mixer = (controller as unknown as { mixer: THREE.AnimationMixer }).mixer;
    const stop = vi.spyOn(mixer, 'stopAllAction').mockImplementation(() => { throw new Error('controller stop failure'); });
    const uncache = vi.spyOn(mixer, 'uncacheRoot');

    expect(() => controller.dispose()).toThrow('controller stop failure');
    expect(stop).toHaveBeenCalledOnce();
    expect(uncache).toHaveBeenCalledOnce();
    controller.dispose();
    expect(uncache).toHaveBeenCalledOnce();
  });
});

describe('character clone construction failure cleanup', () => {
  it('releases only cloned resources when a later mesh clone fails', () => {
    const source = new THREE.Group();
    const firstGeometry = new THREE.BoxGeometry(1, 1, 1);
    const secondGeometry = new THREE.SphereGeometry(0.5);
    const sourceTexture = new THREE.Texture();
    const firstMaterial = new THREE.MeshBasicMaterial({ map: sourceTexture });
    const secondMaterial = new THREE.MeshBasicMaterial();
    const skeletonGeometry = new THREE.BoxGeometry(1, 1, 1);
    const skeletonMaterial = new THREE.MeshBasicMaterial();
    const skinnedMesh = new THREE.SkinnedMesh(skeletonGeometry, skeletonMaterial);
    const bone = new THREE.Bone();
    skinnedMesh.add(bone);
    const sourceSkeleton = new THREE.Skeleton([bone]);
    skinnedMesh.bind(sourceSkeleton);
    source.add(
      new THREE.Mesh(firstGeometry, firstMaterial),
      new THREE.Mesh(secondGeometry, secondMaterial),
      skinnedMesh
    );

    const firstGeometryClone = firstGeometry.clone();
    const secondGeometryClone = secondGeometry.clone();
    const firstMaterialClone = firstMaterial.clone();
    const firstTextureClone = sourceTexture.clone();
    const firstGeometryCloneDispose = vi.spyOn(firstGeometryClone, 'dispose');
    const secondGeometryCloneDispose = vi.spyOn(secondGeometryClone, 'dispose');
    const firstMaterialCloneDispose = vi.spyOn(firstMaterialClone, 'dispose');
    const firstTextureCloneDispose = vi.spyOn(firstTextureClone, 'dispose');
    const firstGeometryDispose = vi.spyOn(firstGeometry, 'dispose');
    const secondGeometryDispose = vi.spyOn(secondGeometry, 'dispose');
    const firstMaterialDispose = vi.spyOn(firstMaterial, 'dispose');
    const secondMaterialDispose = vi.spyOn(secondMaterial, 'dispose');
    const sourceTextureDispose = vi.spyOn(sourceTexture, 'dispose');
    const disposedSkeletons: THREE.Skeleton[] = [];
    const skeletonDispose = vi
      .spyOn(THREE.Skeleton.prototype, 'dispose')
      .mockImplementation(function (this: THREE.Skeleton) {
        disposedSkeletons.push(this);
      });

    vi.spyOn(firstGeometry, 'clone').mockReturnValue(firstGeometryClone);
    vi.spyOn(secondGeometry, 'clone').mockReturnValue(secondGeometryClone);
    vi.spyOn(firstMaterial, 'clone').mockReturnValue(firstMaterialClone);
    vi.spyOn(sourceTexture, 'clone').mockReturnValue(firstTextureClone);
    vi.spyOn(secondMaterial, 'clone').mockImplementation(() => {
      throw new Error('material clone failure');
    });

    try {
      expect(() => cloneCharacterScene(source)).toThrow('material clone failure');

      expect(firstGeometryCloneDispose).toHaveBeenCalledOnce();
      expect(secondGeometryCloneDispose).toHaveBeenCalledOnce();
      expect(firstMaterialCloneDispose).toHaveBeenCalledOnce();
      expect(firstTextureCloneDispose).toHaveBeenCalledOnce();
      expect(firstGeometryDispose).not.toHaveBeenCalled();
      expect(secondGeometryDispose).not.toHaveBeenCalled();
      expect(firstMaterialDispose).not.toHaveBeenCalled();
      expect(secondMaterialDispose).not.toHaveBeenCalled();
      expect(sourceTextureDispose).not.toHaveBeenCalled();
      expect(disposedSkeletons).toHaveLength(1);
      expect(disposedSkeletons[0]).not.toBe(sourceSkeleton);
    } finally {
      skeletonDispose.mockRestore();
    }

    disposeCharacterSourceAsset(source);

    expect(firstGeometryDispose).toHaveBeenCalledOnce();
    expect(secondGeometryDispose).toHaveBeenCalledOnce();
    expect(firstMaterialDispose).toHaveBeenCalledOnce();
    expect(secondMaterialDispose).toHaveBeenCalledOnce();
    expect(sourceTextureDispose).toHaveBeenCalledOnce();
  });

  it('releases a mesh geometry clone when its material clone fails', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(geometry, material);
    const geometryClone = geometry.clone();
    const geometryCloneDispose = vi.spyOn(geometryClone, 'dispose');
    vi.spyOn(geometry, 'clone').mockReturnValue(geometryClone);
    vi.spyOn(material, 'clone').mockImplementation(() => {
      throw new Error('mesh material clone failure');
    });

    expect(() => cloneCharacterMeshResources(mesh)).toThrow('mesh material clone failure');

    expect(mesh.geometry).toBe(geometry);
    expect(mesh.material).toBe(material);
    expect(geometryCloneDispose).toHaveBeenCalledOnce();
  });
});

describe('character Line and Points resource ownership', () => {
  it('clones Line and Points resources and releases each source and instance owner', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const source = new THREE.Group();
    const lineGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1)
    ]);
    const lineMaterial = new THREE.LineBasicMaterial();
    source.add(new THREE.Line(lineGeometry, lineMaterial));
    const pointsGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1)
    ]);
    const image = { close: vi.fn() };
    const texture = new THREE.Texture(image as unknown as HTMLImageElement);
    const pointsMaterial = new THREE.PointsMaterial({ map: texture });
    source.add(new THREE.Points(pointsGeometry, pointsMaterial));
    const sourceGeometryDispose = vi.spyOn(lineGeometry, 'dispose');
    const sourceMaterialDispose = vi.spyOn(lineMaterial, 'dispose');
    const sourcePointsGeometryDispose = vi.spyOn(pointsGeometry, 'dispose');
    const sourcePointsMaterialDispose = vi.spyOn(pointsMaterial, 'dispose');
    const sourceTextureDispose = vi.spyOn(texture, 'dispose');

    const clone = cloneCharacterScene(source);
    const clonedLine = clone.children[0] as THREE.Line;
    const clonedPoints = clone.children[1] as THREE.Points;
    const clonedLineGeometryDispose = vi.spyOn(clonedLine.geometry, 'dispose');
    const clonedLineMaterialDispose = vi.spyOn(clonedLine.material as THREE.LineBasicMaterial, 'dispose');
    const clonedPointsGeometryDispose = vi.spyOn(clonedPoints.geometry, 'dispose');
    const clonedPointsMaterialDispose = vi.spyOn(clonedPoints.material as THREE.PointsMaterial, 'dispose');
    const clonedTextureDispose = vi.spyOn((clonedPoints.material as THREE.PointsMaterial).map!, 'dispose');

    expect(clonedLine.geometry).not.toBe(lineGeometry);
    expect(clonedLine.material).not.toBe(lineMaterial);
    expect(clonedPoints.geometry).not.toBe(pointsGeometry);
    expect(clonedPoints.material).not.toBe(pointsMaterial);
    expect((clonedPoints.material as THREE.PointsMaterial).map).not.toBe(texture);

    disposeCharacterSourceAsset(source);
    disposeCharacter(clone);

    expect(clonedLineGeometryDispose).toHaveBeenCalledOnce();
    expect(clonedLineMaterialDispose).toHaveBeenCalledOnce();
    expect(clonedPointsGeometryDispose).toHaveBeenCalledOnce();
    expect(clonedPointsMaterialDispose).toHaveBeenCalledOnce();
    expect(clonedTextureDispose).toHaveBeenCalledOnce();
    expect(sourceGeometryDispose).toHaveBeenCalledOnce();
    expect(sourceMaterialDispose).toHaveBeenCalledOnce();
    expect(sourcePointsGeometryDispose).toHaveBeenCalledOnce();
    expect(sourcePointsMaterialDispose).toHaveBeenCalledOnce();
    expect(sourceTextureDispose).toHaveBeenCalledOnce();
    expect(image.close).not.toHaveBeenCalled();

    lifecycle.dispose();
    expect(image.close).toHaveBeenCalledOnce();
  });
});

describe('character disposal idempotency', () => {
  it('continues releasing remaining character resources when one dispose listener throws', () => {
    const root = new THREE.Group();
    const firstGeometry = new THREE.BoxGeometry(1, 1, 1);
    const secondGeometry = new THREE.BoxGeometry(1, 1, 1);
    const firstMaterial = new THREE.MeshBasicMaterial();
    const secondMaterial = new THREE.MeshBasicMaterial();
    root.add(new THREE.Mesh(firstGeometry, firstMaterial));
    root.add(new THREE.Mesh(secondGeometry, secondMaterial));
    const secondGeometryDispose = vi.spyOn(secondGeometry, 'dispose');
    const firstMaterialDispose = vi.spyOn(firstMaterial, 'dispose');
    const secondMaterialDispose = vi.spyOn(secondMaterial, 'dispose');
    firstGeometry.addEventListener('dispose', () => { throw new Error('character geometry failure'); });

    expect(() => disposeCharacter(root)).toThrow('character geometry failure');
    expect(secondGeometryDispose).toHaveBeenCalledOnce();
    expect(firstMaterialDispose).toHaveBeenCalledOnce();
    expect(secondMaterialDispose).toHaveBeenCalledOnce();
    expect(root.parent).toBeNull();
  });
  it('clears disposed model and animator references from userData', () => {
    const root = new THREE.Group();
    const model = new THREE.Group();
    const animator = { dispose: vi.fn() };
    root.userData.glbModel = model;
    root.userData.animator = animator;

    disposeCharacter(root);

    expect(animator.dispose).toHaveBeenCalledOnce();
    expect(root.userData.glbModel).toBeUndefined();
    expect(root.userData.animator).toBeUndefined();
  });

  it('disposes geometry, material and texture only once for repeated cleanup calls', () => {
    const root = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.Texture();
    const material = new THREE.MeshBasicMaterial({ map: texture });
    root.add(new THREE.Mesh(geometry, material));
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const textureDispose = vi.spyOn(texture, 'dispose');

    disposeCharacter(root);
    disposeCharacter(root);

    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
    expect(textureDispose).toHaveBeenCalledOnce();
  });
});

describe('cached GLTF instance resource ownership', () => {
  it('clones geometry, materials and textures so disposing one character does not dispose the cached source', () => {
    const source = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.Texture();
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const mesh = new THREE.Mesh(geometry, material);
    source.add(mesh);

    const instance = cloneCharacterScene(source);
    const instanceMesh = instance.children[0] as THREE.Mesh;
    const instanceMaterial = instanceMesh.material as THREE.MeshBasicMaterial;

    expect(instanceMesh.geometry).not.toBe(geometry);
    expect(instanceMaterial).not.toBe(material);
    expect(instanceMaterial.map).not.toBe(texture);

    let sourceGeometryDisposed = false;
    let sourceMaterialDisposed = false;
    let sourceTextureDisposed = false;
    geometry.addEventListener('dispose', () => { sourceGeometryDisposed = true; });
    material.addEventListener('dispose', () => { sourceMaterialDisposed = true; });
    texture.addEventListener('dispose', () => { sourceTextureDisposed = true; });

    disposeCharacter(instance);

    expect(sourceGeometryDisposed).toBe(false);
    expect(sourceMaterialDisposed).toBe(false);
    expect(sourceTextureDisposed).toBe(false);
  });
});


describe('character root scene ownership', () => {
  it('releases the committed model once and preserves idempotent fallback cleanup', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const actor = new THREE.Group();
    const fallbackGeometry = new THREE.BoxGeometry(1, 1, 1);
    const fallbackMaterial = new THREE.MeshBasicMaterial();
    const fallback = new THREE.Mesh(fallbackGeometry, fallbackMaterial);
    actor.add(fallback);
    const component = getCharacterComponent(actor);
    const model = new THREE.Group();
    const modelGeometry = new THREE.BoxGeometry(1, 2, 1);
    const modelMaterial = new THREE.MeshBasicMaterial();
    model.add(new THREE.Mesh(modelGeometry, modelMaterial));
    const fallbackGeometryDispose = vi.spyOn(fallbackGeometry, 'dispose');
    const fallbackMaterialDispose = vi.spyOn(fallbackMaterial, 'dispose');
    const modelGeometryDispose = vi.spyOn(modelGeometry, 'dispose');
    const modelMaterialDispose = vi.spyOn(modelMaterial, 'dispose');

    expect(component.setReady(model)).toBe(true);
    lifecycle.dispose();
    lifecycle.dispose();

    expect(actor.parent).toBeNull();
    expect(model.parent).toBeNull();
    expect(fallbackGeometryDispose).toHaveBeenCalledOnce();
    expect(fallbackMaterialDispose).toHaveBeenCalledOnce();
    expect(modelGeometryDispose).toHaveBeenCalledOnce();
    expect(modelMaterialDispose).toHaveBeenCalledOnce();
  });
});

describe('character lifecycle after scene teardown', () => {
  it('creates an already-disposed component so late assets cannot reconnect to a dead actor', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    lifecycle.dispose();

    const actor = new THREE.Group();
    const fallback = new THREE.Group();
    actor.add(fallback);

    const component = getCharacterComponent(actor);
    const lateModel = new THREE.Group();

    expect(component.state).toBe('disposed');
    expect(component.setReady(lateModel)).toBe(false);
    expect(lateModel.parent).toBeNull();
    expect(fallback.visible).toBe(false);
  });
});


describe('resident animation mixer lifecycle', () => {
  it('stops and uncaches a resident mixer before its visual component is released', () => {
    const root = new THREE.Group();
    const clip = new THREE.AnimationClip('Idle', 1, []);
    const mixer = new THREE.AnimationMixer(root);
    const action = mixer.clipAction(clip);
    action.play();
    const events: string[] = [];
    const component = new CharacterComponent(root);
    const componentDispose = vi.spyOn(component, 'dispose').mockImplementation(() => {
      events.push('component');
    });
    const owner = new AnimationMixerOwner(mixer, root, () => events.push('mixer'));
    const lifecycle = new SceneLifecycle();

    lifecycle.register(component);
    lifecycle.register(owner);
    expect(mixer.existingAction(clip, root)).toBe(action);

    lifecycle.dispose();
    lifecycle.dispose();

    expect(mixer.existingAction(clip, root)).toBeNull();
    expect(events).toEqual(['mixer', 'component']);
    expect(componentDispose).toHaveBeenCalledOnce();
  });
});


describe('independent character instance geometry ownership', () => {
  it('keeps a sibling instance geometry alive when another character is disposed', () => {
    const source = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.Texture();
    const material = new THREE.MeshBasicMaterial({ map: texture });
    source.add(new THREE.Mesh(geometry, material));

    const first = cloneCharacterScene(source);
    const second = cloneCharacterScene(source);
    const firstMesh = first.children[0] as THREE.Mesh;
    const secondMesh = second.children[0] as THREE.Mesh;
    const secondGeometry = secondMesh.geometry;
    const secondMaterial = secondMesh.material as THREE.MeshBasicMaterial;
    const secondTexture = secondMaterial.map!;
    const secondGeometryDispose = vi.spyOn(secondGeometry, 'dispose');
    const secondMaterialDispose = vi.spyOn(secondMaterial, 'dispose');
    const secondTextureDispose = vi.spyOn(secondTexture, 'dispose');

    expect(firstMesh.geometry).not.toBe(secondGeometry);
    expect(firstMesh.material).not.toBe(secondMaterial);
    expect((firstMesh.material as THREE.MeshBasicMaterial).map).not.toBe(secondTexture);
    disposeCharacter(first);

    expect(secondGeometryDispose).not.toHaveBeenCalled();
    expect(secondMaterialDispose).not.toHaveBeenCalled();
    expect(secondTextureDispose).not.toHaveBeenCalled();
    expect(secondMesh.geometry).toBe(secondGeometry);
    disposeCharacter(second);
  });
});


describe('rigged accessory instance ownership', () => {
  it('clones selected accessory geometry, materials and textures before individual disposal', () => {
    const sourceTexture = new THREE.Texture();
    const sourceGeometry = new THREE.BoxGeometry(1, 1, 1);
    const sourceMaterial = new THREE.MeshBasicMaterial({ map: sourceTexture });
    const sourceMesh = new THREE.SkinnedMesh(sourceGeometry, sourceMaterial);
    const bone = new THREE.Bone();
    sourceMesh.add(bone);
    sourceMesh.bind(new THREE.Skeleton([bone]));
    const instanceMesh = sourceMesh.clone();
    const textureCache = new Map<THREE.Texture, THREE.Texture>();
    const sourceGeometryDispose = vi.spyOn(sourceGeometry, 'dispose');
    const sourceMaterialDispose = vi.spyOn(sourceMaterial, 'dispose');
    const sourceTextureDispose = vi.spyOn(sourceTexture, 'dispose');

    cloneCharacterMeshResources(instanceMesh, textureCache);

    const instanceMaterial = instanceMesh.material as THREE.MeshBasicMaterial;
    const instanceTexture = instanceMaterial.map!;
    expect(instanceMesh.geometry).not.toBe(sourceGeometry);
    expect(instanceMaterial).not.toBe(sourceMaterial);
    expect(instanceTexture).not.toBe(sourceTexture);

    disposeCharacter(instanceMesh);

    expect(sourceGeometryDispose).not.toHaveBeenCalled();
    expect(sourceMaterialDispose).not.toHaveBeenCalled();
    expect(sourceTextureDispose).not.toHaveBeenCalled();
  });
});



describe('character renderable resource ownership', () => {
  it('clones and releases Line and Points resources without touching source assets', () => {
    const source = new THREE.Group();
    const lineGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1, 1, 1)
    ]);
    const lineMaterial = new THREE.LineBasicMaterial();
    const pointsGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0)]);
    const sourceTexture = new THREE.Texture();
    const pointsMaterial = new THREE.PointsMaterial({ map: sourceTexture });
    source.add(new THREE.Line(lineGeometry, lineMaterial));
    source.add(new THREE.Points(pointsGeometry, pointsMaterial));

    const instance = cloneCharacterScene(source);
    const instanceLine = instance.children[0] as THREE.Line;
    const instancePoints = instance.children[1] as THREE.Points;
    const instancePointsMaterial = instancePoints.material as THREE.PointsMaterial;
    const lineGeometryDispose = vi.spyOn(instanceLine.geometry, 'dispose');
    const lineMaterialDispose = vi.spyOn(instanceLine.material as THREE.Material, 'dispose');
    const pointsGeometryDispose = vi.spyOn(instancePoints.geometry, 'dispose');
    const pointsMaterialDispose = vi.spyOn(instancePointsMaterial, 'dispose');
    const sourceGeometryDispose = vi.spyOn(lineGeometry, 'dispose');
    const sourceTextureDispose = vi.spyOn(sourceTexture, 'dispose');

    expect(instanceLine.geometry).not.toBe(lineGeometry);
    expect(instanceLine.material).not.toBe(lineMaterial);
    expect(instancePoints.geometry).not.toBe(pointsGeometry);
    expect(instancePointsMaterial).not.toBe(pointsMaterial);
    expect(instancePointsMaterial.map).not.toBe(sourceTexture);

    disposeCharacter(instance);

    expect(lineGeometryDispose).toHaveBeenCalledOnce();
    expect(lineMaterialDispose).toHaveBeenCalledOnce();
    expect(pointsGeometryDispose).toHaveBeenCalledOnce();
    expect(pointsMaterialDispose).toHaveBeenCalledOnce();
    expect(sourceGeometryDispose).not.toHaveBeenCalled();
    expect(sourceTextureDispose).not.toHaveBeenCalled();
  });

  it('releases cloned InstancedMesh buffers as well as its instance-owned resources', () => {
    const source = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    source.add(new THREE.InstancedMesh(geometry, material, 3));

    const instance = cloneCharacterScene(source);
    const instanceMesh = instance.children[0] as THREE.InstancedMesh;
    const instanceDispose = vi.spyOn(instanceMesh, 'dispose');
    const geometryDispose = vi.spyOn(instanceMesh.geometry, 'dispose');
    const materialDispose = vi.spyOn(instanceMesh.material as THREE.Material, 'dispose');
    const sourceGeometryDispose = vi.spyOn(geometry, 'dispose');
    const sourceMaterialDispose = vi.spyOn(material, 'dispose');

    disposeCharacter(instance);

    expect(instanceDispose).toHaveBeenCalledOnce();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
    expect(sourceGeometryDispose).not.toHaveBeenCalled();
    expect(sourceMaterialDispose).not.toHaveBeenCalled();
  });
});

describe('character source template lifetime', () => {
  it('continues closing later image sources when one source close throws', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const firstImage = { close: vi.fn(() => { throw new Error('image close failure'); }) };
    const secondImage = { close: vi.fn() };
    const root = new THREE.Group();
    for (const image of [firstImage, secondImage]) {
      const texture = new THREE.Texture(image as unknown as HTMLImageElement);
      const material = new THREE.MeshBasicMaterial({ map: texture });
      root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material));
    }

    disposeCharacterSourceAsset(root);

    expect(() => lifecycle.dispose()).toThrow('image close failure');
    expect(firstImage.close).toHaveBeenCalledOnce();
    expect(secondImage.close).toHaveBeenCalledOnce();
  });

  it('collects closeable image sources from Points primitives before template teardown', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const image = { close: vi.fn() };
    const texture = new THREE.Texture(image as unknown as HTMLImageElement);
    const material = new THREE.PointsMaterial({ map: texture });
    const root = new THREE.Group();
    root.add(new THREE.Points(new THREE.BufferGeometry(), material));
    const textureDispose = vi.spyOn(texture, 'dispose');

    disposeCharacterSourceAsset(root);

    expect(textureDispose).toHaveBeenCalledOnce();
    expect(image.close).not.toHaveBeenCalled();

    lifecycle.dispose();

    expect(image.close).toHaveBeenCalledOnce();
  });

  it('defers closing shared image sources until the character scene is disposed', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const image = { close: vi.fn() };
    const texture = new THREE.Texture(image as unknown as HTMLImageElement);
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material));
    const textureDispose = vi.spyOn(texture, 'dispose');

    disposeCharacterSourceAsset(root);

    expect(textureDispose).toHaveBeenCalledOnce();
    expect(image.close).not.toHaveBeenCalled();

    lifecycle.dispose();
    disposeCharacterSourceAsset(root);
    expect(image.close).toHaveBeenCalledOnce();
  });
});


describe('late character source asset completion', () => {
  it('releases a source GLTF instead of allowing it to reconnect after its actor is disposed', async () => {
    const actor = new THREE.Group();
    const component = new CharacterComponent(actor);
    component.dispose();
    const asset = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial();
    asset.add(new THREE.Mesh(geometry, material));
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    expect(releaseLateCharacterAssetIfDisposed(component, asset)).toBe(true);

    expect(asset.parent).toBeNull();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
  });
});


describe('character root scene cleanup failure handling', () => {
  it('continues releasing later actor roots when one actor resource disposer throws', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const scene = new THREE.Group();
    const firstActor = new THREE.Group();
    const secondActor = new THREE.Group();
    const firstGeometry = new THREE.BoxGeometry(1, 1, 1);
    const secondGeometry = new THREE.BoxGeometry(1, 1, 1);
    firstActor.add(new THREE.Mesh(firstGeometry, new THREE.MeshBasicMaterial()));
    secondActor.add(new THREE.Mesh(secondGeometry, new THREE.MeshBasicMaterial()));
    scene.add(firstActor, secondActor);
    getCharacterComponent(firstActor);
    getCharacterComponent(secondActor);
    const secondGeometryDispose = vi.spyOn(secondGeometry, 'dispose');
    firstGeometry.addEventListener('dispose', () => { throw new Error('first actor resource failure'); });

    expect(() => lifecycle.dispose()).toThrow('first actor resource failure');

    expect(firstActor.parent).toBeNull();
    expect(secondActor.parent).toBeNull();
    expect(secondGeometryDispose).toHaveBeenCalledOnce();
  });
});


describe('character source asset visual owner cleanup', () => {
  it('closes source image bitmaps when the forest character component releases its loaded model', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const actor = new THREE.Group();
    const component = new CharacterComponent(actor, { disposeObject: disposeCharacterSourceAsset });
    const image = { close: vi.fn() };
    const texture = new THREE.Texture(image as unknown as HTMLImageElement);
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const model = new THREE.Group();
    model.add(new THREE.Mesh(geometry, material));

    expect(component.setReady(model)).toBe(true);
    lifecycle.register(component);
    lifecycle.dispose();

    expect(image.close).toHaveBeenCalledOnce();
    expect(model.parent).toBeNull();
  });
});


describe('multiple character source asset cleanup', () => {
  it('continues releasing later source GLTFs when one source disposer throws', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const first = new THREE.Group();
    const second = new THREE.Group();
    const firstGeometry = new THREE.BoxGeometry(1, 1, 1);
    const secondGeometry = new THREE.BoxGeometry(1, 1, 1);
    first.add(new THREE.Mesh(firstGeometry, new THREE.MeshBasicMaterial()));
    second.add(new THREE.Mesh(secondGeometry, new THREE.MeshBasicMaterial()));
    const secondDispose = vi.spyOn(secondGeometry, 'dispose');
    firstGeometry.addEventListener('dispose', () => { throw new Error('first source cleanup failure'); });

    expect(() => disposeCharacterSourceAssets([first, second])).toThrow('first source cleanup failure');
    expect(secondDispose).toHaveBeenCalledOnce();

    lifecycle.dispose();
  });
});


describe('staged character build cleanup', () => {
  it('releases uncommitted model resources when character construction fails', () => {
    const scope = new CharacterBuildScope();
    const model = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial();
    model.add(new THREE.Mesh(geometry, material));
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    scope.trackModel(model);
    scope.dispose();

    expect(model.parent).toBeNull();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
    scope.dispose();
    expect(geometryDispose).toHaveBeenCalledOnce();
  });

  it('stops staged mixers before releasing their model and preserves committed models', () => {
    const scope = new CharacterBuildScope();
    const stagedModel = new THREE.Group();
    const stagedGeometry = new THREE.BoxGeometry(1, 1, 1);
    stagedModel.add(new THREE.Mesh(stagedGeometry, new THREE.MeshBasicMaterial()));
    const stagedMixer = new THREE.AnimationMixer(stagedModel);
    const clip = new THREE.AnimationClip('Idle', 1, []);
    const action = stagedMixer.clipAction(clip);
    action.play();
    const stagedGeometryDispose = vi.spyOn(stagedGeometry, 'dispose');
    stagedGeometry.addEventListener('dispose', () => {
      expect(stagedMixer.existingAction(clip, stagedModel)).toBeNull();
    });

    const committedRoot = new THREE.Group();
    const committedModel = new THREE.Group();
    committedRoot.add(committedModel);
    const committedGeometry = new THREE.BoxGeometry(1, 1, 1);
    committedModel.add(new THREE.Mesh(committedGeometry, new THREE.MeshBasicMaterial()));
    const committedGeometryDispose = vi.spyOn(committedGeometry, 'dispose');

    scope.trackModel(stagedModel);
    scope.trackMixer(stagedMixer, stagedModel);
    scope.trackModel(committedModel);
    scope.commitModel(committedModel);
    scope.dispose();

    expect(stagedMixer.existingAction(clip, stagedModel)).toBeNull();
    expect(stagedGeometryDispose).toHaveBeenCalledOnce();
    expect(committedGeometryDispose).not.toHaveBeenCalled();
    expect(committedModel.parent).toBe(committedRoot);
  });
});

describe('uncommitted character model cleanup', () => {
  it('stops a staged mixer before disposing its uncommitted model resources', () => {
    const model = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    model.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
    const mixer = new THREE.AnimationMixer(model);
    const clip = new THREE.AnimationClip('Idle', 1, []);
    mixer.clipAction(clip).play();
    const stop = vi.spyOn(mixer, 'stopAllAction');
    const geometryDispose = vi.spyOn(geometry, 'dispose');

    disposeUncommittedCharacterModel(model, mixer);

    expect(stop).toHaveBeenCalledOnce();
    expect(mixer.existingAction(clip, model)).toBeNull();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(model.parent).toBeNull();
  });

  it('still releases the model when stopping its staged mixer throws', () => {
    const model = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    model.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
    const mixer = new THREE.AnimationMixer(model);
    const stop = vi.spyOn(mixer, 'stopAllAction').mockImplementation(() => {
      throw new Error('stop failure');
    });
    const geometryDispose = vi.spyOn(geometry, 'dispose');

    expect(() => disposeUncommittedCharacterModel(model, mixer)).toThrow('stop failure');

    expect(stop).toHaveBeenCalledOnce();
    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(model.parent).toBeNull();
  });
});

describe('shared image source teardown ordering', () => {
  it('collects ImageBitmap sources nested in shader material uniforms', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const image = { close: vi.fn() };
    const texture = new THREE.Texture(image as unknown as HTMLImageElement);
    const material = new THREE.ShaderMaterial({
      uniforms: { uTexture: { value: texture } }
    });
    const source = new THREE.Group();
    source.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material));

    disposeCharacterSourceAsset(source);
    expect(image.close).not.toHaveBeenCalled();

    lifecycle.dispose();

    expect(image.close).toHaveBeenCalledOnce();
  });

  it('keeps shared ImageBitmap sources alive until every character component is disposed', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const image = { close: vi.fn() };

    const siblingActor = new THREE.Group();
    const siblingComponent = new CharacterComponent(siblingActor, {
      disposeObject: (object) => {
        expect(image.close).not.toHaveBeenCalled();
        disposeCharacter(object);
      }
    });
    const siblingTexture = new THREE.Texture(image as unknown as HTMLImageElement);
    const siblingMaterial = new THREE.MeshBasicMaterial({ map: siblingTexture });
    const siblingModel = new THREE.Group();
    siblingModel.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), siblingMaterial));
    siblingComponent.setReady(siblingModel);

    const forestActor = new THREE.Group();
    const forestComponent = new CharacterComponent(forestActor, { disposeObject: disposeCharacterSourceAsset });
    const forestTexture = new THREE.Texture(image as unknown as HTMLImageElement);
    const forestMaterial = new THREE.MeshBasicMaterial({ map: forestTexture });
    const forestModel = new THREE.Group();
    forestModel.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), forestMaterial));
    forestComponent.setReady(forestModel);

    lifecycle.register(siblingComponent);
    lifecycle.register(forestComponent);
    lifecycle.dispose();

    expect(image.close).toHaveBeenCalledOnce();
    expect(siblingModel.parent).toBeNull();
    expect(forestModel.parent).toBeNull();
  });
});

describe('character root fallback image teardown ordering', () => {
  it('disposes remaining actor fallback textures before closing shared source images', () => {
    const lifecycle = new SceneLifecycle();
    configureCharacterSceneLifecycle(lifecycle);
    const image = { close: vi.fn() };

    const source = new THREE.Group();
    const sourceTexture = new THREE.Texture(image as unknown as HTMLImageElement);
    const sourceMaterial = new THREE.MeshBasicMaterial({ map: sourceTexture });
    source.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sourceMaterial));
    disposeCharacterSourceAsset(source);

    const actor = new THREE.Group();
    const fallbackTexture = new THREE.Texture(image as unknown as HTMLImageElement);
    const fallbackMaterial = new THREE.MeshBasicMaterial({ map: fallbackTexture });
    const fallback = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), fallbackMaterial);
    actor.add(fallback);
    const fallbackTextureDispose = vi.spyOn(fallbackTexture, 'dispose');
    fallbackTexture.addEventListener('dispose', () => {
      expect(image.close).not.toHaveBeenCalled();
    });
    getCharacterComponent(actor);

    lifecycle.dispose();

    expect(fallbackTextureDispose).toHaveBeenCalledOnce();
    expect(image.close).toHaveBeenCalledOnce();
    expect(actor.parent).toBeNull();
  });
});

describe('world-wide image source teardown ordering', () => {
  it('closes shared character images only after the final world resource pass', () => {
    const lifecycle = new SceneLifecycle();
    const scene = new THREE.Scene();
    registerCharacterImageSourceCleanup(lifecycle);
    lifecycle.registerDisposer(() => disposeObject3DResources(scene));
    configureCharacterSceneLifecycle(lifecycle);

    const image = { close: vi.fn() };
    const source = new THREE.Group();
    const sourceTexture = new THREE.Texture(image as unknown as HTMLImageElement);
    const sourceMaterial = new THREE.MeshBasicMaterial({ map: sourceTexture });
    source.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sourceMaterial));
    disposeCharacterSourceAsset(source);

    const worldTexture = new THREE.Texture(image as unknown as HTMLImageElement);
    const worldMaterial = new THREE.MeshBasicMaterial({ map: worldTexture });
    const worldMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), worldMaterial);
    worldTexture.addEventListener('dispose', () => {
      expect(image.close).not.toHaveBeenCalled();
    });
    scene.add(worldMesh);

    lifecycle.dispose();

    expect(image.close).toHaveBeenCalledOnce();
  });
});


describe('character animation preview lock', () => {
  it('keeps the selected preview motion until gameplay animation is explicitly restored', () => {
    const root = new THREE.Group();
    const clips = [new THREE.AnimationClip('Idle', 1, []), new THREE.AnimationClip('Walk', 1, [])];
    const animator = new CharacterAnimationController(root, clips);
    animator.play('walk', 0, true);
    root.position.x = 5;
    animator.update(1);
    expect(animator.getActiveMotion()).toBe('walk');
    animator.play('idle', 0, false);
    expect(animator.getActiveMotion()).toBe('idle');
    animator.dispose();
  });
});


describe('character animation preview lock restoration', () => {
  it('unlocks gameplay locomotion when restoring the already-active preview motion', () => {
    const root = new THREE.Group();
    const clips = [
      new THREE.AnimationClip('Idle', 1, []),
      new THREE.AnimationClip('Walk', 1, []),
      new THREE.AnimationClip('Run', 1, [])
    ];
    const animator = new CharacterAnimationController(root, clips);

    animator.play('walk', 0, true);
    animator.play('walk', 0, false);
    root.position.x = 10;
    animator.update(1);

    expect(animator.getActiveMotion()).toBe('run');
    animator.dispose();
  });
});
