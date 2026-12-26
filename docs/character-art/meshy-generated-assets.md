# Leon — Meshy 3D production record

Generated 2026-12-25 for the Refrain RPG prototype. **Leon is the only character in scope for this production pass.** Do not start the other six playable characters until Leon is integrated, reviewed and accepted in the game.

## Design target

Leon is the medium-tall athletic protagonist from the established visual bible:
- Short black hair swept to his right.
- Dark navy future-made light armor repaired in the knight era.
- Diagonal silver chest line and a single asymmetric right pauldron.
- Short split rear cloth.
- Cyan-edged one-handed sword.

Reference sheet: https://www.magnific.com/app/creation/IfTSMm6tvE?utm_source=mcp&utm_medium=ai_connector

Four individual reference views: front https://www.magnific.com/app/creation/yijXs00PW9?utm_source=mcp&utm_medium=ai_connector ; right https://www.magnific.com/app/creation/bxhRayV5Y2?utm_source=mcp&utm_medium=ai_connector ; back https://www.magnific.com/app/creation/5jvZfPvKxe?utm_source=mcp&utm_medium=ai_connector ; left https://www.magnific.com/app/creation/UPKM1nYwny?utm_source=mcp&utm_medium=ai_connector .

## Meshy tasks

| Stage | Task ID | Result |
|---|---|---|
| T-pose geometry preview | `01a2ad37-2812-7110-83ec-827db19a9938` | Succeeded; 15k triangle target |
| 2K texture refinement | `01a2ad37-c058-773f-afd5-b9ca2444c779` | Succeeded; textured |
| Biped rig check | `01a2ad38-3eb0-76cb-989c-5a16ebb0f2a4` | Succeeded; animatable |
| Mixamo rig | `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` | Succeeded; GLB and FBX |

The image-to-3D attempt using the four reference images failed because one signed image URL returned HTTP 403. The successful model was therefore generated from a text prompt based on the approved design description. Its exact visual match to the turnaround is **not yet approved**.

### Animation clips

Each clip task succeeded and exports a skinned GLB. All six source GLBs are now committed under `public/assets/characters/source/leon/`. Structural inspection confirms all six files contain the same 30-node hierarchy and 28-joint Mixamo skin. Each animation targets the same 28 named joints as the rig, so the clips are structurally compatible. They still need to be packaged efficiently and loaded by the Three.js runtime.

| Motion | Meshy action | Task ID |
|---|---|---|
| Idle | Idle | `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` |
| Walk | Casual Walk | `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` |
| Attack | Attack | `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` |
| Damage | BeHit FlyUp | `01a2ad39-a47f-73dc-a9de-5412877bf706` |
| Victory | Victory Cheer | `01a2ad39-a9bf-71c4-91e4-1d1280da9050` |

## Current integration status

- [x] Geometry preview generated.
- [x] Texture refinement generated.
- [x] Biped rig validation passed.
- [x] Mixamo rig generated.
- [x] Idle, walk, attack, damage and victory animation exports generated.
- [x] Download and commit all six source GLB files into `public/assets/characters/source/leon/`.
- [ ] Inspect the actual model against all four Leon reference views. The current runtime uses the GLB provisionally; this checklist remains a release gate for final visual acceptance. The current runtime uses the GLB provisionally; this checklist remains a release gate for final visual acceptance.
- [ ] Confirm right-pauldron placement, face/hair, sword grip, rear cloth, and overall silhouette.
- [x] Verify animation track targets against the Mixamo skeleton (all six clips match the rig hierarchy and joint names).
- [ ] Package all six animation clips without duplicating character geometry/textures, then load them with the rig in Three.js.
- [ ] Run Three.js GLTFLoader checks for skinned mesh, clips, bounds, scale, ground contact and material rendering.
- [ ] Integrate Leon only through the existing external character runtime; preserve the procedural Leon fallback.
- [ ] Run typecheck, unit tests, production build and Playwright E2E.
- [ ] Verify the bundled Leon GLB is served from the same Cloudflare Worker origin as the game.
- [ ] Check on iPhone Safari before marking Leon complete.

The source GLBs are committed; Meshy download URLs are no longer needed for this stage. A successful Meshy task and matching skeleton do not mean the asset has been visually accepted or integrated into the game.


## Runtime acceptance gate

The bundled `leon.glb` is currently loaded by the controllable player runtime, but it is not yet visually accepted as the final Leon until its face, silhouette, armor placement, sword grip, scale, ground contact, and animation have been reviewed against the four-view reference on desktop and iPhone Safari. Keep this distinction visible in progress reports. The preserved `source/leon/villager-base.glb` is a separate original rig used only for the village merchant preview; it must not replace the player model. Do not regenerate or overwrite either asset as a workaround.


## Runtime acceptance gate

The bundled `leon.glb` is currently loaded by the controllable player runtime, but it is not yet visually accepted as the final Leon until its face, silhouette, armor placement, sword grip, scale, ground contact, and animation have been reviewed against the four-view reference on desktop and iPhone Safari. Keep this distinction visible in progress reports. The preserved `source/leon/villager-base.glb` is a separate original rig used only for the village merchant preview; it must not replace the player model. Do not regenerate or overwrite either asset as a workaround.
