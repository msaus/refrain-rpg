# Meshy generated character asset batch

Generated 2026-12-25 for the Refrain RPG prototype. These are source-generation records; they are not yet committed GLB binaries and must not replace the in-repository fallback models until visual review and runtime QA pass.

## Humanoid party members

All five humanoid models passed Meshy rig checks as `biped`, were rigged with the Mixamo skeleton, and received five successful animation clips: Idle, Casual Walk, Attack, BeHit FlyUp (damage reaction), and Victory Cheer.

| Character | Text-to-3D preview task | Textured model task | Rig task |
|---|---|---|---|
| Leon | `01a2ad37-2812-7110-83ec-827db19a9938` | `01a2ad37-c058-773f-afd5-b9ca2444c779` | `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` |
| Seria | `01a2ad3a-741a-76e2-91af-2fdfdffbe7e7` | `01a2ad3b-8975-7117-8676-7109c59f1e7a` | `01a2ad3c-a0aa-7281-8186-efbaa440034a` |
| Rize | `01a2ad3a-87c8-77e2-87a2-3b1717c584d6` | `01a2ad3b-97d8-711c-bea7-e4946b438848` | `01a2ad3c-a7e6-7444-8508-d3b6411d8ef1` |
| Gran | `01a2ad3a-96a7-7315-b8c7-47b0e744979a` | `01a2ad3b-a721-74cd-b806-90a9a4b5ed49` | `01a2ad3c-af07-773b-84b8-e6d9a9634299` |
| Asha | `01a2ad3a-a878-7635-be33-ceccfe39c296` | `01a2ad3b-b5b3-711d-a465-b36a3ce45558` | `01a2ad3c-b6b1-72e9-9116-44580f3ddafd` |
| Zelevan | `01a2ad3a-b66f-7778-9c6c-2124b82fa23d` | `01a2ad3b-c5df-7599-bc11-098d6a11bdf4` | `01a2ad3c-be26-74a8-997d-d02ee75aff5b` |

### Animation task IDs

| Character | Idle | Walk | Attack | Damage | Victory |
|---|---|---|---|---|---|
| Leon | `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` | `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` | `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` | `01a2ad39-a47f-73dc-a9de-5412877bf706` | `01a2ad39-a9bf-71c4-91e4-1d1280da9050` |
| Seria | `01a2ad3d-0505-76d7-bc1a-b41aceeef068` | `01a2ad3d-0b6a-740d-b191-602b42c117ba` | `01a2ad3d-120b-7745-94ef-935df4f1ac02` | `01a2ad3d-2251-74d3-bd44-04ae1355d03a` | `01a2ad3d-293e-7727-88fb-651a85bc5702` |
| Rize | `01a2ad3d-2df2-77a5-82bc-6c48b59a14c1` | `01a2ad3d-33b1-7441-af3b-f9c8ff81457f` | `01a2ad3d-38e8-7134-aaa5-6d98c5d1fb8c` | `01a2ad3d-3e75-7572-878e-c57fa4dd0919` | `01a2ad3d-4402-72a1-80f6-2abab0976d1f` |
| Gran | `01a2ad3d-49d7-716b-83b4-9d061fa69c20` | `01a2ad3d-4f4c-752a-9a8f-24f40d7f0663` | `01a2ad3d-8e5b-7129-ab68-abf3362110e0` | `01a2ad3d-9539-7673-b044-18e785986611` | `01a2ad3d-9b19-7500-9303-b8187ee39553` |
| Asha | `01a2ad3d-a0db-773c-842d-fea94ade19ac` | `01a2ad3d-a63b-7175-8ecc-fd860c18c0d5` | `01a2ad3d-aca3-778d-a823-60c70f363e4c` | `01a2ad3d-b4b7-7078-93b0-1b1a0ea2ead0` | `01a2ad3d-bb72-77de-be91-382020ee2dc2` |
| Zelevan | `01a2ad3d-fca8-703c-821b-aac207106d02` | `01a2ad3e-035c-7467-ab9b-d4a0d4195453` | `01a2ad3e-3ea6-7344-a90c-93a885a3ef7d` | `01a2ad3e-4562-70df-829c-029b98694cdd` | `01a2ad3e-671b-7291-ace8-fe9fad5f8835` |

## Gear

Gear's text-to-3D model task is `01a2ad3a-c3eb-7140-b549-7c370464e98f`; textured task is `01a2ad3b-d4b1-723b-bd9f-a308cd267e1d`. The rig-check correctly rejected it as `not_a_character`. Do not apply a biped skeleton. Author independent mechanical pivots for the chassis, clamp, stabilizer legs, sensor and core; animate these with Three.js groups or a mechanical rig.

## Integration status and acceptance gate

- [x] Six distinct concept prompts submitted (five humanoids plus Gear).
- [x] Six low-poly geometry previews succeeded.
- [x] Six texture passes succeeded.
- [x] Five humanoid rig checks succeeded; Gear correctly rejected as non-humanoid.
- [x] Five humanoid Mixamo rigs succeeded.
- [x] Five animation categories generated successfully for all five humanoids.
- [ ] Download GLB files into `public/assets/characters/` and per-character animation paths.
- [ ] Inspect each model visually from front/side/back; confirm signature design details and correct handedness.
- [ ] Validate clip naming, skeleton compatibility, scale, ground contact, and in-place locomotion.
- [ ] Optimize texture sizes and GLB payload for iPhone Safari.
- [ ] Load through the existing runtime and verify the authored procedural fallback still works.
- [ ] Upload approved assets to Cloudflare R2 and run `npm run verify:r2-assets`.

Meshy task download URLs are short-lived, so retrieve fresh links using the Meshy task IDs above before downloading. The successful task status does not by itself prove that the model has been visually approved or tested in the game.
