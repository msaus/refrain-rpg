# World Resident Interactions Design

Date: 2027-01-02
Issue: #342
Parent: #125

## Intent

Give authored village resident interaction vocabulary and pure proximity selection a stable owner under `src/game/world/residents/`. The World/Residents feature owns who a generic village resident is and which resident is nearest; the application composition still owns Three.js actors, UI rendering, quest-stage progression and dialogue playback.

## Current state

- `src/main.ts` maintains two parallel arrays (`villagerNames` and `villagerDialogue`) that are linked only by index.
- `nearestVillager()` iterates the current villagers in order, uses full `THREE.Vector3.distanceTo` and selects the nearest resident strictly within 2.8 units.
- The result is rediscovered separately by `updateInteractLabel()` and the final generic-villager branch of `interact()`, then converted back to an index with `villagers.indexOf`.
- DialogueSession is already isolated at `src/app/narrative/dialogue-session`; this feature must only provide resident data and a selected resident index.
- Elder, Rize, King and Gran are quest-specific NPCs with stage-gated interactions. They remain outside the generic resident roster.

## Selected design

Create `src/game/world/residents/interactions.ts` containing:
- `VILLAGE_RESIDENT_INTERACTIONS`: an ordered readonly list of `{ name, dialogue }` records, preserving the eight current Japanese labels and exact dialogue lines;
- `ResidentWorldPosition`: a structural `{ x, y, z }` position type;
- `findNearestVillageResidentIndex(origin, residents, radius = 2.8)`: a pure helper that returns the index of the nearest resident whose full 3D Euclidean distance is strictly less than the radius, or `-1` when none qualifies.

Expose the API through `src/game/world/residents/index.ts` and `src/game/world/index.ts`. `main.ts` passes `hero.position` and each resident group's `position` structurally, uses the returned index for label/data lookup and generic interaction, but retains all actor references and all application behavior.

## Approaches considered

1. Extract pure resident data and nearest-index selection — selected. It removes duplicated parallel arrays/Three.js distance loops and gives a focused testable owner without coupling the World feature to the scene.
2. Move all NPC actors, dialogue handlers and quest-stage logic into a Residents service — rejected. Actor lifecycle and progression orchestration belong to app composition; special NPCs have different chapter rules and are not ordinary village residents.
3. Move dialogue text into DialogueSession — rejected. DialogueSession is a playback state controller; it should not become the owner of world-specific authored conversation content.

## Behavior constraints

- Preserve exact roster order and names: 商人, 鍛冶職人, 配達人, 薬師, 大工, パン職人, 学者, 衛兵.
- Preserve all eight existing dialogue strings exactly.
- Preserve full 3D Euclidean distance, including vertical difference; do not silently use an X/Z-only distance.
- Preserve radius `2.8`, strict `<` boundary, and first entry on equal-distance ties.
- Keep the main interaction-label priority exactly Elder, eligible Rize, eligible King, eligible Gran, generic resident, fallback 調べる.
- Keep `interact()`'s chapter-stage branch order and all existing Japanese prompts/messages unchanged.
- Keep all resident coordinates, Three.js group creation, character visuals, movement/animation, lazy GLB loading and disposal in `main.ts`.
- Keep DialogueSession as the playback controller; do not add a new event bus, handler registry, or generic interaction framework.
- The Residents module must have no Three.js, browser, DOM, UI, SceneLifecycle or application-state imports.

## Non-goals

- No new resident types, quest/dialogue text changes, or interaction radius changes.
- No changes to special NPCs (Elder, Rize, King, Gran), forest/ruin/portal progression, or battle encounters.
- No movement, collision, placement, animation, art, GLB, UI or save/load changes.
- No generic interaction engine, repository/service layers, or new dependencies.

## Verification

1. RED: add tests importing `findNearestVillageResidentIndex` and `VILLAGE_RESIDENT_INTERACTIONS` from `./index` before creating the implementation; exact-head CI should show only TS2307 for the missing module.
2. GREEN: add the exact ordered resident data and pure 3D selection function, plus a nested public entry.
3. Re-export via World public `index.ts`, add architecture feature registry/guard, and update `main.ts` to use the selected index; preserve all surrounding stage logic.
4. Run typecheck, all unit tests, production build, pinned Playwright runtime, Chromium/WebKit E2E and Visual Review.
5. Review Critical / Important / Minor, validate findings against source/tests, resolve fixed threads and verify exact-head Cloudflare Preview.
6. Merge only when every exact-head check passes, Preview matches the same SHA and review is clear.