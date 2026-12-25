# Three.js / Browser 3D Game Development Rules

These rules are mandatory for all Three.js and browser-based 3D game code in this repository. The project uses TypeScript.

## 1. Characters and assets

- Do not build character bodies or character silhouettes by assembling primitive geometries such as `BoxGeometry`, `SphereGeometry`, or `CylinderGeometry`.
- Characters must be loaded as external assets stored under `public/models/`: rigged `.glb` models from Mixamo/Blender, or `.vrm` models from VRoid.
- Do not add new procedural primitive-based character models as substitutes for production character assets. Replace existing procedural character assemblies as part of the asset migration.
- For `.glb`, use `GLTFLoader` and `AnimationMixer`. Keep animation state/transition logic separate and implement cross-fades for states such as Idle, Run, Jump, and Attack. Handle missing clips gracefully and log useful diagnostics.
- For `.vrm`, use `@pixiv/three-vrm`; centralize per-frame VRM updates in `vrm.update(delta)`.
- Handle loading state, failures, and cleanup explicitly. Use `LoadingManager` and/or `try/catch` as appropriate, and log the asset path plus the underlying error to the console. Never silently swallow model-loading errors.
- Preserve and document asset licenses and attribution. Validate model scale, orientation, skeleton, animation names, and mobile download size before integration.

## 2. Rendering, materials, and lighting

- Configure the renderer with `THREE.ACESFilmicToneMapping` and `THREE.PCFSoftShadowMap`.
- Use image-based lighting (IBL/environment maps); do not rely on a single unlit or flat-color setup.
- After a model is loaded, traverse its hierarchy and enable `castShadow` and `receiveShadow` on renderable meshes, with exceptions only when there is a documented performance or visual reason.
- Build depth and readability into the world. Do not finish the ground or background as a single flat-color plane only.
- Use `THREE.FogExp2` together with appropriate textures, material response, and lighting contrast to establish environmental depth while preserving gameplay visibility.

## 3. Frame loop, viewport, and performance

- Make movement and animation frame-rate independent. Use elapsed `delta time` for updates and clamp large frame gaps, for example `const delta = Math.min(clock.getDelta(), 0.05)`.
- Do not use frame-count-based movement or animation speeds.
- Handle window resize and viewport changes by updating camera aspect/projection and renderer size.
- Cap renderer pixel ratio: `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
- Account for tab visibility changes and resumed frames so background-tab pauses do not cause large movement or animation jumps. Reset or clamp timing when visibility changes.
- Dispose of geometries, materials, textures, animation mixers, and event listeners when scenes or assets are removed.

## 4. Architecture and controls

- Keep physics, collision detection, camera follow, and input handling separate from rendering code.
- Support keyboard controls (WASD and arrow keys) and mobile/touch controls where applicable.
- Put tunable values (movement speed, acceleration, collision dimensions, camera offsets/smoothing, input thresholds, and timing limits) in named constants or configuration objects rather than scattering magic numbers.
- Keep simulation/update responsibilities distinct from rendering responsibilities so gameplay behavior can be tested without drawing a frame.

## 5. Acceptance checklist

Before considering a 3D character or scene implementation complete, verify:

- [ ] Character comes from an external asset in `public/models/`, not a primitive-geometry assembly.
- [ ] GLB uses `GLTFLoader` + `AnimationMixer` with cross-faded animation transitions, or VRM uses `@pixiv/three-vrm` and centralized `vrm.update(delta)`.
- [ ] Loading, failure, and diagnostic logging paths are implemented.
- [ ] ACES filmic tone mapping, soft shadow mapping, IBL, and recursive mesh shadow flags are configured.
- [ ] Environment depth uses fog plus suitable texture/material/lighting contrast.
- [ ] Delta-time updates are clamped and independent of frame rate.
- [ ] Resize, pixel-ratio cap, and tab visibility/resume behavior are handled.
- [ ] Physics/collision, camera, input, and rendering remain separated; keyboard and mobile controls are covered where relevant.
- [ ] TypeScript checks, relevant unit tests, production build, and browser E2E tests pass.

If an existing implementation conflicts with these rules, do not extend the conflicting approach. Plan and implement a migration to the required asset-based architecture, preserving gameplay behavior and tests.
