# Battle Action Panel Composition Design

## Context

`BattleActionPanel` currently receives a `Document` and resolves four application markup IDs internally: `battle-action`, `seria-skill`, `gran-skill`, and `combo-skill`. It also binds click callbacks, updates button visibility, and owns listener disposal. Only the DOM lookup belongs at the application composition boundary.

## Decision

Extend `GameUiComposition` with a required `battleActionPanelElements` contract containing four readonly `HTMLButtonElement` references. `createGameUiComposition` resolves each existing ID exactly once and validates that each element is a button. Missing or non-button elements continue to fail fast with an error naming the selector.

Change `BattleActionPanel` to receive the typed element contract rather than a `Document`. It continues to own click listener registration/removal and hidden-state presentation. `main.ts` supplies the composed references and retains all combat callbacks and rules.

## Invariants

- Preserve all four existing DOM IDs and their callback mapping.
- Preserve current initial visibility and every `setVisibility` result.
- Preserve selector-specific failure behavior for missing and non-button elements.
- Preserve idempotent disposal and ensure disposed listeners no longer invoke callbacks.
- Do not change combat rules, state, action availability, labels, markup, CSS, or encounter sequencing.
- Do not add a generic DOM resolver or event abstraction.

## Alternatives rejected

- Keeping the `Document` parameter: leaves application DOM lookup hidden inside a UI feature.
- Moving click binding or visibility behavior into app composition: would mix dependency wiring with UI presentation/lifecycle.
- Making the buttons nullable: these are required battle controls and the current panel intentionally fails fast.

## Verification

Composition tests assert one lookup per selector, exact element identity, and selector-specific errors for missing/wrong element types. Panel tests use injected buttons to verify callback routing, visibility, and disposal without a global document stub. Full exact-head CI remains required.
