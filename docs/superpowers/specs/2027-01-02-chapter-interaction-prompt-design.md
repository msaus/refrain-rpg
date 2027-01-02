# Chapter Interaction Prompt Selection Design

Date: 2027-01-02
Issue: #359

## Intent

Move the NPC interaction-prompt priority decision out of `src/main.ts` and into the existing `src/app/world/chapter-interaction/` feature. Keep the text and priority order identical while leaving proximity reads and DOM rendering in the composition root.

## Current behavior

`updateInteractLabel()` reads named-target proximity flags and the nearest resident, then chooses a label in this order:

1. Elder — `村長と話す`
2. Rize — `リゼと話す`
3. King — `王に謁見する`
4. Gran — `グランと話す`
5. Nearest resident — `${name}と話す`
6. Generic fallback — `調べる`

The existing `resolveChapterInteraction` function in the same feature owns stage-aware commands, dialogue and fallback story messages. The prompt decision is a separate read-only query over proximity facts.

## Selected design

Add `resolveInteractionPrompt(input)` beside the existing resolver.

Input:
```ts
interface InteractionPromptInput {
  readonly nearby: Pick<ChapterInteractionNearby, 'elder' | 'rize' | 'king' | 'gran'>;
  readonly residentName: string | null;
}
```

Output: the exact current Japanese prompt string.

The helper is pure and imports no DOM, Three.js, runtime services or story state. The existing `ChapterInteractionNearby` type is reused so the meaning of named proximity flags remains consistent.

## Ownership constraints

- Keep all distance calculations and their exact thresholds in `main.ts`.
- Keep the current stage-gating expressions at the caller unchanged.
- Keep nearest-resident calculation and lookup in the caller.
- Keep label DOM mutation in `updateInteractLabel()`.
- Do not change the current prompt priority or wording.
- Do not change the separate `resolveChapterInteraction` command resolver or `interact()` behavior.

## Approaches considered

1. **Add a pure prompt query in Chapter Interaction — selected.** Reuses the current application-world feature boundary and removes a pure conditional from the composition root.
2. Move `updateInteractLabel()` wholesale — rejected because it would move DOM access and spatial reads into the feature.
3. Add a generic prompt registry — rejected because one small authored priority chain does not justify a new abstraction.

## Verification

- RED imports the missing `resolveInteractionPrompt` from the existing public entry; exact-head CI should report the missing named export (TS2305), while existing Chapter Interaction tests remain green.
- GREEN tests pin each branch, precedence between overlapping named targets, resident fallback and generic fallback.
- Integration replaces only the conditional expression. Existing `nearElder`, `nearRize`, `nearKing`, `nearGran`, and nearest-resident calculations remain byte-for-byte unchanged.
- Run typecheck, all unit tests, production build and exact-head CI.
