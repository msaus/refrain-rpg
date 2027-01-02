# World Story Marker Visual Factory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:executing-plans or superpowers:subagent-driven-development. Establish and verify RED before production implementation.

**Goal:** Extract the forest/ruins story-marker mesh construction into the existing World Props feature without changing visuals or runtime ownership.

**Architecture:** Add a detached Three.js visual factory with an explicit input for world position and color. Export through Props and World. The application root still attaches the group to the scene and owns stage visibility and animation.

**Tech Stack:** TypeScript, Three.js, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-world-story-marker-visual-design.md`

## Global Constraints

- Preserve the exact ring, beam and crystal geometry/material/transform values from the current `makeMarker`.
- Preserve all shadow flags set by the current `addMesh` helper.
- Return the ring/crystal handles used by the animation loop.
- Keep `scene.add`, forest/ruins coordinates/colors, stage visibility and animation in `main.ts`.
- Do not add new dependencies or a generic visual builder framework.
- RED checkpoint modifies only design, plan and tests.

## Review Focus

- Factory must return a detached group; attaching the group is an application responsibility.
- Both ring and crystal references must point to children of the returned group.
- Beam remains a child but does not change animation behavior.
- Mesh materials and geometries must be disposed in tests.
- Input color must drive both ring color/emissive and crystal emissive; the crystal base remains `#e4fbff`.
- The two authored story positions remain unchanged at the caller.

---

### Task 1: RED contract

**Files:**
- Create: `src/game/world/props/story-marker.test.ts`
- Existing public entry: `src/game/world/props/index.ts` (the new export is intentionally absent)

- [ ] Import `createStoryMarkerVisual` from `./index`.
- [ ] Verify detachment, supplied X/Z position, three children, and ring/crystal ownership.
- [ ] Verify exact geometry parameters, materials, local transforms and shadow flags.
- [ ] Confirm exact-head RED is only TS2305 for the missing named export; inspect any additional diagnostics.
- [ ] Commit the design, plan and test-only checkpoint.

### Task 2: GREEN detached visual factory

**Files:**
- Create: `src/game/world/props/story-marker.ts`
- Modify: `src/game/world/props/index.ts`
- Modify: `src/game/world/index.ts`
- Test: `src/game/world/props/story-marker.test.ts`

- [ ] Implement `createStoryMarkerVisual(input: StoryMarkerVisualInput): StoryMarkerVisual`.
- [ ] Build the existing ring, beam and crystal meshes with the exact authored geometry/material/transform values.
- [ ] Set `castShadow` and `receiveShadow` on all three meshes.
- [ ] Re-export the function and public input/output types through Props and World.
- [ ] Run focused tests, typecheck, all unit tests and production build.

### Task 3: Application integration

**Precondition:** The currently in-flight World/main.ts PRs integrate so the composition root can be changed on one stable main revision.

**Files:**
- Modify: `src/main.ts`

- [ ] Replace `makeMarker` with the new public factory.
- [ ] Keep the forest and ruins coordinates/colors unchanged.
- [ ] Keep `scene.add(marker.group)` at the application call sites.
- [ ] Keep `updateHud()` visibility and frame-loop ring/crystal updates byte-for-byte unchanged.
- [ ] Run exact-head CI and same-HEAD Cloudflare Preview.

### Task 4: Review and integration gates

- [ ] Review all changed files and classify findings as Critical / Important / Minor.
- [ ] Resolve valid review threads.
- [ ] Mark ready only after GREEN tests, exact-head CI and Preview pass.
- [ ] Update Issue #388 with final ownership/verification evidence.
