import type * as THREE from 'three';
import { AssetComponent, type AssetComponentOptions } from './asset-component';

/** Owns the visual lifecycle of furniture, chests, lanterns and street props. */
export class PropComponent extends AssetComponent {
  constructor(root: THREE.Object3D, options: AssetComponentOptions = {}) {
    super(root, options);
  }
}
