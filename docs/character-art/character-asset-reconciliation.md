# Character asset reconciliation

Reconciled: 2026-12-27
Repository: `msaus/refrain-rpg`
Baseline: `main` at `5ff604dfe75c5346759e2520e4608a9968e28101`

## Decision record and precedence

The initial `docs/character-art/meshy-generated-assets.md` records an earlier production pass whose scope was Leon only. That was the scope at the time of that document; it is not the current scope. Later user direction expanded character production to all seven playable characters, and PRs #102 and #103 imported and integrated the party asset set. The current scope is therefore all seven party characters, while Leon remains the first visual-acceptance gate because the project history explicitly requires the protagonist to be reviewed before declaring the character pipeline accepted.

Do not interpret the earlier Leon-only note as an instruction to discard or ignore the six later party assets. Do not interpret a successful import, build, or E2E test as visual approval.

## Authoritative source chain

1. `config/meshy-party-assets.json` maps Meshy task IDs and task types to downloaded source GLB paths.
2. `public/assets/characters/source/<id>/` holds the downloaded source models and animation exports.
3. `.github/workflows/import-party-character-assets.yml`, `scripts/combine-character-animations.mjs`, and `scripts/compress-character.mjs` define how the selected rigs and clips are assembled and optimized.
4. `src/game/character-assets.generated.ts` defines the runtime rigged/static asset classification.
5. `src/game/external-character-runtime.ts` and `src/main.ts` define runtime loading and consumers.
6. `src/game/character-designs.ts` and the character-art references define the intended appearance. A model filename or successful load is not proof of visual identity.

## Current party mapping

| Character | Runtime asset | Selected source | Meshy task ID | Runtime type |
|---|---|---|---|---|
| Leon | `public/assets/characters/leon.glb` | `source/leon/protagonist-rig.glb` plus Leon animation exports | `01a2b2e1-1cbd-7662-8ebd-f145d9814da8` | Rigged protagonist |
| Seria | `public/assets/characters/seria.glb` | `source/seria/refined-rig.glb` plus Seria animation exports | `01a2b20b-9426-7431-983c-54b0fba21f3f` | Rigged party member |
| Rize | `public/assets/characters/rize.glb` | `source/rize/refined-rig.glb` plus Rize animation exports | `01a2b20b-9b51-76c2-a379-46620f8f7cec` | Rigged party member |
| Gran | `public/assets/characters/gran.glb` | `source/gran/refined-rig.glb` plus Gran animation exports | `01a2b20b-a58e-7411-a97f-ab7ce9691b58` | Rigged party member |
| Asha | `public/assets/characters/asha.glb` | `source/asha/refined-rig.glb` plus Asha animation exports | `01a2b20b-adcc-7540-ae62-add37ba7ed77` | Rigged party member |
| Zelevan | `public/assets/characters/zelevan.glb` | `source/zelevan/refined-rig.glb` plus Zelevan animation exports | `01a2b20b-b60d-72df-8098-edce81beb632` | Rigged party member |
| Gear | `public/assets/characters/gear.glb` | `source/gear/gear.glb` | `01a2ad3b-d4b1-723b-bd9f-a308cd267e1d` | Static mechanical model |

The six humanoid rigging tasks (Leon plus the five other humanoid rigs) were checked against Meshy's task service on 2026-12-27 and returned `SUCCEEDED`. The Gear source is a separate text-to-3D refine task recorded in the manifest. No new Meshy generation was started during this reconciliation.

## Leon historical assets: do not conflate

- `source/leon/villager-base.glb` is the earlier source rig preserved from the first Leon production pass.
- `source/leon/refined-rig.glb` is a separate refined-rig task.
- `source/leon/protagonist-rig.glb` is the newer protagonist rig selected by the import workflow.
- `source/leon/rig.glb` is the workflow-selected copy of `protagonist-rig.glb`.
- `leon.glb` is the optimized protagonist runtime model.
- `leon-villager.glb` preserves the previous optimized Leon for the first village resident.

Do not substitute the villager asset for the protagonist or overwrite either historical source as a workaround.

## Runtime interpretation

- `src/game/external-character-runtime.ts` loads the bundled party GLBs with GLTFLoader, SkeletonUtils cloning, Meshopt decoding, KTX2 decoding and AnimationMixer.
- `src/main.ts` constructs procedural fallback actors before external GLBs load. These fallbacks are not visually approved final characters; successful loading must replace them, and failures must remain visible in diagnostics.
- `src/game/party-models.ts` contains primitive-based fallback construction. The repository rule permits temporary fallbacks but forbids treating them as approved production character bodies.
- The current seven-party gallery and lazy loader are later work and should be retained; do not regress the project to a Leon-only runtime.

## Visual acceptance status

**Not visually accepted by this reconciliation.** Meshy task success, matching rig structure, runtime load, unit tests, Playwright emulation, and CI do not establish fidelity to the approved design sheets.

Review each runtime GLB against its character design reference for:
- face, hair, body proportions and silhouette;
- costume construction, palette and signature equipment;
- weapon placement and hand grip;
- target height, orientation and ground contact;
- Idle, Walk, Run, Attack, Damage and Victory transitions for humanoids;
- iPhone Safari material/texture rendering and animation quality.

Record evidence per character. Do not regenerate or overwrite existing assets unless visual review proves the current source cannot meet the approved design and the user authorizes the additional generation cost.

## Next implementation sequence

1. Verify Leon source/runtime model identity and equipment already present in the GLB before changing attachment code.
2. Compare the actual Leon model with the approved four-view reference; fix only confirmed mismatches.
3. Verify the six humanoid models against their design sheets and the Gear model against its mechanical design.
4. Keep asset loading, fallbacks, diagnostics, and animation transitions consistent with the existing runtime.
5. Run repository validation and both desktop Chromium and mobile WebKit E2E suites. Physical iPhone Safari review remains a separate user-device gate.
