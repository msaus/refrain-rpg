import * as THREE from 'three';
import { AssetComponent, type AssetComponentOptions, type AssetLifecycleState } from './asset-component';

export type CharacterLifecycleState = AssetLifecycleState;
export type CharacterComponentOptions = AssetComponentOptions;

/**
 * Character-specific compatibility wrapper around the shared visual lifecycle.
 * Movement, animation, combat and actor visibility remain in their existing systems.
 */
export class CharacterComponent extends AssetComponent {
  constructor(root: THREE.Group, options: CharacterComponentOptions = {}) {
    super(root, options);
  }
}
