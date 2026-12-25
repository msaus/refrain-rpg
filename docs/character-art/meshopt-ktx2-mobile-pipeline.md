# Character assets: Meshopt + KTX2 on Cloudflare Workers

Leon is the only externally rigged character in this rollout. The approved compressed Leon GLB is committed and validated. The authored local Leon model remains the runtime fallback if loading fails.

## Runtime format

The runtime loads one optimized `leon.glb` through Three.js GLTFLoader. It contains the canonical rig and five independent embedded animation clips:
- `EXT_meshopt_compression` for geometry, morph targets, and animation keyframes.
- `KHR_texture_basisu` with KTX2/Basis Universal textures for smaller transfers and GPU-native texture formats.
- MeshoptDecoder is registered on GLTFLoader.
- KTX2Loader detects the active WebGL renderer and uses the Basis transcoder copied from the installed Three.js package into `public/basis/`.
- Only the active Leon GLB is requested. NPC assets and the other six party characters retain their current paths.

## Prepare the model

1. Use the six committed sources in `public/assets/characters/source/leon/` (one rig and five animation GLBs).
2. Run `npm run combine:leon` to bind all five clips to the canonical rig by joint name and write `public/assets/characters/leon-source.glb`.\n3. Run `npm run compress:leon`.
4. The script uses glTF Transform CLI 4.5.1 and Khronos KTX-Software 4.4.2. Texture conversion runs before final Meshopt compression so the geometry/animation extension is retained.
5. It writes `public/assets/characters/leon.glb`, reports before/after sizes, and fails if the result exceeds 10 MiB.
6. Run `npm run build`. Build validation checks the GLB container, size budget, both compression extensions, skinned rig, and all five required animation names.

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

All six source GLBs are committed under `public/assets/characters/source/leon/`. Structural inspection confirms the same 30-node hierarchy and 28-joint skin in every file, with all animation targets matching the rig. The runtime gate remains disabled and the procedural Leon remains active while animation-only clip packaging, compression, visual review, and browser tests are completed.
