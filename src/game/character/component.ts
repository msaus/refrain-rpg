import * as THREE from 'three';
import { AssetComponent, type AssetComponentOptions, type AssetLifecycleState } from '../asset-component';

export type CharacterLifecycleState = AssetLifecycleState;
export type CharacterComponentOptions = AssetComponentOptions;

/**
 * Character-specific compatibility wrapper around the shared visual lifecycle.
 * Movement, animation, combat and actor visibility remain in their existing systems.
 */
export class CharacterComponent extends AssetComponent {
  constructor(private readonly characterRoot: THREE.Group, options: CharacterComponentOptions = {}) {
    super(characterRoot, options);
  }

  override dispose(): void {
    try {
      super.dispose();
    } finally {
      // The animation owner is disposed separately by the scene scope; do not
      // retain stale references to a model that the visual component released.
      delete this.characterRoot.userData.animator;
      delete this.characterRoot.userData.glbModel;
    }
  }
}
