# Character Forward-Axis Normalization Design

## Intent
Make external character assets with different authored forward directions obey one shared runtime convention so gallery and gameplay-facing views remain consistent.

## Goals
- Canonical character forward is local +Z.
- `normalizeCharacterModel` accepts an explicit source-forward-axis option, defaulting to +Z.
- Rotate the model root before measuring bounds, scaling, centering, and grounding.
- Configure Gear's source forward as +X; leave all humanoid call sites on the +Z default.
- Preserve the gameplay actor root and source GLB bytes.

## Non-goals
- Redesigning Gear's silhouette or changing any GLB asset.
- Changing gallery camera presets or adding a Gear-only camera workaround.
- Generating, downloading, or purchasing any model asset.

## Approaches
1. Add a per-character camera correction. Rejected because it leaves the model coordinate contract inconsistent and leaks asset-specific behavior into presentation.
2. Rotate only Gear in its loader. Rejected because it duplicates normalization behavior and does not establish a reusable contract.
3. Add a typed forward-axis option to shared normalization. Selected because the shared normalizer already owns model-space scale, bounds, centering, and grounding; a default of +Z preserves existing callers.

## Design
Expose a typed `CharacterForwardAxis` union for the four horizontal cardinal directions and an optional `forwardAxis` property in a third `options` argument to `normalizeCharacterModel(root, targetHeight, options?)`. The default is +Z. Apply a Y-axis rotation mapping the declared source axis to canonical +Z before measuring source bounds. Gear declares +X at its dedicated static-loader call. Existing humanoid call sites remain unchanged.

For the +X source axis, apply a -π/2 Y rotation (Three.js convention), mapping local +X to canonical +Z. Bounds are then measured in the canonical frame, so target-height scaling, X/Z centering, and grounding retain their existing contract.

## Constraints
- Keep source/runtime GLBs unchanged.
- No per-character special-case logic in gallery camera code.
- Tests must demonstrate RED before implementation and GREEN after.
- Verify default +Z behavior, +X orientation, bounds, centering, and grounding.
- No paid Meshy/Tripo calls or downloads.

## Acceptance
- +X-authored elongated test geometry becomes elongated along canonical +Z.
- Default +Z geometry retains its orientation and existing normalization behavior.
- Gear uses the +X option; other character paths use the default.
- Focused tests, typecheck, unit tests and relevant CI checks pass.
