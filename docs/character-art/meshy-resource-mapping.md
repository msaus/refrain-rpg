# Meshy resource mapping

Last reconciled: 2026-12-27
Repository: `msaus/refrain-rpg`

This is the human-readable inventory for Meshy-generated resources used or considered by `refrain-rpg`. The import manifest remains the machine-readable authority for source files imported into the repository. This document adds provenance, role, status, and reuse guidance; it must not silently override the manifest or runtime manifest.

## Status vocabulary

- **Runtime / provisional**: included in the current runtime asset set, but visual acceptance is not complete.
- **Source / selected**: source file selected by the import pipeline for the runtime asset.
- **Legacy / preserve**: older source retained for comparison or NPC reuse; do not overwrite.
- **Candidate / unassigned**: successful Meshy resource with no approved in-game assignment yet.
- **Not verified**: task exists in the inventory but its current Meshy status or visual contents have not been rechecked.
- **Visual acceptance pending**: technical task success is not design approval.

## 1. Party runtime mapping

| Character | Runtime GLB | Runtime classification | Selected Meshy source | Selected rig task | State |
|---|---|---|---|---|---|
| Leon | `public/assets/characters/leon.glb` | Rigged humanoid / protagonist | `public/assets/characters/source/leon/protagonist-rig.glb` | `01a2b2e1-1cbd-7662-8ebd-f145d9814da8` | Runtime / provisional; visual acceptance pending |
| Seria | `public/assets/characters/seria.glb` | Rigged humanoid | `public/assets/characters/source/seria/refined-rig.glb` | `01a2b20b-9426-7431-983c-54b0fba21f3f` | Runtime / provisional; visual acceptance pending |
| Rize | `public/assets/characters/rize.glb` | Rigged humanoid | `public/assets/characters/source/rize/refined-rig.glb` | `01a2b20b-9b51-76c2-a379-46620f8f7cec` | Runtime / provisional; visual acceptance pending |
| Gran | `public/assets/characters/gran.glb` | Rigged humanoid | `public/assets/characters/source/gran/refined-rig.glb` | `01a2b20b-a58e-7411-a97f-ab7ce9691b58` | Runtime / provisional; visual acceptance pending |
| Asha | `public/assets/characters/asha.glb` | Rigged humanoid | `public/assets/characters/source/asha/refined-rig.glb` | `01a2b20b-adcc-7540-ae62-add37ba7ed77` | Runtime / provisional; visual acceptance pending |
| Zelevan | `public/assets/characters/zelevan.glb` | Rigged humanoid | `public/assets/characters/source/zelevan/refined-rig.glb` | `01a2b20b-b60d-72df-8098-edce81beb632` | Runtime / provisional; visual acceptance pending |
| Gear | `public/assets/characters/gear.glb` | Static mechanical character | `public/assets/characters/source/gear/gear.glb` | `01a2ad3b-d4b1-723b-bd9f-a308cd267e1d` (text-to-3d-refine) | Gear character design refine; selected runtime source

Runtime classification was checked against `src/game/character-assets.generated.ts`: six rigged humanoids and one static Gear asset. The runtime files above are not interchangeable with the source GLBs.

## 2. Party source and animation task mapping

The IDs below are taken from `config/meshy-party-assets.json` (version 4). Each character's running export is produced from the rigging task with `animation: running`; Idle, Walk, Attack, Damage, and Victory are separate animation tasks. These paths are import destinations, not a claim that each clip has already passed visual review.

