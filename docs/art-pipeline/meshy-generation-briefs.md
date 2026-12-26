# Environment Meshy Generation Briefs (Proposed)

Status: planning only. No Meshy generation has been started and no credits have been spent.

These briefs are candidates derived from the environment inventory. They are deliberately limited to reusable environment pieces rather than complete buildings.

## Candidate A — Timber house detail kit

**Priority:** High  
**Reuse target:** All four existing village houses  
**Purpose:** Replace repetitive plain structural trim with a coherent, hand-crafted timber-frame language.

Proposed deliverables:
- carved corner-post cap and foot (one modular pair)
- beam/post joint bracket
- diagonal brace with carved end detail
- roof ridge cap segment
- eave-end trim segment

Constraints:
- modular, separate meshes; consistent pivot/origin conventions
- neutral wood material; color variants handled in Three.js
- no complete house, walls, doors, or windows
- each piece must fit the existing house coordinate scale and preserve all current door openings
- low-poly target: roughly 300–900 triangles per small piece; avoid hidden interior faces

## Candidate B — Roof tile and ridge kit

**Priority:** High  
**Reuse target:** Four houses, with per-house color/material variants  
**Purpose:** Give the current gabled roofs a more believable layered silhouette and edge treatment.

Proposed deliverables:
- one repeatable roof tile/shingle segment
- one half/edge tile
- one ridge cap segment

Constraints:
- tile geometry must be repeatable without visible gaps or excessive overlap
- baked/trimmed texture detail preferred over dense geometry
- use a shared atlas/material where practical
- target roughly 500–1,500 triangles per reusable tile segment
- test on one roof section before rolling out to all houses

## Candidate C — Vegetation cluster kit

**Priority:** Medium  
**Reuse target:** Existing tree groups and future field dressing  
**Purpose:** Replace repeated sphere-only foliage with distinct silhouettes and layered leaf masses.

Proposed deliverables:
- broadleaf canopy cluster
- narrow/tall canopy cluster
- small shrub cluster

Constraints:
- preserve existing tree positions and collision assumptions
- create visually distinct silhouettes, not merely recolored copies
- use leaf cards or clustered low-poly masses where appropriate
- target roughly 800–2,000 triangles per tree canopy cluster and 200–600 per shrub
- provide a small number of color/scale variants using shared materials

## Shared delivery requirements

- Deliver separate, reusable GLB assets with predictable local origin, scale, and forward axis.
- No scene, ground plane, lighting, camera, or baked background in the exported models.
- Keep materials and texture count low for mobile rendering; target one material per kit where practical.
- Include source/license notes and the final optimized runtime asset in the repository.
- Validate GLB dimensions, mesh count, triangle count, texture dimensions, and visual fit before integration.
- Preserve all existing world coordinates, collision blockers, walkable routes, and interaction targets.

## Generation approval gate

Before generating, confirm the chosen candidate(s), the exact number of assets, and the expected credit use. Until then, this document is a proposal only.
