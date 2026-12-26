# Refined party character models

## Direction

The refined models use the existing character assets as their source and preserve each character's identity, silhouette, costume language and palette. The refinements focus on readable volume, grounded anatomy, purposeful economical contour lines and clearer construction. This is a high-level draftsmanship direction, not a reproduction of any specific artist's characters.

## Asset versions

| Character | Refined rig task | Original rig retained at |
|---|---|---|
| Leon | `01a2b206-60ac-7075-a60f-3fdb4f9cd1e2` | `source/leon/villager-base.glb` |
| Seria | `01a2b20b-9426-7431-983c-54b0fba21f3f` | `source/seria/original-rig.glb` |
| Rize | `01a2b20b-9b51-76c2-a379-46620f8f7cec` | `source/rize/original-rig.glb` |
| Gran | `01a2b20b-a58e-7411-a97f-ab7ce9691b58` | `source/gran/original-rig.glb` |
| Asha | `01a2b20b-adcc-7540-ae62-add37ba7ed77` | `source/asha/original-rig.glb` |
| Zelevan | `01a2b20b-b60d-72df-8098-edce81beb632` | `source/zelevan/original-rig.glb` |

The six refined rigs are imported to `source/{character}/refined-rig.glb`. The asset workflow copies each refined rig to `source/{character}/rig.glb` for the animation-combination step, leaving the preserved original rig untouched. All six refined models are separate Mixamo-compatible biped rigs. The existing idle, walk, run, attack, damage and victory clips remain in the source manifest and will be rebound to the refined rigs by joint name during the asset build. The original Leon rig is deliberately retained at `source/leon/villager-base.glb` as a reusable villager base; it is not deleted or overwritten. Runtime use is reserved until the raw Meshy rig has been verified or converted for mobile Safari compatibility.

## Source design concepts

| Character | Meshy image-to-image task |
|---|---|
| Seria | `01a2b209-44fe-7031-bfea-98057a078681` |
| Rize | `01a2b209-560f-770f-b1b1-d7eefcdea30d` |
| Gran | `01a2b209-675e-7349-85be-3f06c823dce0` |
| Asha | `01a2b209-7502-747f-b695-812d5d27c92f` |
| Zelevan | `01a2b209-843f-7276-847e-46f05b4fb36b` |

The original generated models and existing animation clips remain preserved. No original task was overwritten.