| Character | Source rig task | Imported source rig path | Run export | Idle | Walk | Attack | Damage | Victory |
|---|---|---|---|---|---|---|---|---|
| Leon (legacy villager base) | `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` | `source/leon/villager-base.glb` | same task, `running` | `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` | `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` | `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` | `01a2ad39-a47f-73dc-a9de-5412877bf706` | `01a2ad39-a9bf-71c4-91e4-1d1280da9050` |
| Seria (original rig) | `01a2ad3c-a0aa-7281-8186-efbaa440034a` | `source/seria/original-rig.glb` | same task, `running` | `01a2ad3d-0505-76d7-bc1a-b41aceeef068` | `01a2ad3d-0b6a-740d-b191-602b42c117ba` | `01a2ad3d-120b-7745-94ef-935df4f1ac02` | `01a2ad3d-2251-74d3-bd44-04ae1355d03a` | `01a2ad3d-293e-7727-88fb-651a85bc5702` |
| Rize (original rig) | `01a2ad3c-a7e6-7444-8508-d3b6411d8ef1` | `source/rize/original-rig.glb` | same task, `running` | `01a2ad3d-2df2-77a5-82bc-6c48b59a14c1` | `01a2ad3d-33b1-7441-af3b-f9c8ff81457f` | `01a2ad3d-38e8-7134-aaa5-6d98c5d1fb8c` | `01a2ad3d-3e75-7572-878e-c57fa4dd0919` | `01a2ad3d-4402-72a1-80f6-2abab0976d1f` |
| Gran (original rig) | `01a2ad3c-af07-773b-84b8-e6d9a9634299` | `source/gran/original-rig.glb` | same task, `running` | `01a2ad3d-49d7-716b-83b4-9d061fa69c20` | `01a2ad3d-4f4c-752a-9a8f-24f40d7f0663` | `01a2ad3d-8e5b-7129-ab68-abf3362110e0` | `01a2ad3d-9539-7673-b044-18e785986611` | `01a2ad3d-9b19-7500-9303-b8187ee39553` |
| Asha (original rig) | `01a2ad3c-b6b1-72e9-9116-44580f3ddafd` | `source/asha/original-rig.glb` | same task, `running` | `01a2ad3d-a0db-773c-842d-fea94ade19ac` | `01a2ad3d-a63b-7175-8ecc-fd860c18c0d5` | `01a2ad3d-aca3-778d-a823-60c70f363e4c` | `01a2ad3d-b4b7-7078-93b0-1b1a0ea2ead0` | `01a2ad3d-bb72-77de-be91-382020ee2dc2` |
| Zelevan (original rig) | `01a2ad3c-be26-74a8-997d-d02ee75aff5b` | `source/zelevan/original-rig.glb` | same task, `running` | `01a2ad3d-fca8-703c-821b-aac207106d02` | `01a2ad3e-035c-7467-ab9b-d4a0d4195453` | `01a2ad3e-3ea6-7344-a90c-93a885a3ef7d` | `01a2ad3e-4562-70df-829c-029b98694cdd` | `01a2ad3e-671b-7291-ace8-fe9fad5f8835` |

### Refined and protagonist rig revisions

| Character | Revision | Meshy task ID | Source path | Decision |
|---|---|---|---|---|
| Leon | Earlier refined rig | `01a2b206-60ac-7075-a60f-3fdb4f9cd1e2` | `source/leon/refined-rig.glb` | Preserve for comparison; not the selected protagonist rig |
| Leon | New protagonist rig | `01a2b2e1-1cbd-7662-8ebd-f145d9814da8` | `source/leon/protagonist-rig.glb` | Selected protagonist source |
| Seria | Refined rig | `01a2b20b-9426-7431-983c-54b0fba21f3f` | `source/seria/refined-rig.glb` | Selected source |
| Rize | Refined rig | `01a2b20b-9b51-76c2-a379-46620f8f7cec` | `source/rize/refined-rig.glb` | Selected source |
| Gran | Refined rig | `01a2b20b-a58e-7411-a97f-ab7ce9691b58` | `source/gran/refined-rig.glb` | Selected source |
| Asha | Refined rig | `01a2b20b-adcc-7540-ae62-add37ba7ed77` | `source/asha/refined-rig.glb` | Selected source |
| Zelevan | Refined rig | `01a2b20b-b60d-72df-8098-edce81beb632` | `source/zelevan/refined-rig.glb` | Selected source |

**Leon identity rule:** `villager-base.glb`, `refined-rig.glb`, `protagonist-rig.glb`, workflow copy `rig.glb`, optimized `leon.glb`, and `leon-villager.glb` are distinct roles/revisions. Never replace the protagonist with the villager model or overwrite historical sources without a deliberate migration.

## 3. Other Meshy resources: candidate inventory

These are separate successful Meshy model tasks previously surfaced in the account history. They are not currently mapped to a party runtime asset or approved NPC. Their original intended project use is **unassigned** until the model is visually inspected and matched to an NPC/prop need.

| Display name / prompt returned by Meshy | Meshy task ID | Current mapping | Suggested review bucket |
|---|---|---|---|
| Skullcap Siren | `01a2ad32-ec5f-7332-9ceb-e61000c20b6a` | Unassigned | Character/NPC candidate; inspect before use |
| Anxious Adventurer Panda | `01a2ad32-ec5f-732f-be65-d5a8279cd75a` | Unassigned | Character/NPC candidate; inspect before use |
| Chibi Figure | `01a2ad32-ec5f-7333-bb97-313a9388a51f` | Unassigned | Figure/prop candidate; inspect before use |
| Keychain | `01a2ad32-ec5f-7331-9128-8b7027d8b0be` | Unassigned | Prop candidate; inspect before use |
| Gilded Clockwork Owl | `01a2ad32-ec5f-7334-a11b-fad12c01810e` | Unassigned | NPC/prop candidate; inspect before use |
| Vintage Leather Backpack with Roll-Up Mat | `01a2ad32-ec5f-7330-8b8d-1aa2c7ee31b7` | Unassigned | Equipment/prop candidate; inspect before use |

Meshy returned `SUCCEEDED` for these six tasks when their previews were shown on 2026-12-27. The labels above are Meshy's task prompts, not verified visual descriptions. Do not infer that the task output exactly matches the prompt or that it is suitable for this game's art direction.

## 4. Asset pipeline and source of truth

