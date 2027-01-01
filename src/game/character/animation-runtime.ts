import * as THREE from 'three';

export type CharacterMotion = 'idle' | 'walk' | 'run' | 'attack' | 'hurt' | 'victory';

function runAnimationCleanup(operations: readonly (() => void)[]): void {
  let hasError = false;
  let firstError: unknown;
  for (const operation of operations) {
    try {
      operation();
    } catch (error) {
      if (!hasError) firstError = error;
      hasError = true;
    }
  }
  if (hasError) throw firstError;
}

/** Returns a clip containing only bindings resolvable by the destination rig. */
export function filterAnimationClipForRig(
  clip: THREE.AnimationClip,
  root: THREE.Object3D
): THREE.AnimationClip {
  const nodeNames = new Set<string>();
  root.traverse((object) => nodeNames.add(object.name));
  const tracks = clip.tracks.filter((track) => {
    try {
      const { nodeName } = THREE.PropertyBinding.parseTrackName(track.name);
      return nodeNames.has(nodeName);
    } catch {
      return false;
    }
  });
  return tracks.length === clip.tracks.length
    ? clip
    : new THREE.AnimationClip(clip.name, clip.duration, tracks, clip.blendMode);
}

export function classifyCharacterMotion(name: string): CharacterMotion | null {
  if (/idle|stand|breath/i.test(name)) return 'idle';
  if (/walk|walking/i.test(name)) return 'walk';
  if (/run|jog|sprint/i.test(name)) return 'run';
  if (/attack|slash|cast|skill|punch|kick/i.test(name)) return 'attack';
  if (/hurt|hit|damage|stagger/i.test(name)) return 'hurt';
  if (/victory|win|cheer/i.test(name)) return 'victory';
  return null;
}

export function selectLocomotionMotion(
  speed: number,
  hasWalk: boolean,
  hasRun: boolean
): 'idle' | 'walk' | 'run' {
  if (!Number.isFinite(speed) || speed < 0.15) return 'idle';
  if (speed >= 6.5 && hasRun) return 'run';
  return hasWalk ? 'walk' : 'idle';
}

function makeInPlace(clip: THREE.AnimationClip): THREE.AnimationClip {
  const copy = clip.clone();
  // Keep exported node names intact: GLTFLoader binds tracks by exact node name.
  const hips = copy.tracks.find((track) => /(?:^|[.:])(?:mixamorig)?hips\.position$/i.test(track.name));
  if (hips && hips.values.length >= 3) {
    const values = hips.values;
    const x = values[0];
    const z = values[2];
    for (let i = 0; i < values.length; i += 3) {
      values[i] = x;
      values[i + 2] = z;
    }
  }
  return copy;
}

export class CharacterAnimationController {
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<CharacterMotion, THREE.AnimationAction>();
  private active: THREE.AnimationAction | null = null;
  private lastPosition = new THREE.Vector3();
  private disposed = false;
  private oneShotActive = false;
  private previewLocked = false;

  constructor(readonly root: THREE.Object3D, clips: THREE.AnimationClip[], private readonly motionRoot: THREE.Object3D = root) {
    this.mixer = new THREE.AnimationMixer(root);
    try {
      for (const sourceClip of clips) {
        const motion = classifyCharacterMotion(sourceClip.name);
        if (!motion || this.actions.has(motion)) continue;
        const action = this.mixer.clipAction(makeInPlace(sourceClip));
        this.actions.set(motion, action);
      }
      this.lastPosition.copy(motionRoot.position);
      this.mixer.addEventListener('finished', (event) => {
        if (event.action === this.active) {
          this.oneShotActive = false;
          this.play('idle');
        }
      });
      this.play('idle', 0);
    } catch (error) {
      // A partially constructed controller must not leave mixer bindings alive.
      try {
        this.dispose();
      } catch {
        // Preserve the construction error after attempting every cleanup step.
      }
      throw error;
    }
  }

  hasMotion(motion: CharacterMotion): boolean {
    return this.actions.has(motion);
  }

  getActiveMotion(): CharacterMotion | null {
    for (const [motion, action] of this.actions) {
      if (action === this.active) return motion;
    }
    return null;
  }

  play(motion: CharacterMotion, fadeSeconds = 0.22, preview = false): void {
    if (this.disposed) return;
    this.previewLocked = preview;
    const next = this.actions.get(motion)
      ?? (motion === 'run' ? this.actions.get('walk') : undefined)
      ?? (motion === 'idle' ? undefined : this.actions.get('idle'));
    if (!next || next === this.active) return;
    const oneShot = motion === 'attack' || motion === 'hurt' || motion === 'victory';
    this.oneShotActive = oneShot;
    next.reset();
    next.enabled = true;
    next.setLoop(oneShot ? THREE.LoopOnce : THREE.LoopRepeat, oneShot ? 1 : Infinity);
    next.clampWhenFinished = oneShot;
    next.fadeIn(fadeSeconds).play();
    if (this.active) this.active.fadeOut(fadeSeconds);
    this.active = next;
  }

  update(delta: number): void {
    if (this.disposed) return;
    const dx = this.motionRoot.position.x - this.lastPosition.x;
    const dz = this.motionRoot.position.z - this.lastPosition.z;
    const distance = Math.hypot(dx, dz);
    const speed = delta > 0 ? distance / delta : 0;
    this.lastPosition.copy(this.motionRoot.position);
    if (!this.oneShotActive && !this.previewLocked) {
      const motion = selectLocomotionMotion(speed, this.actions.has('walk'), this.actions.has('run'));
      const next = this.actions.get(motion);
      if (this.active !== next) this.play(motion);
    }
    this.mixer.update(delta);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    runAnimationCleanup([
      () => this.mixer.stopAllAction(),
      () => this.mixer.uncacheRoot(this.root),
      () => this.actions.clear(),
      () => { this.active = null; }
    ]);
  }
}
