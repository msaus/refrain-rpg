# Character GLB assets on Cloudflare Workers

Character models are bundled with the game and deployed as ordinary Vite static assets. Cloudflare Workers serves both the application and the GLB files from the same deployment; no R2 bucket, public bucket URL, CORS policy, external asset hostname, or custom domain is required.

## Asset layout

The approved Leon model is committed at public/assets/characters/leon.glb. Vite copies it to dist/assets/characters/leon.glb, and the runtime requests it from /assets/characters/leon.glb. Other party members and NPCs continue using their existing local models; only Leon uses this production GLB.

The optimized GLB contains a skinned mesh and five embedded clips: Idle, Walk, Attack, Damage, and Victory. The source rig and five animation files are combined by npm run combine:leon before compression. The committed optimized file is approximately 1.22 MiB.

## Automated validation

The pull-request CI workflow runs npm ci, npm run typecheck, npm test, npm run build, and Playwright Chromium/WebKit end-to-end tests.

The build validates the GLB container, size budget, compression extensions, skinned rig, and all five required animation names. It also copies the Three.js Basis transcoder into public/basis/.

The production deployment workflow repeats the checks on main, builds the static assets, verifies that both the Leon GLB and Basis transcoder exist in dist/, and only then runs Wrangler deploy. Manual production deployment is restricted to the main branch. The workflow requires the existing GitHub Actions environment secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.

## Preview and device validation

Cloudflare's GitHub integration creates a preview deployment for pull requests. On the preview, verify that /assets/characters/leon.glb, /basis/basis_transcoder.js, and the corresponding WASM transcoder load successfully; Leon appears without a flash of the procedural fallback; all five animation transitions render; load failure preserves the local fallback; and touch controls, reload cleanup, and WebGL context recovery work.

Playwright browser emulation is not a substitute for physical iPhone Safari testing. The maintainer has authorized merge when all CI checks pass; physical-device QA remains a separate post-merge release validation and must not be reported as completed until an actual iPhone Safari check is performed.

## Runtime fallback

The authored local Leon model remains visible until the GLB has loaded, passed skinned-mesh and locomotion-clip validation, and been attached successfully. If the request or validation fails, the local model remains visible. The rollout is deliberately limited to Leon; the other six party members and NPCs retain their existing models.
