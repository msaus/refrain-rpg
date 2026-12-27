import type * as THREE from 'three';
import { AssetComponent, type AssetComponentOptions } from './asset-component';

/** Owns the visual lifecycle of trees, rocks, foliage and terrain dressing. */
export class EnvironmentComponent extends AssetComponent {
  constructor(root: THREE.Object3D, options: AssetComponentOptions = {}) {
    super(root, options);
  }
}
