# HUD Element Composition — Residual Lookup Cleanup

Date: 2027-01-02
Issue: #265
Related merged work: PR #326 (App Composition public entry)

## Intent

Complete the HUD DOM composition boundary from Issue #265. PR #326 already resolves `#hp`, `#mp`, `#memory`, `#objective`, and `#interact` once in `createGameUiComposition`, and `main.ts` already consumes the composed status elements and interaction button. Two later stage-objective writes still call the generic `$()` lookup directly; remove those residual bypasses and use the already-composed `hudPanelElements.objective` reference.

## Current state

- `src/app/composition/create-game-ui.ts` resolves the four HUD text elements in `HudPanelElements` and the required `#interact` button once.
- `create-game-ui.test.ts` already asserts the exact requested ID sequence (each of the five HUD IDs appears once) and the identity of all composed references.
- `main.ts` uses `renderHudPanel(..., hudPanelElements)` and `interactionLabelElement`, but still contains two `$('objective')` writes in chapter progression blocks.
- `HudPanelElements.objective` is nullable by design; existing HUD rendering skips the element when absent. For the two stage-transition writes, use a TypeScript non-null assertion on the composed property so runtime access still fails at the write site when the objective element is absent, matching the old cast-based `$()` assumption.

## Selected approach

Replace only the two `$('objective').textContent = ...` expressions with `hudPanelElements.objective!.textContent = ...`. Add a focused architecture regression test that reads `src/main.ts` and rejects any direct `$()` lookup of the five HUD IDs. Reuse the already-existing composition tests for one-time lookup and reference identity.

## Alternatives considered

1. Re-query `document.getElementById('objective')` or keep `$()` — rejected because it bypasses the composition root and repeats lookup work.
2. Add a separate HUD controller or move objective selection into UI — rejected because objective wording depends on game progression state and belongs in `main.ts`.
3. Make the objective element mandatory in the composition contract — rejected because `HudPanelElements` deliberately models optional DOM elements and the renderer guards null; changing that contract would alter missing-element behavior at initialization.

## Constraints

- Preserve the two objective strings, when they are written, and chapter progression logic.
- Preserve `HudPanelElements` nullability and existing UI behavior.
- Do not change markup, selectors, event listeners, HUD presentation, world marker updates, or UI design.
- No new controller, dependency, abstraction, or additional feature layer.

## Verification

1. RED: add an architecture test requiring `main.ts` not to call `$()` for hp/mp/memory/objective/interact; verify it fails on the existing `$('objective')` calls.
2. GREEN: replace only the two direct objective lookups with the already-composed reference; keep the test unchanged.
3. Run exact-head TypeScript/unit/production build and all applicable E2E/visual checks.
4. Self-review Critical/Important/Minor, verify exact-head Cloudflare Preview, resolve valid review threads, and merge only when all checks pass.

No local test or physical iPhone Safari execution is claimed.

## TDD execution record (2027-01-02)
- RED run #53185819304 on test-only HEAD `70bd8087292b2f8914d6c888a7c31c8f37a441dd` failed only at the new direct-HUD-lookup assertion. 55/56 files passed; 446/447 tests passed. The existing HUD panel unit tests and the architecture checks were green.
- GREEN replaces the two chapter-stage `$('objective')` assignments with `hudPanelElements.objective!.textContent`; exact objective strings and stage timing are unchanged. The non-null assertion preserves the existing deferred property-access failure behavior for a missing objective node.
- Existing `create-game-ui.test.ts` already proves each of the five HUD IDs is requested exactly once and returned references preserve identity. The RED architecture assertion is left unchanged.
