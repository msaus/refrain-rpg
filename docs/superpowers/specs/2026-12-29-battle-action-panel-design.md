# Battle Action Panel Design

## Intent
Extract the four battle action controls into a reusable UI module so DOM presentation and listener lifecycle are separate from battle rules. This reduces UI coupling in `main.ts` and establishes a reusable pattern for future battle screens.

## Goals
- Preserve the existing `battle-action`, `seria-skill`, `gran-skill`, and `combo-skill` element IDs and their labels.
- Provide explicit visibility updates for the four controls.
- Bind click callbacks supplied by the composition owner.
- Remove all registered listeners on disposal; disposal is safe to call more than once.
- Fail clearly if required button elements are missing or have the wrong element type.

## Non-goals
- No changes to battle rules, action availability decisions, game state, text labels, CSS, or visual layout.
- No new dependencies, generic event bus, or unrelated refactoring.

## Approaches considered
1. **Panel class with injected callbacks and element references (recommended):** owns button lookup/validation, visibility presentation, listener binding, and cleanup. Keeps game decisions in `main.ts` and is straightforward to test.
2. **Pure render function plus separately managed listeners:** small rendering surface, but splits one component's DOM and lifecycle responsibility across callers.
3. **Move battle action logic into the panel:** rejected because it couples reusable UI to this game's state and battle rules.

## Design
Create `src/ui/battle-action-panel.ts` exporting a `BattleActionPanel` class. Its constructor receives a typed actions object containing callbacks for Leon, Seria, Gran, and combo actions, plus an optional document root defaulting to `document` for tests. It validates and captures the four required buttons, registers click listeners, and exposes `setVisibility({ leon, seria, gran, combo })` and idempotent `dispose()` methods. Visibility is represented explicitly by booleans; the composition owner computes those booleans from battle state. Existing labels remain authored in the HTML and are not rewritten by the panel.

In `main.ts`, create one panel instance after the battle callbacks are available, route callbacks to the existing `performPartyAction` function, and replace direct visibility assignments with `setVisibility` calls. Keep all battle-state decisions in `main.ts`.

## Verification
Add tests first for callback routing, independent visibility, missing/wrong-type elements, and idempotent listener cleanup. Verify focused tests, full Vitest suite, typecheck, production build, relevant Chromium/WebKit E2E, and exact-head PR CI. Review the complete diff and resolve all valid findings before merge.