| Layer | Authority | Responsibility |
|---|---|---|
| Meshy task provenance | This mapping + Meshy task IDs | Identify the generation task and intended role |
| Import inputs | `config/meshy-party-assets.json` | Exact task-to-source-file mapping |
| Downloaded originals | `public/assets/characters/source/` | Preserve original GLBs and clip exports |
| Import/combine/compress | `.github/workflows/import-party-character-assets.yml`, `scripts/combine-character-animations.mjs`, `scripts/compress-character.mjs` | Reproducible asset processing |
| Runtime type inventory | `src/game/character-assets.generated.ts` | Rigged vs static asset classification |
| Runtime loading | `src/game/external-character-runtime.ts` and `src/main.ts` | Loading, cloning, animation and fallback behavior |
| Visual intent | `src/game/character-designs.ts` and `docs/character-art/` | Approved design reference |

If these sources disagree, do not silently change this table to match a guess. Inspect the import workflow and source files, record the discrepancy, and update the authoritative manifest through its generator/workflow.

## 5. Reuse and lifecycle rules

1. Search this inventory and the repository before starting any new Meshy generation.
2. Reuse an existing model or animation when it meets the target character/prop and visual requirements.
3. Do not delete or overwrite old task outputs. Mark them Legacy / preserve and explain why.
4. Do not assign an unassigned candidate based only on its prompt; inspect the actual GLB first.
5. Keep the seven party runtime IDs stable unless a reviewed migration explicitly changes them.
6. A successful Meshy task, successful download, valid GLB, CI pass, or browser load is not visual approval.
7. Record the selected runtime GLB, source task, source path, animation task IDs, visual review result, and reviewer/date whenever an asset is promoted.
8. Record new Meshy task IDs here as soon as they are created; record whether generation consumed credits and why reuse was insufficient.
9. Do not generate replacements merely to improve naming, organization, or pipeline convenience.

## 6. Visual review ledger

No character or candidate resource is marked visually accepted by this inventory.

| Asset | Design reference checked | GLB structure checked | In-game appearance checked | iPhone Safari checked | Decision |
|---|---|---|---|---|---|
| Leon | Pending | Pending | Pending | Pending | Provisional |
| Seria | Pending | Pending | Pending | Pending | Provisional |
| Rize | Pending | Pending | Pending | Pending | Provisional |
| Gran | Pending | Pending | Pending | Pending | Provisional |
| Asha | Pending | Pending | Pending | Pending | Provisional |
| Zelevan | Pending | Pending | Pending | Pending | Provisional |
| Gear | Pending | Pending | Pending | Pending | Provisional |
| Six unassigned candidates | Pending | Pending | Pending | N/A | Unassigned |

Update this ledger with evidence, not assumptions.


## 7. Full Meshy account model-task snapshot (82 tasks)

Queried from Meshy on 2026-12-27 using the account's model-task list, newest first. This snapshot includes every returned model task (82/82, page 1 of 1). It is broader than the game asset set: some tasks may be experiments, duplicates, intermediate previews, or unrelated assets. The list API does not provide a reliable human-readable title for every task; where no prompt is returned, the task ID and type are retained without guessing.

