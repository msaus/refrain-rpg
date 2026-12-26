# Three.js / Browser 3D Game Development Rules

These rules are mandatory when writing code for Three.js / browser-based 3D games.

## Characters and assets

- Do not create character shapes by assembling primitives such as `BoxGeometry`, `SphereGeometry`, or `CylinderGeometry`.
- Write code on the assumption that external models (`.glb` / `.vrm`) will be loaded. Keep model paths and URLs separate as configuration constants.
- Use `GLTFLoader` + `AnimationMixer` for `.glb`, and `@pixiv/three-vrm` for `.vrm` (update with `vrm.update(delta)`).
- Add visible error handling and a fallback (such as a simple marker) so loading failures or unsupported environments do not fail silently.

## Visuals and lighting

- Use `ACESFilmicToneMapping`, `PCFSoftShadowMap`, and environment maps (IBL) as the baseline. Recursively enable `castShadow` / `receiveShadow` on meshes.
- Create depth in the ground and background with fog (`FogExp2`) and contrast.

## iPhone / mobile performance and controls

- Calculate movement and animation using `delta time` with an upper clamp, for example `Math.min(delta, 0.05)`.
- Handle resize and cap `pixelRatio` with `Math.min(window.devicePixelRatio, 2)`. Keep shadow maps and other rendering costs appropriate for mobile devices; avoid excessively large settings.
- Separate controls from rendering and design for both keyboard input and touch / virtual joystick support.

## AI output verification

Before accepting AI-generated code, technical judgments, test results, or progress reports, follow [docs/AI_OUTPUT_VERIFICATION.md](docs/AI_OUTPUT_VERIFICATION.md). This supplements these Three.js, asset, visual, and mobile rules; it does not override them.
