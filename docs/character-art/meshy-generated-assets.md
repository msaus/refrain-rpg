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

Each clip task succeeded and exports a skinned GLB. The current runtime expects named clips embedded in one character GLB; these separate exports still need to be combined/retargeted or the runtime must be extended to load and retarget the clips.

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
- [ ] Download binary GLB files into `public/assets/characters/`.
- [ ] Inspect the actual model against all four Leon reference views.
- [ ] Confirm right-pauldron placement, face/hair, sword grip, rear cloth, and overall silhouette.
- [ ] Combine or retarget animation clips and verify track names against the Mixamo skeleton.
- [ ] Run Three.js GLTFLoader checks for skinned mesh, clips, bounds, scale, ground contact and material rendering.
- [ ] Integrate Leon only through the existing external character runtime; preserve the procedural Leon fallback.
- [ ] Run typecheck, unit tests, production build and Playwright E2E.
- [ ] Upload the approved Leon GLB to Cloudflare R2 and verify the configured public URL.
- [ ] Check on iPhone Safari before marking Leon complete.

Meshy download URLs expire. Obtain fresh download URLs from the task IDs above before downloading. A successful Meshy task does not mean the asset has been visually accepted or integrated into the game.