| Meshy task ID | Task type | Status | Rig type | Prompt / description returned | Mapping |
|---|---|---|---|---|---|
| `01a2b325-13bc-76df-9971-18a67d626b8d` | model | SUCCEEDED | — | Unassigned; model preview shown, role not confirmed | Needs assignment / inspect |
| `01a2b2e1-1cbd-7662-8ebd-f145d9814da8` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2b2df-ec48-7519-b6fb-5761e9d895c4` | image-to-3d | SUCCEEDED | — | Unassigned image-to-3D candidate; source image/model role not confirmed | Needs assignment / inspect |
| `01a2b2de-5704-715a-b0ae-b6c0987bab3d` | image-to-3d | SUCCEEDED | — | Unassigned image-to-3D candidate; source image/model role not confirmed | Needs assignment / inspect |
| `01a2b20b-b60d-72df-8098-edce81beb632` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2b20b-adcc-7540-ae62-add37ba7ed77` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2b20b-a58e-7411-a97f-ab7ce9691b58` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2b20b-9b51-76c2-a379-46620f8f7cec` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2b20b-9426-7431-983c-54b0fba21f3f` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2b20a-3ec1-7665-bb90-84f283ca3ba5` | image-to-3d | SUCCEEDED | — | Unassigned image-to-3D candidate; source image/model role not confirmed | Needs assignment / inspect |
| `01a2b20a-33bf-76ae-a95e-0d880af9c62f` | image-to-3d | SUCCEEDED | — | Unassigned image-to-3D candidate; source image/model role not confirmed | Needs assignment / inspect |
| `01a2b20a-27c9-7589-9111-eb84de6c22b5` | image-to-3d | SUCCEEDED | — | Unassigned image-to-3D candidate; source image/model role not confirmed | Needs assignment / inspect |
| `01a2b20a-1b48-7488-a5e0-58385a53eb71` | image-to-3d | SUCCEEDED | — | Unassigned image-to-3D candidate; source image/model role not confirmed | Needs assignment / inspect |
| `01a2b20a-0ea7-70f0-90f5-7df1a1187709` | image-to-3d | SUCCEEDED | — | Unassigned image-to-3D candidate; source image/model role not confirmed | Needs assignment / inspect |
| `01a2b206-60ac-7075-a60f-3fdb4f9cd1e2` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2b205-1b16-7479-bcc0-0b8a1446a355` | image-to-3d | SUCCEEDED | — | Creature candidate; possible Horned Boar lineage by task chronology, source-image link not verified | Needs assignment / inspect |
| `01a2b1f2-49f6-70b2-8219-3f83a32c346c` | animation | SUCCEEDED | quadruped | Forest Wolf animation: Dead | Forest Wolf Dead animation; mapped in section 9
| `01a2b1f2-4349-73f3-b1a9-c30747bd7450` | animation | SUCCEEDED | quadruped | Forest Wolf animation: Jump Start | Forest Wolf Jump Start animation; mapped in section 9
| `01a2b1f2-3bec-705c-bbec-545ea733b6d1` | animation | SUCCEEDED | quadruped | Forest Wolf animation: Alert | Forest Wolf Alert animation; mapped in section 9
| `01a2b1f2-34c1-712c-9dbe-be0e4cd22e19` | animation | SUCCEEDED | quadruped | Forest Wolf animation: Idle | Forest Wolf Idle animation; mapped in section 9
| `01a2b1f1-d53f-7597-a701-24b61c67040c` | rigging | SUCCEEDED | quadruped | Forest Wolf quadruped rig | Forest Wolf quadruped rig; mapped in section 9
| `01a2b1f0-c7d5-7208-b316-0257a232bf1f` | image-to-3d | SUCCEEDED | — | Forest Wolf creature model; linked by adjacent task chronology to Forest Wolf concept image, visual/source match pending | Forest Wolf creature model; source image lineage strongly indicated by task sequence, visual/source match pending
| `01a2b137-7246-7440-b633-8959ccfbcdc6` | text-to-3d-refine | SUCCEEDED | — | A single reusable low-poly foliage cluster for a stylized fantasy JRPG broadleaf deciduous tree. Model a short natural branching twig with several clearly separated sprays of many small oval | Foliage cluster refine; mapped in section 9
| `01a2b137-1a13-717c-a044-1b0bf4c4dc66` | text-to-3d-preview | SUCCEEDED | — | A single reusable low-poly foliage cluster for a stylized fantasy JRPG broadleaf deciduous tree. Model a short natural branching twig with several clearly separated sprays of many small oval | Foliage cluster preview; mapped in section 9
| `01a2b131-d54c-730e-a8bb-3acb8a2800c8` | text-to-3d-refine | SUCCEEDED | — | One stylized low-poly broadleaf tree for a polished fantasy JRPG village game. Elegant tapered warm-brown trunk with natural branching; irregular layered foliage clusters, varied organic rou | Broadleaf tree refine; mapped in section 9
| `01a2b131-80c7-76b2-b978-d05f464a9c57` | text-to-3d-preview | SUCCEEDED | — | One stylized low-poly broadleaf tree for a polished fantasy JRPG village game. Elegant tapered warm-brown trunk with natural branching; irregular layered foliage clusters, varied organic rou | Broadleaf tree preview; mapped in section 9
| `01a2ad3e-671b-7291-ace8-fe9fad5f8835` | animation | SUCCEEDED | biped | — | Zelevan animation task; mapped in section 2
| `01a2ad3e-4562-70df-829c-029b98694cdd` | animation | SUCCEEDED | biped | — | Zelevan animation task; mapped in section 2
| `01a2ad3e-3ea6-7344-a90c-93a885a3ef7d` | animation | SUCCEEDED | biped | — | Zelevan animation task; mapped in section 2
| `01a2ad3e-035c-7467-ab9b-d4a0d4195453` | animation | SUCCEEDED | biped | — | Zelevan animation task; mapped in section 2
| `01a2ad3d-fca8-703c-821b-aac207106d02` | animation | SUCCEEDED | biped | — | Zelevan animation task; mapped in section 2
| `01a2ad3d-bb72-77de-be91-382020ee2dc2` | animation | SUCCEEDED | biped | — | Asha animation task; mapped in section 2
| `01a2ad3d-b4b7-7078-93b0-1b1a0ea2ead0` | animation | SUCCEEDED | biped | — | Asha animation task; mapped in section 2
| `01a2ad3d-aca3-778d-a823-60c70f363e4c` | animation | SUCCEEDED | biped | — | Asha animation task; mapped in section 2
| `01a2ad3d-a63b-7175-8ecc-fd860c18c0d5` | animation | SUCCEEDED | biped | — | Asha animation task; mapped in section 2
| `01a2ad3d-a0db-773c-842d-fea94ade19ac` | animation | SUCCEEDED | biped | — | Asha animation task; mapped in section 2
| `01a2ad3d-9b19-7500-9303-b8187ee39553` | animation | SUCCEEDED | biped | — | Gran animation task; mapped in section 2
| `01a2ad3d-9539-7673-b044-18e785986611` | animation | SUCCEEDED | biped | — | Gran animation task; mapped in section 2
| `01a2ad3d-8e5b-7129-ab68-abf3362110e0` | animation | SUCCEEDED | biped | — | Gran animation task; mapped in section 2
| `01a2ad3d-4f4c-752a-9a8f-24f40d7f0663` | animation | SUCCEEDED | biped | — | Gran animation task; mapped in section 2
| `01a2ad3d-49d7-716b-83b4-9d061fa69c20` | animation | SUCCEEDED | biped | — | Gran animation task; mapped in section 2
| `01a2ad3d-4402-72a1-80f6-2abab0976d1f` | animation | SUCCEEDED | biped | — | Rize animation task; mapped in section 2
| `01a2ad3d-3e75-7572-878e-c57fa4dd0919` | animation | SUCCEEDED | biped | — | Rize animation task; mapped in section 2
| `01a2ad3d-38e8-7134-aaa5-6d98c5d1fb8c` | animation | SUCCEEDED | biped | — | Rize animation task; mapped in section 2
| `01a2ad3d-33b1-7441-af3b-f9c8ff81457f` | animation | SUCCEEDED | biped | — | Rize animation task; mapped in section 2
| `01a2ad3d-2df2-77a5-82bc-6c48b59a14c1` | animation | SUCCEEDED | biped | — | Rize animation task; mapped in section 2
| `01a2ad3d-293e-7727-88fb-651a85bc5702` | animation | SUCCEEDED | biped | — | Seria animation task; mapped in section 2
| `01a2ad3d-2251-74d3-bd44-04ae1355d03a` | animation | SUCCEEDED | biped | — | Seria animation task; mapped in section 2
| `01a2ad3d-120b-7745-94ef-935df4f1ac02` | animation | SUCCEEDED | biped | — | Seria animation task; mapped in section 2
| `01a2ad3d-0b6a-740d-b191-602b42c117ba` | animation | SUCCEEDED | biped | — | Seria animation task; mapped in section 2
| `01a2ad3d-0505-76d7-bc1a-b41aceeef068` | animation | SUCCEEDED | biped | — | Seria animation task; mapped in section 2
| `01a2ad3c-be26-74a8-997d-d02ee75aff5b` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2ad3c-b6b1-72e9-9116-44580f3ddafd` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2ad3c-af07-773b-84b8-e6d9a9634299` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2ad3c-a7e6-7444-8508-d3b6411d8ef1` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2ad3c-a0aa-7281-8186-efbaa440034a` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2ad3b-d4b1-723b-bd9f-a308cd267e1d` | text-to-3d-refine | SUCCEEDED | — | Stylized non-humanoid fantasy JRPG crawler machine Gear, low horizontal asymmetrical bronze and slate chassis, exposed glowing cyan core, one long horizontal cyan sensor slit, one oversized  | Gear character design refine; selected runtime source
| `01a2ad3b-c5df-7599-bc11-098d6a11bdf4` | text-to-3d-refine | SUCCEEDED | — | Stylized fantasy JRPG time mage Zelevan, full-body tall slender adult man, pale icy blue-white hair, asymmetric deep violet mantle with subtle star embroidery, layered midnight robes, floati | Zelevan character design refine; predecessor to selected refined rig
| `01a2ad3b-b5b3-711d-a465-b36a3ce45558` | text-to-3d-refine | SUCCEEDED | — | Stylized fantasy JRPG hunter Asha, full-body compact athletic young adult woman, auburn high ponytail, one-shoulder fur mantle, rust-red hide tunic, green trousers, leather bracers, quiver a | Asha character design refine; predecessor to selected refined rig
| `01a2ad3b-a721-74cd-b806-90a9a4b5ed49` | text-to-3d-refine | SUCCEEDED | — | Stylized fantasy JRPG knight Gran, full-body broad heavily built middle-aged man, close-cropped dark hair and short beard, weathered blue-gray plate armor, large tower shield and greatsword  | Gran character design refine; predecessor to selected refined rig
| `01a2ad3b-97d8-711c-bea7-e4946b438848` | text-to-3d-refine | SUCCEEDED | — | Stylized fantasy JRPG inventor Rize, full-body petite young adult woman, vivid cyan bob haircut, one oversized brass monocular goggle over one eye, expressive face, purple cropped mechanic j | Rize character design refine; predecessor to selected refined rig
| `01a2ad3b-8975-7117-8676-7109c59f1e7a` | text-to-3d-refine | SUCCEEDED | — | Stylized fantasy JRPG healer Seria, full-body slender young adult woman, long ash-rose hair in two distinct front braids, gentle intelligent face, teal healer tunic with split flowing mantle | Seria character design refine; predecessor to selected refined rig
| `01a2ad3a-c3eb-7140-b549-7c370464e98f` | text-to-3d-preview | SUCCEEDED | — | Stylized non-humanoid fantasy JRPG crawler machine Gear, low horizontal asymmetrical bronze and slate chassis, exposed glowing cyan core, one long horizontal cyan sensor slit, one oversized  | Gear character design preview; predecessor to selected static refine
| `01a2ad3a-b66f-7778-9c6c-2124b82fa23d` | text-to-3d-preview | SUCCEEDED | — | Stylized fantasy JRPG time mage Zelevan, full-body tall slender adult man, pale icy blue-white hair, asymmetric deep violet mantle with subtle star embroidery, layered midnight robes, floati | Zelevan character design preview; predecessor to refined rig
| `01a2ad3a-a878-7635-be33-ceccfe39c296` | text-to-3d-preview | SUCCEEDED | — | Stylized fantasy JRPG hunter Asha, full-body compact athletic young adult woman, auburn high ponytail, one-shoulder fur mantle, rust-red hide tunic, green trousers, leather bracers, quiver a | Asha character design preview; predecessor to refined rig
| `01a2ad3a-96a7-7315-b8c7-47b0e744979a` | text-to-3d-preview | SUCCEEDED | — | Stylized fantasy JRPG knight Gran, full-body broad heavily built middle-aged man, close-cropped dark hair and short beard, weathered blue-gray plate armor, large tower shield and greatsword  | Gran character design preview; predecessor to refined rig
| `01a2ad3a-87c8-77e2-87a2-3b1717c584d6` | text-to-3d-preview | SUCCEEDED | — | Stylized fantasy JRPG inventor Rize, full-body petite young adult woman, vivid cyan bob haircut, one oversized brass monocular goggle over one eye, expressive face, purple cropped mechanic j | Rize character design preview; predecessor to refined rig
| `01a2ad3a-741a-76e2-91af-2fdfdffbe7e7` | text-to-3d-preview | SUCCEEDED | — | Stylized fantasy JRPG healer Seria, full-body slender young adult woman, long ash-rose hair in two distinct front braids, gentle intelligent face, teal healer tunic with split flowing mantle | Seria character design preview; predecessor to refined rig
| `01a2ad39-a9bf-71c4-91e4-1d1280da9050` | animation | SUCCEEDED | biped | — | Leon animation task; mapped in section 2
| `01a2ad39-a47f-73dc-a9de-5412877bf706` | animation | SUCCEEDED | biped | — | Leon animation task; mapped in section 2
| `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` | animation | SUCCEEDED | biped | — | Leon animation task; mapped in section 2
| `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` | animation | SUCCEEDED | biped | — | Leon animation task; mapped in section 2
| `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` | animation | SUCCEEDED | biped | — | Leon animation task; mapped in section 2
| `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` | rigging | SUCCEEDED | biped | — | Already mapped above / manifest |
| `01a2ad37-c058-773f-afd5-b9ca2444c779` | text-to-3d-refine | SUCCEEDED | — | Original stylized Japanese fantasy JRPG hero Leon: full-body athletic young adult male swordfighter, swept layered black hair, calm confident face. Distinctive asymmetric RIGHT shoulder paul | Leon original character refine; legacy design source, superseded as protagonist runtime
| `01a2ad37-2812-7110-83ec-827db19a9938` | text-to-3d-preview | SUCCEEDED | — | Original stylized Japanese fantasy JRPG hero Leon: full-body athletic young adult male swordfighter, swept layered black hair, calm confident face. Distinctive asymmetric RIGHT shoulder paul | Leon original character preview; superseded by refined/protagonist lineage
| `01a2ad32-ec5f-7332-9ceb-e61000c20b6a` | model | SUCCEEDED | — | Skullcap Siren | Already mapped above / manifest |
| `01a2ad32-ec5f-732f-be65-d5a8279cd75a` | model | SUCCEEDED | — | Anxious Adventurer Panda | Already mapped above / manifest |
| `01a2ad32-ec5f-7333-bb97-313a9388a51f` | model | SUCCEEDED | — | Chibi Figure | Already mapped above / manifest |
| `01a2ad32-ec5f-7331-9128-8b7027d8b0be` | model | SUCCEEDED | — | Keychain | Already mapped above / manifest |
| `01a2ad32-ec5f-7334-a11b-fad12c01810e` | model | SUCCEEDED | — | Gilded Clockwork Owl | Already mapped above / manifest |
| `01a2ad32-ec5f-7330-8b8d-1aa2c7ee31b7` | model | SUCCEEDED | — | Vintage Leather Backpack with Roll-Up Mat | Already mapped above / manifest |

