# Character assets: Meshopt + KTX2 on Cloudflare Workers

Leon is the only externally rigged character in this rollout. Keep the authored local Leon model as a fallback until the approved compressed GLB is committed and validated.

## Runtime format

The runtime continues to load standard GLB through Three.js GLTFLoader:
- `EXT_meshopt_compression` for geometry, morph targets, and animation keyframes.
- `KHR_texture_basisu` with KTX2/Basis Universal textures for smaller transfers and GPU-native texture formats.
- MeshoptDecoder is registered on GLTFLoader.
- KTX2Loader detects the active WebGL renderer and uses the Basis transcoder copied from the installed Three.js package into `public/basis/`.
- Only the active Leon GLB is requested. NPC assets and the other six party characters retain their current paths.

## Prepare the model

1. Put the untouched source file at `public/assets/characters/leon-source.glb`.
2. Run `npm run compress:leon`.
3. The script uses glTF Transform CLI 4.5.1 to optimize the source with Meshopt and KTX2/Basis textures capped at 1024 px.
4. It writes `public/assets/characters/leon.glb`, reports before/after sizes, and fails if the result exceeds 10 MiB.
5. Run `npm run build`. Build validation checks the GLB container, size budget, Meshopt extension, and Basis texture extension.

The 10 MiB limit is a project budget, not a claim about the current generated asset. If the model exceeds it, reduce texture resolution/geometry or simplify unused data; do not silently bypass the check.

## Deployment and validation

Vite copies `public/assets/characters/leon.glb` to `dist/assets/characters/leon.glb`. The game and model are served from the same Cloudflare Workers origin. No R2 bucket, CORS policy, external host, or custom domain is required.

Run:
- `npm ci`
- `npm run typecheck`
- `npm test`
- `npm run test:e2e`
- `npm run build`

On the Cloudflare PR preview, verify the GLB and `/basis/basis_transcoder.js` requests return HTTP 200. Verify first-load transfer size, animation, fallback, touch controls, cleanup, and WebGL recovery. Physical iPhone Safari validation must be recorded separately; Playwright mobile emulation is not a substitute.

## Current limitation

The generated Meshy rig and animation tasks have succeeded, but their actual binary files have not yet been transferred into the repository. Therefore the runtime gate remains disabled and the procedural Leon remains active. Do not enable the GLB runtime or merge until the actual model is downloaded, visually reviewed against the approved design, animation clips are correctly combined/retargeted, compressed, and tested.
