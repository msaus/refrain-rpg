import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  classifyCharacterMotion,
  filterAnimationClipForRig,
  selectLocomotionMotion,
  CharacterAnimationController
} from './animation-runtime';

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

describe('animation controller cleanup failures', () => {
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


describe('animation clip rig compatibility', () => {
  it('keeps only tracks whose target nodes exist in the destination rig', () => {
    const rig = new THREE.Group();
    rig.name = 'ResidentRig';
    const spine = new THREE.Bone();
    spine.name = 'DEF-spine';
    rig.add(spine);
    const clip = new THREE.AnimationClip('Idle', 1, [
      new THREE.QuaternionKeyframeTrack('DEF-spine.quaternion', [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]),
      new THREE.VectorKeyframeTrack('DEF-hips.position', [0, 1], [0, 0, 0, 0, 1, 0])
    ]);

    const compatible = filterAnimationClipForRig(clip, rig);

    expect(compatible).not.toBe(clip);
    expect(compatible.tracks.map((track: THREE.KeyframeTrack) => track.name)).toEqual(['DEF-spine.quaternion']);
    expect(clip.tracks).toHaveLength(2);
  });

  it('returns an empty compatible clip when none of the source rig nodes exist', () => {
    const rig = new THREE.Group();
    rig.name = 'QuaterniusResident';
    const clip = new THREE.AnimationClip('Walk', 1, [
      new THREE.QuaternionKeyframeTrack('DEF-spine.quaternion', [0, 1], [0, 0, 0, 1, 0, 0, 0, 1])
    ]);

    const compatible = filterAnimationClipForRig(clip, rig);

    expect(compatible.tracks).toHaveLength(0);
  });
});