**Important:** This is an account-level inventory, not a claim that all 82 tasks belong in the game. Tasks not linked to a selected runtime source or existing import-manifest entry remain unassigned until their model is inspected and matched to a need. Update this snapshot after any new Meshy generation, rigging, animation, refine, or import task.


## 8. Full Meshy image-task snapshot (9 tasks)

Queried from Meshy on 2026-12-27 (all returned image tasks, newest first). These are reference/concept images, not runtime model files. Their prompt text records intended image content, not visual approval or proof that a downstream model used the image.

| Meshy task ID | Task type | Status | Created (UTC) | Prompt / description returned |
|---|---|---|---|---|
| `01a2b209-843f-7276-847e-46f05b4fb36b` | text-to-image | SUCCEEDED | 2026-12-26T11:08:21.091Z | Refine this exact existing fantasy JRPG time mage Zelevan character design. Preserve his very tall extremely slender adult male proportions, pale icy blue-white long hair tied back with one long fringe partly covering one side of his face, asymmetric deep viol |
| `01a2b209-7502-747f-b695-812d5d27c92f` | text-to-image | SUCCEEDED | 2026-12-26T11:08:16.373Z | Refine this exact existing fantasy JRPG hunter Asha character design. Preserve her compact athletic muscular young adult woman proportions, low forward-leaning stance, auburn high ponytail with a narrow braid at the forehead, one-shoulder fur mantle, rust-red  |
| `01a2b209-675e-7349-85be-3f06c823dce0` | text-to-image | SUCCEEDED | 2026-12-26T11:08:12.403Z | Refine this exact existing fantasy JRPG knight Gran character design. Preserve his broad heavily built middle-aged body, low center of gravity, close-cropped dark hair, short neat beard, weathered blue-gray plate armor, large angular shoulder plates, thick gau |
| `01a2b209-560f-770f-b1b1-d7eefcdea30d` | text-to-image | SUCCEEDED | 2026-12-26T11:08:08.652Z | Refine this exact existing fantasy JRPG inventor Rize character design. Preserve her petite compact forward-leaning proportions, vivid cyan-white short bob with one longer flipped side lock, expressive face, ONE oversized brass monocular goggle over one eye, p |
| `01a2b209-44fe-7031-bfea-98057a078681` | text-to-image | SUCCEEDED | 2026-12-26T11:08:04.280Z | Refine this exact existing fantasy JRPG healer Seria character design. Preserve her identity, slender slightly tall proportions, long ash-rose hair with TWO distinct front braids and split back hair, gentle intelligent face, teal high-waist healer tunic, pale  |
| `01a2b204-0cf5-7305-b235-0968b48b9dbf` | text-to-image | SUCCEEDED | 2026-12-26T11:02:22.480Z | Create a subtle design refinement of this exact existing JRPG hero, not a redesign. Preserve the same young adult male identity, swept layered black hairstyle, calm confident expression, athletic proportions, neutral full-body T-pose, deep navy future-tech fan |
| `01a2b1f4-cb0d-7249-a506-7d3e21755f90` | text-to-image | SUCCEEDED | 2026-12-26T10:45:41.185Z | Create an original 3D-ready creature concept for the Japanese fantasy RPG Refrain. The creature is an early-game forest enemy named Mossjaw, a mischievous stump-backed boar spirit. Design principles: bold instantly readable silhouette; simple memorable geometr |
| `01a2b1f4-11a4-7519-9670-967979b7a7c4` | text-to-image | SUCCEEDED | 2026-12-26T10:44:53.665Z | Create a single original 3D game monster concept render for the same polished Japanese fantasy JRPG Refrain, matching the hand-crafted low-poly anime-inspired game art direction of a forest fantasy RPG. Subject: a Horned Boar, a stocky heavy quadruped enemy fr |
| `01a2b1f0-8214-745f-bf1e-ae7ff7cc3594` | text-to-image | SUCCEEDED | 2026-12-26T10:41:00.697Z | Create a single original 3D game monster concept render for a polished Japanese fantasy JRPG called Refrain. Subject: a Forest Wolf, a medium-sized quadruped enemy from an ancient enchanted forest. Distinctive silhouette: lean athletic wolf body, oversized paw |

