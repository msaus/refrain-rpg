# Battle Encounter State — Game Battle Domain Implementation Plan

**Goal:** Move the pure encounter lifecycle state machine from App Battle to Game Battle without changing its public API or runtime behavior.

**Architecture:** Game Battle owns encounter state and pure lifecycle transitions. `src/main.ts` remains the composition root and applies returned state to battle UI and world effects.

**Tech Stack:** TypeScript and Vitest.

**Spec:** `docs/superpowers/specs/2027-01-02-battle-encounter-domain-design.md`

## Constraints

- Preserve the exact public API, types, validation semantics and error text.
- Keep Game Battle free of app, UI, DOM, browser and Three.js dependencies.
- Keep all battle orchestration and rendering in `src/main.ts`.
- Use the existing `src/game/battle/index.ts` entry point.
- Remove obsolete App Battle implementation/index/test after migration; do not leave a redundant facade.
- No unrelated combat rule changes.

## Tasks

### Task 1 — RED: establish the Game Battle public contract

- Add `src/game/battle/battle-encounter.test.ts`.
- Copy/adapt the existing behavior tests but import from `./index`.
- Cover initial state, starting an encounter, valid/invalid HP, accepted/rejected turn results, applying after end, and end behavior.
- Run CI and confirm RED is specifically the missing Game Battle exports.

### Task 2 — GREEN: move the pure state machine

- Add `src/game/battle/battle-encounter.ts` with the exact existing implementation.
- Export functions and types from `src/game/battle/index.ts`.
- Register `src/game/battle/battle-encounter.ts` in the architecture pure-module registry.
- Move the tests to the Game Battle feature.

### Task 3 — update composition root and remove old owner

- Change the existing `./game/battle` import in `src/main.ts` to include the encounter API.
- Remove the separate `./app/battle` import.
- Delete `src/app/battle/battle-encounter.ts`, `index.ts`, and its test file.

### Task 4 — verify and review

- Run focused Battle tests and architecture dependency-boundary suite.
- Run all unit tests, typecheck and production build.
- Review the diff for exact behavior parity and one public owner.
- Run exact-head GitHub Actions and same-head Cloudflare Preview.
- Validate PR comments and review threads; fix valid findings and resolve fixed threads.
- PR body includes `Closes #416`, design/plan links and RED/GREEN evidence.
