# Character assets: Meshopt + KTX2 on Cloudflare Workers

Leon is the only externally rigged character in this rollout. The approved compressed Leon GLB is committed and enabled in the runtime. The authored local Leon model remains the fallback if loading or validation fails.

## Runtime format

The runtime loads one optimized leon.glb through Three.js GLTFLoader. It contains the canonical rig and five embedded animation clips:

- EXT_meshopt_compression for geometry, morph targets, and animation keyframes.
- KHR_texture_basisu with KTX2/Basis Universal textures for smaller transfers and GPU-native texture formats.
- MeshoptDecoder is registered on GLTFLoader.
- KTX2Loader detects the active WebGL renderer and uses the Basis transcoder copied from the installed Three.js package into public/basis/.
- Only the active Leon GLB is requested. NPC assets and the other six party characters retain their current paths.

The animation controller maps the exported clips as follows:

| GLB clip | Runtime motion |
|---|---|
| Idle | idle |
| Walk | walk (and run fallback) |
| Attack | attack |
| Damage | hurt |
| Victory | victory |

## Prepare the model

1. Use the six committed sources in public/assets/characters/source/leon/ (one rig and five animation GLBs).
2. Run npm run combine:leon to bind all five clips to the canonical rig by joint name and write public/assets/characters/leon-source.glb.
3. Run npm run compress:leon.
4. The script uses glTF Transform CLI 4.5.1 and Khronos KTX-Software 4.4.2. Texture conversion runs before final Meshopt compression so the geometry/animation extension is retained.
5. It writes public/assets/characters/leon.glb, reports before/after sizes, and fails if the result exceeds 10 MiB.
6. Run npm run build. Build validation checks the GLB container, size budget, both compression extensions, skinned rig, and all five required animation names.

## Deployment and validation

Vite copies public/assets/characters/leon.glb to dist/assets/characters/leon.glb and the Basis transcoder to dist/basis/. The game and model are served from the same Cloudflare Workers origin. No R2 bucket, CORS policy, external host, or custom domain is required.

The pull-request CI workflow runs type checking, unit tests, the production build, and Playwright Chromium/WebKit end-to-end tests. The production workflow repeats those checks on main, verifies the GLB and transcoder outputs, and then deploys with Wrangler. A manual deployment started from a non-main branch is blocked.

On the Cloudflare PR preview, verify the GLB and /basis/basis_transcoder.js requests return HTTP 200. Verify first-load transfer size, animation, fallback, touch controls, cleanup, and WebGL recovery. Physical iPhone Safari validation must be recorded separately; Playwright mobile emulation is not a substitute.

## Current acceptance status

- Automated asset validation and the pull-request CI workflow pass for the current PR head.
- Cloudflare has deployed a preview for the PR head.
- Visual acceptance of all five animation transitions and physical iPhone Safari QA are still outstanding.
- The maintainer has authorized merge once all CI checks pass. Visual acceptance and physical iPhone Safari QA remain separate post-merge validation items; do not report them as complete without actual evidence.
