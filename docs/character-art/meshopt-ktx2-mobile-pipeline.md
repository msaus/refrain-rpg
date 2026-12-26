# Party character assets: Meshopt + KTX2 on Cloudflare Workers

## Runtime inventory

The seven playable characters use bundled assets served from the same Cloudflare Worker origin as the game. Six are rigged humanoids; Gear is a static mechanical character. Leon's current bundled GLB is enabled in the runtime provisionally, but its final visual match to the approved turnaround has not yet been accepted. Leon's current bundled GLB is enabled in the runtime provisionally, but its final visual match to the approved turnaround has not yet been accepted.

| Character | Asset | Rig | Required animation clips |
|---|---|---:|---|
| Leon | `public/assets/characters/leon.glb` | Yes | Idle, Walk, Run, Attack, Damage, Victory |
| Seria | `public/assets/characters/seria.glb` | Yes | Idle, Walk, Run, Attack, Damage, Victory |
| Rize | `public/assets/characters/rize.glb` | Yes | Idle, Walk, Run, Attack, Damage, Victory |
| Gran | `public/assets/characters/gran.glb` | Yes | Idle, Walk, Run, Attack, Damage, Victory |
| Asha | `public/assets/characters/asha.glb` | Yes | Idle, Walk, Run, Attack, Damage, Victory |
| Zelevan | `public/assets/characters/zelevan.glb` | Yes | Idle, Walk, Run, Attack, Damage, Victory |
| Gear | `public/assets/characters/gear.glb` | No | Static pose; mechanical clamp is animated by gameplay code |

The generated manifest in `src/game/character-assets.generated.ts` is the source of truth for which IDs are rigged and which are static. The runtime uses `GLTFLoader`, `SkeletonUtils.clone` for skinned instances, and `AnimationMixer` through `src/game/external-character-runtime.ts`.

The original Leon source rig under `public/assets/characters/source/leon/` is a separate preserved asset used for the first village resident preview. It is not the controllable player's model and must not be substituted for `leon.glb`.

## Compression and delivery

Party GLBs are bundled under `public/assets/characters/` and served from the same origin as the game. The optimized character files are checked for:

- A valid GLB container and renderable mesh data.
- `EXT_meshopt_compression` for compressed geometry and animation data.
- `KHR_texture_basisu` for Basis/KTX2 textures.
- A skinned humanoid rig and the six required named clips for each humanoid.
- No skin or animation requirement for the static Gear asset.
- A per-file transfer-size ceiling enforced by the E2E asset test.

The runtime registers `MeshoptDecoder` on `GLTFLoader`. `KTX2Loader` detects renderer support and loads the Basis transcoder from `public/basis/`.

## Rebuild and validation

Use the repository's existing asset-generation and compression scripts for the relevant character. Do not regenerate an asset merely because an import or runtime integration needs adjustment; inspect and reuse the committed GLB first.

Before accepting an asset change:

1. Confirm the generated manifest matches the files in `public/assets/characters/`.
2. Validate the GLB container, compression extensions, rig and clip names.
3. Run `npm run typecheck`, `npm test`, and `npm run build`.
4. Run the Playwright Chromium desktop and WebKit mobile suites.
5. Inspect the Cloudflare preview and confirm character and Basis-transcoder requests return HTTP 200.
6. Review the model's silhouette, face, costume, weapon grip, scale, grounding, and animation transitions against its approved design sheet.

## Acceptance status and limits

Automated asset-structure checks and browser tests establish that assets can be served and loaded in the tested browser environments. They do not establish that a character visually matches its design sheet or that animation quality is approved.

Physical iPhone Safari review remains a separate release check. Record the device/browser, character, tested motions, visual result, and any defects before marking that character visually accepted. Never describe Playwright mobile emulation as physical-device verification.
