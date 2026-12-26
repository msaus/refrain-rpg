# Meshy party character assets

This manifest records the existing Meshy tasks used by the game. The models and five action clips were already generated; the import workflow only downloads them and does not create new models or spend generation credits.

## Party models

| Character | Refined model task | Rig task | Idle | Walk | Attack | Damage | Victory | Run |
|---|---|---|---|---|---|---|---|
| Leon | `01a2ad37-c058-773f-afd5-b9ca2444c779` | `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` | `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` | `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` | `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` | `01a2ad39-a47f-73dc-a9de-5412877bf706` | `01a2ad39-a9bf-71c4-91e4-1d1280da9050` | Rig task's `basic_animations.running_glb_url` |
| Seria | `01a2ad3b-8975-7117-8676-7109c59f1e7a` | `01a2ad3c-a0aa-7281-8186-efbaa440034a` | `01a2ad3d-0505-76d7-bc1a-b41aceeef068` | `01a2ad3d-0b6a-740d-b191-602b42c117ba` | `01a2ad3d-120b-7745-94ef-935df4f1ac02` | `01a2ad3d-2251-74d3-bd44-04ae1355d03a` | `01a2ad3d-293e-7727-88fb-651a85bc5702` | Rig task's `basic_animations.running_glb_url` |
| Rize | `01a2ad3b-97d8-711c-bea7-e4946b438848` | `01a2ad3c-a7e6-7444-8508-d3b6411d8ef1` | `01a2ad3d-2df2-77a5-82bc-6c48b59a14c1` | `01a2ad3d-33b1-7441-af3b-f9c8ff81457f` | `01a2ad3d-38e8-7134-aaa5-6d98c5d1fb8c` | `01a2ad3d-3e75-7572-878e-c57fa4dd0919` | `01a2ad3d-4402-72a1-80f6-2abab0976d1f` | Rig task's `basic_animations.running_glb_url` |
| Gran | `01a2ad3b-a721-74cd-b806-90a9a4b5ed49` | `01a2ad3c-af07-773b-84b8-e6d9a9634299` | `01a2ad3d-49d7-716b-83b4-9d061fa69c20` | `01a2ad3d-4f4c-752a-9a8f-24f40d7f0663` | `01a2ad3d-8e5b-7129-ab68-abf3362110e0` | `01a2ad3d-9539-7673-b044-18e785986611` | `01a2ad3d-9b19-7500-9303-b8187ee39553` | Rig task's `basic_animations.running_glb_url` |
| Asha | `01a2ad3b-b5b3-711d-a465-b36a3ce45558` | `01a2ad3c-b6b1-72e9-9116-44580f3ddafd` | `01a2ad3d-a0db-773c-842d-fea94ade19ac` | `01a2ad3d-a63b-7175-8ecc-fd860c18c0d5` | `01a2ad3d-aca3-778d-a823-60c70f363e4c` | `01a2ad3d-b4b7-7078-93b0-1b1a0ea2ead0` | `01a2ad3d-bb72-77de-be91-382020ee2dc2` | Rig task's `basic_animations.running_glb_url` |
| Zelevan | `01a2ad3b-c5df-7599-bc11-098d6a11bdf4` | `01a2ad3c-be26-74a8-997d-d02ee75aff5b` | `01a2ad3d-fca8-703c-821b-aac207106d02` | `01a2ad3e-035c-7467-ab9b-d4a0d4195453` | `01a2ad3e-3ea6-7344-a90c-93a885a3ef7d` | `01a2ad3e-4562-70df-829c-029b98694cdd` | `01a2ad3e-671b-7291-ace8-fe9fad5f8835` | Rig task's `basic_animations.running_glb_url` |

## Character identity notes

The models were authored as separate designs rather than recolors of one base body:

- **Leon:** swept black hair, navy tech-fantasy armor, asymmetric right shoulder pauldron, cyan accents.
- **Seria:** ash-rose twin front braids, teal healer tunic, split mantle panels, cream/silver trim.
- **Rize:** petite inventor, vivid cyan bob, oversized brass monocular goggle, purple mechanic jacket, tool backpack and mechanical gauntlet.
- **Gran:** broad, heavy middle-aged knight, close-cropped dark hair and beard, weathered blue-gray plate armor, tower shield and greatsword props.
- **Asha:** compact athletic hunter, auburn high ponytail, one-shoulder fur mantle, rust-red hide tunic, green trousers and leather bracers.
- **Zelevan:** tall slender time mage, icy blue-white hair, deep-violet mantle with star embroidery, midnight robes and floating crystals.
- **Gear:** low asymmetrical bronze/slate crawler, exposed cyan core, horizontal sensor slit, articulated clamp and stabilizer legs; deliberately no humanoid face or limbs.

## Village residents

The eight village residents retain separate role profiles in `src/game/villager-appearances.ts`: merchant, herbalist, tinkerer, apothecary, blacksmith, farmer, scholar and guard. Each has a distinct silhouette, body proportions, hair styling, outfit tint and profession prop. This party-asset import does not replace or homogenize those NPC designs.

## Gear

Gear is a non-humanoid crawler, so it uses a static model with procedural chassis movement rather than a biped skeleton.

- Model task: `01a2ad3b-d4b1-723b-bd9f-a308cd267e1d`
- Output: `public/assets/characters/gear.glb`

## Import procedure

After this PR is merged, run **Actions → Import party character assets from Meshy**. Confirm the workflow's checkbox to download the 43 existing GLB files. The workflow uses the `MESHY_API_KEY` secret in the `meshy` GitHub Environment; no interactive Meshy CLI device-code login is required. It downloads the existing rig and animation task outputs, combines the six clips on each humanoid rig, compresses each GLB with Meshopt and KTX2/Basis, validates the result, and pushes the assets plus generated manifest to a new asset-only branch. A follow-up PR to `main` should then be opened and merged after CI passes. No model or animation generation endpoint is called; Meshy download quota may apply.

Final paths:
- `public/assets/characters/{leon,seria,rize,gran,asha,zelevan}.glb`
- `public/assets/characters/gear.glb`
- Source files remain under `public/assets/characters/source/{character}/`.