Add future generated reference images here as well, and link each image task to the model task that consumes it when that relationship is confirmed.


## 9. Environment and creature resource lineage

The following assignments are based on exact Meshy task prompts, returned rig/animation metadata, and the task sequence. Where the image-to-model source link is not exposed by the API, it is explicitly marked as provisional rather than asserted as fact.

| Resource | Reference / source task | Model or rig task | Animation tasks | Status / use |
|---|---|---|---|---|
| Broadleaf tree | Preview `01a2b131-80c7-76b2-b978-d05f464a9c57`; refine `01a2b131-d54c-730e-a8bb-3acb8a2800c8` | Refined tree task | — | Broadleaf tree preview; mapped in section 9
| Foliage cluster | Preview `01a2b137-1a13-717c-a044-1b0bf4c4dc66`; refine `01a2b137-7246-7440-b633-8959ccfbcdc6` | Refined foliage task | — | Foliage cluster preview; mapped in section 9
| Forest Wolf | Concept image `01a2b1f0-8214-745f-bf1e-ae7ff7cc3594` | Image-to-3D `01a2b1f0-c7d5-7208-b316-0257a232bf1f`; quadruped rig `01a2b1f1-d53f-7597-a701-24b61c67040c` | Idle `01a2b1f2-34c1-712c-9dbe-be0e4cd22e19`; Alert `01a2b1f2-3bec-705c-bbec-545ea733b6d1`; Jump Start `01a2b1f2-4349-73f3-b1a9-c30747bd7450`; Dead `01a2b1f2-49f6-70b2-8219-3f83a32c346c` | Strongly linked by task sequence and quadruped metadata; runtime integration and visual review pending |
| Horned Boar | Concept image `01a2b1f4-11a4-7519-9670-967979b7a7c4` | Candidate image-to-3D `01a2b205-1b16-7479-bcc0-0b8a1446a355` | — | Likely candidate by task chronology only; source-image lineage and visual match not verified |
| Mossjaw | Concept image `01a2b1f4-cb0d-7249-a506-7d3e21755f90` | No confirmed model task | — | Concept only; do not assume a matching model exists |



