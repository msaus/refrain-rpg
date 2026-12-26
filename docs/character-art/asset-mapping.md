# Character asset mapping (GitHub history reconciled)

Last reconciled: 2026-12-27
Repository: `msaus/refrain-rpg`
Baseline: `main` at `f812c594640c55af6654d17372047e7ea57d9689`

This document maps the design/source assets, Meshy task outputs, optimized runtime files, and runtime consumers. It is intentionally evidence-based: a matching filename alone is not treated as proof of identity. Git commit history, the Meshy task manifest, importer workflow, runtime code, and current tree are cross-checked.

## Source of truth and precedence

1. `config/meshy-party-assets.json`: Meshy task ID + task type + imported source output path.
2. `public/assets/characters/source/{character}/`: downloaded source GLBs.
3. `scripts/combine-character-animations.mjs` and `scripts/compress-character.mjs`: source-to-runtime build steps.
4. `src/game/character-assets.generated.ts`: runtime character IDs classified as rigged or static.
5. `src/game/external-character-runtime.ts` and `src/main.ts`: runtime consumers.
6. GitHub history: confirms when assets were introduced, renamed, preserved, or replaced.

## Seven party characters: runtime mapping

| Character ID | Runtime asset | Type | Build source | Runtime role |
|---|---|---|---|---|
| Leon | `public/assets/characters/leon.glb` | Rigged | `source/leon/rig.glb` + Leon clips, combined to `leon-source.glb`, then compressed | Controllable protagonist |
| Seria | `public/assets/characters/seria.glb` | Rigged | `source/seria/rig.glb` + Seria clips, combined/compressed | Party member |
| Rize | `public/assets/characters/rize.glb` | Rigged | `source/rize/rig.glb` + Rize clips, combined/compressed | Party member |
| Gran | `public/assets/characters/gran.glb` | Rigged | `source/gran/rig.glb` + Gran clips, combined/compressed | Party member |
| Asha | `public/assets/characters/asha.glb` | Rigged | `source/asha/rig.glb` + Asha clips, combined/compressed | Party member |
| Zelevan | `public/assets/characters/zelevan.glb` | Rigged | `source/zelevan/rig.glb` + Zelevan clips, combined/compressed | Party member |
| Gear | `public/assets/characters/gear.glb` | Static | `source/gear/gear.glb`, compressed; chassis motion is procedural | Mechanical party character |

The six humanoids are expected to contain Idle, Walk, Run, Attack, Damage and Victory clips. Gear is deliberately static and is not expected to have a humanoid skeleton.

## Leon: reconciled identity and version history

| File | Evidence-backed identity | Status / use |
|---|---|---|
| `source/leon/villager-base.glb` | Earlier Leon source/rig asset, mapped by the original task entry `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` | Preserved historical source. Not the current first-villager runtime file. |
| `source/leon/refined-rig.glb` | Refined Leon rig from task `01a2b206-60ac-7075-a60f-3fdb4f9cd1e2` | Preserved alternate rig. Do not silently substitute for the protagonist rig. |
| `source/leon/protagonist-rig.glb` | New protagonist rig from completed task `01a2b2e1-1cbd-7662-8ebd-f145d9814da8` | Current protagonist rig source. |
| `source/leon/rig.glb` | Byte-identical Git blob to `protagonist-rig.glb` in the current tree | Workflow-selected rig input for building Leon. |
| `leon-source.glb` | Combined, pre-compression Leon runtime source | Intermediate build output. |
| `leon.glb` | Optimized current protagonist GLB | Loaded for the player by party character ID `leon`. Visual acceptance is separate; see below. |
| `leon-villager.glb` | Previous optimized Leon runtime GLB, preserved by the asset-import commit | Used by the first village resident; reusable for NPCs, but not proof that every villager should use this same model. |

### Leon animation task mapping

The original Leon animation tasks remain in `config/meshy-party-assets.json` and are imported to the following source paths:

