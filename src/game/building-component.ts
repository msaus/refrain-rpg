import type * as THREE from 'three';
import { AssetComponent, type AssetComponentOptions } from './asset-component';

/** Owns the visual lifecycle of a house, castle, ruin, shop or other building. */
export class BuildingComponent extends AssetComponent {
  constructor(root: THREE.Object3D, options: AssetComponentOptions = {}) {
    super(root, options);
  }
}