### Meshy-reported technical metadata (2026-12-27)

Dimensions below are copied from Meshy's task metadata in X/Y/Z order. The API response did not specify a unit, so these values are **not** labelled as metres and must not be used as final in-game scale without measuring the downloaded GLB.

| Asset task | Reported size X/Y/Z (unit unspecified) | Model type / topology | Texture / rig capability | Integration note |
|---|---:|---|---|---|
| Forest Wolf image-to-3D `01a2b1f0-c7d5-7208-b316-0257a232bf1f` | 0.295898 / 0.687500 / 0.950196 | smart-topology / triangle | textured; riggable | Quadruped rig task exists; inspect actual GLB and animation bindings before runtime use |
| Horned Boar candidate `01a2b205-1b16-7479-bcc0-0b8a1446a355` | 0.891114 / 0.951172 / 0.187988 | smart-topology / triangle | textured; riggable | Image-to-3D task has an uploaded source image, but exact concept-image task linkage is still unverified |
| Broadleaf Tree refine `01a2b131-d54c-730e-a8bb-3acb8a2800c8` | 0.614746 / 0.999512 / 0.604004 | smart-topology / quad | textured; riggable flag returned | Static environment candidate; no rig is needed unless the game specifically animates it |
| Foliage Cluster refine `01a2b137-7246-7440-b633-8959ccfbcdc6` | 0.340332 / 0.999512 / 0.251464 | smart-topology / quad | textured; riggable flag returned | Candidate for instancing; measure GLB face count, material count and draw-call strategy before use |