| Source path | Meshy task ID | Task type |
|---|---|---|
| `source/leon/idle.glb` | `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` | animation |
| `source/leon/walk.glb` | `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` | animation |
| `source/leon/run.glb` | `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` | rigging, animation=`running` |
| `source/leon/attack.glb` | `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` | animation |
| `source/leon/damage.glb` | `01a2ad39-a47f-73dc-a9de-5412877bf706` | animation |
| `source/leon/victory.glb` | `01a2ad39-a9bf-71c4-91e4-1d1280da9050` | animation |

The old task `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` has two manifest outputs: the earlier source rig and its running animation. Do not collapse these into one asset identity.

### Protagonist visual design lineage

- The approved Leon turnaround is documented at `docs/character-art/leon-turnaround.svg` and the original 4-view reference creation is recorded in the connected Magnific history as `vQpJeANa47`.
- The reference describes a young adult male swordfighter from a futuristic civilization stranded in a medieval world, with short swept black hair, navy future-tech knight armor, one right-shoulder pauldron, and a slim cyan-edged sword.
- A later refinement variation set exists under the Magnific creation family `a38b0a24-426f-4e5f-9ab4-ed828de43de1`. Those variants must be visually reviewed against the approved turnaround before being treated as accepted.
- Current runtime GLB structure and successful loading do not establish visual fidelity. The current Leon model remains **provisional / not visually accepted** until its silhouette, face, armor, right-only pauldron, sword, scale, grounding, and motion transitions are reviewed against the reference.

## Other source mappings

For Seria, Rize, Gran, Asha, Zelevan and Gear, the exact task-ID-to-source-path mapping is maintained in `config/meshy-party-assets.json`. Current humanoid `rig.glb` files are the selected refined rigs copied from `refined-rig.glb` by `.github/workflows/import-party-character-assets.yml`; the original rigs remain preserved as `original-rig.glb`. Gear is a static source model.

Do not replace original/refined rigs or animation clips merely because another file has a newer timestamp. Use the manifest and Git history to identify lineage.

## NPC and modular base assets

The Quaternius modular NPC kit is separate from the Meshy party characters:

- `villager-male.glb`, `villager-female.glb`: base head/face assets.
- `man-ranger.glb`, `woman-ranger.glb`: ranger outfit meshes.
- `man-peasant.glb`, `woman-peasant.glb`: peasant outfit meshes.
- `hair-male.glb`, `hair-female.glb`, `headgear-male.glb`: modular appearance parts.
- `animation-source.glb`: shared animation source.
- `leon-villager.glb`: a separate preserved former protagonist model, not the modular villager base.

NPC variety must continue to come from the existing appearance profiles and modular assets; do not populate the whole village with identical Leon instances.

## GitHub history evidence

- `93e7b0409d222f17b0d6210b9b2ebdbc4edc39eb` (PR #87): introduced refined party character rigs while preserving originals.
- `59eabf80132841dc47842ec9e429a3ca86f2ce9c` (PR #88): separated refined rigs from original models.
- `54e3ec5fd42605e1e91a8e64d4d1c1875252a159` (PR #89): corrected the party asset import branch behavior.
- `f812c594640c55af6654d17372047e7ea57d9689` (PR #103): imported the protagonist rig, retained the former optimized Leon model as `leon-villager.glb`, and updated the village-resident runtime reference.
- The current `main` tree confirms `leon.glb`, `leon-villager.glb`, `leon-source.glb`, and all Leon source clips are present. `source/leon/rig.glb` and `source/leon/protagonist-rig.glb` currently share the same blob SHA.

## Required checks before changing a mapping

1. Read the task ID and output path from the manifest; retrieve the task metadata from Meshy if identity is uncertain.
2. Compare the candidate file's Git blob SHA, size, and introducing commit with the current tree.
3. Check which rig and clips the combine workflow actually selects.
4. Check the runtime ID-to-URL consumer and any NPC-specific loader separately.
5. Run asset validation, typecheck, unit tests, build, and browser tests.
6. Inspect the actual rendered model and animation against its approved design reference. Automated tests and Playwright mobile emulation are not visual or physical-iPhone acceptance.
7. Update this map in the same PR as any mapping change. Never silently repoint the player or an NPC to a different generation.
