# Story Proximity Pure Module Registration — Design

Date: 2027-01-02
Issue: #412

## Intent

Restore the architecture boundary after the Chapter Proximity extraction by registering `src/game/story/chapter-proximity.ts` as a pure Game Story production module.

## Current failure

After PR #410 merged, main CI run #53300168873 failed in the combined unit-test job. The pure-module architecture test and Game Story feature-boundary test both reported that `src/game/story/index.ts` exports `./chapter-proximity`, but the resolved module is not present in `pureModulePaths`.

The Story directory remains a feature entry point; the defect is that its new production source file was omitted from the existing pure-module registry.

## Approaches

1. **Register the omitted file (chosen):** add the explicit `chapter-proximity.ts` path to `pureModulePaths`, and add a focused registry regression assertion. This matches the existing architecture design and keeps the feature boundary precise.
2. **Broaden the registry to infer purity for every Story file:** rejected for this small fix because it changes registry semantics and could silently bless a future runtime-dependent module.
3. **Remove Story from pure-module checks:** rejected because it would weaken the boundary and mask the actual omission.

## Design

- Keep `src/game/story` registered as a public feature entry point.
- Add `src/game/story/chapter-proximity.ts` to the explicit `pureModulePaths` set.
- Add a small architecture test that fails when this path is omitted.
- Do not change any production code, module imports, feature registry ordering, or global deep-import scan.

## Non-goals

- No Story behavior or API changes.
- No broad architecture registry redesign.
- No other module registration changes.

## Validation

Use TDD: add the focused registry test first and confirm it fails because the path is absent; then add the path to `pureModulePaths` and run the focused architecture test, full unit suite, typecheck, production build, exact-head CI and Cloudflare Preview.