The Meshy model viewer was opened for these five model/rig tasks so their previews are available in the conversation UI. This does not count as assistant visual acceptance: detailed comparison against the design references and in-game appearance remains pending. No model was downloaded or generated during this metadata pass.

### Additional lineage notes

- The five `01a2b20a-*` image-to-3D tasks and the later `01a2b2de-*`, `01a2b2df-*`, and `01a2b325-*` tasks remain unassigned. Their task metadata does not expose a reliable prompt or source-image identity; do not map them to a party character based on dimensions or timestamps alone.
- The Wolf animation exports are quadruped tasks and are not interchangeable with the biped party animation clips.
- Tree and foliage prompts are for environment assets, not character assets. Their success does not establish scene integration or performance suitability on iPhone.
- Next integration gate: inspect the downloaded GLBs, verify skeleton/mesh/material structure and scale, then add only assets that match an existing scene or enemy requirement. No new generation is justified while these candidates remain unreviewed.


## 10. Party character design preview/refine lineage

These pairs preserve the original text-to-3D design iterations that preceded the selected rigged runtime assets. They are retained for design comparison and provenance; they are not substitutes for the currently selected runtime rigs.

| Character | Preview task | Refine task | Relationship to current runtime |
|---|---|---|---|
| Leon | `01a2ad37-2812-7110-83ec-827db19a9938` | `01a2ad37-c058-773f-afd5-b9ca2444c779` | Legacy design lineage; later refined rig and selected protagonist rig are tracked separately |
| Seria | `01a2ad3a-741a-76e2-91af-2fdfdffbe7e7` | `01a2ad3b-8975-7117-8676-7109c59f1e7a` | Predecessor to selected refined rig |
| Rize | `01a2ad3a-87c8-77e2-87a2-3b1717c584d6` | `01a2ad3b-97d8-711c-bea7-e4946b438848` | Predecessor to selected refined rig |
| Gran | `01a2ad3a-96a7-7315-b8c7-47b0e744979a` | `01a2ad3b-a721-74cd-b806-90a9a4b5ed49` | Predecessor to selected refined rig |
| Asha | `01a2ad3a-a878-7635-be33-ceccfe39c296` | `01a2ad3b-b5b3-711d-a465-b36a3ce45558` | Predecessor to selected refined rig |
| Zelevan | `01a2ad3a-b66f-7778-9c6c-2124b82fa23d` | `01a2ad3b-c5df-7599-bc11-098d6a11bdf4` | Predecessor to selected refined rig |
| Gear | `01a2ad3a-c3eb-7140-b549-7c370464e98f` | `01a2ad3b-d4b1-723b-bd9f-a308cd267e1d` | Refine task is the selected static runtime source |
